// CR-201 · điện thoại 390px: ô «Thêm» ở thanh dưới mở đủ mục thanh trái (Đối tác, Nhân viên…), bấm vào được; menu tài khoản không còn lối Công ty.
// Công ty `slice`. VIẾT, CHƯA CHẠY (điều phối chạy cuối đợt).
import { expect, test } from "@playwright/test";
import { CO, loginAs, newPage, WHO } from "./_cr196-kit";

test.describe.configure({ mode: "serial" });

test("khung Thêm liệt kê Đối tác và Nhân viên, bấm Nhân viên thì vào trang và khung đóng", async ({
  browser,
}) => {
  const page = await newPage(browser, 390);
  await loginAs(page, CO.slice, WHO.an);
  const bar = page.getByRole("navigation", { name: "Điều hướng", exact: true });
  await bar.getByTestId("bottom-more").click();
  const sheet = page.getByTestId("bottom-more-sheet");
  await expect(sheet.getByText("Đối tác")).toBeVisible();
  await sheet.getByTestId("nav-company-staff").click();
  await expect(page).toHaveURL(/\/company\/staff/);
  await expect(page.getByTestId("bottom-more-sheet")).toHaveCount(0);
  await page.context().close();
});

test("menu tài khoản không còn mục Công ty (một chỗ vào)", async ({ browser }) => {
  const page = await newPage(browser, 390);
  await loginAs(page, CO.slice, WHO.an);
  await page.getByRole("button", { name: "Tài khoản" }).first().click();
  await expect(page.getByRole("menuitem", { name: "Đăng xuất" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Nhân viên & sơ đồ" })).toHaveCount(0);
  await page.context().close();
});

test("nhân viên thường (không có quyền Công ty): khung Thêm cùng danh sách với thanh trái, vào trang Nhân viên không có nút thêm người", async ({
  browser,
}) => {
  const page = await newPage(browser, 390);
  await loginAs(page, CO.slice, WHO.quan);
  await page.getByTestId("bottom-more").click();
  const sheet = page.getByTestId("bottom-more-sheet");
  await expect(sheet.getByText("Đối tác")).toBeVisible();
  await expect(page.getByRole("button", { name: "Thêm nhân viên" })).toHaveCount(0);
  await page.context().close();
});
