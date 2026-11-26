// CR-196 A16 · HÀNH TRÌNH màn «Nhóm quyền» (CÔNG TY › Nhóm quyền).
// Người làm: quản trị công ty `binh` (Phân quyền: Quản trị); người chỉ xem `an` (khác người tạo — N2).
// VIẾT, CHƯA CHẠY (điều phối chạy một lần cuối đợt). Giả định: fixture `an` không có Phân quyền: Quản trị; `binh` có Phân quyền + Nhân viên Quản trị.
import { expect, type Page, test } from "@playwright/test";
import { loginAs, resetFixture, toast } from "./support/helpers";

test.describe.configure({ mode: "serial" });
test.beforeAll(() => {
  resetFixture();
});

const rowOf = (page: Page, name: string) => page.getByRole("row", { name: new RegExp(name) });

async function open(page: Page, user: string) {
  await loginAs(page, "acme", user);
  await page.goto("/company/roles");
  await expect(page.getByTestId("company-roles-page")).toBeVisible({ timeout: 30_000 });
}

test("tạo nhóm quyền: nhập tên, chọn mức, Lưu, hiện trong bảng", async ({ page }) => {
  await open(page, "binh");
  await page.getByRole("button", { name: "Tạo nhóm quyền" }).click();
  await page.getByRole("textbox", { name: "Tên nhóm quyền" }).fill("Kế toán");
  await page.getByRole("radio", { name: "Xem", exact: true }).first().click();
  await page.getByRole("radio", { name: "Giao việc" }).click();
  await expect(page.getByTestId("level-help-task")).toContainText("Giao việc cho bất kỳ nhân viên");
  await page.getByRole("button", { name: "Lưu" }).click();
  await expect(toast(page, "Đã tạo nhóm quyền Kế toán")).toBeVisible();
  await expect(rowOf(page, "Kế toán")).toContainText("Công ty tạo");
});

test("tạo trùng tên: báo lỗi tại ô, không đóng hộp", async ({ page }) => {
  await open(page, "binh");
  await page.getByRole("button", { name: "Tạo nhóm quyền" }).click();
  await page.getByRole("textbox", { name: "Tên nhóm quyền" }).fill("kế toán");
  await page.getByRole("button", { name: "Lưu" }).click();
  await expect(page.getByText("Tên này đã có. Chọn tên khác.")).toBeVisible();
});

test("sửa mức nhóm: đổi Việc, Lưu, bảng hiện mức mới; nhóm mặc định khoá tên", async ({ page }) => {
  await open(page, "binh");
  await page.getByRole("button", { name: "Sửa nhóm quyền Kế toán" }).click();
  await page.getByRole("radio", { name: "Quản lý mọi việc" }).click();
  await page.getByRole("button", { name: "Lưu" }).click();
  await expect(rowOf(page, "Kế toán")).toContainText("Quản lý mọi việc");
  await page.getByRole("button", { name: "Sửa nhóm quyền Chỉ xem" }).click();
  await expect(page.getByRole("textbox", { name: "Tên nhóm quyền" })).toBeDisabled();
});

test("hạ Phân quyền của nhóm Quản lý làm công ty hết người quản trị: báo lỗi, không lưu", async ({
  page,
}) => {
  await open(page, "binh");
  await page.getByRole("button", { name: "Sửa nhóm quyền Quản lý" }).click();
  await page
    .getByRole("group", { name: "Phân quyền" })
    .getByRole("radio", { name: "Không" })
    .click();
  await page.getByRole("button", { name: "Lưu" }).click();
  await expect(
    toast(page, "Công ty phải còn ít nhất một người có Phân quyền: Quản trị."),
  ).toBeVisible();
});

test("xoá nhóm công ty tạo khi không còn ai", async ({ page }) => {
  await open(page, "binh");
  await page.getByRole("button", { name: "Sửa nhóm quyền Kế toán" }).click();
  await page.getByRole("button", { name: "Xoá nhóm" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Xoá nhóm" }).click();
  await expect(toast(page, "Đã xoá nhóm quyền Kế toán")).toBeVisible();
  await expect(rowOf(page, "Kế toán")).toHaveCount(0);
});

test("người chỉ có quyền xem: không có nút tạo, hộp sửa không có Lưu, có ghi chú chỉ xem", async ({
  page,
}) => {
  await open(page, "an");
  await expect(page.getByRole("button", { name: "Tạo nhóm quyền" })).toHaveCount(0);
  await expect(page.getByTestId("roles-view-only")).toContainText(
    "Chỉ xem. Nhóm của bạn không có Phân quyền: Quản trị.",
  );
  await page.getByRole("button", { name: "Sửa nhóm quyền Nhân viên" }).click();
  await expect(page.getByRole("button", { name: "Lưu" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Xoá nhóm" })).toHaveCount(0);
});
