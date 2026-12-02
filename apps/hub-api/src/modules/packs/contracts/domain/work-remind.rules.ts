// CR-196 · lát (9) · BR-QV-3, BR-QV-4: nhắc. Người giao, trưởng phòng của người làm, mức Quản lý mọi việc. Mỗi việc tối đa 1 lần mỗi 4 giờ.
// Nhắc nhiều việc: tối đa 50, bỏ việc Xong / đã huỷ / vừa nhắc / không đủ quyền / không có; mỗi người làm nhận MỘT chuông gộp. Thuần.

import {
  type Failed,
  WORK_REMIND_BATCH_MAX,
  WORK_REMIND_GAP_HOURS,
  type WorkErrorCode,
  type WorkRef,
  type WorkViewer,
} from "./work.types";
import { canRemindOrCancel } from "./work-access.rules";
import { isOverdue } from "./work-time.rules";

export type RemindCandidate = WorkRef & {
  id: string;
  dueDate: string;
  lastRemindedAt: Date | null;
};
export type SkipReason = "done" | "cancelled" | "recent" | "forbidden" | "not_found";
export type RemindPlan = {
  ok: true;
  /** Việc được nhắc (đặt `last_reminded_at = now`, ghi lịch sử `remind`). Thứ tự theo `requestedIds`. */
  reminded: string[];
  skipped: { taskId: string; reason: SkipReason }[];
  /**
   * Chuông gộp mỗi người làm: «Bạn được nhắc N việc, M việc đã trễ hạn». Người nhắc không nhận chuông của chính mình
   * (việc mình làm cho mình vẫn tính đã nhắc, chỉ không có chuông).
   */
  bells: { assigneeId: string; taskIds: string[]; overdueCount: number }[];
};

const GAP_MS = WORK_REMIND_GAP_HOURS * 3_600_000;
/** Còn trong 4 giờ kể từ lần nhắc trước (đúng 4 giờ thì nhắc được). */
export const isRecentlyReminded = (last: Date | null, now: Date): boolean =>
  last !== null && now.getTime() - last.getTime() < GAP_MS;

function skipReasonOf(v: WorkViewer, t: RemindCandidate | undefined, now: Date): SkipReason | null {
  if (!t) return "not_found";
  if (!canRemindOrCancel(v, t)) return "forbidden";
  if (t.status === "cancelled") return "cancelled";
  if (t.status === "done") return "done";
  return isRecentlyReminded(t.lastRemindedAt, now) ? "recent" : null;
}

export function planRemind(
  v: WorkViewer,
  requestedIds: readonly string[],
  found: readonly RemindCandidate[],
  now: Date,
): RemindPlan | Failed {
  if (requestedIds.length > WORK_REMIND_BATCH_MAX) return { ok: false, code: "WORK_REMIND_LIMIT" };
  const byId = new Map(found.map((t) => [t.id, t]));
  const reminded: string[] = [];
  const skipped: RemindPlan["skipped"] = [];
  const bells = new Map<string, { taskIds: string[]; overdueCount: number }>();
  for (const id of new Set(requestedIds)) {
    const t = byId.get(id);
    const reason = skipReasonOf(v, t, now);
    if (reason || !t) {
      skipped.push({ taskId: id, reason: reason ?? "not_found" });
      continue;
    }
    reminded.push(id);
    if (t.assigneeId === v.userId) continue;
    const b = bells.get(t.assigneeId) ?? { taskIds: [], overdueCount: 0 };
    b.taskIds.push(id);
    if (isOverdue(t.status, t.dueDate, now)) b.overdueCount++;
    bells.set(t.assigneeId, b);
  }
  return {
    ok: true,
    reminded,
    skipped,
    bells: [...bells].map(([assigneeId, b]) => ({ assigneeId, ...b })),
  };
}

/** Nhắc MỘT việc bị bỏ qua ⇒ mã lỗi trả cho người gọi (nhiều việc thì không lỗi, chỉ liệt kê `skipped`). */
export function remindErrorOf(reason: SkipReason): WorkErrorCode {
  return reason === "forbidden" ? "WORK_FORBIDDEN" : "WORK_REMIND_REJECTED";
}
