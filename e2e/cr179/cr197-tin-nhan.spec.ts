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

// Mục 14 — đổi nhanh A→B→A: hai cuộc thật, mỗi cuộc một tin riêng; người gửi (nhân viên, kế toán) khác người xem (giám đốc).
const PEER_B = "Kế toán";
const MSG_A = `tin-rieng-A-${TAG}`;
const MSG_B = `tin-rieng-B-${TAG}`;

async function sendText(p: Page, who: string, text: string) {
  await p.goto("/contracts/messages");
  await p.getByRole("button", { name: "Nhắn tin mới" }).first().click();
  const dlg = p.getByTestId("new-conv-dialog");
  await dlg.getByRole("searchbox", { name: "Tìm đồng nghiệp" }).fill(who);
  await dlg.getByRole("checkbox").first().check();
  await dlg.getByRole("button", { name: "Nhắn tin", exact: true }).click();
  await p.getByRole("textbox").last().fill(text);
  await p.getByRole("button", { name: "Gửi", exact: true }).click();
  await expect(p.getByTestId("msg-row").filter({ hasText: text })).toBeVisible();
}

test("Tin nhắn CR-197: đổi nhanh A rồi B rồi A không lẫn nội dung và không rò response muộn", async ({
  browser,
}) => {
  test.setTimeout(240_000);
  const ea = await (await browser.newContext()).newPage();
  const ek = await (await browser.newContext()).newPage();
  await loginCw(ea, E, U.employee);
  await loginCw(ek, E, U.accounting);
  await sendText(ea, "giam", MSG_A);
  await sendText(ek, "giam", MSG_B);

  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const b = await ctx.newPage();
  await loginCw(b, E, U.director);
  const API = /\/pack\/contracts\/messages\/conversations\/([^/]+)\/messages/;
  const rowA = () => b.getByTestId("conv-row").filter({ hasText: PEER });
  const rowB = () => b.getByTestId("conv-row").filter({ hasText: PEER_B });

  // Học id hai cuộc (mở lần đầu), rồi tải lại trang để bộ nhớ đệm rỗng
  const ids: string[] = [];
  b.on("request", (r) => {
    const m = API.exec(r.url());
    if (m?.[1] && !ids.includes(m[1])) ids.push(m[1]);
  });
  await b.goto("/contracts/messages");
  await rowA().click();
  await expect(b.getByTestId("msg-row").filter({ hasText: MSG_A })).toBeVisible();
  await rowB().click();
  await expect(b.getByTestId("msg-row").filter({ hasText: MSG_B })).toBeVisible();
  const [idA, idB] = ids;
  expect(idA && idB && idA !== idB).toBe(true);

  await b.route(API, async (route) => {
    const id = API.exec(route.request().url())?.[1];
    await new Promise((r) => setTimeout(r, id === idB ? 1500 : 250));
    await route.continue();
  });
  await b.goto("/contracts/messages");
  await peerRow(b); // nhóm «Nội bộ» thu gọn khi không còn tin chưa đọc ⇒ mở trước khi gắn observer và bấm
  // Ghi cặp (tiêu đề khung chat, chữ các tin) ở MỌI lần DOM đổi
  await b.evaluate(() => {
    const w = window as unknown as { __snap: Array<{ title: string; text: string }> };
    w.__snap = [];
    const snap = () => {
      const v = document.querySelector('[data-testid="chat-view"]');
      const rows = [...document.querySelectorAll('[data-testid="msg-row"]')];
      w.__snap.push({
        title: v?.getAttribute("aria-label") ?? "",
        text: rows.map((r) => r.textContent ?? "").join("|"),
      });
    };
    new MutationObserver(snap).observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
    });
  });
  // Lượt tải B có thể về muộn HOẶC bị app huỷ khi rời cuộc (đều đúng): chờ một trong hai rồi mới kiểm.
  const isB = (url: string) => API.exec(url)?.[1] === idB;
  const gotB = b.waitForResponse((r) => isB(r.url())).catch(() => undefined);
  const failedB = b.waitForEvent("requestfailed", (r) => isB(r.url())).catch(() => undefined);
  const lateB = Promise.race([gotB, failedB]);
  // Bằng chứng cuộc B thật sự đã được mở trong lúc đổi nhanh: có lượt tải tin của B.
  const askedB = b
    .waitForRequest((r) => isB(r.url()))
    .then(
      () => true,
      () => false,
    );
  // Bấm ngay trong trình duyệt (Playwright chờ ổn định trước mỗi cú bấm, mất > 2 s): A, 100 ms, B, 100 ms, A.
  const took = await b.evaluate(
    async ([a, bb]) => {
      const row = (text: string) => {
        const el = [...document.querySelectorAll<HTMLElement>('[data-testid="conv-row"]')].find(
          (r) => r.textContent?.includes(text),
        );
        if (!el) throw new Error(`không thấy dòng ${text}`);
        return el;
      };
      const wait = () => new Promise((r) => setTimeout(r, 100));
      const t0 = performance.now();
      row(a).click();
      await wait();
      row(bb).click();
      await wait();
      row(a).click();
      return performance.now() - t0;
    },
    [PEER, PEER_B] as const,
  );
  expect(took, "ba lần bấm A→B→A phải xong trong < 400 ms").toBeLessThan(400);
  await expect(b.getByTestId("msg-row").filter({ hasText: MSG_A })).toBeVisible();
  await lateB;
  await b.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await expect(b.getByTestId("chat-loading")).toHaveCount(0);
  await expect(b.getByTestId("chat-view")).toHaveAttribute("aria-label", new RegExp(PEER));
  await expect(b.getByTestId("msg-row").filter({ hasText: MSG_B })).toHaveCount(0);

  const snaps = await b.evaluate(
    () => (window as unknown as { __snap: Array<{ title: string; text: string }> }).__snap,
  );
  expect(await askedB, "cuộc B phải được mở (có lượt tải tin của B)").toBe(true);
  expect(
    snaps.some((x) => x.text.includes(MSG_A)),
    "observer phải ghi được tin A",
  ).toBe(true);
  for (const s of snaps) {
    if (s.text.includes(MSG_B)) expect(s.title).toContain(PEER_B);
    if (s.text.includes(MSG_A)) expect(s.title).toContain(PEER);
  }

  // Mở lại B: đúng nội dung B, không còn tin của A
  await rowB().click();
  await expect(b.getByTestId("msg-row").filter({ hasText: MSG_B })).toBeVisible();
  await expect(b.getByTestId("msg-row").filter({ hasText: MSG_A })).toHaveCount(0);
  await expect(b.getByTestId("chat-view")).toHaveAttribute("aria-label", new RegExp(PEER_B));
  await ctx.close();
});
