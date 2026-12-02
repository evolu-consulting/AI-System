// CR-199 (viết, điều phối chạy) · hộp «Chọn công ty…» nằm trong portal: kiểu hàng chọn phải còn áp dụng sau khi luật CSS
// `.companyrows/.companyrow` chuyển xuống `[data-mod="community"]` (hộp tự mang `data-mod`): hàng xếp dọc, mỗi hàng flex ≥ 44px, ô chọn cùng dòng với tên.
import { expect, type Page, test } from "@playwright/test";
import { openComposer } from "./_composer";

type Size = { width: number; height: number };
const check = async (page: Page, size: Size) => {
  await page.setViewportSize(size);
  await page.goto("/community");
  const dlg = await openComposer(page);
  await page.getByRole("combobox", { name: "Ai thấy bài" }).click();
  await page.getByRole("option", { name: "Chọn công ty…" }).click();
  const pick = page.getByTestId("company-pick-dialog");
  await expect(pick).toBeVisible();
  await expect(pick).toHaveAttribute("data-mod", "community");
  await expect(dlg).toBeVisible();

  const list = pick.locator(".companyrows").last();
  await expect(list).toHaveCSS("display", "flex");
  await expect(list).toHaveCSS("flex-direction", "column");
  await expect(list).toHaveCSS("list-style-type", "none");
  const rows = pick.locator(".companyrow");
  await expect(rows.first()).toHaveCSS("display", "flex");
  await expect(rows.first()).toHaveCSS("min-height", "44px");
  await expect(rows.first()).toHaveCSS("align-items", "center");

  // hộp mở có hoạt ảnh phóng 0,95 → 1: chờ chiều cao hàng ổn định rồi mới đo (ngưỡng 44 giữ nguyên)
  let prev = -1;
  await expect
    .poll(async () => {
      const h = (await rows.first().boundingBox())?.height ?? 0;
      const stable = h === prev;
      prev = h;
      return stable ? h : -1;
    })
    .toBeGreaterThanOrEqual(44);
  const box = await rows.first().boundingBox();
  const check1 = await rows.first().getByRole("checkbox").boundingBox();
  const label = await rows.first().locator("label").boundingBox();
  if (!box || !check1 || !label) throw new Error("thiếu khung hàng chọn công ty");
  expect(box.height).toBeGreaterThanOrEqual(44);
  // ô chọn và tên cùng một dòng (giữa hai khung lệch nhau không quá nửa hàng)
  expect(Math.abs(check1.y + check1.height / 2 - (label.y + label.height / 2))).toBeLessThan(22);
  expect(label.x).toBeGreaterThan(check1.x);
  if ((await rows.count()) > 1) {
    const second = await rows.nth(1).boundingBox();
    expect(second?.y ?? 0).toBeGreaterThanOrEqual(box.y + box.height - 1); // hàng sau nằm dưới hàng trước
  }
};

test("hộp Chọn công ty 1280px: hàng xếp dọc, flex, ô chọn cùng dòng với tên", async ({ page }) => {
  await check(page, { width: 1280, height: 800 });
});

test("hộp Chọn công ty 390px: hàng xếp dọc, flex, ô chọn cùng dòng với tên", async ({ page }) => {
  await check(page, { width: 390, height: 780 });
});
