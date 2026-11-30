// CR-196 · #1: menu tài khoản không còn mục «Thành viên & điểm đối tác» (trùng «Nhân viên & sơ đồ»).
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

test("UserMenu không còn liên kết /contracts/settings", () => {
  const src = readFileSync(join(import.meta.dir, "UserMenu.tsx"), "utf8");
  expect(src).not.toContain("/contracts/settings");
  expect(src).not.toContain("contracts.settings.more");
});
