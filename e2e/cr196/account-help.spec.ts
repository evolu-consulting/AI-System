// biome-ignore-all lint/suspicious/noUndeclaredEnvVars: biến e2e/test, không ảnh hưởng cache build
// CR-196 (lát cr196-account-help, đổi theo Q11 ở lát cr196-reset-admin-only) · «Cấp lại mật khẩu tạm» ở CÔNG TY › Nhân viên (Q5–Q11, BR-NV-8).
// Người thao tác `Hạnh Quản Trị` (nhóm riêng: Phân quyền: Quản trị + Nhân viên: Quản trị) KHÔNG phải người tạo dữ liệu (An tạo qua API) — N2.
// `Nhã Nhân Sự` chỉ có Nhân viên: Quản trị (Phân quyền: Không) ⇒ không có mục này.
// Mọi đối tượng do spec tự tạo trong công ty `slice` (tên đăng nhập `ah.*`), không đụng người dùng của spec khác.
// Không in mật khẩu/mật khẩu tạm: chỉ so sánh trả về boolean hoặc mã trạng thái.
import { type Browser, type Page, test } from "@playwright/test";
import {
  API,
  api,
  CO,
  envOf,
  expect,
  goCompany,
  loginAs,
  PW,
  toast,
  userIdOf,
  WHO,
} from "./_cr196-kit";

test.describe.configure({ mode: "serial" });

const E = envOf(CO.slice);
const NEW_PW = `${PW}-Moi1`;
const JSON_HEADERS = { "content-type": "application/json", "X-App": "admin" };

const P = {
  op: { u: "ah.vien", name: "Hạnh Quản Trị" },
  hr: { u: "ah.nhs", name: "Nhã Nhân Sự" },
  dang: { u: "ah.dang", name: "Lan Đăng Nhập" },
  huy: { u: "ah.huy", name: "Mai Huỷ Thử" },
  co: { u: "ah.co", name: "Cúc Cờ Cũ" },
  cao: { u: "ah.cao", name: "Đạt Cao Hơn" },
} as const;
const ROLE = {
  op: "Quản trị AH",
  hr: "Hỗ trợ nhân sự AH",
  low: "Thành viên AH",
  high: "Trưởng nhóm AH",
} as const;

type Json = Record<string, unknown>;
async function authPost(path: string, body: unknown, token?: string) {
  const r = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { ...JSON_HEADERS, ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  const text = await r.text();
  return { status: r.status, json: (text ? JSON.parse(text) : {}) as Json };
}
const mail = (p: { u: string }) => `${p.u}@e2e-cr196.test`;
const loginApi = (user: string, password: string) =>
  authPost("/auth/login", { tenant_key: E.tenantKey, username: user, password });

/** Đăng nhập lần đầu bằng mật khẩu tạm, đổi sang mật khẩu mới; trả access token của phiên có được. */
async function firstLogin(user: string, temp: string): Promise<string> {
  const a = await loginApi(user, temp);
  if (a.json.status !== "password_change_required")
    throw new Error(`${user}: không bắt đổi mật khẩu`);
  const b = await authPost("/auth/change-password", {
    change_token: a.json.change_token,
    new_password: NEW_PW,
  });
  if (b.status !== 200 || typeof b.json.access_token !== "string")
    throw new Error(`${user}: đổi mật khẩu lần đầu → ${b.status}`);
  return b.json.access_token;
}

async function ensureRole(name: string, levels: Json): Promise<string> {
  const r = await api(CO.slice, WHO.an, "POST", "/admin/company/roles", {
    name: { vi: name, en: name },
    levels,
  });
  if (r.status >= 300) throw new Error(`tạo nhóm «${name}» → ${r.status}`);
  return String(r.json.id);
}

async function createStaff(
  p: { u: string; name: string },
  role: string,
  email?: string,
): Promise<string> {
  const r = await api(CO.slice, WHO.an, "POST", "/admin/company/staff", {
    display_name: p.name,
    username: p.u,
    role_id: role,
    email: email ?? mail(p), // CR-197 Q1: email bắt buộc khi thêm nhân viên
  });
  if (r.status !== 201 && r.status !== 200) throw new Error(`tạo ${p.u} → ${r.status}`);
  return String(r.json.temp_password);
}

async function uiLogin(page: Page, user: string, password: string): Promise<void> {
  await page.goto(`${E.cw}/login`);
  await page.getByRole("textbox", { name: "Mã công ty" }).fill(E.tenantKey);
  await page.getByRole("textbox", { name: "Tên đăng nhập hoặc email" }).fill(user);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
}

async function ctxPage(browser: Browser, w = 1440): Promise<Page> {
  return (
    await browser.newContext({
      baseURL: E.cw,
      locale: "vi-VN",
      viewport: { width: w, height: 900 },
    })
  ).newPage();
}

async function openMembers(page: Page): Promise<void> {
  await uiLogin(page, P.op.u, NEW_PW);
  await expect(page.getByRole("heading", { name: "Tổng quan", level: 1 })).toBeVisible({
    timeout: 30_000,
  });
  await goCompany(page, "/company/staff?tab=members");
  await expect(page.getByTestId("company-staff-tab")).toBeVisible({ timeout: 30_000 });
}

const menuOf = (page: Page, u: string) => page.getByTestId(`staff-menu-${u}`);
const item = (page: Page, name: string) => page.getByRole("menuitem", { name, exact: true });
const resetItem = "Cấp lại mật khẩu tạm";
const confirmOf = (page: Page, title: string) => page.getByRole("alertdialog", { name: title });
const resetTitle = (n: string) => `Cấp lại mật khẩu tạm cho ${n}?`;
/** Đếm POST tới đường dẫn khớp `re` (cả khi chưa có phản hồi). */
function countPosts(page: Page, re: RegExp): () => number {
  let n = 0;
  page.on("request", (r) => {
    if (r.method() === "POST" && re.test(r.url())) n++;
  });
  return () => n;
}
const RESET_RE = /\/company\/staff\/[^/]+\/reset-password/;
const isReset = (r: { request: () => { method: () => string }; url: () => string }) =>
  r.request().method() === "POST" && RESET_RE.test(r.url());

let op: Page;
let hrPage: Page; // phiên của người chỉ có Nhân viên: Quản trị
let hrToken: string;
let t1: Page; // phiên thật của người đã đăng nhập (đối tượng cấp lại mật khẩu)

test.beforeAll(async ({ browser }) => {
  const roleOp = await ensureRole(ROLE.op, {
    contracts: "read",
    staff: "admin",
    perm: "admin",
    task: "own",
  });
  const roleHr = await ensureRole(ROLE.hr, {
    contracts: "read",
    staff: "admin",
    perm: "none",
    task: "own",
  });
  const roleLow = await ensureRole(ROLE.low, {
    contracts: "read",
    staff: "view",
    perm: "none",
    task: "own",
  });
  const roleHigh = await ensureRole(ROLE.high, {
    contracts: "read",
    staff: "view",
    perm: "none",
    task: "all",
  });
  // Người thao tác: đổi mật khẩu lần đầu, đặt tiếng Việt (người tạo sau khi dựng công ty mặc định 'en').
  const setVi = async (token: string) => {
    const loc = await fetch(`${API}/auth/me`, {
      method: "PATCH",
      headers: { ...JSON_HEADERS, authorization: `Bearer ${token}` },
      body: JSON.stringify({ locale: "vi" }),
    });
    if (loc.status >= 300) throw new Error(`đặt ngôn ngữ → ${loc.status}`);
  };
  await setVi(await firstLogin(P.op.u, await createStaff(P.op, roleOp, mail(P.op))));
  hrToken = await firstLogin(P.hr.u, await createStaff(P.hr, roleHr));
  await setVi(hrToken);
  // Đối tượng đã đăng nhập (có phiên trình duyệt thật).
  await firstLogin(P.dang.u, await createStaff(P.dang, roleLow));
  t1 = await ctxPage(browser);
  await uiLogin(t1, P.dang.u, NEW_PW);
  await expect(t1).not.toHaveURL(/\/login/, { timeout: 30_000 });
  // Đối tượng khác (đã đăng nhập, không cần phiên mở).
  await firstLogin(P.huy.u, await createStaff(P.huy, roleLow));
  await firstLogin(P.co.u, await createStaff(P.co, roleLow, mail(P.co)));
  await firstLogin(P.cao.u, await createStaff(P.cao, roleHigh));
  op = await ctxPage(browser);
  await openMembers(op);
});

/** Đưa người spec này tạo về nhóm thường để `slice` dùng chung không còn quản trị/HR thừa (roles.spec hạ Phân quyền cần công ty hết quản trị). */
async function demoteLeftovers(): Promise<void> {
  const roles = (await api(CO.slice, WHO.an, "GET", "/admin/company/roles")).json as unknown as {
    items: { id: string; name: { vi: string } }[];
  };
  const lowId = roles.items.find((r) => r.name.vi === ROLE.low)?.id;
  const list = async () =>
    (await api(CO.slice, WHO.an, "GET", "/admin/company/staff?limit=100")).json as unknown as {
      items: { user_id: string; username: string; role: { name: string } | null }[];
    };
  const rows = (await list()).items.filter((x) =>
    ([P.op.u, P.co.u, P.hr.u] as string[]).includes(x.username),
  );
  if (rows.length === 0) return; // chưa ai được tạo
  if (!lowId) throw new Error(`dọn: không thấy nhóm «${ROLE.low}»`);
  for (const x of rows) {
    const r = await api(CO.slice, WHO.an, "PUT", `/admin/company/members/${x.user_id}/role`, {
      role_id: lowId,
    });
    if (r.status !== 200) throw new Error(`dọn: đưa ${x.username} về nhóm thường → ${r.status}`);
  }
  const left = (await list()).items.filter(
    (x) => ([P.op.u, P.co.u, P.hr.u] as string[]).includes(x.username) && x.role?.name !== ROLE.low,
  );
  if (left.length > 0)
    throw new Error(`dọn: còn ${left.map((x) => x.username).join(", ")} chưa về nhóm thường`);
}

test.afterAll(async () => {
  try {
    await demoteLeftovers();
  } finally {
    for (const pg of [op, t1, hrPage])
      await pg
        ?.context()
        .close()
        .catch(() => undefined);
  }
});

test("CR-196 Q5 · Huỷ ở hộp xác nhận ⇒ không có request POST cấp lại, hộp đóng, không hiện mật khẩu", async () => {
  const posts = countPosts(op, RESET_RE);
  await menuOf(op, P.huy.u).click();
  await item(op, resetItem).click();
  const dlg = confirmOf(op, resetTitle(P.huy.name));
  await expect(dlg).toBeVisible();
  await expect(dlg).toContainText(P.huy.name);
  await dlg.getByRole("button", { name: "Huỷ", exact: true }).click();
  await expect(dlg).toHaveCount(0);
  await expect(op.getByTestId("temp-password")).toHaveCount(0);
  expect(posts()).toBe(0);
});

test("CR-196 Q5 · cấp lại mật khẩu tạm cho người ĐÃ đăng nhập: đúng một POST, hiện một lần, đóng rồi biến mất", async () => {
  const posts = countPosts(op, RESET_RE);
  await menuOf(op, P.dang.u).click();
  await item(op, resetItem).click();
  const dlg = confirmOf(op, resetTitle(P.dang.name));
  await expect(dlg).toBeVisible();
  const done = op.waitForResponse(isReset);
  await dlg.getByRole("button", { name: "Cấp lại mật khẩu", exact: true }).click();
  expect((await done).status()).toBe(200);
  await expect(toast(op, `Đã cấp lại mật khẩu tạm cho ${P.dang.name}.`)).toBeVisible();
  const box = op.getByTestId("temp-password");
  await expect(box).toBeVisible();
  const temp = (await box.innerText()).trim();
  expect(temp.length).toBeGreaterThanOrEqual(8);
  expect(posts()).toBe(1);
  // Mật khẩu chỉ nằm trong hộp: đóng rồi thì không còn ở đâu trong trang.
  await op
    .getByRole("dialog", { name: `Mật khẩu tạm mới của ${P.dang.name}` })
    .getByRole("button", { name: "Đóng" })
    .first()
    .click();
  await expect(op.getByTestId("temp-password")).toHaveCount(0);
  expect((await op.content()).includes(temp)).toBe(false);
  // Phiên cũ của người đó bị đăng xuất ở thao tác kế (tải lại ⇒ không làm mới được phiên).
  await t1.reload();
  await expect(t1).toHaveURL(/\/login/, { timeout: 30_000 });
  // Mật khẩu cũ hỏng.
  expect((await loginApi(P.dang.u, NEW_PW)).status).toBe(401);
  // Mật khẩu tạm đăng nhập được và bị bắt đổi mật khẩu.
  const again = await ctxPage(op.context().browser() as Browser);
  await uiLogin(again, P.dang.u, temp);
  await expect(again.getByRole("heading", { name: "Đặt mật khẩu mới" })).toBeVisible();
  await again.context().close();
});

test("CR-197 mục 1 · BR-NV-8 · dòng của mình không có mục «Cấp lại mật khẩu tạm», dòng quản trị công ty khác: mục mờ kèm lý do «Nhờ đội Evolu»", async () => {
  await menuOf(op, P.op.u).click();
  await expect(item(op, "Chuyển phòng ban")).toBeVisible(); // menu đã mở (không phải kiểm rỗng)
  await expect(item(op, resetItem)).toHaveCount(0);
  await op.keyboard.press("Escape");
  await menuOf(op, WHO.an).click();
  const dim = item(op, resetItem);
  await expect(dim).toHaveAttribute("aria-disabled", "true");
  await expect(dim).toContainText("Nhờ đội Evolu");
  // Bấm, rồi Enter, rồi Space: menu vẫn mở (không đóng) và không có hộp xác nhận.
  await dim.click({ force: true });
  await expect(item(op, "Chuyển phòng ban")).toBeVisible();
  await dim.focus();
  for (const key of ["Enter", "Space"]) {
    await op.keyboard.press(key);
    await expect(item(op, "Chuyển phòng ban")).toBeVisible();
  }
  await expect(op.getByTestId("account-confirm")).toHaveCount(0);
  await op.keyboard.press("Escape");
});

test("CR-196 Q11 · người có mức Việc cao hơn nay CÓ mục «Cấp lại mật khẩu tạm»", async () => {
  await menuOf(op, P.cao.u).click();
  await expect(item(op, resetItem)).toBeVisible();
  await op.keyboard.press("Escape");
});

test("CR-196 Q11 · BR-NV-8 · người chỉ có Nhân viên: Quản trị: menu ⋯ có «Chuyển phòng ban», không có «Cấp lại mật khẩu tạm», gọi thẳng cả hai API đều 403", async ({
  browser,
}) => {
  hrPage = await ctxPage(browser);
  await uiLogin(hrPage, P.hr.u, NEW_PW);
  await expect(hrPage.getByRole("heading", { name: "Tổng quan", level: 1 })).toBeVisible({
    timeout: 30_000,
  });
  await goCompany(hrPage, "/company/staff?tab=members");
  await expect(hrPage.getByTestId(`staff-row-${P.huy.u}`)).toBeVisible({ timeout: 30_000 });
  await menuOf(hrPage, P.huy.u).click();
  await expect(item(hrPage, "Chuyển phòng ban")).toBeVisible();
  await expect(item(hrPage, resetItem)).toHaveCount(0);
  await hrPage.keyboard.press("Escape");
  const id = await userIdOf(CO.slice, P.huy.u);
  expect((await authPost(`/admin/company/staff/${id}/reset-password`, {}, hrToken)).status).toBe(
    403,
  );
  expect((await authPost(`/admin/users/${id}/reset-password`, {}, hrToken)).status).toBe(403);
});

test("CR-196 Q11 · người chỉ xem (không có Nhân viên: Quản trị): không có menu ⋯", async ({
  browser,
}) => {
  const page = await ctxPage(browser);
  await loginAs(page, CO.slice, WHO.quan);
  await goCompany(page, "/company/staff?tab=members");
  await expect(page.getByTestId("company-staff-tab")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId(`staff-row-${P.dang.u}`)).toBeVisible();
  await expect(page.locator("[data-testid^=staff-menu-]")).toHaveCount(0);
  await page.context().close();
});

test("CR-196 Q11 · cờ cũ: đối tượng bị nâng lên quản trị công ty sau khi mở danh sách ⇒ câu lỗi nghiệp vụ, không hiện mật khẩu, danh sách nạp lại, mục biến mất", async () => {
  await menuOf(op, P.co.u).click();
  await expect(item(op, resetItem)).toBeVisible(); // cờ còn bật theo danh sách đang mở
  await op.keyboard.press("Escape");
  // Người khác (An) nâng nhóm quyền của đối tượng qua API, danh sách của Hạnh chưa nạp lại.
  const high = (await api(CO.slice, WHO.an, "GET", "/admin/company/roles")).json as unknown as {
    items: { id: string; name: { vi: string } }[];
  };
  const highId = high.items.find((r) => r.name.vi === ROLE.op)?.id;
  const uid = (
    (await api(CO.slice, WHO.an, "GET", "/admin/company/staff?limit=100")).json as unknown as {
      items: { user_id: string; username: string }[];
    }
  ).items.find((x) => x.username === P.co.u)?.user_id;
  const put = await api(CO.slice, WHO.an, "PUT", `/admin/company/members/${uid}/role`, {
    role_id: highId,
  });
  expect(put.status).toBe(200);
  await menuOf(op, P.co.u).click();
  await item(op, resetItem).click();
  const dlg = confirmOf(op, resetTitle(P.co.name));
  const done = op.waitForResponse(isReset);
  await dlg.getByRole("button", { name: "Cấp lại mật khẩu", exact: true }).click();
  expect((await done).status()).toBe(403);
  // Toast lỗi render role="alert" (không phải "status" như toast thành công).
  await expect(
    op
      .getByRole("alert")
      .filter({ hasText: "Đây là tài khoản quản trị công ty. Nhờ đội Evolu." })
      .first(),
  ).toBeVisible();
  await expect(op.getByTestId("temp-password")).toHaveCount(0);
  await expect(dlg).toHaveCount(0);
  // Danh sách đã nạp lại ⇒ mục biến mất.
  await expect(async () => {
    await menuOf(op, P.co.u).click();
    await expect(item(op, "Chuyển phòng ban")).toBeVisible({ timeout: 2_000 });
    await expect(item(op, resetItem)).toHaveAttribute("aria-disabled", "true", { timeout: 2_000 });
  }).toPass({ timeout: 20_000 });
  await op.keyboard.press("Escape");
});

test("CR-196 Q5 · điện thoại 390px: nút ⋯, mục menu, nút xác nhận cao ≥ 44px, trang không tràn ngang", async ({
  browser,
}) => {
  const page = await ctxPage(browser, 390);
  await uiLogin(page, P.op.u, NEW_PW);
  await expect(page.getByRole("heading", { name: "Tổng quan", level: 1 })).toBeVisible({
    timeout: 30_000,
  });
  await goCompany(page, "/company/staff?tab=members");
  await expect(page.getByTestId(`staff-row-${P.huy.u}`)).toBeVisible({ timeout: 30_000 });
  const overflow = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
  const size = async (l: ReturnType<Page["locator"]>) => {
    const b = await l.boundingBox();
    return { w: b?.width ?? 0, h: b?.height ?? 0 };
  };
  expect(await overflow()).toBeLessThanOrEqual(0);
  const trigger = menuOf(page, P.huy.u);
  expect((await size(trigger)).h).toBeGreaterThanOrEqual(44);
  expect((await size(trigger)).w).toBeGreaterThanOrEqual(44);
  await trigger.click();
  const mi = item(page, resetItem);
  await expect(mi).toBeVisible();
  expect((await size(mi)).h).toBeGreaterThanOrEqual(44);
  await mi.click();
  const dlg = confirmOf(page, resetTitle(P.huy.name));
  await expect(dlg).toBeVisible();
  const ok = dlg.getByRole("button", { name: "Cấp lại mật khẩu", exact: true });
  // Hộp có hiệu ứng mở: chờ kích thước ổn định rồi mới đo.
  await expect.poll(async () => (await size(ok)).h).toBeGreaterThanOrEqual(44);
  expect((await size(ok)).w).toBeGreaterThanOrEqual(44);
  expect(await overflow()).toBeLessThanOrEqual(0);
  await dlg.getByRole("button", { name: "Huỷ", exact: true }).click();
  await expect(dlg).toHaveCount(0);
  await page.context().close();
});
