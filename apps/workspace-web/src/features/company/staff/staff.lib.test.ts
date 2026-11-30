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
  can_disable_2fa: false,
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
  test("quyền: cột email và menu ⋯ chỉ cho quản trị", () => {
    expect(showEmailCol(false)).toBe(false);
    expect(menuActions(row({}), false, "x")).toEqual([]);
    expect(menuActions(row({}), true, "x")).toEqual(["move", "offboard"]);
    // cờ máy chủ quyết định, không suy từ trạng thái
    expect(menuActions(row({ status: "locked" }), true, "x")).toEqual(["move", "offboard"]);
    expect(STATUS_META.locked.key).toBe("company.staff.status.locked");
    expect(menuActions(row({ status: "left" }), true, "x")).toEqual(["reopen"]);
    expect(menuActions(row({}), true, "u1")).toEqual(["move"]);
    expect(
      menuActions(row({ can_reset_password: true, can_disable_2fa: true }), true, "u1"),
    ).toEqual(["move"]);
  });
  test("menu ⋯ theo cờ × trạng thái", () => {
    const R = { can_reset_password: true };
    const T = { can_disable_2fa: true };
    for (const status of ["active", "locked"] as const) {
      expect(menuActions(row({ status, ...R }), true, "x")).toEqual(["move", "reset", "offboard"]);
      expect(menuActions(row({ status, ...T }), true, "x")).toEqual([
        "move",
        "disable2fa",
        "offboard",
      ]);
      expect(menuActions(row({ status, ...R, ...T }), true, "x")).toEqual([
        "move",
        "reset",
        "disable2fa",
        "offboard",
      ]);
    }
    // đã nghỉ: chỉ mở lại, dù cờ nào
    expect(menuActions(row({ status: "left", ...R, ...T }), true, "x")).toEqual(["reopen"]);
    // không phải quản trị: không menu
    expect(menuActions(row({ ...R, ...T }), false, "x")).toEqual([]);
  });
  test("hộp Thêm: kiểm tra từng ô", () => {
    const ok = { name: "Trang Phạm", username: "trang.pham", email: "", roleId: "r" };
    expect(checkCreate(ok)).toEqual({ ok: true });
    expect(checkCreate({ ...ok, name: " " })).toMatchObject({ field: "name" });
    expect(checkCreate({ ...ok, username: "Trang Pham" })).toMatchObject({ field: "username" });
    expect(checkCreate({ ...ok, email: "a@" })).toMatchObject({ field: "email" });
    expect(checkCreate({ ...ok, roleId: "" })).toMatchObject({ field: "roleId" });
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
  test("lỗi cấp lại mật khẩu / tắt 2FA → khoá chữ nghiệp vụ", () => {
    for (const reason of ["protected", "higher_level", "unknown_level"])
      expect(staffErrorKey(err(403, "ACCOUNT_ACTION_DENIED", { reason })).key).toBe(
        `company.staff.err.denied.${reason}`,
      );
    expect(staffErrorKey(err(403, "ACCOUNT_ACTION_DENIED", { reason: "lạ" })).key).toBe(
      "company.staff.err.denied.unknown_level",
    );
    expect(staffErrorKey(err(409, "TOTP_NOT_ENABLED")).key).toBe(
      "company.staff.err.totp_not_enabled",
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
