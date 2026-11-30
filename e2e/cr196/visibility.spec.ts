// CR-196 · N6 «Phạm vi xem hợp đồng» (Cài đặt Sổ Hợp Tác › Công ty) + N1 «Chỉ xem» không hiện khi quyền chưa nạp.
// Công ty `slice` dùng chung với các spec khác ⇒ mức gốc đọc ở beforeAll, KHÔNG tin vào mặc định; trả lại ở afterAll (kể cả ca đỏ).
// Mỗi ca tự đặt mức đã biết (beforeEach) rồi chọn mức NGƯỢC với mức máy chủ đang có. Job chạy workers: 1, fullyParallel: false
// (e2e/journey-approval/playwright.journey.config.ts:50-51) ⇒ không ca nào đổi mức này cùng lúc; ca đỏ không làm ca sau bị bỏ.
// Hiệu lực thật theo N2 (HĐ ẩn/hiện với người không liên quan khi đổi org↔tenant): CHƯA phủ ở e2e — kit chưa có đường dựng HĐ qua API
// (chỉ tải PDF bằng UI ở journey-a, công ty khác, phá dữ liệu). Phủ ở tầng int: tests/acceptance/CR-127/Q1/starter-scope.int.test.ts:21
// (đặt `org`), reviewer-visible.int.test.ts:28 (người duyệt thấy HĐ ngoài cây), cf-esign/signer-visible.int.test.ts:31 (người ký thấy).
import { expect, type Page, test } from "@playwright/test";
import { api, CO, goCompany, loginAs, newPage, WHO } from "./_cr196-kit";

const URL_RE = /\/pack\/contracts\/visibility(\?|$)/;
const LABEL: Record<string, string> = { tenant: "Mọi người thấy toàn bộ", org: "Theo cơ cấu" };
const other = (m: string): string => (m === "tenant" ? "org" : "tenant");
let original = "tenant";

const modeOnServer = async (): Promise<string> =>
  String(
    (await api(CO.slice, WHO.an, "GET", "/pack/contracts/visibility", undefined, "hub")).json.mode,
  );

test.beforeAll(async () => {
  original = await modeOnServer();
});
const setMode = (mode: string) =>
  api(CO.slice, WHO.an, "PUT", "/pack/contracts/visibility", { mode }, "hub");
test.beforeEach(async () => {
  await setMode("tenant");
});
test.afterAll(async () => {
  await setMode(original);
});

/** Chọn mức NGƯỢC mức máy chủ đang có; chờ tường minh đúng một PUT mang mức đó (đăng ký trước khi bấm). */
async function pickOpposite(page: Page): Promise<void> {
  const target = other(await modeOnServer());
  const put = page.waitForRequest((r) => URL_RE.test(r.url()) && r.method() === "PUT");
  await openField(page);
  await page.getByRole("option", { name: new RegExp(`^${LABEL[target]}`) }).click();
  expect((await put).postDataJSON()).toEqual({ mode: target });
}

const field = (page: Page) => page.getByRole("combobox", { name: "Phạm vi xem hợp đồng" });

/** Ô nằm cuối mục «Công ty» (dưới ảnh bìa, màu chủ đạo) ⇒ cuộn tới rồi mới mở, để danh sách chọn nằm trong khung nhìn. */
async function openField(page: Page): Promise<void> {
  await field(page).scrollIntoViewIfNeeded();
  await field(page).click();
}

/** Mở Cài đặt Sổ Hợp Tác (menu Tài khoản) và sang mục «Công ty» nếu thanh mục có. */
async function openSettings(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Tài khoản", exact: true }).first().click();
  await page.getByRole("menuitem", { name: "Cài đặt Sổ Hợp Tác", exact: true }).click();
  const dlg = page.getByRole("dialog");
  await expect(dlg).toBeVisible();
  const co = dlg
    .getByRole("navigation", { name: "Chọn phần cài đặt" })
    .getByRole("button", { name: /^Công ty/ });
  if ((await co.count()) > 0) await co.click();
}

test("N6 · chủ gói thấy đúng mức máy chủ trả, đổi mức, chờ lưu, tải lại vẫn còn mức mới", async ({
  browser,
}) => {
  const page = await newPage(browser);
  await loginAs(page, CO.slice, WHO.an);
  await openSettings(page);
  await expect(field(page)).toBeEnabled({ timeout: 30_000 });
  const cur = await modeOnServer();
  await expect(field(page)).toContainText(LABEL[cur] ?? "");
  const next = other(cur);
  const saved = page.waitForResponse((r) => URL_RE.test(r.url()) && r.request().method() === "PUT");
  await openField(page);
  await page.getByRole("option", { name: new RegExp(`^${LABEL[next]}`) }).click();
  expect((await saved).status()).toBe(200);
  await expect(field(page)).toContainText(LABEL[next] ?? "");
  expect(await modeOnServer()).toBe(next);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Tổng quan", level: 1 })).toBeVisible({
    timeout: 30_000,
  });
  await openSettings(page);
  await expect(field(page)).toContainText(LABEL[next] ?? "", { timeout: 30_000 });
  await page.context().close();
});

test("N6 · người không phải chủ gói không có mục «Công ty» và không thấy ô (kể cả ?sec=co)", async ({
  browser,
}) => {
  const page = await newPage(browser);
  await loginAs(page, CO.slice, WHO.quan);
  const menu = page.getByRole("menuitem", { name: "Cài đặt Sổ Hợp Tác", exact: true });
  await page.getByRole("button", { name: "Tài khoản", exact: true }).first().click();
  await expect(page.getByRole("menuitem", { name: "Đăng xuất" })).toBeVisible();
  if ((await menu.count()) > 0) {
    await menu.click();
    const nav = page.getByRole("dialog").getByRole("navigation", { name: "Chọn phần cài đặt" });
    await expect(nav).toBeVisible();
    await expect(nav.getByRole("button", { name: /^Công ty/ })).toHaveCount(0);
    await expect(field(page)).toHaveCount(0);
    await page.keyboard.press("Escape");
  }
  await page.goto("/contracts/settings?sec=co");
  // Liên kết cũ mở thẳng hộp Cài đặt (đã thấy ở lượt chạy 2): chỉ còn mục của người xem, không có «Công ty», không có ô.
  const nav = page.getByRole("dialog").getByRole("navigation", { name: "Chọn phần cài đặt" });
  await expect(nav).toBeVisible({ timeout: 30_000 });
  await expect(nav.getByRole("button", { name: /^Công ty/ })).toHaveCount(0);
  await expect(field(page)).toHaveCount(0);
  await page.context().close();
});

test("N6 · lưu lỗi (PUT bị chặn): báo lỗi, có đọc lại GET, mức hiện là mức thật của máy chủ", async ({
  browser,
}) => {
  const page = await newPage(browser);
  await loginAs(page, CO.slice, WHO.an);
  let gets = 0;
  await page.route(URL_RE, (route) => {
    if (route.request().method() === "PUT") return route.fulfill({ status: 500, body: "{}" });
    if (route.request().method() === "GET") gets++;
    return route.fallback();
  });
  await openSettings(page);
  await expect(field(page)).toBeEnabled({ timeout: 30_000 });
  const before = gets;
  await pickOpposite(page);
  await expect(page.getByRole("alert").filter({ hasText: "Không lưu được" })).toBeVisible();
  await expect.poll(() => gets).toBeGreaterThan(before);
  await expect(field(page)).toBeEnabled();
  await expect(field(page)).toContainText(LABEL[await modeOnServer()] ?? "");
  await page.context().close();
});

test("N6 · lưu lỗi rồi đọc lại cũng lỗi: ô khoá, không hiện mức nào", async ({ browser }) => {
  const page = await newPage(browser);
  await loginAs(page, CO.slice, WHO.an);
  let failGet = false;
  await page.route(URL_RE, (route) => {
    const m = route.request().method();
    if (m === "PUT" || (m === "GET" && failGet)) return route.fulfill({ status: 500, body: "{}" });
    return route.fallback();
  });
  await openSettings(page);
  await expect(field(page)).toBeEnabled({ timeout: 30_000 });
  failGet = true;
  await pickOpposite(page);
  await expect(page.getByRole("alert").filter({ hasText: "Không đọc được phạm vi" })).toBeVisible();
  await expect(field(page)).toBeDisabled();
  await expect(field(page)).not.toContainText(/Mọi người thấy|Theo cơ cấu/);
  await page.context().close();
});

test("N6 · 390px: vùng bấm của ô ≥ 44px, không tràn ngang", async ({ browser }) => {
  const page = await newPage(browser, 390);
  await loginAs(page, CO.slice, WHO.an);
  await openSettings(page);
  await expect(field(page)).toBeEnabled({ timeout: 30_000 });
  const box = await field(page).boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  // «Không tràn ngang» của ô: trang không cuộn ngang, ô và dòng chứa nó nằm trọn trong khung 390px.
  // (Không đo cả hộp Cài đặt: thanh tiêu đề/thanh mục của hộp là khung chung, không thuộc ô này.)
  const row = await field(page).locator("xpath=..").boundingBox();
  const pageOver = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(pageOver).toBeLessThanOrEqual(0);
  for (const b of [box, row]) {
    expect(b?.x ?? -1).toBeGreaterThanOrEqual(0);
    expect((b?.x ?? 0) + (b?.width ?? 9999)).toBeLessThanOrEqual(390);
  }
  await page.context().close();
});

test("N1 · Nhóm quyền: trong lúc /auth/me chưa về không báo «Chỉ xem», về xong có nút Tạo nhóm quyền", async ({
  browser,
}) => {
  const page = await newPage(browser);
  await loginAs(page, CO.slice, WHO.an);
  const held: (() => Promise<void>)[] = [];
  let arrived!: () => void;
  const firstHeld = new Promise<void>((r) => {
    arrived = r;
  });
  await page.route(/\/auth\/me(\?|$)/, (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    held.push(() => route.fallback());
    arrived();
    return undefined;
  });
  await goCompany(page, "/company/roles");
  await firstHeld; // request của useCompanyLevels đã bị giữ
  await expect(page.getByTestId("company-roles-page")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("roles-view-only")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Tạo nhóm quyền" })).toHaveCount(0);
  await Promise.all(held.map((f) => f()));
  await expect(page.getByRole("button", { name: "Tạo nhóm quyền" })).toBeVisible();
  await expect(page.getByTestId("roles-view-only")).toHaveCount(0);
  await page.context().close();
});
