// CR-196 · lát (10) · dựng phản hồi «Việc» (đúng kiểu `WorkSchema` / `WorkDetailSchema` của contracts) + câu chuông. Thuần, không I/O.
// Lớp 2 không import contracts: kiểu ra khai ở đây, int test parse bằng zod strict để giữ hai bên khớp.
import type { WorkDirFacts } from "../../kit/public";
import type {
  WorkAction,
  WorkChange,
  WorkEventKind,
  WorkStatus,
  WorkViewer,
} from "../domain/work.types";
import { workActions } from "../domain/work-access.rules";
import type { EditInput, EditPlan } from "../domain/work-edit.rules";
import { isOverdue } from "../domain/work-time.rules";
import { type NotifyRow, shortTitle } from "./work.bells";
import type { WorkRaw, WorkRow } from "./work.ports";

export type WorkPersonOut = { id: string; name: string; left: boolean };
export type WorkOut = {
  id: string;
  title: string;
  status: WorkStatus;
  due_date: string;
  overdue: boolean;
  assigner: WorkPersonOut;
  assignee: WorkPersonOut;
  files_count: number;
  version: number;
  created_at: string;
  updated_at: string;
  done_at: string | null;
  cancelled_at: string | null;
};
export type WorkDetailOut = WorkOut & {
  description: string;
  files: { id: string; name: string; mime: string; size_bytes: number }[];
  events: {
    id: string;
    actor: WorkPersonOut;
    kind: WorkEventKind;
    changes: (WorkChange & { from_name?: string | null; to_name?: string | null })[];
    at: string;
  }[];
  last_reminded_at: string | null;
  cancelled_by: WorkPersonOut | null;
  actions: WorkAction[];
};

export const personOf = (f: WorkDirFacts, id: string): WorkPersonOut => {
  const p = f.people.get(id);
  return { id, name: p?.name ?? "", left: p ? p.left : true };
};

export function toWork(r: WorkRow & { files_count: number }, f: WorkDirFacts, now: Date): WorkOut {
  return {
    id: r.id,
    title: r.title,
    status: r.status,
    due_date: r.due_date,
    overdue: isOverdue(r.status, r.due_date, now),
    assigner: personOf(f, r.assigner_id),
    assignee: personOf(f, r.assignee_id),
    files_count: r.files_count,
    version: r.version,
    created_at: r.created_at,
    updated_at: r.updated_at,
    done_at: r.done_at,
    cancelled_at: r.cancelled_at,
  };
}

/** Mọi người xuất hiện trong chi tiết (để tra tên một câu): người giao, người làm, người huỷ, người làm lịch sử, hai đầu của đổi người làm. */
export function peopleOfRaw(raw: WorkRaw): string[] {
  const ids = [raw.row.assigner_id, raw.row.assignee_id];
  if (raw.row.cancelled_by) ids.push(raw.row.cancelled_by);
  for (const e of raw.events) {
    ids.push(e.actor_id);
    for (const c of e.changes)
      if (c.field === "assignee") ids.push(...[c.from, c.to].filter((x): x is string => !!x));
  }
  return ids;
}

export function toDetail(raw: WorkRaw, f: WorkDirFacts, v: WorkViewer, now: Date): WorkDetailOut {
  const shown = raw.files.filter((x) => !x.deleted);
  const r = raw.row;
  return {
    ...toWork({ ...r, files_count: shown.length }, f, now),
    description: r.description,
    files: shown.map((x) => ({ id: x.id, name: x.name, mime: x.mime, size_bytes: x.size_bytes })),
    events: raw.events.map((e) => ({
      id: e.id,
      actor: personOf(f, e.actor_id),
      kind: e.kind,
      changes: e.changes.map((c) =>
        c.field === "assignee"
          ? {
              ...c,
              from_name: c.from ? personOf(f, c.from).name : null,
              to_name: c.to ? personOf(f, c.to).name : null,
            }
          : c,
      ),
      at: e.at,
    })),
    last_reminded_at: r.last_reminded_at,
    cancelled_by: r.cancelled_by ? personOf(f, r.cancelled_by) : null,
    actions: workActions(v, {
      assignerId: r.assigner_id,
      assigneeId: r.assignee_id,
      status: r.status,
      isHeadOfAssignee: f.headed.has(r.assignee_id),
    }),
  };
}

// ── Chuông (bảng «Thông báo» của nghiệp vụ) ─────────────────────────────────────────────────────────────────────────────────────
export const WORK_BELL_LINK = "/contracts/approvals";
export const workLink = (id: string): string => `${WORK_BELL_LINK}?task=${id}`;
const dm = (d: string): string => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

export const bellAssigned = (
  to: string,
  actor: string,
  t: { id: string; title: string; due_date: string },
  version: number,
): NotifyRow => ({
  user_id: to,
  kind: "work.assigned",
  title: `${actor} giao bạn: ${shortTitle(t.title)} · hạn ${dm(t.due_date)}`.slice(0, 200),
  link: workLink(t.id),
  dedup_key: `work.assigned:${t.id}:${version}`,
  data: { task_id: t.id },
});

export function bellEdited(
  to: string,
  actor: string,
  t: { id: string; title: string },
  version: number,
  changes: readonly WorkChange[],
): NotifyRow {
  const due = changes.find((c) => c.field === "due_date")?.to;
  const parts = [
    ...(due ? [`hạn sang ${dm(due)}`] : []),
    ...(changes.some((c) => c.field === "title") ? ["tiêu đề"] : []),
    ...(changes.some((c) => c.field === "description") ? ["mô tả"] : []),
  ];
  const text =
    parts.length === 1 && due
      ? `${actor} đổi hạn việc ${shortTitle(t.title)} sang ${dm(due)}`
      : `${actor} đổi ${parts.join(", ")} của việc ${shortTitle(t.title)}`;
  return {
    user_id: to,
    kind: "work.edited",
    title: text.slice(0, 200),
    link: workLink(t.id),
    dedup_key: `work.edited:${t.id}:${version}:${to}`,
    data: { task_id: t.id },
  };
}

export const bellMovedAway = (
  to: string,
  newName: string,
  t: { id: string; title: string },
  version: number,
): NotifyRow => ({
  user_id: to,
  kind: "work.reassigned",
  title: `Việc ${shortTitle(t.title)} đã chuyển cho ${newName}`.slice(0, 200),
  link: workLink(t.id),
  dedup_key: `work.reassigned:${t.id}:${version}:${to}`,
  data: { task_id: t.id },
});

export const bellDone = (
  to: string,
  actor: string,
  t: { id: string; title: string },
  version: number,
): NotifyRow => ({
  user_id: to,
  kind: "work.done",
  title: `${actor} đã xong: ${shortTitle(t.title)}`.slice(0, 200),
  link: workLink(t.id),
  dedup_key: `work.done:${t.id}:${version}`,
  data: { task_id: t.id },
});

export const bellCancelled = (
  to: string,
  actor: string,
  t: { id: string; title: string },
  version: number,
): NotifyRow => ({
  user_id: to,
  kind: "work.cancelled",
  title: `Việc ${shortTitle(t.title)} đã bị huỷ bởi ${actor}`.slice(0, 200),
  link: workLink(t.id),
  dedup_key: `work.cancelled:${t.id}:${version}`,
  data: { task_id: t.id },
});

/** Mỗi người làm MỘT chuông gộp: «Bạn được nhắc N việc, M việc đã trễ hạn» (M = 0 ⇒ bỏ vế sau). */
export function bellReminded(
  to: string,
  at: Date,
  b: { taskIds: string[]; overdueCount: number; titles: string[] },
): NotifyRow {
  const n = b.taskIds.length;
  const late = b.overdueCount > 0 ? `, ${b.overdueCount} việc đã trễ hạn` : "";
  return {
    user_id: to,
    kind: "work.reminded",
    title: `Bạn được nhắc ${n} việc${late}`,
    body: b.titles.slice(0, 5).join("\n").slice(0, 2000),
    link: n === 1 ? workLink(b.taskIds[0] as string) : WORK_BELL_LINK,
    dedup_key: `work.reminded:${to}:${at.getTime()}:${b.taskIds[0]}`,
    data: { task_ids: b.taskIds },
  };
}

/** Dữ liệu sửa gửi cho luật thuần: chỉ khoá có giá trị. */
export function editInputOf(b: {
  title?: string | undefined;
  description?: string | undefined;
  assignee_id?: string | undefined;
  due_date?: string | undefined;
  file_ids?: string[] | undefined;
}): EditInput {
  const out: EditInput = {};
  if (b.title !== undefined) out.title = b.title;
  if (b.description !== undefined) out.description = b.description;
  if (b.assignee_id !== undefined) out.assigneeId = b.assignee_id;
  if (b.due_date !== undefined) out.dueDate = b.due_date;
  if (b.file_ids !== undefined) out.fileIds = b.file_ids;
  return out;
}

/** Chuông của một lần sửa (bảng «Thông báo»): đổi người làm ⇒ người mới + người cũ; sửa hạn / tiêu đề / mô tả ⇒ người làm và người giao (trừ người sửa). */
export function editBells(
  plan: Pick<EditPlan, "patch" | "event" | "reassigned">,
  raw: WorkRaw,
  actorId: string,
  names: { actor: string; newAssignee: string },
): NotifyRow[] {
  const ver = raw.row.version + 1;
  const t = { id: raw.row.id, title: plan.patch.title ?? raw.row.title };
  const rows: NotifyRow[] = [];
  if (plan.reassigned) {
    const { from, to } = plan.reassigned;
    const due = plan.patch.dueDate ?? raw.row.due_date;
    if (to !== actorId) rows.push(bellAssigned(to, names.actor, { ...t, due_date: due }, ver));
    if (from !== actorId) rows.push(bellMovedAway(from, names.newAssignee, t, ver));
    return rows;
  }
  if (!plan.event.changes.some((c) => c.field !== "files")) return rows;
  for (const u of new Set([raw.row.assignee_id, raw.row.assigner_id]))
    if (u !== actorId) rows.push(bellEdited(u, names.actor, t, ver, plan.event.changes));
  return rows;
}
