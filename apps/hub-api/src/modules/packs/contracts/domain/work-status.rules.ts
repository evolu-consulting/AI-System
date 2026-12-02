// CR-196 · lát (9) · BR-GV-5, BR-GV-6: đổi trạng thái. Cần làm → Đang làm → Xong; Xong → Đang làm («Mở lại»); «Báo xong» thẳng từ Cần làm.
// Người đổi được: người làm, người giao, mức Quản lý mọi việc. «Báo xong» là xong luôn (không chờ xác nhận).

import type { Failed, WorkEventDraft, WorkRef, WorkStatus, WorkViewer } from "./work.types";
import { canChangeStatus } from "./work-access.rules";

export type StatusTarget = "doing" | "done";
const ALLOWED: Record<WorkStatus, readonly StatusTarget[]> = {
  todo: ["doing", "done"],
  doing: ["done"],
  done: ["doing"],
  cancelled: [],
};

export type StatusPlan = {
  ok: true;
  patch: { status: StatusTarget; doneAt: Date | null };
  event: WorkEventDraft;
};

/**
 * Thứ tự kiểm: quyền (không lộ trạng thái cho người ngoài) → đã huỷ (không đổi được nữa — quyết định lát 9) → bước chuyển hợp lệ.
 * Mở lại (Xong → Đang làm) xoá mốc xong; lịch sử vẫn giữ lần «Xong» cũ.
 */
export function planStatusChange(
  v: WorkViewer,
  t: WorkRef,
  to: StatusTarget,
  now: Date,
): StatusPlan | Failed {
  if (!canChangeStatus(v, t)) return { ok: false, code: "WORK_FORBIDDEN" };
  if (t.status === "cancelled") return { ok: false, code: "WORK_CANCELLED" };
  if (!ALLOWED[t.status].includes(to)) return { ok: false, code: "WORK_TRANSITION_INVALID" };
  return {
    ok: true,
    patch: { status: to, doneAt: to === "done" ? now : null },
    event: { kind: "status", changes: [{ field: "status", from: t.status, to }] },
  };
}
