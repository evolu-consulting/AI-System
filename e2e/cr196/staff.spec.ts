// CR-196 A14a · HÀNH TRÌNH tab «Nhân viên» (CÔNG TY › Nhân viên & sơ đồ › Nhân viên).
// Người làm: quản trị công ty `binh` (Nhân viên: Quản trị); người chỉ xem `an` (khác người tạo — N2).
import { expect, test } from "@playwright/test";
import { CO, goCompany, loginAs, toast, WHO } from "./_cr196-kit";

test.describe.configure({ mode: "serial" });

async function open(page: import("@playwright/test").Page, user: string) {
  await loginAs(page, CO.slice, user);
  await goCompany(page, "/company/staff?tab=members");
  await expect(page.getByTestId("company-staff-tab")).toBeVisible({ timeout: 30_000 });
}

test("quản trị thấy cột Email, chip Đang làm mặc định và menu ⋯ của người khác", async ({
  page,
}) => {
  await open(page, WHO.an);
  await expect(page.getByRole("columnheader", { name: "Email" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Đang làm", exact: false }).first(),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId(`staff-menu-${WHO.quan}`).click();
  await expect(page.getByRole("menuitem", { name: "Chuyển phòng ban" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Cho nghỉ việc…" })).toBeVisible();
});

test("dòng của chính mình: không có Cho nghỉ việc, nhóm quyền chỉ đọc", async ({ page }) => {
  await open(page, WHO.an);
  await page.getByTestId(`staff-menu-${WHO.an}`).click();
  await expect(page.getByRole("menuitem", { name: "Cho nghỉ việc…" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(
    page.getByTestId(`staff-row-${WHO.an}`).getByRole("combobox", { name: /Nhóm quyền/ }),
  ).toHaveCount(0);
});

test("chuyển phòng ban: chọn phòng mới, Chuyển, hiện thông báo", async ({ page }) => {
  await open(page, WHO.an);
  await page.getByTestId(`staff-menu-${WHO.quan}`).click();
  await page.getByRole("menuitem", { name: "Chuyển phòng ban" }).click();
  const dlg = page.getByRole("dialog", { name: "Chuyển phòng ban" });
  await dlg.getByRole("combobox", { name: "Phòng ban mới" }).click();
  await page.getByRole("option").nth(1).click();
  await dlg.getByRole("button", { name: "Chuyển" }).click();
  await expect(toast(page, "Đã chuyển")).toBeVisible();
});

test("cấp lại mật khẩu tạm: hiện một lần kèm nút Chép", async ({ page }) => {
  await open(page, WHO.an);
  await page.getByRole("button", { name: /^Chưa đăng nhập/ }).click();
  await page.getByTestId(`staff-menu-${WHO.moiVao}`).click();
  await page.getByRole("menuitem", { name: "Cấp lại mật khẩu tạm" }).click();
  // CR-196 Q5: có hộp xác nhận (nêu tên người) trước khi cấp.
  const confirm = page.getByRole("alertdialog", { name: "Cấp lại mật khẩu tạm cho Mới Vào?" });
  await expect(confirm).toBeVisible();
  await confirm.getByRole("button", { name: "Cấp lại mật khẩu", exact: true }).click();
  await expect(page.getByTestId("temp-password")).toBeVisible();
  await expect(page.getByRole("button", { name: "Chép" })).toBeVisible();
  await page.getByRole("button", { name: "Đóng" }).first().click();
  await expect(page.getByTestId("temp-password")).toHaveCount(0);
});

test("chip Đã nghỉ: menu chỉ có Mở lại tài khoản", async ({ page }) => {
  await open(page, WHO.an);
  await page.getByRole("button", { name: /^Đã nghỉ/ }).click();
  const first = page.locator("[data-testid^=staff-menu-]").first();
  await first.click();
  await expect(page.getByRole("menuitem", { name: "Mở lại tài khoản" })).toBeVisible();
  await expect(page.getByRole("menuitem")).toHaveCount(1);
});

test("người chỉ xem `an`: không có cột Email, không có menu ⋯, có lời nhắc chỉ xem", async ({
  page,
}) => {
  await open(page, WHO.quan);
  await expect(page.getByRole("columnheader", { name: "Email" })).toHaveCount(0);
  await expect(page.locator("[data-testid^=staff-menu-]")).toHaveCount(0);
  await expect(page.getByText("Bạn chỉ có quyền xem.")).toBeVisible();
});
