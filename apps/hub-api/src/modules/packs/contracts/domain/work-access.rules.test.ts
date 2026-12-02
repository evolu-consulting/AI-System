// CR-196 · lát (9) · «Bảng quyền» của việc: ai đổi trạng thái / sửa / nhắc / huỷ, nút nào hiện, tab nào hiện, mức Việc lấy từ DB, con trỏ.
// Người tham gia theo nghiệp vụ: Quân (người giao), Khoa (người làm — KHÔNG phải người tạo, N2), Bình (trưởng phòng của Khoa), An (Quản lý mọi việc), Tùng (chỉ xem).
import { describe, expect, it } from "bun:test";
import type { WorkRef, WorkStatus, WorkViewer } from "./work.types";
import {
  canAssignOthers,
  canChangeStatus,
  canEditWork,
  canOpenTab,
  canRemindOrCancel,
  compareWorkList,
  decodeWorkCursor,
  encodeWorkCursor,
  isGivenByMe,
  visibleTabs,
  workActions,
  workLevelOfDb,
} from "./work-access.rules";

const QUAN: WorkViewer = { userId: "u-quan", level: "assign" };
const KHOA: WorkViewer = { userId: "u-khoa", level: "own" };
const BINH: WorkViewer = { userId: "u-binh", level: "own" };
const AN: WorkViewer = { userId: "u-an", level: "manage" };
const TUNG: WorkViewer = { userId: "u-tung", level: "own" };
const task = (status: WorkStatus, isHeadOfAssignee = false): WorkRef => ({
  assignerId: QUAN.userId,
  assigneeId: KHOA.userId,
  status,
  isHeadOfAssignee,
});

describe("CR-196 · việc · mức Việc lấy từ nhóm quyền", () => {
  it("DB all → manage, assign → assign, own → own; giá trị lạ hoặc người chưa có nhóm → own (BR-NQ-7)", () => {
    expect(workLevelOfDb("all")).toBe("manage");
    expect(workLevelOfDb("assign")).toBe("assign");
    expect(workLevelOfDb("own")).toBe("own");
    expect(workLevelOfDb(null)).toBe("own");
    expect(workLevelOfDb(undefined)).toBe("own");
    expect(workLevelOfDb("admin")).toBe("own");
  });

  it("mức Việc của mình không giao cho người khác; Giao việc trở lên thì được (BR-GV-2)", () => {
    expect(canAssignOthers("own")).toBe(false);
    expect(canAssignOthers("assign")).toBe(true);
    expect(canAssignOthers("manage")).toBe(true);
  });
});

describe("CR-196 · việc · ai làm được gì (người làm khác người giao)", () => {
  it("đổi trạng thái: người làm, người giao, mức Quản lý mọi việc; trưởng phòng và người ngoài thì không (BR-GV-5)", () => {
    expect(canChangeStatus(KHOA, task("todo"))).toBe(true);
    expect(canChangeStatus(QUAN, task("todo"))).toBe(true);
    expect(canChangeStatus(AN, task("todo"))).toBe(true);
    expect(canChangeStatus(BINH, task("todo", true))).toBe(false);
    expect(canChangeStatus(TUNG, task("todo"))).toBe(false);
  });

  it("sửa: người giao, người làm, trưởng phòng của người làm, mức Quản lý mọi việc; kể cả việc đã Xong (BR-QV-1)", () => {
    for (const s of ["todo", "doing", "done"] as const) {
      expect(canEditWork(QUAN, task(s))).toBe(true);
      expect(canEditWork(KHOA, task(s))).toBe(true);
      expect(canEditWork(BINH, task(s, true))).toBe(true);
      expect(canEditWork(AN, task(s))).toBe(true);
      expect(canEditWork(TUNG, task(s))).toBe(false);
    }
  });

  it("trưởng phòng của phòng KHÁC (không có người làm trong phòng mình) không sửa được; trưởng nhiều phòng: đúng một phòng chứa người làm là đủ", () => {
    expect(canEditWork(BINH, task("todo", false))).toBe(false);
    expect(canEditWork(BINH, task("todo", true))).toBe(true);
  });

  it("nhắc / huỷ: người giao, trưởng phòng của người làm, mức Quản lý mọi việc; người làm không tự nhắc/huỷ (BR-QV-3, QV-5)", () => {
    expect(canRemindOrCancel(QUAN, task("todo"))).toBe(true);
    expect(canRemindOrCancel(BINH, task("todo", true))).toBe(true);
    expect(canRemindOrCancel(AN, task("todo"))).toBe(true);
    expect(canRemindOrCancel(KHOA, task("todo"))).toBe(false);
    expect(canRemindOrCancel(TUNG, task("todo"))).toBe(false);
  });
});

describe("CR-196 · việc · nút trên chi tiết việc", () => {
  it("Cần làm: người làm thấy Bắt đầu làm, Báo xong, Sửa; người giao thêm Nhắc, Huỷ", () => {
    expect(workActions(KHOA, task("todo"))).toEqual(["start", "finish", "edit"]);
    expect(workActions(QUAN, task("todo"))).toEqual([
      "start",
      "finish",
      "edit",
      "remind",
      "cancel",
    ]);
    expect(workActions(AN, task("todo"))).toEqual(["start", "finish", "edit", "remind", "cancel"]);
  });

  it("Đang làm: người làm thấy Báo xong, Sửa; trưởng phòng chỉ Sửa, Nhắc, Huỷ", () => {
    expect(workActions(KHOA, task("doing"))).toEqual(["finish", "edit"]);
    expect(workActions(BINH, task("doing", true))).toEqual(["edit", "remind", "cancel"]);
  });

  it("Xong: có Mở lại và Sửa (kể cả việc đã Xong), không Nhắc/Huỷ", () => {
    expect(workActions(QUAN, task("done"))).toEqual(["reopen", "edit"]);
    expect(workActions(KHOA, task("done"))).toEqual(["reopen", "edit"]);
    expect(workActions(BINH, task("done", true))).toEqual(["edit"]);
  });

  it("Đã huỷ: không nút nào cho ai (không đổi được nữa); người chỉ xem luôn không nút (BR-GV-8)", () => {
    for (const v of [QUAN, KHOA, BINH, AN])
      expect(workActions(v, task("cancelled", true))).toEqual([]);
    for (const s of ["todo", "doing", "done", "cancelled"] as const)
      expect(workActions(TUNG, task(s))).toEqual([]);
  });
});

describe("CR-196 · việc · tab nào hiện cho ai", () => {
  it("Việc được giao: mọi người; Tôi đã giao: ai từng giao; Việc của phòng: trưởng phòng; Việc cả công ty: mức Quản lý mọi việc", () => {
    expect(visibleTabs({ level: "own", isDepartmentHead: false, hasEverAssigned: false })).toEqual([
      "assigned",
    ]);
    expect(
      visibleTabs({ level: "assign", isDepartmentHead: false, hasEverAssigned: true }),
    ).toEqual(["assigned", "given"]);
    expect(visibleTabs({ level: "own", isDepartmentHead: true, hasEverAssigned: false })).toEqual([
      "assigned",
      "department",
    ]);
    expect(visibleTabs({ level: "manage", isDepartmentHead: true, hasEverAssigned: true })).toEqual(
      ["assigned", "given", "department", "company"],
    );
  });

  it("mở tab không được phép bị từ chối ở máy chủ (người mức Giao việc không mở được Việc cả công ty)", () => {
    const f = { level: "assign", isDepartmentHead: false, hasEverAssigned: true } as const;
    expect(canOpenTab("company", f)).toBe(false);
    expect(canOpenTab("department", f)).toBe(false);
    expect(canOpenTab("given", f)).toBe(true);
  });
});

describe("CR-196 · việc · thứ tự danh sách và con trỏ 20 dòng", () => {
  const id = "0b5e3f1e-3c2a-4a43-9d57-8a6f1c9b2e10";

  it("mã hoá rồi giải mã ra đúng (Xong?, hạn, id); con trỏ hỏng hoặc bị sửa thì null", () => {
    for (const done of [false, true]) {
      const c = { done, due: "2026-12-05", id };
      expect(decodeWorkCursor(encodeWorkCursor(c))).toEqual(c);
    }
    const c = { done: false, due: "2026-12-05", id };
    expect(decodeWorkCursor("khong-phai-con-tro")).toBeNull();
    expect(
      decodeWorkCursor(Buffer.from('[0,"2026-13-xx","abc"]').toString("base64url")),
    ).toBeNull();
    expect(decodeWorkCursor(Buffer.from('{"due":"2026-12-05"}').toString("base64url"))).toBeNull();
    expect(
      decodeWorkCursor(Buffer.from(`["x","2026-12-05","${id}"]`).toString("base64url")),
    ).toBeNull();
    expect(decodeWorkCursor(encodeWorkCursor({ ...c, due: "2026-13-45" }))).toBeNull();
  });

  it("việc Xong xếp CUỐI danh sách, rồi hạn tăng dần, rồi id (bản mẫu; chỉ mục *_list_idx)", () => {
    const rows = [
      { status: "done", due: "2026-11-01", id: "a" },
      { status: "todo", due: "2026-12-09", id: "c" },
      { status: "doing", due: "2026-12-03", id: "b" },
      { status: "todo", due: "2026-12-03", id: "a" },
    ] as const;
    const sorted = [...rows].sort((x, y) => compareWorkList(x, y));
    expect(sorted.map((r) => `${r.status}:${r.due}:${r.id}`)).toEqual([
      "todo:2026-12-03:a",
      "doing:2026-12-03:b",
      "todo:2026-12-09:c",
      "done:2026-11-01:a",
    ]);
  });
});

describe("CR-196 · việc · «Tôi đã giao» không gồm việc tự giao cho mình (G2)", () => {
  it("việc tính là «đã giao» khi người giao là mình và người làm KHÁC mình", () => {
    expect(isGivenByMe("u-quan", { assignerId: "u-quan", assigneeId: "u-khoa" })).toBe(true);
    expect(isGivenByMe("u-tung", { assignerId: "u-tung", assigneeId: "u-tung" })).toBe(false);
    expect(isGivenByMe("u-khoa", { assignerId: "u-quan", assigneeId: "u-khoa" })).toBe(false);
  });
});
