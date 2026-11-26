// CR-196 A17 · HÀNH TRÌNH hộp «Cho nghỉ việc». Người làm: quản trị `binh`; người nghỉ `an` (khác người tạo — N2). VIẾT, CHƯA CHẠY.
// Giả định fixture: `an` có cấp quản lý đang làm; ca bị chặn dựng bằng API (người nhận không có quyền Hợp đồng) — ghi chú nếu A18 đổi fixture.
import { expect, type Page, test } from "@playwright/test";
import { loginAs, resetFixture, toast } from "./support/helpers";

test.describe.configure({ mode: "serial" });
test.beforeAll(() => {
  resetFixture();
});

async function openOffboard(page: Page, username: string) {
  await loginAs(page, "acme", "binh");
  await page.goto("/company/staff?tab=members");
  await page.getByTestId(`staff-menu-${username}`).click();
  await page.getByRole("menuitem", { name: "Cho nghỉ việc…" }).click();
  return page.getByRole("dialog", { name: "Cho nghỉ việc" });
}

test("xem trước số việc: hiện danh sách việc sẽ chuyển và ô Người nhận lại", async ({ page }) => {
  const dlg = await openOffboard(page, "an");
  await expect(dlg.getByTestId("offboard-preview")).toBeVisible();
  await expect(dlg.getByText("Người nhận lại")).toBeVisible();
  await expect(dlg.getByRole("button", { name: "Khoá đăng nhập & chuyển việc" })).toBeVisible();
});

test("bị chặn: hiện danh sách chặn kèm cách xử lý, không đóng hộp", async ({ page }) => {
  const dlg = await openOffboard(page, "an");
  await dlg.getByRole("button", { name: "Khoá đăng nhập & chuyển việc" }).click();
  // Người nhận mặc định không nhận được hợp đồng (fixture) ⇒ OFFBOARD_BLOCKED.
  await expect(dlg.getByTestId("offboard-blocked")).toContainText("Chưa cho nghỉ được");
  await expect(dlg.getByTestId("offboard-blocked")).toContainText("Cách xử lý:");
});

test("cho nghỉ thành công: toast số việc đã chuyển, người đó sang chip Đã nghỉ", async ({
  page,
}) => {
  const dlg = await openOffboard(page, "an");
  await dlg.getByRole("button", { name: "Khoá đăng nhập & chuyển việc" }).click();
  await expect(toast(page, /đã nghỉ việc\. Đã chuyển cho/)).toBeVisible();
  await page.getByRole("button", { name: /^Đã nghỉ/ }).click();
  await expect(page.getByTestId("staff-row-an")).toBeVisible();
});

test("không có Cho nghỉ việc ở dòng của mình", async ({ page }) => {
  await loginAs(page, "acme", "binh");
  await page.goto("/company/staff?tab=members");
  await page.getByTestId("staff-menu-binh").click();
  await expect(page.getByRole("menuitem", { name: "Cho nghỉ việc…" })).toHaveCount(0);
});
