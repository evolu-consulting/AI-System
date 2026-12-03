// CR-196 · lát (10) · cổng của «Việc»: repo trong tx `PackUow` (role `contracts_rw`, RLS tenant + chỉ nội bộ). Lớp 2 — chỉ kiểu.

import type { WorkChange, WorkEventKind, WorkStatus, WorkTab } from "../domain/work.types";
import type { WorkCursor } from "../domain/work-access.rules";

export type WorkRow = {
  id: string;
  title: string;
  description: string;
  assigner_id: string;
  assignee_id: string;
  due_date: string;
  status: WorkStatus;
  version: number;
  created_at: string;
  updated_at: string;
  done_at: string | null;
  cancelled_at: string | null;
  cancelled_by: string | null;
  last_reminded_at: string | null;
};
export type WorkFileRow = {
  id: string;
  name: string;
  mime: string;
  size_bytes: number;
  slot: number;
  deleted: boolean;
};
export type WorkEventRow = {
  id: string;
  actor_id: string;
  kind: WorkEventKind;
  changes: WorkChange[];
  at: string;
};
export type WorkRaw = { row: WorkRow; files: WorkFileRow[]; events: WorkEventRow[] };
export type WorkListRow = WorkRow & { files_count: number };

/** Phạm vi của một tab: người xem + (tab phòng / lọc phòng) danh sách thành viên. */
export type WorkScope = {
  tab: WorkTab;
  userId: string;
  /** Tab `department` (các phòng mình làm trưởng) hoặc `company` có lọc phòng. Rỗng ⇒ không có việc nào. `null` = không lọc theo phòng. */
  memberIds: readonly string[] | null;
  assigneeId?: string | undefined;
};
export type WorkListFilter = {
  status?: WorkStatus | undefined;
  overdue: boolean;
  includeCancelled: boolean;
  q?: string | undefined;
  today: string;
  cursor?: WorkCursor | undefined;
  limit: number;
};
export type WorkCountsRow = { waiting: number; overdue: number; done_this_week: number };
export type NewWork = {
  title: string;
  description: string;
  assignerId: string;
  assigneeId: string;
  dueDate: string;
};
export type WorkPatch = {
  title?: string;
  description?: string;
  dueDate?: string;
  assigneeId?: string;
  status?: WorkStatus;
  /** Đặt cột `done_at`: `undefined` = giữ nguyên, `null` = xoá, ngày = đặt. */
  doneAt?: Date | null;
  cancelledAt?: Date;
  cancelledBy?: string;
};
export type WorkEventInsert = {
  taskId: string;
  actorId: string;
  kind: WorkEventKind;
  changes: WorkChange[];
};
export type RemindRow = {
  id: string;
  assigner_id: string;
  assignee_id: string;
  due_date: string;
  status: WorkStatus;
  last_reminded_at: string | null;
  title: string;
};

export interface WorkRepo {
  list(s: WorkScope, f: WorkListFilter): Promise<WorkListRow[]>;
  counts(s: WorkScope, today: string, weekFrom: string, weekTo: string): Promise<WorkCountsRow>;
  /** Người xem đã từng giao việc cho NGƯỜI KHÁC (kể cả việc đã huỷ). */
  hasEverAssigned(userId: string): Promise<boolean>;
  get(id: string, lock: boolean): Promise<WorkRaw | null>;
  /** Tệp thuộc công ty, chưa xoá, do CHÍNH `by` tải lên (không gắn được tệp hợp đồng người khác mà `by` có thể không xem được), trong `ids`: id → tên. */
  knownFiles(ids: readonly string[], by: string): Promise<Map<string, string>>;
  insert(n: NewWork): Promise<string>;
  insertFiles(taskId: string, files: { fileId: string; slot: number }[], by: string): Promise<void>;
  removeFiles(taskId: string, fileIds: readonly string[]): Promise<void>;
  update(id: string, p: WorkPatch): Promise<void>;
  insertEvents(rows: readonly WorkEventInsert[]): Promise<void>;
  remindRows(ids: readonly string[]): Promise<RemindRow[]>;
  markReminded(ids: readonly string[], at: Date): Promise<void>;
}
