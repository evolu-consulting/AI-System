import { describe, expect, test } from "bun:test";
import { ApiError } from "@ai/web-kit/http";
import {
  canDeleteRole,
  checkRoleName,
  countActiveByRole,
  levelDisabled,
  levelHelpKey,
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
});

describe("usageOf / countActiveByRole / canDeleteRole / checkRoleName", () => {
  test("đang dùng và đã nghỉ", () => {
    expect(usageOf(5, 3)).toEqual({ active: 3, left: 2 });
    expect(usageOf(5, null)).toEqual({ active: 5, left: 0 });
  });
  test("đếm bỏ người đã nghỉ", () => {
    const m = countActiveByRole([
      { status: "active", role: { id: "a" } },
      { status: "left", role: { id: "a" } },
      { status: "locked", role: { id: "a" } },
      { status: "active", role: null },
    ]);
    expect(m.get("a")).toBe(2);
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
