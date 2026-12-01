// biome-ignore-all lint/suspicious/noUndeclaredEnvVars: biến e2e/test, không ảnh hưởng cache build
// CR-199 B (Q14) · đội Evolu (platform_admin) mở lại / cấp lại mật khẩu cho nhân viên công ty khách ở Admin: bắt «Lý do hỗ trợ», mật khẩu tạm hiện một lần.
// Chạy: cấu hình gốc `playwright.config.ts` (admin-web + admin-api thật, DB test), vd
//   powershell -File deploy/evotest/run-tests.ps1 -Step e2e -Filter "e2e/cr199-evolu-support.spec.ts"
// N2: người cho nghỉ là `binh` (quản trị công ty acme, qua API), người mở lại là platform_admin (UI) — khác người tạo dữ liệu (fixture).
// Ca (d) cần cả lát máy chủ `cr199-evolu-api` (chạy SAU khi gộp). Không in mật khẩu: chỉ so boolean/mã trạng thái, không chụp màn hình khi mật khẩu hiện.
import { expect, type Page, test } from "@playwright/test";
import { loginToShell, PW, resetFixture, rowOf, seedAdmin, USER_ID } from "./support/helpers";

test.describe.configure({ mode: "serial" });
test.beforeAll(() => resetFixture());

const API = process.env.E2E_API_URL ?? "http://localhost:3001";
type Json = Record<string, unknown>;

async function post(path: string, body: unknown, token?: string) {
  const r = await fetch(`${API}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "X-App": "admin",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const text = await r.text();
  return { status: r.status, json: (text ? JSON.parse(text) : {}) as Json };
}
const tokenOf = async (tenant: string, username: string, password: string) =>
  String((await post("/auth/login", { tenant_key: tenant, username, password })).json.access_token);

/** Quản trị công ty acme cho nghỉ (khoá) một người của công ty mình. */
async function binhLocks(id: string) {
  const r = await post(`/admin/users/${id}/lock`, {}, await tokenOf("acme", "binh", PW));
  expect(r.status).toBe(200);
}

const asEvolu = async (page: Page) => {
  const a = seedAdmin();
  await loginToShell(page, "platform", a.username, a.password);
  await page.goto("/users?tenant=acme");
  await expect(page.getByRole("table", { name: "Users" })).toBeVisible();
};
const openMenu = (page: Page, u: string) =>
  rowOf(page, "Users", u).getByRole("button", { name: "Thao tác khác" }).click();

test("CR-199 B (a) · người đã nghỉ chỉ có «Mở lại tài khoản»: thiếu lý do không gửi, có lý do ⇒ mật khẩu tạm bắt đổi, mật khẩu cũ hỏng, đóng hộp thì mật khẩu biến khỏi DOM", async ({
  page,
}) => {
  await binhLocks(USER_ID.lan);
  await asEvolu(page);
  await openMenu(page, "lan");
  await expect(page.getByRole("menuitem", { name: "Mở khoá", exact: true })).toHaveCount(0);
  await expect(page.getByRole("menuitem", { name: "Reset mật khẩu", exact: true })).toHaveCount(0);
  let sent = 0;
  page.on("request", (r) => {
    if (/\/company\/staff\/[^/]+\/reopen/.test(r.url())) sent++;
  });
  await page.getByRole("menuitem", { name: "Mở lại tài khoản", exact: true }).click();
  const ask = page.getByRole("dialog", { name: "Mở lại tài khoản lan?" });
  const submit = ask.getByRole("button", { name: "Mở lại tài khoản", exact: true });
  await submit.click();
  await expect(ask.getByText("Nhập lý do hỗ trợ.")).toBeVisible();
  expect(sent).toBe(0);
  await ask.getByRole("textbox", { name: "Lý do hỗ trợ" }).fill("Khách gọi: khoá nhầm");
  await submit.click();
  const pw = page.getByRole("textbox", { name: "Mật khẩu tạm" });
  await expect(pw).toBeVisible();
  const temp = await pw.inputValue();
  expect(sent).toBe(1);
  const old = await post("/auth/login", { tenant_key: "acme", username: "lan", password: PW });
  expect(old.status).toBeGreaterThanOrEqual(400);
  const fresh = await post("/auth/login", { tenant_key: "acme", username: "lan", password: temp });
  expect(fresh.json.status).toBe("password_change_required");
  // Đóng hộp: hộp hỏi «chưa sao chép», chọn đóng; sau đó mật khẩu không còn trong DOM.
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button").last().click();
  await expect(page.getByRole("textbox", { name: "Mật khẩu tạm" })).toHaveCount(0);
  expect((await page.content()).includes(temp)).toBe(false);
  await expect(rowOf(page, "Users", "lan").getByText("Đã khoá")).toHaveCount(0);
});

test("CR-199 B (b) · cấp lại mật khẩu cho người đang hoạt động phải có lý do", async ({ page }) => {
  await asEvolu(page);
  await openMenu(page, "chi");
  await page.getByRole("menuitem", { name: "Reset mật khẩu", exact: true }).click();
  const ask = page.getByRole("dialog", { name: "Cấp lại mật khẩu cho chi?" });
  await ask.getByRole("button", { name: "Cấp lại mật khẩu", exact: true }).click();
  await expect(ask.getByText("Nhập lý do hỗ trợ.")).toBeVisible();
  await ask.getByRole("textbox", { name: "Lý do hỗ trợ" }).fill("Khách quên mật khẩu");
  await ask.getByRole("button", { name: "Cấp lại mật khẩu", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Mật khẩu tạm" })).toBeVisible();
});

test("CR-199 B (d) · gọi thẳng /admin/users/:id/unlock cho người đã nghỉ của công ty khách ⇒ 409 USE_REOPEN (cần lát máy chủ)", async () => {
  await binhLocks(USER_ID.em);
  const a = seedAdmin();
  const tok = await tokenOf("platform", a.username, a.password);
  const r = await post(`/admin/users/${USER_ID.em}/unlock`, {}, tok);
  expect(r.status).toBe(409);
  expect(JSON.stringify(r.json)).toContain("USE_REOPEN");
});

test("CR-199 B (e) · 390px: hộp «Mở lại tài khoản» không tràn, nút ≥ 44px, sáng và tối đều đọc được", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await asEvolu(page);
    await openMenu(page, "em");
    await page.getByRole("menuitem", { name: "Mở lại tài khoản", exact: true }).click();
    const ask = page.getByRole("dialog", { name: "Mở lại tài khoản em?" });
    await expect(ask).toBeVisible();
    const box = await ask
      .getByRole("button", { name: "Mở lại tài khoản", exact: true })
      .boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    await page.keyboard.press("Escape");
    await expect(ask).toHaveCount(0);
  }
});
