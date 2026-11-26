import { describe, expect, test } from "bun:test";
import { baseUsername, canSeeEmail, pickUsername, resolveCreateRole } from "./staff.rules";

describe("staff.rules", () => {
  test("baseUsername: tên + họ không dấu", () => {
    expect(baseUsername("Phạm Thu Trang")).toBe("trang.pham");
    expect(baseUsername("Đặng  Văn Ân")).toBe("an.dang");
    expect(baseUsername("Minh")).toBe("minh");
    expect(baseUsername("!!")).toBe("user");
  });
  test("pickUsername: trùng thì thêm số", () => {
    expect(pickUsername("trang.pham", new Set())).toBe("trang.pham");
    expect(pickUsername("trang.pham", new Set(["trang.pham"]))).toBe("trang.pham2");
    expect(pickUsername("a", new Set())).toBe("a2");
    expect(pickUsername("a.b", new Set(["a.b", "a.b2"]))).toBe("a.b3");
  });
  test("canSeeEmail / resolveCreateRole", () => {
    expect(canSeeEmail({ platform: false, staff: "view" })).toBe(false);
    expect(canSeeEmail({ platform: false, staff: "admin" })).toBe(true);
    expect(canSeeEmail({ platform: true, staff: undefined })).toBe(true);
    const a = { requested: "r", titleSuggested: "t", defaultId: "d" };
    expect(resolveCreateRole({ ...a, canChoose: true })).toBe("r");
    expect(resolveCreateRole({ ...a, canChoose: false })).toBe("t");
    expect(resolveCreateRole({ ...a, canChoose: false, titleSuggested: null })).toBe("d");
  });
});
