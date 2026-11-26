// CR-196 A14b · HÀNH TRÌNH hộp «Thêm nhân viên». Người làm: quản trị công ty `binh`; `an` chỉ xem (không có nút Thêm). VIẾT, CHƯA CHẠY.
import { expect, type Page, test } from "@playwright/test";
import { loginAs, resetFixture, toast } from "./support/helpers";

test.describe.configure({ mode: "serial" });
test.beforeAll(() => {
  resetFixture();
});

async function openAdd(page: Page) {
  await loginAs(page, "acme", "binh");
  await page.goto("/company/staff?tab=members");
  await page.getByRole("button", { name: "Thêm nhân viên" }).click();
  return page.getByRole("dialog", { name: "Thêm nhân viên" });
}

test("thêm nhân viên: tên đăng nhập tự gợi ý, tạo xong hiện mật khẩu tạm một lần", async ({
  page,
}) => {
  const dlg = await openAdd(page);
  await dlg.getByRole("textbox", { name: "Họ và tên" }).fill("Trang Phạm");
  await expect(dlg.getByRole("textbox", { name: "Tên đăng nhập" })).toHaveValue("trang.pham");
  await dlg.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(toast(page, "Đã tạo tài khoản Trang Phạm.")).toBeVisible();
  await expect(page.getByTestId("temp-password")).toBeVisible();
  await page.getByRole("button", { name: "Đóng" }).first().click();
  await expect(page.getByTestId("temp-password")).toHaveCount(0);
});

test("tên đăng nhập trùng người đang làm: báo ngay tại ô, không đóng hộp", async ({ page }) => {
  const dlg = await openAdd(page);
  await dlg.getByRole("textbox", { name: "Họ và tên" }).fill("Một Người");
  await dlg.getByRole("textbox", { name: "Tên đăng nhập" }).fill("an");
  await dlg.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(dlg.getByText("Người này đã có trong công ty.")).toBeVisible();
});

test("sửa tên đăng nhập sai định dạng: báo lỗi VI", async ({ page }) => {
  const dlg = await openAdd(page);
  await dlg.getByRole("textbox", { name: "Họ và tên" }).fill("Một Người");
  await dlg.getByRole("textbox", { name: "Tên đăng nhập" }).fill("Sai Chữ");
  await dlg.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(dlg.getByText(/Tên đăng nhập gồm chữ thường không dấu/)).toBeVisible();
});

test("người chỉ xem `an`: không có nút Thêm nhân viên", async ({ page }) => {
  await loginAs(page, "acme", "an");
  await page.goto("/company/staff?tab=members");
  await expect(page.getByTestId("company-staff-tab")).toBeVisible();
  await expect(page.getByRole("button", { name: "Thêm nhân viên" })).toHaveCount(0);
});
