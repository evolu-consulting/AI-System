// CR-196 · lát (10) · «Việc» giao nhau: use case. Quyền đọc MỖI REQUEST từ DB qua `workDirectory` (kit; BR-NQ-7), KHÔNG từ token.
// Thứ tự mỗi thao tác ghi: (1) một câu đọc quyền/người → (2) MỘT tx `PackUow`: khoá hàng việc (`FOR UPDATE`), luật thuần `plan*`, ghi việc + tệp +
// lịch sử + chuông CÙNG tx (từ chối ⇒ ném ⇒ rollback, không dòng lịch sử nào) → (3) một câu tra tên để dựng phản hồi.
import type { NotifyTxRepos, PackUow, PackWho, WorkDirFacts, WorkDirScope } from "../../kit/public";
import type { Failed, WorkErrorCode, WorkRef, WorkTab, WorkViewer } from "../domain/work.types";
import {
  canAssignOthers,
  canOpenTab,
  decodeWorkCursor,
  encodeWorkCursor,
  visibleTabs,
  workLevelOfDb,
} from "../domain/work-access.rules";
import { planCancelWork } from "../domain/work-cancel.rules";
import { planCreateWork } from "../domain/work-create.rules";
import { type EditCurrent, planEditWork } from "../domain/work-edit.rules";
import { planRemind, remindErrorOf } from "../domain/work-remind.rules";
import { planStatusChange } from "../domain/work-status.rules";
import { vnToday, weekRangeVn } from "../domain/work-time.rules";
import type { WorkRaw, WorkRepo } from "./work.ports";
import {
  bellAssigned,
  bellCancelled,
  bellDone,
  bellReminded,
  editBells,
  editInputOf,
  peopleOfRaw,
  toDetail,
  toWork,
  type WorkDetailOut,
  type WorkOut,
} from "./work.present";

/** Cỡ trang danh sách (CR-151): bản sao của `WORK_PAGE_SIZE` ở contracts, `work-mirror.test.ts` giữ khớp. */
const WORK_PAGE_SIZE = 20;

export class WorkFail extends Error {
  constructor(readonly code: WorkErrorCode | "WORK_NOT_FOUND") {
    super(code);
  }
}
const fail = (r: Failed): never => {
  throw new WorkFail(r.code);
};

export type WorkInput = {
  title: string;
  description: string;
  assignee_id: string;
  due_date: string;
  file_ids: string[];
};
export type WorkUpdateInput = {
  version: number;
  title?: string | undefined;
  description?: string | undefined;
  assignee_id?: string | undefined;
  due_date?: string | undefined;
  file_ids?: string[] | undefined;
};
export type WorkListInput = {
  tab: WorkTab;
  cursor?: string | undefined;
  assignee_id?: string | undefined;
  department_id?: string | undefined;
  status?: "todo" | "doing" | "done" | "cancelled" | undefined;
  overdue: boolean;
  include_cancelled: boolean;
  q?: string | undefined;
};
export type WorkListOut = {
  items: WorkOut[];
  next_cursor: string | null;
  today: string;
  counts: { waiting: number; overdue: number; done_this_week: number } | null;
};
export type WorkViewerOut = {
  level: WorkViewer["level"];
  can_assign_others: boolean;
  tabs: WorkTab[];
};
export type RemindOut = {
  reminded: number;
  recipients: number;
  skipped: { task_id: string; reason: string }[];
};

type Repos = { work: WorkRepo } & NotifyTxRepos;
export type WorkDeps = {
  uow: PackUow<Repos>;
  directory: (who: PackWho, ids: readonly string[], scope?: WorkDirScope) => Promise<WorkDirFacts>;
  now: () => Date;
};

const refOf = (raw: WorkRaw, f: WorkDirFacts): WorkRef => ({
  assignerId: raw.row.assigner_id,
  assigneeId: raw.row.assignee_id,
  status: raw.row.status,
  isHeadOfAssignee: f.headed.has(raw.row.assignee_id),
});

export function workUsecases(d: WorkDeps) {
  /** Người xem phải là nhân viên ĐANG LÀM của công ty (BR-GV-8, BR-GV-3): đã nghỉ / không thuộc công ty ⇒ 403. */
  const viewerOf = (who: PackWho, f: WorkDirFacts): WorkViewer => {
    const me = f.people.get(who.userId);
    if (!me || me.left) throw new WorkFail("WORK_FORBIDDEN");
    return { userId: who.userId, level: workLevelOfDb(f.level) };
  };
  const names = (who: PackWho, raw: WorkRaw) =>
    d.directory(who, [who.userId, ...peopleOfRaw(raw)], "headed");
  const stale = (raw: WorkRaw, version: number) => {
    if (raw.row.version !== version) throw new WorkFail("WORK_STALE");
  };
  const lockOrFail = async (r: Repos, id: string): Promise<WorkRaw> => {
    const raw = await r.work.get(id, true);
    if (!raw) throw new WorkFail("WORK_NOT_FOUND");
    return raw;
  };
  /** Sau khi ghi: đọc lại + tra tên + dựng chi tiết (người xem vừa ghi nên chắc chắn xem được). */
  const reload = async (who: PackWho, v: WorkViewer, id: string, now: Date) => {
    const raw = await d.uow.tenant(who, (r) => r.work.get(id, false));
    if (!raw) throw new WorkFail("WORK_NOT_FOUND");
    return toDetail(raw, await names(who, raw), v, now);
  };

  async function viewer(who: PackWho): Promise<WorkViewerOut> {
    const f = await d.directory(who, [who.userId]);
    const { level } = viewerOf(who, f);
    const hasEverAssigned = await d.uow.tenant(who, (r) => r.work.hasEverAssigned(who.userId));
    const facts = { level, isDepartmentHead: f.isDepartmentHead, hasEverAssigned };
    return { level, can_assign_others: canAssignOthers(level), tabs: visibleTabs(facts) };
  }

  async function list(who: PackWho, q: WorkListInput): Promise<WorkListOut> {
    const now = d.now();
    const cursor = q.cursor ? decodeWorkCursor(q.cursor) : undefined;
    if (cursor === null) throw new WorkFail("VALIDATION");
    const scope: WorkDirScope =
      q.tab === "department"
        ? "headed"
        : q.department_id
          ? { departmentId: q.department_id }
          : "none";
    const f = await d.directory(who, [who.userId], scope);
    const v = viewerOf(who, f);
    const today = vnToday(now);
    const week = weekRangeVn(now);
    const sc = {
      tab: q.tab,
      userId: who.userId,
      memberIds: q.tab === "department" || q.department_id ? f.members : null,
      assigneeId: q.assignee_id,
    };
    const { rows, counts } = await d.uow.tenant(who, async (r) => {
      const ever = q.tab === "given" ? await r.work.hasEverAssigned(who.userId) : false;
      const facts = { level: v.level, isDepartmentHead: f.isDepartmentHead, hasEverAssigned: ever };
      if (!canOpenTab(q.tab, facts)) throw new WorkFail("WORK_FORBIDDEN");
      const rows = await r.work.list(sc, {
        status: q.status,
        overdue: q.overdue,
        includeCancelled: q.include_cancelled,
        q: q.q,
        today,
        cursor: cursor ?? undefined,
        limit: WORK_PAGE_SIZE + 1,
      });
      const counts = cursor ? null : await r.work.counts(sc, today, week.from, week.to);
      return { rows, counts };
    });
    const page = rows.slice(0, WORK_PAGE_SIZE);
    const last = page[page.length - 1];
    const people = await d.directory(
      who,
      page.flatMap((x) => [x.assigner_id, x.assignee_id]),
    );
    return {
      items: page.map((x) => toWork(x, people, now)),
      next_cursor:
        rows.length > WORK_PAGE_SIZE && last
          ? encodeWorkCursor({ done: last.status === "done", due: last.due_date, id: last.id })
          : null,
      today,
      counts,
    };
  }

  async function detail(who: PackWho, id: string): Promise<WorkDetailOut> {
    const now = d.now();
    // Người xem được kiểm TRƯỚC khi đọc việc: người đã nghỉ luôn 403, không lộ id có tồn tại.
    const f0 = await d.directory(who, [who.userId], "headed");
    const v = viewerOf(who, f0);
    const raw = await d.uow.tenant(who, (r) => r.work.get(id, false));
    if (!raw) throw new WorkFail("WORK_NOT_FOUND");
    const f = await d.directory(who, peopleOfRaw(raw), "none");
    return toDetail(raw, { ...f0, people: new Map([...f0.people, ...f.people]) }, v, now);
  }

  async function create(who: PackWho, b: WorkInput): Promise<WorkDetailOut> {
    const now = d.now();
    const f = await d.directory(who, [who.userId, b.assignee_id], "headed");
    const v = viewerOf(who, f);
    const a = f.people.get(b.assignee_id);
    const id = await d.uow.tenant(who, async (r) => {
      const known = await r.work.knownFiles(b.file_ids, who.userId);
      const plan = planCreateWork(
        {
          title: b.title,
          description: b.description,
          assigneeId: b.assignee_id,
          dueDate: b.due_date,
          fileIds: b.file_ids,
        },
        { viewer: v, now, assigneeActive: !!a && !a.left, knownFileIds: new Set(known.keys()) },
      );
      if (!plan.ok) return fail(plan);
      const id = await r.work.insert({
        title: plan.value.title,
        description: plan.value.description,
        assignerId: who.userId,
        assigneeId: plan.value.assigneeId,
        dueDate: plan.value.dueDate,
      });
      await r.work.insertFiles(
        id,
        plan.value.fileIds.map((fileId, i) => ({ fileId, slot: i + 1 })),
        who.userId,
      );
      await r.work.insertEvents([
        { taskId: id, actorId: who.userId, kind: "created", changes: plan.event.changes },
      ]);
      if (plan.value.assigneeId !== who.userId)
        await r.notify.enqueue([
          bellAssigned(
            plan.value.assigneeId,
            f.people.get(who.userId)?.name ?? "",
            { id, title: plan.value.title, due_date: plan.value.dueDate },
            1,
          ),
        ]);
      return id;
    });
    return reload(who, v, id, now);
  }

  async function update(who: PackWho, id: string, b: WorkUpdateInput): Promise<WorkDetailOut> {
    const now = d.now();
    const f = await d.directory(
      who,
      [who.userId, ...(b.assignee_id ? [b.assignee_id] : [])],
      "headed",
    );
    const v = viewerOf(who, f);
    const actor = f.people.get(who.userId)?.name ?? "";
    await d.uow.tenant(who, async (r) => {
      const raw = await lockOrFail(r, id);
      const cur: EditCurrent = {
        ...refOf(raw, f),
        title: raw.row.title,
        description: raw.row.description,
        dueDate: raw.row.due_date,
        files: raw.files.map((x) => ({ id: x.id, name: x.name, slot: x.slot })),
      };
      const known = b.file_ids
        ? await r.work.knownFiles(b.file_ids, who.userId)
        : new Map<string, string>();
      const a = b.assignee_id ? f.people.get(b.assignee_id) : undefined;
      const plan = planEditWork(cur, editInputOf(b), {
        viewer: v,
        now,
        newAssigneeActive: !!a && !a.left,
        fileNames: known,
      });
      if (!plan.ok) return fail(plan);
      stale(raw, b.version);
      await r.work.removeFiles(id, plan.filesToRemove);
      await r.work.insertFiles(id, plan.filesToAdd, who.userId);
      await r.work.update(id, plan.patch);
      await r.work.insertEvents([
        { taskId: id, actorId: who.userId, kind: plan.event.kind, changes: plan.event.changes },
      ]);
      const names = { actor, newAssignee: f.people.get(plan.reassigned?.to ?? "")?.name ?? "" };
      const rows = editBells(plan, raw, who.userId, names);
      await r.notify.enqueue(rows);
    });
    return reload(who, v, id, now);
  }

  async function changeStatus(
    who: PackWho,
    id: string,
    b: { version: number; to: "doing" | "done" },
  ): Promise<WorkDetailOut> {
    const now = d.now();
    const f = await d.directory(who, [who.userId], "headed");
    const v = viewerOf(who, f);
    await d.uow.tenant(who, async (r) => {
      const raw = await lockOrFail(r, id);
      const plan = planStatusChange(v, refOf(raw, f), b.to, now);
      if (!plan.ok) return fail(plan);
      stale(raw, b.version);
      await r.work.update(id, { status: plan.patch.status, doneAt: plan.patch.doneAt });
      await r.work.insertEvents([
        { taskId: id, actorId: who.userId, kind: "status", changes: plan.event.changes },
      ]);
      if (b.to === "done" && raw.row.assigner_id !== who.userId)
        await r.notify.enqueue([
          bellDone(
            raw.row.assigner_id,
            f.people.get(who.userId)?.name ?? "",
            { id, title: raw.row.title },
            raw.row.version + 1,
          ),
        ]);
    });
    return reload(who, v, id, now);
  }

  async function cancel(who: PackWho, id: string, b: { version: number }): Promise<WorkDetailOut> {
    const now = d.now();
    const f = await d.directory(who, [who.userId], "headed");
    const v = viewerOf(who, f);
    await d.uow.tenant(who, async (r) => {
      const raw = await lockOrFail(r, id);
      const plan = planCancelWork(v, refOf(raw, f), now);
      if (!plan.ok) return fail(plan);
      stale(raw, b.version);
      await r.work.update(id, plan.patch);
      await r.work.insertEvents([
        { taskId: id, actorId: who.userId, kind: "cancel", changes: plan.event.changes },
      ]);
      if (raw.row.assignee_id !== who.userId)
        await r.notify.enqueue([
          bellCancelled(
            raw.row.assignee_id,
            f.people.get(who.userId)?.name ?? "",
            { id, title: raw.row.title },
            raw.row.version + 1,
          ),
        ]);
    });
    return reload(who, v, id, now);
  }

  /** Nhắc 1 hoặc nhiều việc. `single`: việc bị bỏ qua ⇒ ném mã lỗi (nhiều việc: chỉ liệt kê `skipped`). */
  async function remind(who: PackWho, ids: string[], single: boolean): Promise<RemindOut> {
    const now = d.now();
    const f = await d.directory(who, [who.userId], "headed");
    const v = viewerOf(who, f);
    return d.uow.tenant(who, async (r) => {
      const found = await r.work.remindRows(ids);
      const plan = planRemind(
        v,
        ids,
        found.map((t) => ({
          id: t.id,
          assignerId: t.assigner_id,
          assigneeId: t.assignee_id,
          status: t.status,
          isHeadOfAssignee: f.headed.has(t.assignee_id),
          dueDate: t.due_date,
          lastRemindedAt: t.last_reminded_at ? new Date(t.last_reminded_at) : null,
        })),
        now,
      );
      if (!plan.ok) return fail(plan);
      const first = plan.skipped[0];
      if (single && first) {
        if (first.reason === "not_found") throw new WorkFail("WORK_NOT_FOUND");
        throw new WorkFail(remindErrorOf(first.reason));
      }
      await r.work.markReminded(plan.reminded, now);
      await r.work.insertEvents(
        plan.reminded.map((taskId) => ({
          taskId,
          actorId: who.userId,
          kind: "remind" as const,
          changes: [],
        })),
      );
      const title = new Map(found.map((t) => [t.id, t.title]));
      await r.notify.enqueue(
        plan.bells.map((b) =>
          bellReminded(b.assigneeId, now, {
            ...b,
            titles: b.taskIds.map((x) => title.get(x) ?? ""),
          }),
        ),
      );
      return {
        reminded: plan.reminded.length,
        recipients: plan.bells.length,
        skipped: plan.skipped.map((s) => ({ task_id: s.taskId, reason: s.reason })),
      };
    });
  }

  return { viewer, list, detail, create, update, changeStatus, cancel, remind };
}
export type WorkUsecases = ReturnType<typeof workUsecases>;
