// CR-197 · mục 12-14 · Tin nhắn: «Ảnh & tệp» (tab, nút icon), thẻ người sau 600 ms, vòng tải khi mở cuộc (chưa chạy trong lát — điều phối chạy một lần cuối đợt).
// A (nhân viên) gửi B (giám đốc) một PDF tên dài; B (người nhận, khác người gửi) kiểm ba mục ở 1280 và 390.

import type { Page } from "@playwright/test";
import { envOf, expect, loginCw, SPEC_TENANT, U } from "../cr127/_cr127-kit";
import { test } from "../journey-approval/_test";

const E = envOf(SPEC_TENANT.j01);
const TAG = Date.now().toString(36);
const NAME = `bao-cao-rat-dai-${"x".repeat(60)}-${TAG}.pdf`;
const PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n",
);
const PEER = "E2E Nhân viên Kinh doanh";

/** Mở nhóm «Nội bộ» nếu đang thu gọn (điện thoại thu gọn sẵn), trả dòng của PEER. */
async function peerRow(p: Page) {
  const head = p.locator('[data-group="internal"]').getByTestId("dir-group-head");
  await expect(head).toBeVisible();
  if ((await head.getAttribute("aria-expanded")) === "false") await head.click();
  const row = p.getByTestId("conv-row").filter({ hasText: PEER });
  await expect(row).toBeVisible();
  return row;
}

async function seed(a: Page) {
  await a.goto("/contracts/messages");
  await a.getByRole("button", { name: "Nhắn tin mới" }).first().click();
  const dlg = a.getByTestId("new-conv-dialog");
  await dlg.getByRole("searchbox", { name: "Tìm đồng nghiệp" }).fill("giam");
  await dlg.getByRole("checkbox").first().check();
  await dlg.getByRole("button", { name: "Nhắn tin", exact: true }).click();
  await a
    .getByTestId("composer-file-input")
    .setInputFiles({ name: NAME, mimeType: "application/pdf", buffer: PDF });
  await a.getByRole("button", { name: "Gửi", exact: true }).click();
  await expect(a.getByTestId("msg-row").filter({ hasText: NAME })).toBeVisible();
}

test("Tin nhắn CR-197: thẻ người, vòng tải và «Ảnh & tệp»", async ({ browser }) => {
  test.setTimeout(240_000);
  const a = await (await browser.newContext()).newPage();
  const ctxB = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const b = await ctxB.newPage();
  await loginCw(a, E, U.employee);
  await loginCw(b, E, U.director);
  await seed(a);

  // Mục 13 — thẻ người: 200 ms chưa có, sau đó có; rời chuột ⇒ ẩn; không đổi bố cục dòng
  await b.goto("/contracts/messages");
  const row = await peerRow(b);
  const before = await row.boundingBox();
  await row.getByTestId("conv-avatar").hover();
  await b.waitForTimeout(200);
  await expect(b.getByTestId("person-tip")).toHaveCount(0);
  await expect(b.getByTestId("person-tip")).toBeVisible({ timeout: 5000 });
  await expect(b.getByTestId("person-tip-name")).toContainText(PEER);
  expect(await row.boundingBox()).toEqual(before);
  await b.mouse.move(700, 400);
  await expect(b.getByTestId("person-tip")).toHaveCount(0);

  // Mục 14 — vòng tải: làm chậm lượt tải tin; vòng hiện ngay, rồi nội dung; không còn vòng
  await b.route("**/pack/contracts/messages/conversations/*/messages*", async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue();
  });
  await row.click();
  await expect(b.getByTestId("chat-loading")).toBeVisible();
  await expect(b.getByTestId("msg-list")).toBeVisible({ timeout: 15_000 });
  await expect(b.getByTestId("chat-loading")).toHaveCount(0);
  await b.unroute("**/pack/contracts/messages/conversations/*/messages*");

  // Mục 12 — «Ảnh & tệp»: hai tab rộng bằng nhau, tab chọn có aria-selected; nút icon có nhãn kèm tên và nằm trong khung
  await b.getByTestId("chat-attach").click();
  const tabI = b.getByTestId("attach-tab-image");
  const tabF = b.getByTestId("attach-tab-file");
  const [wi, wf] = [(await tabI.boundingBox())?.width ?? 0, (await tabF.boundingBox())?.width ?? 1];
  expect(Math.abs(wi - wf)).toBeLessThanOrEqual(1);
  await tabF.click();
  await expect(tabF).toHaveAttribute("aria-selected", "true");
  const file = b.getByTestId("attach-file").filter({ hasText: TAG });
  await expect(file).toBeVisible();
  await expect(file.getByTestId("attach-download")).toHaveAttribute("aria-label", /Tải về/);
  const sheet = (await b.getByTestId("attach-sheet").boundingBox())?.x ?? 0;
  const sheetW = (await b.getByTestId("attach-sheet").boundingBox())?.width ?? 0;
  for (const id of ["attach-preview", "attach-download", "attach-goto"]) {
    const box = await file.getByTestId(id).boundingBox();
    expect(box?.x).toBeGreaterThanOrEqual(sheet);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(sheet + sheetW);
  }

  // 390px — điện thoại: nút ≥ 44px, không tràn ngang; chạm vào dòng không hiện thẻ người
  await b.setViewportSize({ width: 390, height: 800 });
  for (const id of ["attach-preview", "attach-download", "attach-goto"]) {
    const box = await file.getByTestId(id).boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }
  expect(await b.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  const ctxT = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true });
  const t = await ctxT.newPage();
  await loginCw(t, E, U.director);
  await t.goto("/contracts/messages");
  await (await peerRow(t)).tap();
  await t.waitForTimeout(1000);
  await expect(t.getByTestId("person-tip")).toHaveCount(0);
  await ctxT.close();
  await ctxB.close();
});

// Các ca dưới dùng cuộc trò chuyện đã tạo ở ca trên (chạy nối tiếp).
test.describe.configure({ mode: "serial" });

const inside = (b: { x: number; y: number; width: number; height: number }, w: number, h: number) =>
  b.x >= 0 && b.y >= 0 && b.x + b.width <= w && b.y + b.height <= h;
const overlap = (
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

for (const vp of [
  { width: 1280, height: 800 },
  { width: 640, height: 700 },
]) {
  test(`Tin nhắn CR-197: thẻ người không che dòng và nằm trong màn hình ở ${vp.width}px bằng chuột`, async ({
    browser,
  }) => {
    test.setTimeout(120_000);
    const ctx = await browser.newContext({ viewport: vp, hasTouch: false });
    const b = await ctx.newPage();
    await loginCw(b, E, U.director);
    await b.goto("/contracts/messages");
    const row = await peerRow(b);
    await row.getByTestId("conv-avatar").hover();
    const tip = b.getByTestId("person-tip");
    await expect(tip).toBeVisible({ timeout: 5000 });
    const [t, r] = [await tip.boundingBox(), await row.boundingBox()];
    expect(t && r && !overlap(t, r)).toBe(true);
    expect(t && inside(t, vp.width, vp.height)).toBe(true);
    await ctx.close();
  });
}

test("Tin nhắn CR-197: bàn phím hiện thẻ người, Esc ẩn, focus ở nguyên dòng", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const b = await ctx.newPage();
  await loginCw(b, E, U.director);
  await b.goto("/contracts/messages");
  const row = await peerRow(b);
  await row.focus();
  await b.keyboard.press("Shift+Tab");
  await b.keyboard.press("Tab"); // vào dòng bằng Tab ⇒ focus-visible
  await expect(row).toBeFocused();
  const tip = b.getByTestId("person-tip");
  await expect(tip).toBeVisible({ timeout: 5000 });
  const id = await tip.getAttribute("id");
  await expect(row).toHaveAttribute("aria-describedby", id ?? "");
  await expect(row).toBeFocused();
  await b.keyboard.press("Escape");
  await expect(tip).toHaveCount(0);
  await expect(row).not.toHaveAttribute("aria-describedby", /.+/);
  await expect(row).toBeFocused();
  await ctx.close();
});

test("Tin nhắn CR-197: rê chuột lên danh sách khi đang gõ không đổi focus và nội dung đang gõ", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const b = await ctx.newPage();
  await loginCw(b, E, U.director);
  await b.goto("/contracts/messages");
  const row = await peerRow(b);
  await row.click();
  const box = b.getByTestId("msg-list");
  await expect(box).toBeVisible({ timeout: 15_000 });
  const input = b.getByRole("textbox").last();
  await input.click();
  await input.fill("đang gõ dở");
  await row.getByTestId("conv-avatar").hover();
  await expect(b.getByTestId("person-tip")).toBeVisible({ timeout: 5000 });
  await expect(input).toBeFocused();
  await expect(input).toHaveValue("đang gõ dở");
  await ctx.close();
});
