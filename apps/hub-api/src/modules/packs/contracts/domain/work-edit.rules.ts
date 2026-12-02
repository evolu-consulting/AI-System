// CR-196 · lát (9) · BR-QV-1, BR-QV-2, BR-GV-2…4: sửa việc kiểu Jira. Sửa được mọi trường, kể cả việc đã Xong; mỗi lần sửa cho ra danh sách thay đổi
// cũ → mới để ghi lịch sử (BR-GV-9). Đổi người làm ⇒ về Cần làm. Việc đã huỷ không sửa được (quyết định lát 9). Thuần, không I/O.

import {
  type Failed,
  WORK_DESCRIPTION_MAX,
  WORK_FILES_MAX,
  WORK_TITLE_MAX,
  type WorkChange,
  type WorkEventDraft,
  type WorkRef,
  type WorkViewer,
} from "./work.types";
import { canAssignOthers, canEditWork } from "./work-access.rules";
import { isDueInPast } from "./work-time.rules";

export type EditCurrent = WorkRef & {
  title: string;
  description: string;
  dueDate: string;
  files: readonly { id: string; name: string; slot: number }[];
};
export type EditInput = {
  title?: string;
  description?: string;
  assigneeId?: string;
  dueDate?: string;
  /** Danh sách tệp SAU khi sửa. */
  fileIds?: readonly string[];
};
export type EditFacts = {
  viewer: WorkViewer;
  now: Date;
  /** Người làm MỚI đang làm trong công ty (chỉ xét khi đổi người làm). */
  newAssigneeActive: boolean;
  /** Tên tệp thuộc công ty (chưa xoá) trong số `fileIds` mới. Id vắng ⇒ tệp không hợp lệ. */
  fileNames: ReadonlyMap<string, string>;
};
export type EditPlan = {
  ok: true;
  patch: {
    title?: string;
    description?: string;
    dueDate?: string;
    assigneeId?: string;
    /** Đổi người làm ⇒ `todo` (BR-QV-2); kèm `doneAt: null` khi việc đang Xong. */
    status?: "todo";
    doneAt?: null;
  };
  filesToAdd: { fileId: string; name: string; slot: number }[];
  filesToRemove: string[];
  event: WorkEventDraft;
  /** BR-QV-2: người làm cũ và mới đều nhận chuông. */
  reassigned: { from: string; to: string } | null;
};

/** Lấy ô `slot` 1..5 còn trống, theo thứ tự tăng (UNIQUE(task_id, slot) ở DB chặn đua). */
function freeSlots(used: readonly number[], n: number): number[] {
  const out: number[] = [];
  for (let s = 1; s <= WORK_FILES_MAX && out.length < n; s++) if (!used.includes(s)) out.push(s);
  return out;
}

function planFiles(cur: EditCurrent, ids: readonly string[], names: ReadonlyMap<string, string>) {
  if (ids.length > WORK_FILES_MAX || new Set(ids).size !== ids.length) return null;
  const curIds = new Set(cur.files.map((f) => f.id));
  const add = ids.filter((id) => !curIds.has(id));
  if (add.some((id) => !names.has(id))) return null;
  const keep = new Set(ids);
  const removed = cur.files.filter((f) => !keep.has(f.id));
  const slots = freeSlots(
    cur.files.filter((f) => keep.has(f.id)).map((f) => f.slot),
    add.length,
  );
  return {
    toAdd: add.map((fileId, i) => ({
      fileId,
      name: names.get(fileId) as string,
      slot: slots[i] as number,
    })),
    toRemove: removed.map((f) => f.id),
    changes: [
      ...removed.map((f): WorkChange => ({ field: "files", from: f.name, to: null })),
      ...add.map((id): WorkChange => ({ field: "files", from: null, to: names.get(id) as string })),
    ],
  };
}

type Part = { patch: EditPlan["patch"]; changes: WorkChange[] };

/** Tiêu đề, mô tả, hạn: chỉ ghi trường THẬT SỰ đổi. Hạn mới không trước hôm nay (hạn cũ đã trễ không chặn sửa trường khác). */
function scalarPart(cur: EditCurrent, input: EditInput, now: Date): Part | Failed {
  const patch: EditPlan["patch"] = {};
  const changes: WorkChange[] = [];
  const title = input.title?.trim();
  if (title !== undefined && title !== cur.title) {
    patch.title = title;
    changes.push({ field: "title", from: cur.title, to: title });
  }
  if (input.description !== undefined && input.description !== cur.description) {
    patch.description = input.description;
    changes.push({ field: "description", from: cur.description, to: input.description });
  }
  if (input.dueDate !== undefined && input.dueDate !== cur.dueDate) {
    if (isDueInPast(input.dueDate, now)) return { ok: false, code: "WORK_DUE_IN_PAST" };
    patch.dueDate = input.dueDate;
    changes.push({ field: "due_date", from: cur.dueDate, to: input.dueDate });
  }
  return { patch, changes };
}

/** Đổi người làm: mức «Việc của mình» chỉ chuyển cho chính mình (GV-2); người nhận đang làm (GV-3); về Cần làm (QV-2). */
function assigneePart(cur: EditCurrent, input: EditInput, f: EditFacts): Part | Failed | null {
  const to = input.assigneeId;
  if (to === undefined || to === cur.assigneeId) return null;
  if (to !== f.viewer.userId && !canAssignOthers(f.viewer.level))
    return { ok: false, code: "WORK_FORBIDDEN" };
  if (!f.newAssigneeActive) return { ok: false, code: "WORK_ASSIGNEE_INVALID" };
  const patch: EditPlan["patch"] = { assigneeId: to };
  const changes: WorkChange[] = [{ field: "assignee", from: cur.assigneeId, to }];
  if (cur.status !== "todo") {
    patch.status = "todo";
    if (cur.status === "done") patch.doneAt = null;
    changes.push({ field: "status", from: cur.status, to: "todo" });
  }
  return { patch, changes };
}

type FilesPart = NonNullable<ReturnType<typeof planFiles>>;
function filesPart(cur: EditCurrent, input: EditInput, f: EditFacts): FilesPart | Failed | null {
  if (input.fileIds === undefined) return null;
  return planFiles(cur, input.fileIds, f.fileNames) ?? { ok: false, code: "WORK_FILES_INVALID" };
}

/** Quyền → đã huỷ → độ dài. */
function gate(cur: EditCurrent, input: EditInput, f: EditFacts): Failed | null {
  if (!canEditWork(f.viewer, cur)) return { ok: false, code: "WORK_FORBIDDEN" };
  if (cur.status === "cancelled") return { ok: false, code: "WORK_CANCELLED" };
  const title = input.title?.trim();
  const titleBad = title !== undefined && (title.length < 1 || title.length > WORK_TITLE_MAX);
  const descBad = (input.description?.length ?? 0) > WORK_DESCRIPTION_MAX;
  return titleBad || descBad ? { ok: false, code: "VALIDATION" } : null;
}

/** Thứ tự kiểm: quyền → đã huỷ → độ dài → hạn mới → người làm mới → tệp → có đổi gì không. */
export function planEditWork(cur: EditCurrent, input: EditInput, f: EditFacts): EditPlan | Failed {
  const bad = gate(cur, input, f);
  if (bad) return bad;
  const scalar = scalarPart(cur, input, f.now);
  if ("ok" in scalar) return scalar;
  const who = assigneePart(cur, input, f);
  if (who && "ok" in who) return who;
  const files = filesPart(cur, input, f);
  if (files && "ok" in files) return files;
  const changes = [...scalar.changes, ...(who?.changes ?? []), ...(files?.changes ?? [])];
  if (changes.length === 0) return { ok: false, code: "WORK_NO_CHANGE" };
  const reassigned = who ? { from: cur.assigneeId, to: input.assigneeId as string } : null;
  return {
    ok: true,
    patch: { ...scalar.patch, ...who?.patch },
    filesToAdd: files?.toAdd ?? [],
    filesToRemove: files?.toRemove ?? [],
    event: { kind: reassigned ? "reassign" : "edit", changes },
    reassigned,
  };
}
