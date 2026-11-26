// CR-196 A6 · BR-NQ-4, BR-NQ-7, BR-QT-4: thứ tự mức, đủ mức, còn quản trị cuối.
import { describe, expect, test } from "bun:test";
import { canEnterAreas, checkAreaAdmins, levelRank, meetsLevel } from "./company.rules";

describe("company.rules · thứ tự mức", () => {
  test("thứ tự tăng dần của 4 khu vực", () => {
    const c = ["none", "read", "write", "admin"].map((l) => levelRank("contracts", l));
    expect(c).toEqual([0, 1, 2, 3]);
    expect(["view", "admin"].map((l) => levelRank("staff", l))).toEqual([0, 1]);
    expect(["none", "admin"].map((l) => levelRank("perm", l))).toEqual([0, 1]);
    expect(["own", "assign", "all"].map((l) => levelRank("task", l))).toEqual([0, 1, 2]);
    expect(levelRank("task", "write")).toBe(-1);
  });

  test("meetsLevel · đủ mức tối thiểu", () => {
    expect(meetsLevel("contracts", "write", "read")).toBe(true);
    expect(meetsLevel("contracts", "read", "write")).toBe(false);
    expect(meetsLevel("staff", "view", "admin")).toBe(false);
    expect(meetsLevel("staff", "admin", "view")).toBe(true);
    expect(meetsLevel("perm", "none", "admin")).toBe(false);
    expect(meetsLevel("task", "assign", "assign")).toBe(true);
    expect(meetsLevel("task", "own", "assign")).toBe(false);
  });

  test("meetsLevel · thiếu mức hoặc mức lạ ⇒ không đạt", () => {
    expect(meetsLevel("perm", null, "none")).toBe(false);
    expect(meetsLevel("perm", undefined, "admin")).toBe(false);
    expect(meetsLevel("perm", "weird", "none")).toBe(false);
    expect(meetsLevel("perm", "admin", "weird")).toBe(false);
  });

  test("checkAreaAdmins · còn đủ ⇒ null, thiếu perm trước staff", () => {
    expect(checkAreaAdmins({ perm: 1, staff: 1 })).toBeNull();
    expect(checkAreaAdmins({ perm: 0, staff: 1 })).toBe("LAST_PERM_ADMIN");
    expect(checkAreaAdmins({ perm: 2, staff: 0 })).toBe("LAST_STAFF_ADMIN");
    expect(checkAreaAdmins({ perm: 0, staff: 0 })).toBe("LAST_PERM_ADMIN");
  });

  test("canEnterAreas · chỉ người nội bộ đang làm", () => {
    expect(canEnterAreas({ active: true, kind: "internal" })).toBe(true);
    expect(canEnterAreas({ active: false, kind: "internal" })).toBe(false);
    expect(canEnterAreas({ active: true, kind: "external" })).toBe(false);
  });
});
