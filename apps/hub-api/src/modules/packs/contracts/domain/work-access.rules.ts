// CR-196 · lát (9) · «Bảng quyền» của việc (nghiep-vu.md): ai đổi trạng thái / sửa / nhắc / huỷ, tab nào hiện, nút nào hiện. Thuần, không I/O.
// Mức Việc (`own|assign|manage`) đến từ nhóm quyền ĐANG có hiệu lực: hub-api đọc `admin.company_roles.task_level` qua `admin.users.company_role_id`
// bằng role `hub_ro` MỖI request (không cache) ⇒ đổi nhóm có hiệu lực từ thao tác kế tiếp (BR-NQ-7). Xem docs/current/company/viec-du-lieu.md.
import type { WorkAction, WorkLevel, WorkRef, WorkTab, WorkViewer } from "./work.types";

/** `admin.company_roles.task_level` → mức. Giá trị lạ hoặc vắng (người chưa có nhóm) ⇒ `own` (thu hẹp, không nới). */
export function workLevelOfDb(v: string | null | undefined): WorkLevel {
  if (v === "all") return "manage";
  return v === "assign" ? "assign" : "own";
}

/** BR-GV-2: mức Giao việc trở lên giao được cho bất kỳ nhân viên đang làm; «Việc của mình» chỉ cho chính mình. */
export const canAssignOthers = (level: WorkLevel): boolean => level !== "own";

const isOpen = (s: WorkRef["status"]): boolean => s === "todo" || s === "doing";

/** BR-GV-5: người làm, người giao, mức Quản lý mọi việc. */
export const canChangeStatus = (v: WorkViewer, t: WorkRef): boolean =>
  v.level === "manage" || v.userId === t.assignerId || v.userId === t.assigneeId;

/** BR-QV-1: người giao, người làm, trưởng phòng của người làm, mức Quản lý mọi việc. */
export const canEditWork = (v: WorkViewer, t: WorkRef): boolean =>
  canChangeStatus(v, t) || t.isHeadOfAssignee;

/** BR-QV-3 / BR-QV-5: người giao, trưởng phòng của người làm, mức Quản lý mọi việc (người làm KHÔNG tự nhắc/huỷ). */
export const canRemindOrCancel = (v: WorkViewer, t: WorkRef): boolean =>
  v.level === "manage" || v.userId === t.assignerId || t.isHeadOfAssignee;

/**
 * Nút trên chi tiết việc, theo thứ tự hiện (Bắt đầu làm, Báo xong, Mở lại, Sửa, Nhắc, Huỷ việc). Việc đã huỷ: không nút nào (không đổi được nữa).
 * Người chỉ xem (BR-GV-8, kể cả đối tác nếu lọt tới đây) ⇒ mảng rỗng.
 */
export function workActions(v: WorkViewer, t: WorkRef): WorkAction[] {
  if (t.status === "cancelled") return [];
  const out: WorkAction[] = [];
  const status = canChangeStatus(v, t);
  if (status && t.status === "todo") out.push("start");
  if (status && isOpen(t.status)) out.push("finish");
  if (status && t.status === "done") out.push("reopen");
  if (canEditWork(v, t)) out.push("edit");
  if (canRemindOrCancel(v, t) && isOpen(t.status)) out.push("remind", "cancel");
  return out;
}

export type TabFacts = {
  level: WorkLevel;
  /** Người xem đang là trưởng ít nhất một phòng (nhiều phòng: «Việc của phòng» gộp các phòng). */
  isDepartmentHead: boolean;
  /** Người xem đã từng giao ít nhất một việc (kể cả việc đã huỷ). */
  hasEverAssigned: boolean;
};

/** Tab hiện cho ai (Màn 3): Việc được giao — mọi người; Tôi đã giao — ai từng giao; Việc của phòng — trưởng phòng; Việc cả công ty — mức Quản lý mọi việc. */
export function visibleTabs(f: TabFacts): WorkTab[] {
  const tabs: WorkTab[] = ["assigned"];
  if (f.hasEverAssigned) tabs.push("given");
  if (f.isDepartmentHead) tabs.push("department");
  if (f.level === "manage") tabs.push("company");
  return tabs;
}

/** Mở một tab qua API cũng bị kiểm lại (không chỉ ẩn nút). */
export const canOpenTab = (tab: WorkTab, f: TabFacts): boolean => visibleTabs(f).includes(tab);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
/** Ngày có thật (không `2026-13-45`): DB ép kiểu `date` sẽ lỗi 500 nếu để lọt. */
const isRealDate = (d: string): boolean =>
  DATE.test(d) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;

/** Con trỏ 20 dòng (CR-151) theo (hạn, id): không trong suốt với người dùng. */
export const encodeWorkCursor = (c: { due: string; id: string }): string =>
  Buffer.from(JSON.stringify([c.due, c.id])).toString("base64url");

/** Con trỏ hỏng / bị sửa ⇒ `null` (route trả VALIDATION, không đoán). */
export function decodeWorkCursor(raw: string): { due: string; id: string } | null {
  try {
    const v = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as unknown;
    if (!Array.isArray(v) || v.length !== 2) return null;
    const [due, id] = v as [unknown, unknown];
    if (typeof due !== "string" || typeof id !== "string") return null;
    return isRealDate(due) && UUID.test(id) ? { due, id } : null;
  } catch {
    return null;
  }
}
