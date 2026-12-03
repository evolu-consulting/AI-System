// CR-196 · lát (10) · SQL của «Việc» trong tx `PackUow` (role `contracts_rw`). Mỗi thao tác MỘT câu văn bản; `tenant_id` tường minh ngoài RLS.
// Danh sách: một câu theo chỉ mục `tasks_*_list_idx` (ORDER BY (status = 'done'), due_date, id + keyset). Ô số: một câu `count(*) filter`.
import type { Tx } from "@ai/db";
import { type SQL, sql } from "drizzle-orm";
import type {
  NewWork,
  RemindRow,
  WorkCountsRow,
  WorkListFilter,
  WorkListRow,
  WorkPatch,
  WorkRaw,
  WorkRepo,
  WorkScope,
} from "../application/work.ports";

const arr = (xs: readonly string[]) => `{${xs.join(",")}}`;
const iso = (v: unknown): string | null => (v == null ? null : new Date(v as string).toISOString());
const COLS = sql`t.id, t.title, t.description, t.assigner_id, t.assignee_id, to_char(t.due_date, 'YYYY-MM-DD') as due_date,
  t.status, t.version, t.created_at, t.updated_at, t.done_at, t.cancelled_at, t.cancelled_by, t.last_reminded_at`;

type Raw = Record<string, unknown>;
function row(r: Raw) {
  return {
    ...r,
    created_at: iso(r.created_at) as string,
    updated_at: iso(r.updated_at) as string,
    done_at: iso(r.done_at),
    cancelled_at: iso(r.cancelled_at),
    last_reminded_at: iso(r.last_reminded_at),
  };
}

/** Điều kiện của tab (đều dùng được chỉ mục từng phần của migration 0130). */
function scopeWhere(s: WorkScope): SQL[] {
  const w: SQL[] = [];
  if (s.tab === "assigned") w.push(sql`t.assignee_id = ${s.userId}::uuid`);
  else if (s.tab === "given")
    w.push(sql`t.assigner_id = ${s.userId}::uuid and t.assignee_id <> t.assigner_id`);
  else if (s.memberIds !== null) w.push(sql`t.assignee_id = any(${arr(s.memberIds)}::uuid[])`); // phòng rỗng ⇒ không việc nào
  if (s.assigneeId) w.push(sql`t.assignee_id = ${s.assigneeId}::uuid`);
  return w;
}

const escapeLike = (q: string) => q.replace(/[\\%_]/g, (c) => `\\${c}`);

export function workRepo(tx: Tx, tenantId: string): WorkRepo {
  const T = sql`t.tenant_id = ${tenantId}::uuid`;
  const and = (xs: SQL[]) => sql.join(xs, sql` and `);
  return {
    async list(s: WorkScope, f: WorkListFilter): Promise<WorkListRow[]> {
      const w = [T, ...scopeWhere(s)];
      if (f.status) w.push(sql`t.status = ${f.status}`);
      else if (!f.includeCancelled) w.push(sql`t.status <> 'cancelled'`);
      if (f.overdue) w.push(sql`t.status in ('todo', 'doing') and t.due_date < ${f.today}::date`);
      if (f.q)
        w.push(sql`contracts.fold(t.title) like '%' || contracts.fold(${escapeLike(f.q)}) || '%'`);
      if (f.cursor)
        w.push(
          sql`((t.status = 'done'), t.due_date, t.id) > (${f.cursor.done}::boolean, ${f.cursor.due}::date, ${f.cursor.id}::uuid)`,
        );
      const rows = await tx.execute<Raw>(sql`select ${COLS},
          (select count(*)::int from contracts.task_files tf join contracts.files f on f.id = tf.file_id and f.tenant_id = tf.tenant_id
            and f.deleted_at is null where tf.task_id = t.id and tf.tenant_id = t.tenant_id) as files_count
        from contracts.tasks t where ${and(w)}
        order by (t.status = 'done'), t.due_date, t.id limit ${f.limit}::int`);
      return rows.map((r) => row(r) as unknown as WorkListRow);
    },
    async counts(s, today, weekFrom, weekTo): Promise<WorkCountsRow> {
      const [r] = await tx.execute<WorkCountsRow>(sql`select
          (count(*) filter (where t.status in ('todo', 'doing')))::int as waiting,
          (count(*) filter (where t.status in ('todo', 'doing') and t.due_date < ${today}::date))::int as overdue,
          (count(*) filter (where t.status = 'done' and t.done_at >= ${weekFrom}::timestamptz
            and t.done_at < ${weekTo}::timestamptz))::int as done_this_week
        from contracts.tasks t where ${and([T, ...scopeWhere(s)])} and t.status <> 'cancelled'`);
      return r ?? { waiting: 0, overdue: 0, done_this_week: 0 };
    },
    async hasEverAssigned(userId) {
      const [r] = await tx.execute<{
        x: boolean;
      }>(sql`select exists (select 1 from contracts.tasks t
        where ${T} and t.assigner_id = ${userId}::uuid and t.assignee_id <> t.assigner_id) as x`);
      return r?.x === true;
    },
    async get(id, lock): Promise<WorkRaw | null> {
      const [r] = await tx.execute<Raw>(sql`select ${COLS},
          (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'name', f.name, 'mime', f.mime, 'size_bytes', f.size_bytes,
            'slot', tf.slot, 'deleted', f.deleted_at is not null) order by tf.slot), '[]'::jsonb)
            from contracts.task_files tf join contracts.files f on f.id = tf.file_id and f.tenant_id = tf.tenant_id
            where tf.task_id = t.id and tf.tenant_id = t.tenant_id) as files,
          (select coalesce(jsonb_agg(jsonb_build_object('id', e.id::text, 'actor_id', e.actor_id, 'kind', e.kind,
            'changes', e.changes, 'at', e.at) order by e.id), '[]'::jsonb)
            from contracts.task_events e where e.task_id = t.id and e.tenant_id = t.tenant_id) as events
        from contracts.tasks t where t.id = ${id}::uuid and ${T} ${lock ? sql`for update of t` : sql``}`);
      if (!r) return null;
      const { files, events, ...rest } = r as Raw & {
        files: WorkRaw["files"];
        events: WorkRaw["events"];
      };
      return {
        row: row(rest) as unknown as WorkRaw["row"],
        files,
        events: events.map((e) => ({ ...e, at: iso(e.at) as string })),
      };
    },
    async knownFiles(ids, by) {
      if (ids.length === 0) return new Map();
      const rows = await tx.execute<{
        id: string;
        name: string;
      }>(sql`select f.id, f.name from contracts.files f
        where f.tenant_id = ${tenantId}::uuid and f.id = any(${arr(ids)}::uuid[]) and f.deleted_at is null
          and f.created_by = ${by}::uuid`);
      return new Map(rows.map((r) => [r.id, r.name]));
    },
    async insert(n: NewWork) {
      const [r] = await tx.execute<{ id: string }>(sql`insert into contracts.tasks
          (tenant_id, title, description, assigner_id, assignee_id, due_date)
        values (${tenantId}::uuid, ${n.title}, ${n.description}, ${n.assignerId}::uuid, ${n.assigneeId}::uuid, ${n.dueDate}::date)
        returning id`);
      return (r as { id: string }).id;
    },
    async insertFiles(taskId, files, by) {
      if (files.length === 0) return;
      await tx.execute(sql`insert into contracts.task_files (tenant_id, task_id, file_id, slot, added_by)
        select ${tenantId}::uuid, ${taskId}::uuid, x.f, x.s, ${by}::uuid
        from unnest(${arr(files.map((f) => f.fileId))}::uuid[], ${arr(files.map((f) => String(f.slot)))}::smallint[]) as x(f, s)`);
    },
    async removeFiles(taskId, fileIds) {
      if (fileIds.length === 0) return;
      await tx.execute(sql`delete from contracts.task_files where tenant_id = ${tenantId}::uuid
        and task_id = ${taskId}::uuid and file_id = any(${arr(fileIds)}::uuid[])`);
    },
    async update(id, p: WorkPatch) {
      const setDone = p.doneAt !== undefined;
      await tx.execute(sql`update contracts.tasks set
          title = coalesce(${p.title ?? null}, title), description = coalesce(${p.description ?? null}, description),
          due_date = coalesce(${p.dueDate ?? null}::date, due_date), assignee_id = coalesce(${p.assigneeId ?? null}::uuid, assignee_id),
          status = coalesce(${p.status ?? null}, status),
          done_at = case when ${setDone}::boolean then ${p.doneAt?.toISOString() ?? null}::timestamptz else done_at end,
          cancelled_at = coalesce(${p.cancelledAt?.toISOString() ?? null}::timestamptz, cancelled_at),
          cancelled_by = coalesce(${p.cancelledBy ?? null}::uuid, cancelled_by),
          version = version + 1, updated_at = now()
        where id = ${id}::uuid and tenant_id = ${tenantId}::uuid`);
    },
    async insertEvents(rows) {
      if (rows.length === 0) return;
      const batch = JSON.stringify(
        rows.map((r) => ({ t: r.taskId, a: r.actorId, k: r.kind, c: r.changes })),
      );
      await tx.execute(sql`insert into contracts.task_events (tenant_id, task_id, actor_id, kind, changes)
        select ${tenantId}::uuid, (e->>'t')::uuid, (e->>'a')::uuid, e->>'k', e->'c' from jsonb_array_elements(${batch}::jsonb) e`);
    },
    async remindRows(ids): Promise<RemindRow[]> {
      if (ids.length === 0) return [];
      const rows =
        await tx.execute<Raw>(sql`select t.id, t.assigner_id, t.assignee_id, to_char(t.due_date, 'YYYY-MM-DD') as due_date,
          t.status, t.last_reminded_at, t.title
        from contracts.tasks t where ${T} and t.id = any(${arr(ids)}::uuid[]) order by t.id for update of t`);
      return rows.map(
        (r) => ({ ...r, last_reminded_at: iso(r.last_reminded_at) }) as unknown as RemindRow,
      );
    },
    async markReminded(ids, at) {
      if (ids.length === 0) return;
      await tx.execute(sql`update contracts.tasks set last_reminded_at = ${at.toISOString()}::timestamptz
        where tenant_id = ${tenantId}::uuid and id = any(${arr(ids)}::uuid[])`);
    },
  };
}
