// CR-197 mục 1, 2, 7 · unit thuần: báo mọi ô sai cùng lúc, lỗi máy chủ → ô/khối alert, mục «Cấp lại mật khẩu» mờ kèm lý do, nhóm quản trị.
import { describe, expect, test } from "bun:test";
import type { StaffRow } from "@ai/contracts/company";
import { ApiError } from "@ai/web-kit/http";
import {
  checkCreateAll,
  isAdminRole,
  menuActions,
  staffErrorKey,
  staffFormErrors,
} from "./staff.lib";

const err = (status: number, code: string, details?: unknown) =>
  new ApiError(status, code as never, "x", { details });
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

describe("checkCreateAll", () => {
  test("nhiều ô sai cùng lúc ⇒ đủ mọi ô, theo thứ tự trên form", () => {
    const r = checkCreateAll({ name: " ", username: "A B", email: "", roleId: "" });
    expect(r.map((x) => x.field)).toEqual(["name", "username", "email", "roleId"]);
    expect(r[2]?.key).toBe("company.staff.create.emailRequired");
  });
  test("hợp lệ ⇒ rỗng; email sai định dạng ≠ email trống", () => {
    const ok = { name: "A", username: "an", email: "a@b.vn", roleId: "r" };
    expect(checkCreateAll(ok)).toEqual([]);
    expect(checkCreateAll({ ...ok, email: "a@" })[0]?.key).toBe(
      "company.staff.create.emailInvalid",
    );
  });
});

describe("staffFormErrors", () => {
  test("VALIDATION_ERROR.issues có tên ô ⇒ dưới ô (display_name→name, role_id→roleId)", () => {
    const e = err(400, "VALIDATION_ERROR", {
      issues: [
        { path: ["email"], code: "invalid_type" },
        { path: ["display_name"], code: "too_small" },
        { path: ["role_id"], code: "invalid_format" },
      ],
    });
    const r = staffFormErrors(e);
    expect(r.alert).toBeUndefined();
    expect(r.fields).toEqual({
      email: "company.staff.create.emailRequired",
      name: "company.staff.create.nameRequired",
      roleId: "company.staff.create.roleRequired",
    });
  });
  test("issues có ô không rõ ⇒ khối alert", () => {
    const e = err(400, "VALIDATION_ERROR", { issues: [{ path: ["zzz"], code: "x" }] });
    expect(staffFormErrors(e)).toEqual({ fields: {}, alert: "company.errors.UNKNOWN" });
  });
  test("VALIDATION_ERROR.reason: manager_cycle→manager, member_is_head→dept", () => {
    expect(
      staffFormErrors(err(400, "VALIDATION_ERROR", { reason: "manager_cycle" })).fields,
    ).toEqual({
      manager: "company.staff.err.manager_cycle",
    });
    expect(
      staffFormErrors(err(400, "VALIDATION_ERROR", { reason: "member_is_head" })).fields,
    ).toEqual({
      dept: "company.staff.err.member_is_head",
    });
  });
  test("EMAIL_REQUIRED, EMAIL_TAKEN, USERNAME_TAKEN ⇒ dưới ô", () => {
    expect(staffFormErrors(err(422, "EMAIL_REQUIRED")).fields).toEqual({
      email: "company.staff.create.emailRequired",
    });
    expect(staffFormErrors(err(409, "EMAIL_TAKEN")).fields).toEqual({
      email: "company.staff.create.duplicateActive",
    });
    expect(staffFormErrors(err(409, "USERNAME_TAKEN")).fields).toEqual({
      username: "company.staff.create.duplicateActive",
    });
  });
  test("INVALID_REFERENCE role_id ⇒ ô nhóm quyền, NOT_FOUND ⇒ alert riêng, lỗi lạ ⇒ alert", () => {
    expect(staffFormErrors(err(422, "INVALID_REFERENCE", { field: "role_id" })).fields).toEqual({
      roleId: "company.staff.create.roleInvalid",
    });
    expect(staffFormErrors(err(404, "NOT_FOUND")).alert).toBe("company.staff.create.notFound");
    expect(staffFormErrors(new Error("x")).alert).toBe("company.errors.UNKNOWN");
    expect(staffFormErrors(err(500, "INTERNAL")).alert).toBe("company.errors.UNKNOWN");
  });
  test("STAFF_LEFT_EXISTS ⇒ hỏi mở lại, không alert", () => {
    expect(staffFormErrors(err(409, "STAFF_LEFT_EXISTS", { user_id: "u9" }))).toMatchObject({
      leftUserId: "u9",
      fields: {},
    });
  });
});

describe("menuActions · mục «Cấp lại mật khẩu» mờ (mục 1)", () => {
  test("có Phân quyền: Quản trị, dòng khác, chưa nghỉ, máy chủ không cho ⇒ resetDenied", () => {
    expect(menuActions(row({}), true, "x", true)).toEqual([
      "move",
      "resetDenied",
      "offboard",
      "deleteDenied",
    ]);
    expect(menuActions(row({}), false, "x", true)).toEqual(["resetDenied"]);
  });
  test("không có Phân quyền, dòng của mình, người đã nghỉ, hoặc máy chủ cho ⇒ như cũ", () => {
    expect(menuActions(row({}), true, "x", false)).toEqual(["move", "offboard", "deleteDenied"]);
    expect(menuActions(row({}), true, "u1", true)).toEqual(["move"]);
    expect(menuActions(row({}), false, "u1", true)).toEqual([]);
    expect(menuActions(row({ status: "left" }), true, "x", true)).toEqual([]);
    expect(menuActions(row({ can_reset_password: true }), true, "x", true)).toEqual([
      "move",
      "reset",
      "offboard",
      "deleteDenied",
    ]);
  });
});

describe("isAdminRole", () => {
  test("nhóm có Phân quyền: Quản trị", () => {
    expect(isAdminRole({ levels: { perm: "admin" } })).toBe(true);
    expect(isAdminRole({ levels: { perm: "none" } })).toBe(false);
    expect(isAdminRole(undefined)).toBe(false);
  });
});

describe("manager_not_head (CR-197)", () => {
  test("form Thêm ⇒ ô Cấp quản lý, hộp Chuyển phòng ⇒ câu lỗi rõ", () => {
    const e = err(400, "VALIDATION_ERROR", { reason: "manager_not_head" });
    expect(staffFormErrors(e).fields).toEqual({ manager: "company.staff.err.manager_not_head" });
    expect(staffErrorKey(e).key).toBe("company.staff.err.manager_not_head");
  });
});
