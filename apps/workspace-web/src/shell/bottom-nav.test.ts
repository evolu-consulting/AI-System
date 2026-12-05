// CR-125 · cr125-fix-bottomnav · thanh dưới 375 px: Bảng tin + Hợp đồng luôn có mặt, «Tạo yêu cầu» không chiếm cột.
import { describe, expect, test } from "bun:test";
import { bottomSlots, pickBottomItems } from "./bottom-nav";
import { MODULES } from "./modules";
import { buildShellNav } from "./nav";

const member = (p: string) => p === "contracts" || p === "community";
const all = buildShellNav(MODULES, member).flatMap((g) => g.items);

describe("pickBottomItems", () => {
  test("có gói Sổ Hợp Tác: 3 mục (+ Chờ tôi + Thêm) gồm Hợp đồng + Bảng tin, không có Tạo yêu cầu", () => {
    const to = pickBottomItems(
      all.filter((n) => !n.to.endsWith("/products")),
      bottomSlots(true),
    ).map((n) => n.to);
    expect(to).toHaveLength(3);
    expect(to).toContain("/community");
    expect(to).toContain("/contracts/list");
    expect(to).not.toContain("/contracts/requests");
  });

  test("mục `more` và `bottom:false` bị loại; primary đứng trước", () => {
    const icon = all[0]?.icon;
    if (!icon) throw new Error("thiếu icon");
    const mk = (to: string, x: object = {}) => ({ to, labelKey: to, icon, ...x });
    const to = pickBottomItems(
      [
        mk("/a"),
        mk("/b", { mobile: "more" }),
        mk("/c", { bottom: false }),
        mk("/d", { mobile: "primary" }),
      ],
      5,
    ).map((n) => n.to);
    expect(to).toEqual(["/d", "/a"]);
  });
});

describe("CR-201 · thanh dưới + «Thêm»", () => {
  const cases: [string, (p: string) => boolean, boolean, boolean][] = [
    ["chỉ Sổ Hợp Tác", (p) => p === "contracts", false, true],
    ["Sổ Hợp Tác + Bảng tin", member, false, true],
    ["người ngoài (chỉ Bảng tin)", (p) => p === "community", true, false],
  ];
  for (const [name, can, external, contracts] of cases) {
    test(`${name}: khung Thêm đủ mục buildShellNav và tổng ô ≤ 5`, () => {
      const groups = buildShellNav(MODULES, can, () => true, external);
      const flat = groups.flatMap((g) => g.items);
      const bar = pickBottomItems(
        contracts ? flat.filter((n) => !n.to.endsWith("/products")) : flat,
        bottomSlots(contracts),
      );
      expect(bar.length + (contracts ? 1 : 0) + 1).toBeLessThanOrEqual(5);
      // mọi mục thanh dưới đều có trong khung «Thêm» (khung liệt kê ĐỦ nhóm của thanh trái)
      for (const n of bar) expect(flat).toContain(n);
      if (!external) expect(flat.map((n) => n.to)).toContain("/company/staff");
      else expect(flat.map((n) => n.to)).not.toContain("/company/staff");
    });
  }
  test("công ty có Sổ Hợp Tác + Bảng tin: Đối tác và Nhân viên chỉ còn ở khung Thêm", () => {
    const flat = buildShellNav(MODULES, member, () => true).flatMap((g) => g.items);
    const bar = pickBottomItems(
      flat.filter((n) => !n.to.endsWith("/products")),
      bottomSlots(true),
    ).map((n) => n.to);
    expect(bar).not.toContain("/company/staff");
    expect(flat.map((n) => n.to)).toContain("/company/staff");
    expect(flat.map((n) => n.to)).toContain("/company/roles");
  });
});
