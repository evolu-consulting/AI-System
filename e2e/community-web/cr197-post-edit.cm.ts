// CR-197 mục 10, 11 (viết, điều phối chạy cuối đợt) · sửa bài: «Ai thấy bài», ảnh/tệp. Adapter mock.
import { expect, type Locator, type Page, test } from "@playwright/test";
import { openComposer } from "./_composer";

const png = (name: string) => ({
  name,
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
    "base64",
  ),
});

/** Đăng một bài «Thông báo» có ảnh rồi mở form sửa; trả thẻ bài. */
async function postWithImage(page: Page, title: string) {
  await page.goto("/community");
  const dlg = await openComposer(page, "Thông báo");
  await dlg.locator("#draft-body").fill(title);
  await dlg.getByTestId("attach-input").setInputFiles([png("a.png")]);
  await page.getByRole("button", { name: "Đăng bài" }).click();
  const posted = page.getByTestId("post").filter({ hasText: title }).first();
  const card = page.locator(`[data-post-id="${await posted.getAttribute("data-post-id")}"]`);
  const more = card.getByTestId("post-more"); // điện thoại: «Sửa bài» nằm trong menu «Thao tác khác»
  if ((page.viewportSize()?.width ?? 1280) < 600) {
    await more.click();
    await page.getByRole("menuitem", { name: "Sửa bài" }).click();
  } else await card.getByRole("button", { name: "Sửa bài" }).click();
  return card;
}

const confirmBox = (page: Page) =>
  page.locator('[role="dialog"], [role="alertdialog"]').filter({ hasText: "Đổi người xem bài?" });

test("bài của công ty mình: có ô «Ai thấy bài», thu hẹp ⇒ hỏi xác nhận, Huỷ ⇒ form còn nguyên, xác nhận ⇒ lưu", async ({
  page,
}) => {
  const card = await postWithImage(page, "Bài đổi người xem");
  const field = card.getByTestId("audience-field");
  await expect(field).toBeVisible();
  await field.getByRole("combobox", { name: "Ai thấy bài" }).click();
  await page.getByRole("option", { name: "Chỉ nội bộ" }).click();
  await card.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(confirmBox(page)).toBeVisible();
  await expect(confirmBox(page)).toContainText("không xem được bài và bình luận");
  await confirmBox(page).getByRole("button", { name: "Huỷ" }).click();
  await expect(confirmBox(page)).toHaveCount(0);
  await expect(field).toBeVisible(); // form còn mở, thay đổi còn
  await card.getByRole("button", { name: "Lưu thay đổi" }).click();
  await confirmBox(page).getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(card.getByTestId("audience-field")).toHaveCount(0); // đã lưu, form đóng
  await card.getByRole("button", { name: "Sửa bài" }).click();
  await expect(card.getByRole("combobox", { name: "Ai thấy bài" })).toContainText("Chỉ nội bộ");
});

test("không đổi «Ai thấy bài» ⇒ lưu thẳng, không hỏi", async ({ page }) => {
  const card = await postWithImage(page, "Bài không hỏi");
  await card.getByRole("button", { name: "Lưu thay đổi" }).click(); // không đổi «Ai thấy bài»
  await expect(confirmBox(page)).toHaveCount(0);
  await expect(card.getByTestId("audience-field")).toHaveCount(0);
});

test("mở rộng từ «Chỉ nội bộ» sang «Tất cả đối tác» ⇒ lưu thẳng, không hỏi, có đổi", async ({
  page,
}) => {
  const card = await postWithImage(page, "Bài mở rộng");
  const pickMode = async (name: string) => {
    await card.getByRole("combobox", { name: "Ai thấy bài" }).click();
    await page.getByRole("option", { name }).click();
  };
  await pickMode("Chỉ nội bộ");
  await card.getByRole("button", { name: "Lưu thay đổi" }).click();
  await confirmBox(page).getByRole("button", { name: "Lưu thay đổi" }).click();
  await card.getByRole("button", { name: "Sửa bài" }).click();
  await pickMode("Tất cả đối tác");
  await card.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(confirmBox(page)).toHaveCount(0); // mở rộng ⇒ không hỏi
  await expect(card.getByTestId("audience-field")).toHaveCount(0); // đã lưu, form đóng
  await card.getByRole("button", { name: "Sửa bài" }).click();
  await expect(card.getByRole("combobox", { name: "Ai thấy bài" })).toContainText("Tất cả đối tác");
});

/** Ảnh THẬT đã vẽ (không phải ô thay thế): <img> có kích thước tự nhiên. */
const realImages = async (card: Locator, n: number) => {
  const imgs = card.getByTestId("edit-attach-image").locator("img");
  await expect(imgs).toHaveCount(n);
  await expect
    .poll(() => imgs.evaluateAll((l) => l.every((i) => (i as HTMLImageElement).naturalWidth > 0)))
    .toBe(true);
};

test("sửa bài: ảnh hiện đúng một lần, gỡ và thêm ảnh, 📎 cùng hàng Huỷ / Lưu, không viền", async ({
  page,
}) => {
  const card = await postWithImage(page, "Bài ảnh sửa");
  await realImages(card, 1);
  await expect(card.getByTestId("post-media")).toHaveCount(0); // phần xem của thẻ ẩn khi sửa
  const pick = card.getByTestId("edit-attach-btn");
  const cancel = card.getByRole("button", { name: "Huỷ" });
  const [bp, bc] = [await pick.boundingBox(), await cancel.boundingBox()];
  expect(
    Math.abs((bp?.y ?? 0) + (bp?.height ?? 0) / 2 - ((bc?.y ?? 0) + (bc?.height ?? 0) / 2)),
  ).toBeLessThan(8);
  expect(await pick.evaluate((e) => getComputedStyle(e).borderTopWidth)).toBe("0px");
  await card.getByTestId("edit-attach-remove").click();
  await expect(card.getByTestId("edit-attach-image")).toHaveCount(0);
  await card.getByTestId("edit-attach-input").setInputFiles(png("b.png"));
  await realImages(card, 1);
  await cancel.click(); // Huỷ ⇒ không đổi gì
  await expect(card.getByTestId("post-media")).toHaveCount(1);
});

test("390px: form sửa không tràn ngang, nút × và 📎 ≥ 44px, có nhãn đọc được", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const card = await postWithImage(page, "Bài sửa trên điện thoại");
  const x = card.getByTestId("edit-attach-remove");
  await expect(x).toHaveAttribute("aria-label", /Bỏ /);
  for (const el of [x, card.getByTestId("edit-attach-btn")]) {
    const b = await el.boundingBox();
    expect(b?.width).toBeGreaterThanOrEqual(44);
    expect(b?.height).toBeGreaterThanOrEqual(44);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});
