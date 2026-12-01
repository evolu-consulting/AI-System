// biome-ignore-all lint/suspicious/noUndeclaredEnvVars: biến e2e/test, không ảnh hưởng cache build
// CR-199 B (Q14) · đội Evolu (platform_admin) mở lại / cấp lại mật khẩu cho nhân viên công ty khách ở Admin: bắt «Lý do hỗ trợ», mật khẩu tạm hiện một lần.
// Chạy: cấu hình gốc `playwright.config.ts` (admin-web + admin-api thật, DB test), vd
//   powershell -File deploy/evotest/run-tests.ps1 -Step e2e -Filter "e2e/cr199-evolu-support.spec.ts e2e/users.spec.ts"
// N2: người tạo và cho nghỉ/khoá là `binh` (quản trị công ty acme, qua API); người mở lại là platform_admin (UI).
// Mỗi ca tự dựng người của mình (tên riêng), không phụ thuộc ca khác. Ca (d) cần lát máy chủ `cr199-evolu-api` (chạy SAU khi gộp).
// Không in mật khẩu ra log, tên ca hay ảnh; ca có mật khẩu đóng hộp trước khi khẳng định cuối. Nếu cấu hình tự chụp ảnh khi lỗi, ảnh có thể
// chứa mật khẩu tạm đang hiện: giới hạn còn lại, chạy với `--screenshot=off` (run-tests.ps1) cho spec này.
// Ca (c) đối tác: KHÔNG dựng ở e2e (cần tổ chức đối tác ngoài, xem `partners.spec.ts`); phủ bằng unit `lib/support-action.test.ts`
// (kind=external ⇒ không phải đối tượng) và `lib/status.test.ts` (đối tác đã vô hiệu: không hành động nào).
import { expect, type Page, test } from "@playwright/test";
import { loginToShell, PW, resetFixture, rowOf, seedAdmin } from "./support/helpers";

test.describe.configure({ mode: "serial" });
test.beforeAll(() => resetFixture());

const API = process.env.E2E_API_URL ?? "http://localhost:3001";
type Json = Record<string, unknown>;

async function call(method: string, path: string, body?: unknown, token?: string) {
  const r = await fetch(`${API}${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      "X-App": "admin",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await r.text();
  return { status: r.status, json: (text ? JSON.parse(text) : {}) as Json };
}
const login = (tenant: string, username: string, password: string) =>
  call("POST", "/auth/login", { tenant_key: tenant, username, password });
const tokenOf = async (tenant: string, username: string, password: string) =>
  String((await login(tenant, username, password)).json.access_token);
const binhToken = () => tokenOf("acme", "binh", PW);
const evoluToken = () => {
  const a = seedAdmin();
  return tokenOf("platform", a.username, a.password);
};

/** Quản trị công ty acme tạo một người (tên riêng của ca); `admin` ⇒ từng là quản trị rồi hạ về thành viên. */
async function binhCreates(username: string, opts: { admin?: boolean } = {}): Promise<string> {
  const tok = await binhToken();
  const email = `${username}@acme.test`;
  const c = await call(
    "POST",
    "/admin/users",
    {
      username,
      display_name: `Người ${username}`,
      email,
      role: opts.admin ? "tenant_admin" : "member",
      locale: "vi",
    },
    tok,
  );
  expect(c.status).toBe(201);
  const user = c.json.user as { id: string; version: number };
  if (opts.admin) {
    const p = await call(
      "PATCH",
      `/admin/users/${user.id}`,
      { version: user.version, role: "member" },
      tok,
    );
    expect(p.status).toBe(200);
  }
  return user.id;
}
/** Quản trị công ty cho nghỉ/khoá (cùng một đường: `active=false`). */
const binhLocks = async (id: string) =>
  expect((await call("POST", `/admin/users/${id}/lock`, {}, await binhToken())).status).toBe(200);

const asEvolu = async (page: Page, tenant = "acme") => {
  const a = seedAdmin();
  await loginToShell(page, "platform", a.username, a.password);
  await page.goto(`/users?tenant=${tenant}`);
  await expect(page.getByRole("table", { name: "Users" })).toBeVisible();
};
const menuBtn = (page: Page, u: string) =>
  rowOf(page, "Users", u).getByRole("button", { name: "Thao tác khác" });
const openMenu = (page: Page, u: string) => menuBtn(page, u).click();

/** Dòng nhật ký công ty (đọc bằng token QUẢN TRỊ CÔNG TY) của một người. */
async function auditOf(id: string) {
  const r = await call(
    "GET",
    `/admin/audit?entity_id=${id}&limit=50`,
    undefined,
    await binhToken(),
  );
  expect(r.status).toBe(200);
  return (r.json.items ?? []) as { action: string; summary?: Json | null }[];
}
const supportRows = async (id: string) =>
  (await auditOf(id)).filter((x) => x.summary?.support === true);

/** Mở hộp mật khẩu tạm: đọc mật khẩu (không in), trả về để so sánh. */
async function readTemp(page: Page): Promise<string> {
  const pw = page.getByRole("textbox", { name: "Mật khẩu tạm" });
  await expect(pw).toBeVisible();
  return pw.inputValue();
}
/** Đóng hộp mật khẩu: tìm nút theo tên; nếu hỏi «chưa sao chép» thì xác nhận đóng. */
async function closeTemp(page: Page, temp: string) {
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  const ask = page.getByRole("alertdialog");
  if (await ask.isVisible().catch(() => false)) {
    await ask.getByRole("button", { name: /^(Vẫn đóng|Đóng)$/ }).click();
    await expect(ask).toBeHidden();
  }
  await expect(page.getByRole("textbox", { name: "Mật khẩu tạm" })).toHaveCount(0);
  expect((await page.content()).includes(temp)).toBe(false);
}

async function reopenVia(page: Page, u: string, reason: string) {
  await openMenu(page, u);
  await page.getByRole("menuitem", { name: "Mở lại tài khoản", exact: true }).click();
  const ask = page.getByRole("dialog", { name: `Mở lại tài khoản ${u}?` });
  await ask.getByRole("textbox", { name: "Lý do hỗ trợ" }).fill(reason);
  await ask.getByRole("button", { name: "Mở lại tài khoản", exact: true }).click();
  await expect(ask).toBeHidden();
}

test("CR-199 B (a) · người đã nghỉ chỉ có «Mở lại tài khoản»: thiếu lý do không gửi, có lý do ⇒ mật khẩu tạm bắt đổi, mật khẩu cũ hỏng, đóng hộp thì mật khẩu biến khỏi DOM", async ({
  page,
}) => {
  const id = await binhCreates("cr199.nghi");
  await binhLocks(id);
  await asEvolu(page);
  await openMenu(page, "cr199.nghi");
  await expect(page.getByRole("menuitem", { name: "Mở khoá", exact: true })).toHaveCount(0);
  await expect(
    page.getByRole("menuitem", { name: "Cấp lại mật khẩu tạm", exact: true }),
  ).toHaveCount(0);
  let sent = 0;
  page.on("request", (r) => {
    if (/\/company\/staff\/[^/]+\/reopen/.test(r.url())) sent++;
  });
  await page.getByRole("menuitem", { name: "Mở lại tài khoản", exact: true }).click();
  const ask = page.getByRole("dialog", { name: "Mở lại tài khoản cr199.nghi?" });
  const submit = ask.getByRole("button", { name: "Mở lại tài khoản", exact: true });
  await submit.click();
  await expect(ask.getByText("Nhập lý do hỗ trợ.")).toBeVisible();
  expect(sent).toBe(0);
  await ask.getByRole("textbox", { name: "Lý do hỗ trợ" }).fill("Khách gọi: khoá nhầm");
  await submit.click();
  // Focus phải nằm TRONG hộp mật khẩu khi nó mở; hộp lý do đã đóng hẳn.
  const temp = await readTemp(page);
  await expect(ask).toBeHidden();
  const pwBox = page
    .getByRole("dialog")
    .filter({ has: page.getByRole("textbox", { name: "Mật khẩu tạm" }) });
  await expect(pwBox.locator(":focus")).toHaveCount(1);
  expect(sent).toBe(1);
  const old = await login("acme", "cr199.nghi", PW);
  expect(old.status).toBeGreaterThanOrEqual(400);
  const fresh = await login("acme", "cr199.nghi", temp);
  expect(fresh.json.status).toBe("password_change_required");
  await closeTemp(page, temp);
  // Sau khi đóng hộp mật khẩu, focus về nút ⋯ của hàng.
  await expect(menuBtn(page, "cr199.nghi")).toBeFocused();
  await expect(rowOf(page, "Users", "cr199.nghi").getByText("Đã khoá")).toHaveCount(0);
  // Nhật ký công ty (token quản trị công ty): đúng MỘT dòng hỗ trợ, có lý do, không có mật khẩu.
  const rows = await supportRows(id);
  expect(rows.length).toBe(1);
  expect(rows[0]?.summary?.support_reason).toBe("Khách gọi: khoá nhầm");
  expect(JSON.stringify(rows).includes(temp)).toBe(false);
});

test("CR-199 B (a2) · Huỷ hộp lý do trả focus về nút ⋯ của hàng, không gửi gì", async ({
  page,
}) => {
  const id = await binhCreates("cr199.huy");
  await binhLocks(id);
  await asEvolu(page);
  await openMenu(page, "cr199.huy");
  await page.getByRole("menuitem", { name: "Mở lại tài khoản", exact: true }).click();
  const ask = page.getByRole("dialog", { name: "Mở lại tài khoản cr199.huy?" });
  await ask.getByRole("textbox", { name: "Lý do hỗ trợ" }).fill("chưa gửi");
  await ask.getByRole("button", { name: "Huỷ", exact: true }).click();
  await expect(ask).toBeHidden();
  await expect(menuBtn(page, "cr199.huy")).toBeFocused();
  expect((await supportRows(id)).length).toBe(0);
});

test("CR-199 B (b2) · người chỉ bị khoá, không cho nghỉ, cũng đi đường «Mở lại tài khoản» có lý do và về nhóm Nhân viên", async ({
  page,
}) => {
  const id = await binhCreates("cr199.khoa");
  await binhLocks(id);
  await asEvolu(page);
  await reopenVia(page, "cr199.khoa", "Khách báo bị khoá nhầm");
  const temp = await readTemp(page);
  await closeTemp(page, temp);
  const staff = (await call("GET", "/admin/company/staff?limit=100", undefined, await binhToken()))
    .json.items as { username: string; role?: { name?: string } }[];
  expect(staff.find((s) => s.username === "cr199.khoa")?.role?.name).toBe("Nhân viên");
  expect((await supportRows(id)).length).toBe(1);
});

test("CR-199 B (b3) · người TỪNG là quản trị rồi hạ xuống: Evolu vẫn mở lại được (Q14), về nhóm Nhân viên", async ({
  page,
}) => {
  const id = await binhCreates("cr199.cuqt", { admin: true });
  await binhLocks(id);
  await asEvolu(page);
  await reopenVia(page, "cr199.cuqt", "Quản trị cũ quay lại");
  const temp = await readTemp(page);
  await closeTemp(page, temp);
  const staff = (await call("GET", "/admin/company/staff?limit=100", undefined, await binhToken()))
    .json.items as { username: string; role?: { name?: string } }[];
  expect(staff.find((s) => s.username === "cr199.cuqt")?.role?.name).toBe("Nhân viên");
});

test("CR-199 B (b) · cấp lại mật khẩu tạm cho người đang hoạt động phải có lý do, lý do vào nhật ký công ty", async ({
  page,
}) => {
  const id = await binhCreates("cr199.hd");
  await asEvolu(page);
  await openMenu(page, "cr199.hd");
  await page.getByRole("menuitem", { name: "Cấp lại mật khẩu tạm", exact: true }).click();
  const ask = page.getByRole("dialog", { name: "Cấp lại mật khẩu tạm cho cr199.hd?" });
  await ask.getByRole("button", { name: "Cấp lại mật khẩu", exact: true }).click();
  await expect(ask.getByText("Nhập lý do hỗ trợ.")).toBeVisible();
  await ask.getByRole("textbox", { name: "Lý do hỗ trợ" }).fill("Khách quên mật khẩu");
  await ask.getByRole("button", { name: "Cấp lại mật khẩu", exact: true }).click();
  await expect(ask).toBeHidden();
  const temp = await readTemp(page);
  await closeTemp(page, temp);
  const rows = await supportRows(id);
  expect(rows.length).toBe(1);
  expect(rows[0]?.summary?.support_reason).toBe("Khách quên mật khẩu");
  expect(JSON.stringify(rows).includes(temp)).toBe(false);
});

test("CR-199 B (c) · nhân viên Evolu (cùng công ty platform): khoá rồi mở khoá như cũ, không đòi lý do", async ({
  page,
}) => {
  const tok = await evoluToken();
  const c = await call(
    "POST",
    "/admin/users",
    {
      username: "cr199.evolu2",
      display_name: "Evolu Hai",
      email: "cr199.evolu2@evolu.test",
      role: "member",
      locale: "vi",
    },
    tok,
  );
  expect(c.status).toBe(201);
  const id = (c.json.user as { id: string }).id;
  try {
    await asEvolu(page, "platform");
    await openMenu(page, "cr199.evolu2");
    await page.getByRole("menuitem", { name: "Khoá", exact: true }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Khoá", exact: true }).click();
    await expect(rowOf(page, "Users", "cr199.evolu2").getByText("Đã khoá")).toBeVisible();
    await openMenu(page, "cr199.evolu2");
    await expect(page.getByRole("menuitem", { name: "Mở lại tài khoản" })).toHaveCount(0);
    await page.getByRole("menuitem", { name: "Mở khoá", exact: true }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Đã mở khoá cr199.evolu2" }),
    ).toBeVisible();
  } finally {
    await call("POST", `/admin/users/${id}/lock`, {}, tok); // dọn: người test không còn hoạt động
  }
});

test("CR-199 B (d) · gọi thẳng /admin/users/:id/unlock cho người đã nghỉ của công ty khách ⇒ 409 USE_REOPEN (cần lát máy chủ)", async () => {
  const id = await binhCreates("cr199.api");
  await binhLocks(id);
  const r = await call("POST", `/admin/users/${id}/unlock`, {}, await evoluToken());
  expect(r.status).toBe(409);
  expect(JSON.stringify(r.json)).toContain("USE_REOPEN");
});

const luminance = (rgb: string): number => {
  const m = rgb.match(/\d+(\.\d+)?/g)?.map(Number) ?? [255, 255, 255];
  return (0.2126 * (m[0] ?? 0) + 0.7152 * (m[1] ?? 0) + 0.0722 * (m[2] ?? 0)) / 255;
};

async function mobileTheme(page: Page, theme: "light" | "dark") {
  const id = await binhCreates(`cr199.m${theme}`);
  await binhLocks(id);
  await page.addInitScript((t) => localStorage.setItem("ai.theme", t), theme);
  await page.setViewportSize({ width: 390, height: 844 });
  await asEvolu(page);
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  if (theme === "dark") expect(luminance(bg)).toBeLessThan(0.4);
  else expect(luminance(bg)).toBeGreaterThan(0.6);
  await openMenu(page, `cr199.m${theme}`);
  await page.getByRole("menuitem", { name: "Mở lại tài khoản", exact: true }).click();
  const ask = page.getByRole("dialog", { name: `Mở lại tài khoản cr199.m${theme}?` });
  await expect(ask).toBeVisible();
  const box = await ask
    .getByRole("button", { name: "Mở lại tài khoản", exact: true })
    .boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  ).toBe(false);
  await page.keyboard.press("Escape");
  await expect(ask).toBeHidden();
  await expect(menuBtn(page, `cr199.m${theme}`)).toBeFocused();
}

test("CR-199 B (e) · 390px, giao diện light thật (ai.theme): hộp «Mở lại tài khoản» không tràn, nút ≥ 44px", async ({
  page,
}) => mobileTheme(page, "light"));

test("CR-199 B (e) · 390px, giao diện dark thật (ai.theme): hộp «Mở lại tài khoản» không tràn, nút ≥ 44px", async ({
  page,
}) => mobileTheme(page, "dark"));
