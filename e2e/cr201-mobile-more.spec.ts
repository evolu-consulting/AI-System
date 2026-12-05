// CR-201 · điện thoại 390 px: ô «Thêm» ở thanh dưới mở đủ mục thanh trái (Đối tác, Nhân viên…), bấm vào được; menu tài khoản không còn lối Công ty.
import { expect, test } from "@playwright/test";
import { loginAdmin, resetFixture } from "./support/helpers";

test.describe.configure({ mode: "serial" });
test.beforeAll(() => {
  resetFixture();
});
test.use({ viewport: { width: 390, height: 844 } });

test("CR-201 · khung Thêm liệt kê Đối tác và Nhân viên, bấm Nhân viên thì vào trang và khung đóng", async ({
  page,
}) => {
  await loginAdmin(page);
  const nav = page.getByRole("navigation", { name: "Điều hướng" });
  await expect(nav.getByTestId("bottom-more")).toBeVisible();
  await nav.getByTestId("bottom-more").click();
  const sheet = page.getByTestId("bottom-more-sheet");
  await expect(sheet.getByText("Đối tác")).toBeVisible();
  await expect(sheet.getByTestId("nav-company-staff")).toBeVisible();
  await sheet.getByTestId("nav-company-staff").click();
  await expect(page).toHaveURL(/\/company\/staff/);
  await expect(page.getByTestId("bottom-more-sheet")).toHaveCount(0);
});

test("CR-201 · menu tài khoản không còn mục Công ty (một chỗ vào)", async ({ page }) => {
  await loginAdmin(page);
  await page.getByRole("button", { name: "Tài khoản của bạn" }).click();
  await expect(page.getByTestId("acct-company-staff")).toHaveCount(0);
});
