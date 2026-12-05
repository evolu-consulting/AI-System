// CR-196 đợt A · sửa lỗi soát UI (#1 lối vào CÔNG TY trên điện thoại, #5 nút «×» ≥ 44px, #2 chip sau khi tạo).
// Người làm: quản trị `an` ở công ty `slice`; chỉ cần đăng nhập, không ghi dữ liệu.
import { expect, test } from "@playwright/test";
import { CO, goCompany, loginAs, newPage, WHO } from "./_cr196-kit";

test("điện thoại: khung «Thêm» có «Nhân viên & sơ đồ» và «Nhóm quyền» (không có «Thành viên & điểm đối tác»); menu tài khoản không còn hai mục đó", async ({
  browser,
}) => {
  const page = await newPage(browser, 390);
  await loginAs(page, CO.slice, WHO.an);
  await page.getByTestId("bottom-more").click();
  const sheet = page.getByTestId("bottom-more-sheet");
  await expect(sheet.getByRole("link", { name: "Nhân viên & sơ đồ", exact: true })).toBeVisible();
  await expect(sheet.getByRole("link", { name: "Thành viên & điểm đối tác" })).toHaveCount(0);
  await sheet.getByRole("link", { name: "Nhóm quyền", exact: true }).click();
  await expect(page).toHaveURL(/\/company\/roles/);
  await page.getByRole("button", { name: "Tài khoản" }).click();
  await expect(page.getByRole("menu")).toBeVisible(); // menu đã vẽ rồi mới khẳng định vắng mục
  await expect(page.getByRole("menuitem", { name: "Nhân viên & sơ đồ" })).toHaveCount(0);
  await expect(page.getByRole("menuitem", { name: "Nhóm quyền" })).toHaveCount(0);
  await page.context().close();
});

test("điện thoại: nút đóng hộp thoại cao và rộng ≥ 44px", async ({ browser }) => {
  const page = await newPage(browser, 390);
  await loginAs(page, CO.slice, WHO.an);
  await goCompany(page, "/company/staff?tab=members");
  await page.getByTestId("staff-add").click();
  const btn = page.getByRole("dialog").getByRole("button", { name: "Đóng" }).first();
  // Chờ hiệu ứng phóng to của hộp thoại xong rồi mới đo (đang chạy thì nhỏ hơn 44px một chút).
  await expect.poll(async () => (await btn.boundingBox())?.width ?? 0).toBeGreaterThanOrEqual(44);
  await expect.poll(async () => (await btn.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
  await page.context().close();
});
