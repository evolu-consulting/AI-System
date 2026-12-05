// CR-196 A14 · unit thuần của staff.lib: trạng thái, menu theo quyền, email, kiểm tra hộp Thêm, lỗi API, mã chặn nghỉ việc.
import { describe, expect, test } from "bun:test";
import type { StaffRow } from "@ai/contracts/company";
import { ApiError } from "@ai/web-kit/http";
import {
  autoRoleId,
  blockerKeys,
  checkCreate,
  chipStatus,
  groupBlockers,
  menuActions,
  movedParts,
  pickUsername,
  receiverRule,
  STATUS_META,
  showEmailCol,
  staffErrorKey,
} from "./staff.lib";

const row = (o: Partial<StaffRow>): StaffRow => ({
  user_id: "u1",
  username: "an",
  display_name: "An",
  email: null,
  status: "active",
  role: null,
  department: null,
  manager: null,
  title_primary: null,
  title_extras: [],
  version: 1,
  can_reset_password: false,
  can_reopen: false,
  can_delete: false,
  ...o,
});
const err = (status: number, code: string, details?: unknown) =>
  new ApiError(status, code as never, "x", { details });

describe("staff.lib", () => {
  test("trạng thái → badge và chip", () => {
    expect(STATUS_META.active.badge).toBe("ok");
    expect(STATUS_META.locked.badge).toBe("warn");
    expect(STATUS_META.left.key).toBe("company.staff.status.left");
    expect(chipStatus("all")).toBeUndefined();
    expect(chipStatus("left")).toBe("left");
  });
  test("quyền: cột email chỉ cho Nhân viên: Quản trị; menu ⋯ theo cờ và quyền", () => {
    expect(showEmailCol(false)).toBe(false);
    expect(menuActions(row({}), false, "x")).toEqual([]);
    expect(menuActions(row({}), true, "x")).toEqual(["move", "offboard", "deleteDenied"]);
    // cờ máy chủ quyết định, không suy từ trạng thái
    expect(menuActions(row({ status: "locked" }), true, "x")).toEqual([
      "move",
      "offboard",
      "deleteDenied",
    ]);
    expect(STATUS_META.locked.key).toBe("company.staff.status.locked");
    expect(menuActions(row({ status: "left", can_reopen: true }), true, "x")).toEqual(["reopen"]);
    expect(menuActions(row({}), true, "u1")).toEqual(["move"]);
    expect(menuActions(row({ can_reset_password: true }), true, "u1")).toEqual(["move"]);
  });
  test("menu ⋯ theo cờ × trạng thái", () => {
    const R = { can_reset_password: true };
    for (const status of ["active", "locked"] as const) {
      expect(menuActions(row({ status, ...R }), true, "x")).toEqual([
        "move",
        "reset",
        "offboard",
        "deleteDenied",
      ]);
      expect(menuActions(row({ status }), true, "x")).toEqual(["move", "offboard", "deleteDenied"]);
    }
    // không còn mục «Tắt 2FA» ở CÔNG TY (Q6 bỏ)
    expect(menuActions(row({ ...R }), true, "x") as string[]).not.toContain("disable2fa");
    // đã nghỉ: chỉ mở lại, dù cờ nào
    expect(menuActions(row({ status: "left", can_reopen: true, ...R }), true, "x")).toEqual([
      "reopen",
    ]);
    // Q11: chỉ có cờ cấp lại mật khẩu (không Nhân viên: Quản trị) ⇒ menu chỉ có «reset»; không cờ ⇒ không menu
    expect(menuActions(row({ ...R }), false, "x")).toEqual(["reset"]);
    expect(menuActions(row({ status: "locked", ...R }), false, "x")).toEqual(["reset"]);
    expect(menuActions(row({}), false, "x")).toEqual([]);
    expect(menuActions(row({ status: "left" }), false, "x")).toEqual([]);
    // Q12: «Mở lại tài khoản» theo cờ máy chủ, không theo Nhân viên: Quản trị
    expect(menuActions(row({ status: "left", can_reopen: true }), false, "x")).toEqual(["reopen"]);
    expect(menuActions(row({ status: "left" }), true, "x")).toEqual([]);
    expect(menuActions(row({ status: "locked", can_reopen: true }), true, "x")).toEqual([
      "move",
      "offboard",
      "deleteDenied",
    ]);
    expect(menuActions(row({ ...R }), false, "u1")).toEqual([]);
  });
  test("CR-201: «Xoá (tạo nhầm)» theo cờ máy chủ, không cờ ⇒ mục mờ, không Nhân viên: Quản trị / dòng của mình ⇒ không có", () => {
    expect(menuActions(row({ can_delete: true }), true, "x")).toEqual([
      "move",
      "offboard",
      "delete",
    ]);
    expect(menuActions(row({ status: "locked", can_delete: true }), true, "x")).toContain("delete");
    expect(menuActions(row({}), true, "x")).toContain("deleteDenied");
    expect(menuActions(row({ can_delete: true }), false, "x")).toEqual([]);
    expect(menuActions(row({ can_delete: true }), true, "u1")).toEqual(["move"]);
    expect(menuActions(row({ status: "left", can_delete: true }), true, "x")).toEqual([]);
    expect(staffErrorKey(err(409, "STAFF_DELETE_BLOCKED", { reason: "has_data" })).key).toBe(
      "company.staff.err.deleteBlocked",
    );
  });
  test("hộp Thêm: kiểm tra từng ô", () => {
    const ok = { name: "Trang Phạm", username: "trang.pham", email: "trang@a.vn", roleId: "r" };
    expect(checkCreate(ok)).toEqual({ ok: true });
    expect(checkCreate({ ...ok, name: " " })).toMatchObject({ field: "name" });
    expect(checkCreate({ ...ok, username: "Trang Pham" })).toMatchObject({ field: "username" });
    expect(checkCreate({ ...ok, email: "a@" })).toMatchObject({ field: "email" });
    expect(checkCreate({ ...ok, roleId: "" })).toMatchObject({ field: "roleId" });
    expect(checkCreate({ ...ok, email: " " })).toMatchObject({
      field: "email",
      key: "company.staff.create.emailRequired",
    });
    expect(checkCreate({ ...ok, username: "TRANG.pham" })).toEqual({ ok: true });
  });
  test("nhóm quyền tự điền theo gợi ý chức danh, không thì nhóm staff", () => {
    const roles = [
      { id: "m", key: "manager", is_default: true },
      { id: "s", key: "staff", is_default: true },
    ];
    expect(autoRoleId("m", roles)).toBe("m");
    expect(autoRoleId("zzz", roles)).toBe("s");
    expect(autoRoleId(null, [])).toBe("");
  });
  test("lỗi API: trùng người đang làm, trùng người đã nghỉ, lý do từ chối", () => {
    expect(staffErrorKey(err(409, "USERNAME_TAKEN"))).toEqual({
      key: "company.staff.create.duplicateActive",
      field: "username",
    });
    expect(staffErrorKey(err(409, "STAFF_LEFT_EXISTS", { user_id: "u9" }))).toEqual({
      key: "company.errors.STAFF_LEFT_EXISTS",
      leftUserId: "u9",
    });
    expect(staffErrorKey(err(400, "VALIDATION_ERROR", { reason: "staff_left" })).key).toBe(
      "company.staff.err.staff_left",
    );
    expect(staffErrorKey(new Error("x")).key).toBe("company.errors.UNKNOWN");
  });
  test("lỗi cấp lại mật khẩu → khoá chữ nghiệp vụ", () => {
    expect(staffErrorKey(err(403, "ACCOUNT_ACTION_DENIED", { reason: "protected" })).key).toBe(
      "company.staff.err.denied.protected",
    );
    expect(staffErrorKey(err(403, "ACCOUNT_ACTION_DENIED", { reason: "was_admin" })).key).toBe(
      "company.staff.err.denied.was_admin",
    );
    // reason lạ (kể cả mã cũ) ⇒ câu chung của mã lỗi
    for (const reason of ["lạ", "higher_level", "unknown_level"])
      expect(staffErrorKey(err(403, "ACCOUNT_ACTION_DENIED", { reason })).key).toBe(
        "company.errors.ACCOUNT_ACTION_DENIED",
      );
    expect(staffErrorKey(err(403, "SELF_ACTION_FORBIDDEN")).key).toBe("company.staff.err.self");
    expect(staffErrorKey(err(404, "NOT_FOUND")).key).toBe("company.staff.err.not_found");
    expect(staffErrorKey(err(403, "FORBIDDEN")).key).toBe("company.errors.FORBIDDEN");
  });
  test("mã chặn nghỉ việc → vì sao + cách xử lý, mã lạ ⇒ UNKNOWN, gom theo loại", () => {
    expect(blockerKeys("RECEIVER_NO_CONTRACTS").why).toBe(
      "company.offboard.blocker.RECEIVER_NO_CONTRACTS.why",
    );
    expect(blockerKeys("???").todo).toBe("company.offboard.blocker.UNKNOWN.todo");
    const g = groupBlockers([
      { kind: "task", ref_id: "a", reason: "ALL_VOTE_TASK" },
      { kind: "task", ref_id: "b", reason: "ALL_VOTE_TASK" },
      { kind: "contract", ref_id: "c", reason: "RECEIVER_NO_CONTRACTS" },
    ]);
    expect(g).toEqual([
      { kind: "task", reason: "ALL_VOTE_TASK", count: 2 },
      { kind: "contract", reason: "RECEIVER_NO_CONTRACTS", count: 1 },
    ]);
    expect(
      movedParts([
        { kind: "task", count: 0 },
        { kind: "contract", count: 2 },
      ]),
    ).toEqual([{ kind: "contract", count: 2 }]);
  });
  test("tên đăng nhập: chưa sửa theo gợi ý, đã sửa giữ chữ đã gõ", () => {
    expect(pickUsername(false, "", "trang.pham")).toBe("trang.pham");
    expect(pickUsername(false, "", undefined)).toBe("");
    expect(pickUsername(true, "tp1", "trang.pham")).toBe("tp1");
  });
});

describe("receiverRule (CR-196 #6)", () => {
  const base = { loaded: true, movable: 0, selfId: "me", leaverId: "x", platform: false };
  test("không có việc ⇒ không bắt chọn người nhận, người thao tác đứng tên", () => {
    expect(receiverRule(base)).toEqual({ nothing: true, fallback: "me", needPick: false });
  });
  test("có việc, chưa tải xong, người Evolu hoặc tự cho mình nghỉ ⇒ phải chọn", () => {
    expect(receiverRule({ ...base, movable: 2 }).needPick).toBe(true);
    expect(receiverRule({ ...base, loaded: false }).needPick).toBe(true);
    expect(receiverRule({ ...base, platform: true }).needPick).toBe(true);
    expect(receiverRule({ ...base, leaverId: "me" }).needPick).toBe(true);
  });
});
