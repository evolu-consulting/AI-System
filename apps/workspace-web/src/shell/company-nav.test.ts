// CR-196 A13 · manifest CÔNG TY: nhóm đứng đầu thanh bên, hai mục, ẩn với người ngoài.
import { describe, expect, test } from "bun:test";
import { companyManifest } from "~/modules/company/manifest";
import { MODULES } from "~/shell/modules";
import { buildShellNav } from "~/shell/nav";

const member = (p: string) => p === "contracts" || p === "community";

describe("companyManifest", () => {
  test("nhóm CÔNG TY đứng đầu thanh bên, trước Sổ Hợp Tác và Community", () => {
    const groups = buildShellNav(MODULES, member);
    expect(groups.map((g) => g.key)).toEqual(["company", "contracts", "community"]);
    expect(groups[0]?.labelKey).toBe("company.nav.group");
  });

  test("hai mục: Nhân viên & sơ đồ, Nhóm quyền — đều dưới /company", () => {
    expect(companyManifest.nav.map((n) => [n.to, n.labelKey])).toEqual([
      ["/company/staff", "company.nav.staff"],
      ["/company/roles", "company.nav.roles"],
    ]);
    expect(companyManifest.home).toBe("/company/staff");
    for (const n of companyManifest.nav)
      expect(n.to.startsWith(`${companyManifest.basePath}/`)).toBe(true);
  });

  test("ẩn với người dùng ngoài (đối tác), hiện với nhân viên kể cả khi không có gói nào", () => {
    const ext = buildShellNav(
      MODULES,
      (p) => p === "community",
      () => false,
      true,
    );
    expect(ext.map((g) => g.key)).toEqual(["community"]);
    const noPack = buildShellNav(MODULES, () => false);
    expect(noPack.map((g) => g.key)).toEqual(["company"]);
  });

  test("Sổ Hợp Tác không còn mục Sơ đồ tổ chức (một nơi duy nhất)", () => {
    const all = buildShellNav(MODULES, member).flatMap((g) => g.items.map((n) => n.to));
    expect(all.includes("/contracts/org")).toBe(false);
  });
});
