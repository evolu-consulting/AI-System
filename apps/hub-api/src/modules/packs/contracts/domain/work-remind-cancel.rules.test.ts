// CR-196 · lát (9) · luật thuần của việc: nhắc, huỷ, chuyển do nghỉ việc.
// Người làm (Khoa) KHÔNG phải người giao (Quân) trong mọi ca đổi trạng thái / sửa (luật N2).
import { describe, expect, it } from "bun:test";
import type { WorkRef, WorkStatus, WorkViewer } from "./work.types";
import { planCancelWork } from "./work-cancel.rules";
import { offboardTransferEvent } from "./work-history.rules";
import {
  isRecentlyReminded,
  planRemind,
  type RemindCandidate,
  remindErrorOf,
} from "./work-remind.rules";

const NOW = new Date("2026-12-02T05:00:00Z"); // 12:00 giờ VN, thứ Tư 02/12/2026
const QUAN: WorkViewer = { userId: "u-quan", level: "assign" };
const KHOA: WorkViewer = { userId: "u-khoa", level: "own" };
const BINH: WorkViewer = { userId: "u-binh", level: "own" };
const AN: WorkViewer = { userId: "u-an", level: "manage" };
const TUNG: WorkViewer = { userId: "u-tung", level: "own" };
const ref = (status: WorkStatus, isHeadOfAssignee = false): WorkRef => ({
  assignerId: QUAN.userId,
  assigneeId: KHOA.userId,
  status,
  isHeadOfAssignee,
});

describe("CR-196 · việc · nhắc (QV-3, QV-4)", () => {
  const cand = (
    id: string,
    assigneeId: string,
    over: Partial<RemindCandidate> = {},
  ): RemindCandidate => ({
    id,
    assignerId: QUAN.userId,
    assigneeId,
    status: "doing",
    isHeadOfAssignee: true,
    dueDate: "2026-12-04",
    lastRemindedAt: null,
    ...over,
  });

  it("trưởng phòng nhắc 3 việc của 3 người: mỗi người một chuông; nhắc lại ngay thì bỏ qua cả 3 (B6)", () => {
    const found = [cand("t1", "u-a"), cand("t2", "u-b"), cand("t3", "u-c")];
    const first = planRemind(BINH, ["t1", "t2", "t3"], found, NOW);
    expect(first).toMatchObject({ ok: true, reminded: ["t1", "t2", "t3"], skipped: [] });
    expect((first as { bells: unknown[] }).bells).toHaveLength(3);
    const again = found.map((t) => ({ ...t, lastRemindedAt: NOW }));
    const second = planRemind(BINH, ["t1", "t2", "t3"], again, new Date(NOW.getTime() + 60_000));
    expect(second).toMatchObject({ ok: true, reminded: [], bells: [] });
    expect((second as { skipped: { reason: string }[] }).skipped.map((s) => s.reason)).toEqual([
      "recent",
      "recent",
      "recent",
    ]);
  });

  it("nhiều việc của cùng một người gộp một chuông, đếm số việc đã trễ hạn theo giờ VN", () => {
    const found = [
      cand("t1", "u-a", { dueDate: "2026-12-01" }),
      cand("t2", "u-a", { dueDate: "2026-12-02" }),
      cand("t3", "u-a", { dueDate: "2026-11-30", status: "todo" }),
    ];
    const r = planRemind(QUAN, ["t1", "t2", "t3"], found, NOW);
    expect(r).toMatchObject({
      ok: true,
      bells: [{ assigneeId: "u-a", taskIds: ["t1", "t2", "t3"], overdueCount: 2 }],
    });
  });

  it("đúng 4 giờ kể từ lần nhắc trước thì nhắc được; 3 giờ 59 phút thì chưa", () => {
    const at4h = new Date(NOW.getTime() - 4 * 3_600_000);
    const at359 = new Date(NOW.getTime() - (4 * 60 - 1) * 60_000);
    expect(isRecentlyReminded(at4h, NOW)).toBe(false);
    expect(isRecentlyReminded(at359, NOW)).toBe(true);
    expect(isRecentlyReminded(null, NOW)).toBe(false);
  });

  it("bỏ qua việc Xong, đã huỷ, không đủ quyền, không tồn tại; trùng id chỉ tính một lần", () => {
    const found = [
      cand("done", "u-a", { status: "done" }),
      cand("cancel", "u-a", { status: "cancelled" }),
      cand("ok", "u-a"),
      cand("khong-quyen", "u-b", { assignerId: "u-khac", isHeadOfAssignee: false }),
    ];
    const r = planRemind(QUAN, ["done", "cancel", "ok", "ok", "khong-quyen", "ma"], found, NOW);
    expect(r).toMatchObject({
      ok: true,
      reminded: ["ok"],
      skipped: [
        { taskId: "done", reason: "done" },
        { taskId: "cancel", reason: "cancelled" },
        { taskId: "khong-quyen", reason: "forbidden" },
        { taskId: "ma", reason: "not_found" },
      ],
    });
  });

  it("người làm (không phải người giao) không tự nhắc việc của mình; việc mình giao cho chính mình: tính đã nhắc, không có chuông", () => {
    const own = cand("t1", KHOA.userId, { isHeadOfAssignee: false });
    expect(planRemind(KHOA, ["t1"], [own], NOW)).toMatchObject({
      reminded: [],
      skipped: [{ reason: "forbidden" }],
    });
    const self = cand("t2", QUAN.userId, { isHeadOfAssignee: false });
    expect(planRemind(QUAN, ["t2"], [self], NOW)).toMatchObject({ reminded: ["t2"], bells: [] });
  });

  it("tối đa 50 việc một lần; 51 việc bị từ chối cả lô", () => {
    const ids = Array.from({ length: 51 }, (_, i) => `t${i}`);
    expect(planRemind(AN, ids, [], NOW)).toEqual({ ok: false, code: "WORK_REMIND_LIMIT" });
    expect(planRemind(AN, ids.slice(0, 50), [], NOW).ok).toBe(true);
  });

  it("nhắc một việc bị bỏ qua: không đủ quyền → WORK_FORBIDDEN, còn lại → WORK_REMIND_REJECTED", () => {
    expect(remindErrorOf("forbidden")).toBe("WORK_FORBIDDEN");
    expect(remindErrorOf("recent")).toBe("WORK_REMIND_REJECTED");
    expect(remindErrorOf("done")).toBe("WORK_REMIND_REJECTED");
  });
});

describe("CR-196 · việc · huỷ việc (QV-5) và chuyển do nghỉ việc (NG-2)", () => {
  it("người giao huỷ việc Cần làm/Đang làm: thành Đã huỷ, ghi ai và lúc nào, có dòng lịch sử", () => {
    expect(planCancelWork(QUAN, ref("doing"), NOW)).toEqual({
      ok: true,
      patch: { status: "cancelled", cancelledAt: NOW, cancelledBy: "u-quan" },
      event: { kind: "cancel", changes: [{ field: "status", from: "doing", to: "cancelled" }] },
    });
  });

  it("trưởng phòng của người làm và mức Quản lý mọi việc huỷ được; người làm và người chỉ xem thì không", () => {
    expect(planCancelWork(BINH, ref("todo", true), NOW).ok).toBe(true);
    expect(planCancelWork(AN, ref("todo"), NOW).ok).toBe(true);
    expect(planCancelWork(KHOA, ref("todo"), NOW)).toEqual({ ok: false, code: "WORK_FORBIDDEN" });
    expect(planCancelWork(TUNG, ref("todo"), NOW)).toEqual({ ok: false, code: "WORK_FORBIDDEN" });
  });

  it("không huỷ việc đã Xong (Mở lại trước) và không huỷ lại việc đã huỷ", () => {
    expect(planCancelWork(QUAN, ref("done"), NOW)).toEqual({
      ok: false,
      code: "WORK_CANCEL_INVALID",
    });
    expect(planCancelWork(QUAN, ref("cancelled"), NOW)).toEqual({
      ok: false,
      code: "WORK_CANCELLED",
    });
  });

  it("cho nghỉ việc: lịch sử ghi chuyển người làm từ A sang B, không đổi trạng thái hay hạn", () => {
    expect(offboardTransferEvent("u-a", "u-b")).toEqual({
      kind: "offboard",
      changes: [{ field: "assignee", from: "u-a", to: "u-b" }],
    });
  });
});
