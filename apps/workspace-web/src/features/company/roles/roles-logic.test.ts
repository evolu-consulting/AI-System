import { describe, expect, test } from "bun:test";
import { ApiError } from "@ai/web-kit/http";
import {
  canDeleteRole,
  checkRoleName,
  levelDisabled,
  levelHelpKey,
  needsAdminConfirm,
  roleErrorKey,
  usageOf,
} from "./roles-logic";

const err = (status: number, code: string, details?: unknown) =>
  new ApiError(status, code as never, "x", { details });

describe("levelHelpKey / levelDisabled", () => {
  test("câu mô tả theo khu vực và mức", () => {
    expect(levelHelpKey("task", "all")).toBe("company.levels.help.task.all");
  });
  test("Hợp đồng cao hơn trần bị khoá, khu vực khác không", () => {
    expect(levelDisabled("contracts", "admin", "write")).toBe(true);
    expect(levelDisabled("contracts", "write", "write")).toBe(false);
    expect(levelDisabled("contracts", "read", "none")).toBe(true);
    expect(levelDisabled("contracts", "none", "none")).toBe(false);
    expect(levelDisabled("perm", "admin", "none")).toBe(false);
  });
});

describe("roleErrorKey", () => {
  test("đổi mã lỗi sang khoá chữ", () => {
    for (const c of [
      "LAST_PERM_ADMIN",
      "LAST_STAFF_ADMIN",
      "DEFAULT_ROLE_PROTECTED",
      "ABOVE_CEILING",
    ])
      expect(roleErrorKey(err(422, c)).key).toBe(`company.errors.${c}`);
    expect(roleErrorKey(err(409, "ROLE_IN_USE", { member_count: 4 })).values).toMatchObject({
      member_count: 4,
    });
    expect(roleErrorKey(err(409, "VERSION_CONFLICT")).key).toBe("company.errors.VERSION_CONFLICT");
    expect(roleErrorKey(new Error("x")).key).toBe("company.errors.UNKNOWN");
  });
  test("CR-197: thiếu email ⇒ nói thiếu email, chưa vào được nhóm này", () => {
    expect(roleErrorKey(err(422, "EMAIL_REQUIRED")).key).toBe("company.errors.EMAIL_REQUIRED");
  });
});

describe("usageOf / canDeleteRole / checkRoleName", () => {
  test("đang dùng và đã nghỉ", () => {
    expect(usageOf(5, 3)).toEqual({ active: 3, left: 2 });
    expect(usageOf(3, 3)).toEqual({ active: 3, left: 0 });
  });
  test("chỉ xoá nhóm công ty tạo và không còn ai (kể cả đã nghỉ)", () => {
    expect(canDeleteRole({ is_default: false, member_count: 0 })).toBe(true);
    expect(canDeleteRole({ is_default: false, member_count: 1 })).toBe(false);
    expect(canDeleteRole({ is_default: true, member_count: 0 })).toBe(false);
  });
  test("tên rỗng hoặc quá dài bị chặn", () => {
    expect(checkRoleName(" ").ok).toBe(false);
    expect(checkRoleName("x".repeat(65))).toMatchObject({ ok: false, max: 64 });
    expect(checkRoleName(" Kế toán ")).toEqual({ ok: true, name: "Kế toán" });
  });
});

describe("needsAdminConfirm (CR-197 mục 2, R7)", () => {
  const roles = [
    { id: "a", levels: { perm: "admin" } },
    { id: "b", levels: { perm: "none" } },
    { id: "c", levels: { perm: "none" } },
  ];
  test("chỉ hỏi khi nhóm mới là quản trị và nhóm cũ chưa phải", () => {
    expect(needsAdminConfirm(roles, "b", "a")).toBe(true);
    expect(needsAdminConfirm(roles, null, "a")).toBe(true);
    expect(needsAdminConfirm(roles, "a", "a")).toBe(false);
    expect(needsAdminConfirm(roles, "a", "b")).toBe(false);
    expect(needsAdminConfirm(roles, "b", "c")).toBe(false);
  });
});

describe("EMAIL_REQUIRED có số người (CR-197)", () => {
  test("RoleDialog: có count ⇒ khoá «còn N người chưa có email», một người (không count) ⇒ câu về một người", () => {
    const r = roleErrorKey(err(422, "EMAIL_REQUIRED", { count: 3 }));
    expect(r.key).toBe("company.errors.EMAIL_REQUIRED_COUNT");
    expect(r.values).toMatchObject({ count: 3 });
    expect(roleErrorKey(err(422, "EMAIL_REQUIRED")).key).toBe("company.errors.EMAIL_REQUIRED");
  });
});
