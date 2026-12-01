// CR-197 mục 6 · ô chọn người chung (PersonSelect) trong hộp «Thêm nhân viên» (ô «Cấp quản lý»): chuột, bàn phím, Esc trong Dialog, 390px.
// Không tạo dữ liệu (không bấm Tạo) nên không cần dọn; mỗi test tự mở hộp.
import { expect, type Page, test } from "@playwright/test";
import { CO, goCompany, loginAs, newPage, WHO } from "./_cr196-kit";

const MANAGER = "E2E Trưởng phòng Kinh doanh";

async function openAdd(page: Page) {
  await loginAs(page, CO.slice, WHO.an);
  await goCompany(page, "/company/staff?tab=members");
  await page.getByRole("button", { name: "Thêm nhân viên" }).click();
  const dlg = page.getByRole("dialog", { name: "Thêm nhân viên" });
  await expect(dlg).toBeVisible();
  return dlg;
}

test("chuột: mở danh sách, bấm một người ⇒ tên hiện trên ô, danh sách đóng, focus về ô", async ({
  page,
}) => {
  const dlg = await openAdd(page);
  const box = dlg.getByRole("combobox", { name: "Cấp quản lý" });
  await expect(box).toHaveAttribute("aria-expanded", "false");
  await box.click();
  await expect(box).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("option", { name: new RegExp(`^${MANAGER}`) }).click();
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(box).toContainText(MANAGER);
  await expect(box).toBeFocused();
  await expect(dlg).toBeVisible();
});

test("bàn phím: ↓ mở, gõ tên, chờ kết quả, Enter chọn, mở lại thì ✓ ở người đã chọn, «Chưa có» bỏ chọn", async ({
  page,
}) => {
  const dlg = await openAdd(page);
  const box = dlg.getByRole("combobox", { name: "Cấp quản lý" });
  await box.focus();
  await page.keyboard.press("ArrowDown");
  const search = page.getByRole("searchbox", { name: "Tìm theo tên" });
  await expect(search).toBeFocused();
  await search.fill(MANAGER);
  const row = page.getByRole("option", { name: new RegExp(`^${MANAGER}`) });
  await expect(row).toBeVisible();
  await expect(row).toHaveAttribute("data-active", "true"); // kết quả mới về ⇒ sáng người đầu, không chọn nhầm
  await page.keyboard.press("Enter");
  await expect(box).toContainText(MANAGER);
  await expect(box).toBeFocused();
  // mở lại: người đang chọn có ✓ (aria-selected)
  await box.click();
  await expect(page.getByRole("option", { name: new RegExp(`^${MANAGER}`) })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  // dòng «bỏ chọn» khác người: chọn nó ⇒ về chữ gợi ý
  await page.getByRole("option", { name: "Chưa có" }).click();
  await expect(box).toContainText("Chưa có");
});

test("Esc trong hộp: chỉ đóng danh sách, hộp vẫn mở, focus về ô", async ({ page }) => {
  const dlg = await openAdd(page);
  const box = dlg.getByRole("combobox", { name: "Cấp quản lý" });
  await box.click();
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(dlg).toBeVisible();
  await expect(box).toBeFocused();
  await page.keyboard.press("Escape"); // Esc lần hai mới đóng hộp
  await expect(dlg).toHaveCount(0);
});

test("390px: danh sách nằm trong màn hình, dòng cao ≥ 44px, trang không tràn ngang", async ({
  browser,
}) => {
  const page = await newPage(browser, 390);
  const dlg = await openAdd(page);
  await dlg.getByRole("combobox", { name: "Cấp quản lý" }).click();
  const pop = page.locator('[data-slot="popover-content"]');
  await expect(pop).toBeVisible();
  const b = await pop.boundingBox();
  expect(b).not.toBeNull();
  expect(b?.x ?? -1).toBeGreaterThanOrEqual(0);
  expect((b?.x ?? 0) + (b?.width ?? 999)).toBeLessThanOrEqual(390);
  const row = page.getByRole("option", { name: new RegExp(`^${MANAGER}`) });
  await expect(row).toBeVisible();
  expect((await row.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(wide).toBe(false);
  await page.context().close();
});
