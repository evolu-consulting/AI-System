// CR-196 A13 · helper mức quyền: canStaffAdmin / canPermAdmin / taskLevel, vắng khối `company` ⇒ fail-closed.
import { describe, expect, test } from "bun:test";
import type { CompanyMe } from "@ai/contracts/company";
import { companyLevelsOf, showViewOnly } from "./company-levels";

const me = (levels: CompanyMe["levels"]): CompanyMe => ({
  role_id: "00000000-0000-4000-8000-000000000001",
  role_name: "Quản lý",
  levels,
});

describe("companyLevelsOf", () => {
  test("quản trị Nhân viên và Phân quyền ⇒ cả hai cờ bật, taskLevel theo nhóm", () => {
    const r = companyLevelsOf(
      me({ contracts: "admin", staff: "admin", perm: "admin", task: "all" }),
    );
    expect(r.canStaffAdmin).toBe(true);
    expect(r.canPermAdmin).toBe(true);
    expect(r.taskLevel).toBe("all");
    expect(r.roleName).toBe("Quản lý");
  });

  test("chỉ xem Nhân viên, Phân quyền Không ⇒ không có cờ quản trị", () => {
    const r = companyLevelsOf(
      me({ contracts: "read", staff: "view", perm: "none", task: "assign" }),
    );
    expect(r.canStaffAdmin).toBe(false);
    expect(r.canPermAdmin).toBe(false);
    expect(r.taskLevel).toBe("assign");
  });

  test("vắng khối company ⇒ mức thấp nhất, không quyền quản trị", () => {
    for (const v of [undefined, null]) {
      const r = companyLevelsOf(v);
      expect(r.canStaffAdmin).toBe(false);
      expect(r.canPermAdmin).toBe(false);
      expect(r.taskLevel).toBe("own");
      expect(r.roleName).toBeNull();
    }
  });
});

describe("showViewOnly (soát UI lượt 2 · N1)", () => {
  test("đang đọc quyền ⇒ chưa kết luận «Chỉ xem»; đọc xong mới hiện cho người không có quyền", () => {
    expect(showViewOnly(false, true)).toBe(false);
    expect(showViewOnly(false, false)).toBe(true);
    expect(showViewOnly(true, false)).toBe(false);
  });

  test("Nhân viên, Chức danh, Nhóm quyền đều hiện «Chỉ xem» qua showViewOnly", async () => {
    for (const f of ["staff/StaffTab", "titles/TitlesTab", "roles/RolesPage"]) {
      const src = await Bun.file(`${import.meta.dir}/../${f}.tsx`).text();
      expect(src).toMatch(/showViewOnly\([^)]*loading\)/);
    }
  });

  test("tab Nhân viên: người có Phân quyền: Quản trị (dùng được «Cấp lại mật khẩu») không bị ghi «Chỉ xem»", async () => {
    const src = await Bun.file(`${import.meta.dir}/../staff/StaffTab.tsx`).text();
    expect(src).toMatch(/showViewOnly\(lv\.canStaffAdmin \|\| lv\.canPermAdmin, lv\.loading\)/);
  });
});
