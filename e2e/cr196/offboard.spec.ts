// CR-196 A17 · HÀNH TRÌNH hộp «Cho nghỉ việc». Người làm: quản trị `binh`; người nghỉ `an` (khác người tạo — N2).
//
import { expect, type Page, test } from "@playwright/test";
import {
  api,
  CO,
  goCompany,
  loginAs,
  pickReceiver,
  roleIdOf,
  setRole,
  toast,
  WHO,
} from "./_cr196-kit";

test.describe.configure({ mode: "serial" });

async function openOffboard(page: Page, username: string) {
  await loginAs(page, CO.off, WHO.an);
  await goCompany(page, "/company/staff?tab=members");
  await page.getByTestId(`staff-menu-${username}`).click();
  await page.getByRole("menuitem", { name: "Cho nghỉ việc…" }).click();
  return page.getByRole("dialog", { name: "Cho nghỉ việc" });
}

test("xem trước số việc: hiện danh sách việc sẽ chuyển và ô Người nhận lại", async ({ page }) => {
  const dlg = await openOffboard(page, WHO.quan);
  await expect(dlg.getByTestId("offboard-preview")).toBeVisible();
  await expect(dlg.getByText("Người nhận lại")).toBeVisible();
  await expect(dlg.getByRole("button", { name: "Khoá đăng nhập & chuyển việc" })).toBeVisible();
});

test("bị chặn: hiện danh sách chặn kèm cách xử lý, không đóng hộp", async ({ page }) => {
  // Người nhận mặc định (trưởng phòng Bình) chuyển sang nhóm không dùng Hợp đồng ⇒ không nhận được hợp đồng của Quân.
  await api(CO.off, WHO.an, "POST", "/admin/company/roles", {
    name: { vi: "Không dùng Hợp đồng", en: "No contracts" },
    levels: { contracts: "none", staff: "view", perm: "none", task: "own" },
  });
  await setRole(CO.off, WHO.binh, "Không dùng Hợp đồng");
  const dlg = await openOffboard(page, WHO.quan);
  await pickReceiver(page, "E2E Trưởng phòng Kinh doanh");
  await dlg.getByRole("button", { name: "Khoá đăng nhập & chuyển việc" }).click();
  // Người nhận mặc định không nhận được hợp đồng (fixture) ⇒ OFFBOARD_BLOCKED.
  await expect(dlg.getByTestId("offboard-blocked")).toContainText("Chưa cho nghỉ được");
  await expect(dlg.getByTestId("offboard-blocked")).toContainText("Cách xử lý:");
  await setRole(CO.off, WHO.binh, "Nhân viên"); // trả lại cho ca sau
  expect(await roleIdOf(CO.off, "Nhân viên")).toBeTruthy();
});

test("cho nghỉ thành công: toast số việc đã chuyển, người đó sang chip Đã nghỉ", async ({
  page,
}) => {
  const dlg = await openOffboard(page, WHO.quan);
  await pickReceiver(page, "E2E Trưởng phòng Kinh doanh");
  await dlg.getByRole("button", { name: "Khoá đăng nhập & chuyển việc" }).click();
  await expect(toast(page, /đã nghỉ việc\. Đã chuyển cho/)).toBeVisible();
  await page.getByRole("button", { name: /^Đã nghỉ/ }).click();
  await expect(page.getByTestId(`staff-row-${WHO.quan}`)).toBeVisible();
});

test("không có Cho nghỉ việc ở dòng của mình", async ({ page }) => {
  await loginAs(page, CO.off, WHO.an);
  await goCompany(page, "/company/staff?tab=members");
  await page.getByTestId(`staff-menu-${WHO.an}`).click();
  await expect(page.getByRole("menuitem", { name: "Cho nghỉ việc…" })).toHaveCount(0);
});
