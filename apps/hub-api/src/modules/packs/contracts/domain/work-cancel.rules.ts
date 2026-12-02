// CR-196 · lát (9) · BR-QV-5: huỷ việc. Cùng người như nhắc (người giao, trưởng phòng của người làm, mức Quản lý mọi việc); việc thành «Đã huỷ»,
// không xoá, ẩn khỏi danh sách mặc định. Quyết định lát 9: chỉ huỷ việc Cần làm / Đang làm (việc Xong: Mở lại trước); việc đã huỷ không huỷ lại.

import type { Failed, WorkEventDraft, WorkRef, WorkViewer } from "./work.types";
import { canRemindOrCancel } from "./work-access.rules";

export type CancelPlan = {
  ok: true;
  patch: { status: "cancelled"; cancelledAt: Date; cancelledBy: string };
  event: WorkEventDraft;
};

export function planCancelWork(v: WorkViewer, t: WorkRef, now: Date): CancelPlan | Failed {
  if (!canRemindOrCancel(v, t)) return { ok: false, code: "WORK_FORBIDDEN" };
  if (t.status === "cancelled") return { ok: false, code: "WORK_CANCELLED" };
  if (t.status === "done") return { ok: false, code: "WORK_CANCEL_INVALID" };
  return {
    ok: true,
    patch: { status: "cancelled", cancelledAt: now, cancelledBy: v.userId },
    event: { kind: "cancel", changes: [{ field: "status", from: t.status, to: "cancelled" }] },
  };
}
