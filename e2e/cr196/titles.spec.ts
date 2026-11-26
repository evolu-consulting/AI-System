// CR-196 A15 · HÀNH TRÌNH tab «Chức danh» (CÔNG TY › Nhân viên & sơ đồ › Chức danh).
// Người làm: quản trị công ty `binh` (Nhân viên: Quản trị); người chỉ xem `an` (khác người tạo — N2). Dữ liệu dựng bằng API (quản trị nền tảng).
//
import { expect, type Page, test } from "@playwright/test";
import { api, CO, goCompany, loginAs, toast, WHO } from "./_cr196-kit";

test.describe.configure({ mode: "serial" });

const rowOf = (page: Page, name: string) => page.getByRole("row", { name: new RegExp(name) });

async function open(page: Page, user: string) {
  await loginAs(page, CO.slice, user);
  await goCompany(page, "/company/staff?tab=titles");
  await expect(page.getByTestId("company-titles-tab")).toBeVisible({ timeout: 30_000 });
}

test("thêm chức danh: nhập tên, Lưu, hiện trong bảng", async ({ page }) => {
  await open(page, WHO.an);
  await page.getByRole("button", { name: "Thêm chức danh" }).click();
  await page.getByRole("textbox", { name: "Tên chức danh" }).fill("Kế toán trưởng");
  await page.getByRole("button", { name: "Lưu" }).click();
  await expect(toast(page, "Đã thêm chức danh «Kế toán trưởng»")).toBeVisible();
  await expect(rowOf(page, "Kế toán trưởng")).toBeVisible();
});

test("thêm trùng tên: báo lỗi tại ô, không đóng hộp", async ({ page }) => {
  await open(page, WHO.an);
  await page.getByRole("button", { name: "Thêm chức danh" }).click();
  await page.getByRole("textbox", { name: "Tên chức danh" }).fill("kế toán trưởng");
  await page.getByRole("button", { name: "Lưu" }).click();
  await expect(page.getByText("Tên này đã có. Chọn tên khác.")).toBeVisible();
});

test("đổi tên chức danh: người đang giữ đổi theo", async ({ page }) => {
  const list = (await api(CO.slice, WHO.an, "GET", "/admin/company/titles")).json as {
    items: { id: string; name: string }[];
  };
  const id = list.items.find((x) => x.name === "Kế toán trưởng")?.id;
  expect(id).toBeTruthy();
  const staff = (await api(CO.slice, WHO.an, "GET", "/admin/company/staff?limit=100")).json as {
    items: { user_id: string; username: string }[];
  };
  const quan = staff.items.find((x) => x.username === WHO.quan)?.user_id;
  const put = await api(CO.slice, WHO.an, "PUT", `/admin/company/members/${quan}/titles`, {
    primary: id,
    extras: [],
  });
  expect(put.status).toBe(200);
  await open(page, WHO.an);
  await rowOf(page, "Kế toán trưởng").getByRole("button", { name: /^Sửa/ }).click();
  await page.getByRole("textbox", { name: "Tên chức danh" }).fill("Trưởng phòng kế toán");
  await page.getByRole("button", { name: "Lưu" }).click();
  await expect(rowOf(page, "Trưởng phòng kế toán")).toContainText("1 người");
  await goCompany(page, "/company/staff?tab=members");
  await expect(page.getByText("Trưởng phòng kế toán").first()).toBeVisible();
});

test("xoá chức danh đang dùng: bắt chọn chức danh thay thế", async ({ page }) => {
  expect(
    (await api(CO.slice, WHO.an, "POST", "/admin/company/titles", { name: "Thực tập" })).status,
  ).toBe(201);
  await open(page, WHO.an);
  await rowOf(page, "Trưởng phòng kế toán").getByRole("button", { name: /^Xoá/ }).click();
  const dlg = page.getByRole("alertdialog");
  await expect(dlg).toContainText("1 người đang giữ chức danh này");
  await expect(dlg.getByRole("button", { name: "Xoá chức danh" })).toBeDisabled();
  await dlg.getByRole("combobox", { name: /Chức danh thay thế/ }).click();
  await page.getByRole("option", { name: "Thực tập" }).click();
  await dlg.getByRole("button", { name: "Xoá chức danh" }).click();
  await expect(toast(page, "Đã xoá chức danh")).toBeVisible();
  await expect(rowOf(page, "Thực tập")).toContainText("1 người");
});

test("người chỉ có quyền xem: thấy bảng, không có nút Thêm/Sửa/Xoá", async ({ page }) => {
  await open(page, WHO.quan);
  await expect(rowOf(page, "Thực tập")).toBeVisible();
  await expect(page.getByRole("button", { name: "Thêm chức danh" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Sửa/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Xoá/ })).toHaveCount(0);
});
