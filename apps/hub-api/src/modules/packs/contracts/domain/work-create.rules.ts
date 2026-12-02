// CR-196 · lát (9) · BR-GV-1…4: tạo việc («Giao việc»). Thuần: người làm đã/đang làm, tệp có thật, `now` do tầng trên đưa vào.

import {
  type Failed,
  WORK_DESCRIPTION_MAX,
  WORK_FILES_MAX,
  WORK_TITLE_MAX,
  type WorkEventDraft,
  type WorkViewer,
} from "./work.types";
import { canAssignOthers } from "./work-access.rules";
import { isDueInPast } from "./work-time.rules";

export type CreateWorkInput = {
  title: string;
  description?: string;
  assigneeId: string;
  dueDate: string;
  fileIds?: readonly string[];
};
export type CreateWorkFacts = {
  viewer: WorkViewer;
  now: Date;
  /** Người làm: đang làm trong CÔNG TY này (BR-GV-3: người đã nghỉ, người công ty khác, người không có ⇒ false). */
  assigneeActive: boolean;
  /** Tệp thuộc công ty và chưa xoá, trong số `fileIds` (repo kiểm một câu). */
  knownFileIds: ReadonlySet<string>;
};
export type CreateWorkPlan = {
  ok: true;
  value: {
    title: string;
    description: string;
    assigneeId: string;
    dueDate: string;
    fileIds: string[];
  };
  /** Lịch sử «giao» (BR-GV-9). */
  event: WorkEventDraft;
};

/** Thứ tự kiểm: dữ liệu (độ dài, tệp) → quyền giao cho người khác (GV-2) → người làm (GV-3) → hạn (GV-4). */
export function planCreateWork(
  input: CreateWorkInput,
  f: CreateWorkFacts,
): CreateWorkPlan | Failed {
  const title = input.title.trim();
  const description = input.description ?? "";
  if (title.length < 1 || title.length > WORK_TITLE_MAX) return { ok: false, code: "VALIDATION" };
  if (description.length > WORK_DESCRIPTION_MAX) return { ok: false, code: "VALIDATION" };
  const fileIds = [...(input.fileIds ?? [])];
  if (fileIds.length > WORK_FILES_MAX || new Set(fileIds).size !== fileIds.length)
    return { ok: false, code: "WORK_FILES_INVALID" };
  if (fileIds.some((id) => !f.knownFileIds.has(id)))
    return { ok: false, code: "WORK_FILES_INVALID" };
  if (input.assigneeId !== f.viewer.userId && !canAssignOthers(f.viewer.level))
    return { ok: false, code: "WORK_FORBIDDEN" };
  if (!f.assigneeActive) return { ok: false, code: "WORK_ASSIGNEE_INVALID" };
  if (isDueInPast(input.dueDate, f.now)) return { ok: false, code: "WORK_DUE_IN_PAST" };
  return {
    ok: true,
    value: { title, description, assigneeId: input.assigneeId, dueDate: input.dueDate, fileIds },
    event: {
      kind: "created",
      changes: [
        { field: "title", from: null, to: title },
        { field: "assignee", from: null, to: input.assigneeId },
        { field: "due_date", from: null, to: input.dueDate },
      ],
    },
  };
}
