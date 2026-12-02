// CR-196 · lát (9) · «Việc» giao nhau: kiểu và hằng của lớp domain (ADR-0023: domain không import `@ai/contracts`).
// Bản sao có chủ đích của `packages/contracts/src/pack-contracts/work-items.ts`; `work-mirror.test.ts` kiểm hai bên khớp nhau.

export const WORK_TITLE_MAX = 200;
export const WORK_DESCRIPTION_MAX = 2000;
export const WORK_FILES_MAX = 5;
export const WORK_REMIND_GAP_HOURS = 4;
export const WORK_REMIND_BATCH_MAX = 50;
export const WORK_DUE_DEFAULT_DAYS = 3;

export type WorkStatus = "todo" | "doing" | "done" | "cancelled";
/** Mức khu vực «Việc». DB `admin.company_roles.task_level`: own → own, assign → assign, all → manage. */
export type WorkLevel = "own" | "assign" | "manage";
export type WorkTab = "assigned" | "given" | "department" | "company";
export type WorkAction = "start" | "finish" | "reopen" | "edit" | "remind" | "cancel";
export type WorkEventKind =
  | "created"
  | "status"
  | "edit"
  | "reassign"
  | "remind"
  | "cancel"
  | "offboard";
export type WorkField = "title" | "description" | "due_date" | "assignee" | "status" | "files";
export type WorkChange = { field: WorkField; from: string | null; to: string | null };

/** Mã lỗi nghiệp vụ (cùng tên `WORK_ERRORS` ở contracts). */
export type WorkErrorCode =
  | "WORK_FORBIDDEN"
  | "WORK_STALE"
  | "WORK_ASSIGNEE_INVALID"
  | "WORK_DUE_IN_PAST"
  | "WORK_FILES_INVALID"
  | "WORK_TRANSITION_INVALID"
  | "WORK_CANCELLED"
  | "WORK_CANCEL_INVALID"
  | "WORK_REMIND_REJECTED"
  | "WORK_REMIND_LIMIT"
  | "WORK_NO_CHANGE"
  | "VALIDATION";
export type Failed = { ok: false; code: WorkErrorCode };

/** Người đang thao tác: mức Việc lấy từ nhóm quyền đang có hiệu lực (đọc DB mỗi request). */
export type WorkViewer = { userId: string; level: WorkLevel };
/** Phần của việc mà luật cần để xét quyền. `isHeadOfAssignee` = người xem là trưởng một phòng có người làm (repo tính, một câu). */
export type WorkRef = {
  assignerId: string;
  assigneeId: string;
  status: WorkStatus;
  isHeadOfAssignee: boolean;
};
export type WorkEventDraft = { kind: WorkEventKind; changes: WorkChange[] };
