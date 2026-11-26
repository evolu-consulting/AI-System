import { describe, expect, test } from "bun:test";
import { ApiError } from "@ai/web-kit/http";
import {
  checkTitleName,
  extraOptions,
  isConflict,
  titleErrorKey,
  toggleExtra,
} from "./titles-logic";

describe("checkTitleName", () => {
  test("tên rỗng và tên quá dài bị chặn, tên hợp lệ được cắt khoảng trắng", () => {
    expect(checkTitleName("  ")).toEqual({ ok: false, key: "company.titles.form.nameRequired" });
    expect(checkTitleName("x".repeat(81))).toMatchObject({ ok: false, max: 80 });
    expect(checkTitleName("  Kế toán ")).toEqual({ ok: true, name: "Kế toán" });
  });
});

describe("toggleExtra", () => {
  test("bật, tắt và chặn quá 5 chức danh kiêm nhiệm", () => {
    expect(toggleExtra(["a"], "b")).toEqual(["a", "b"]);
    expect(toggleExtra(["a", "b"], "a")).toEqual(["b"]);
    const five = ["1", "2", "3", "4", "5"];
    expect(toggleExtra(five, "6")).toEqual(five);
  });
  test("extraOptions bỏ chức danh chính", () => {
    expect(extraOptions([{ id: "a" }, { id: "b" }], "a")).toEqual([{ id: "b" }]);
  });
});

describe("titleErrorKey", () => {
  const err = (status: number, code: string, details?: unknown) =>
    new ApiError(status, code as never, "x", { details });
  test("đổi mã lỗi sang khoá chữ", () => {
    expect(titleErrorKey(err(409, "NAME_TAKEN")).key).toBe("company.errors.NAME_TAKEN");
    expect(titleErrorKey(err(409, "TITLE_IN_USE", { holder_count: 3 })).values).toEqual({
      holder_count: 3,
    });
    expect(titleErrorKey(err(409, "VERSION_CONFLICT")).key).toBe("company.errors.VERSION_CONFLICT");
    expect(titleErrorKey(err(403, "FORBIDDEN")).key).toBe("company.errors.FORBIDDEN");
    expect(titleErrorKey(new Error("x")).key).toBe("company.errors.UNKNOWN");
  });
  test("isConflict chỉ đúng với xung đột phiên bản", () => {
    expect(isConflict(err(409, "VERSION_CONFLICT"))).toBe(true);
    expect(isConflict(err(409, "NAME_TAKEN"))).toBe(false);
  });
});
