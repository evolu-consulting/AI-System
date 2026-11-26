// CR-196 A7 · luật thuần nhóm quyền.
import { describe, expect, test } from "bun:test";
import {
  aboveCeiling,
  ceilingLevel,
  changedAreas,
  planContractsLink,
  sameName,
} from "./roles.rules";

describe("CR-196 A7 · roles.rules", () => {
  test("trần: app tắt ⇒ none; none không vượt; admin vượt write", () => {
    expect(ceilingLevel(null)).toBe("none");
    expect(aboveCeiling("none", "none")).toBe(false);
    expect(aboveCeiling("read", "none")).toBe(true);
    expect(aboveCeiling("admin", "write")).toBe(true);
    expect(aboveCeiling("write", "write")).toBe(false);
  });

  test("nối Hợp đồng: vai tuỳ biến 1:1 ⇒ đổi mức vai; mặc định/dùng chung/Không ⇒ bucket", () => {
    const custom = { id: "c", isDefault: false, refs: 1 };
    expect(planContractsLink("admin", custom)).toEqual({
      kind: "custom",
      roleId: "c",
      level: "admin",
    });
    expect(planContractsLink("none", custom)).toEqual({ kind: "keep" });
    expect(planContractsLink("none", null)).toEqual({ kind: "bucket", key: null });
    expect(planContractsLink("read", { ...custom, refs: 2 })).toEqual({
      kind: "bucket",
      key: "viewer",
    });
    expect(planContractsLink("write", { id: "d", isDefault: true, refs: 3 })).toEqual({
      kind: "bucket",
      key: "editor",
    });
    expect(planContractsLink("admin", null)).toEqual({ kind: "bucket", key: "owner" });
  });

  test("sameName không phụ thuộc thứ tự khoá; changedAreas liệt kê khu vực đổi", () => {
    expect(sameName({ vi: "A", en: "B" }, { en: "B", vi: "A" })).toBe(true);
    expect(sameName({ vi: "A" }, { vi: "A", en: "B" })).toBe(false);
    const a = { contracts: "read", staff: "view", perm: "none", task: "own" } as const;
    expect(changedAreas(a, { ...a, perm: "admin" })).toEqual(["perm"]);
  });
});
