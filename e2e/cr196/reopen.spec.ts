// biome-ignore-all lint/suspicious/noUndeclaredEnvVars: biến e2e/test, không ảnh hưởng cache build
// CR-196 Q12 (BR-NV-2, BR-NV-4, BR-NG-6) · «Mở lại tài khoản» chỉ cho quản trị công ty (Phân quyền: Quản trị); người từng là quản trị chỉ Evolu mở lại.
// Người tạo dữ liệu là An (API); người thao tác là `ro.vien` (Phân quyền: Quản trị) và `ro.nhs` (chỉ Nhân viên: Quản trị) — N2.
// Công ty `off` (không phải `slice`): `roles.spec` cần An là quản trị DUY NHẤT của `slice` và `staff.spec` bấm dòng ĐẦU ở chip «Đã nghỉ» cần có «Mở lại tài khoản»,
// nên người đã nghỉ (kể cả người từng là quản trị) của spec này không được nằm ở `slice`. `off` chạy sau `offboard.spec` (thứ tự tên file, 1 worker).
// Quản trị/HR do spec tạo được đưa về nhóm thường trong `afterAll` (vẫn chạy khi ca đỏ).
// Không in mật khẩu/mật khẩu tạm: chỉ so sánh boolean hoặc mã trạng thái.
import { type Page, test } from "@playwright/test";
import { API, api, CO, envOf, expect, goCompany, toast, userIdOf, WHO } from "./_cr196-kit";

test.describe.configure({ mode: "serial" });

const E = envOf(CO.off);
const PW2 = `${E.pw}-Moi1`;
const JSON_HEADERS = { "content-type": "application/json", "X-App": "admin" };
const P = {
  op: { u: "ro.vien", name: "Viên Quản Trị" },
  hr: { u: "ro.nhs", name: "Nhàn Nhân Sự" },
  nghi: { u: "ro.nghi", name: "Nghỉ Thường" },
  trung: { u: "ro.trung", name: "Trùng Đã Nghỉ" },
  cu: { u: "ro.cu", name: "Cựu Quản Trị" },
  ha: { u: "ro.ha", name: "Hạ Quyền Đang Làm" },
} as const;
const ROLE = { op: "Quản trị RO", hr: "Hỗ trợ nhân sự RO", low: "Thành viên RO" } as const;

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
const loginApi = (user: string, password: string) =>
  authPost("/auth/login", { tenant_key: E.tenantKey, username: user, password });

async function firstLogin(user: string, temp: string): Promise<string> {
  const a = await loginApi(user, temp);
  if (a.json.status !== "password_change_required")
    throw new Error(`${user}: không bắt đổi mật khẩu`);
  const b = await authPost("/auth/change-password", {
    change_token: a.json.change_token,
    new_password: PW2,
  });
  if (b.status !== 200 || typeof b.json.access_token !== "string")
    throw new Error(`${user}: đổi mật khẩu lần đầu → ${b.status}`);
  return b.json.access_token;
}

async function ensureRole(name: string, levels: Json): Promise<string> {
  const r = await api(CO.off, WHO.an, "POST", "/admin/company/roles", {
    name: { vi: name, en: name },
    levels,
  });
  if (r.status >= 300) throw new Error(`tạo nhóm «${name}» → ${r.status}`);
  return String(r.json.id);
}
const mailOf = (p: { u: string }): string => `${p.u}@e2e-cr196.test`;
/** Người thuộc nhóm có Phân quyền: Quản trị phải có email (M1-R16) ⇒ truyền `email` cho mọi người vào nhóm quản trị. */
async function createStaff(
  p: { u: string; name: string },
  role: string,
  email?: string,
): Promise<string> {
  const r = await api(CO.off, WHO.an, "POST", "/admin/company/staff", {
    display_name: p.name,
    username: p.u,
    role_id: role,
    email: email ?? mailOf(p), // CR-197 Q1: email bắt buộc khi thêm nhân viên
  });
  if (r.status !== 201 && r.status !== 200)
    throw new Error(`tạo ${p.u} → ${r.status} ${errCode(r.json)}`);
  return String(r.json.temp_password);
}
/** Mã lỗi nghiệp vụ của phản hồi (không in nội dung). */
function errCode(j: Json): string {
  const e = j.error as { code?: unknown } | undefined;
  return typeof e?.code === "string" ? e.code : "";
}
async function setRoleId(u: string, roleId: string): Promise<void> {
  const r = await api(
    CO.off,
    WHO.an,
    "PUT",
    `/admin/company/members/${await userIdOf(CO.off, u)}/role`,
    { role_id: roleId },
  );
  if (r.status !== 200) throw new Error(`đổi nhóm ${u} → ${r.status} ${errCode(r.json)}`);
}
/** An cho nghỉ việc qua API thật (hub), người nhận lại là An. */
async function leave(u: string): Promise<void> {
  const [id, an] = [await userIdOf(CO.off, u), await userIdOf(CO.off, WHO.an)];
  const r = await api(
    CO.off,
    WHO.an,
    "POST",
    `/company/staff/${id}/offboard`,
    { receiver_id: an },
    "hub",
  );
  if (r.status !== 200) throw new Error(`cho nghỉ ${u} → ${r.status} ${errCode(r.json)}`);
}
type Row = { user_id: string; username: string; status: string; role: { name: string } | null };
async function rowOf(u: string): Promise<Row | undefined> {
  const j = (await api(CO.off, WHO.an, "GET", "/admin/company/staff?limit=100"))
    .json as unknown as {
    items: Row[];
  };
  return j.items.find((x) => x.username === u);
}

async function uiLogin(page: Page, user: string): Promise<void> {
  await page.goto(`${E.cw}/login`);
  await page.getByRole("textbox", { name: "Mã công ty" }).fill(E.tenantKey);
  await page.getByRole("textbox", { name: "Tên đăng nhập hoặc email" }).fill(user);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(PW2);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Tổng quan", level: 1 })).toBeVisible({
    timeout: 30_000,
  });
}
async function ctxPage(browser: import("@playwright/test").Browser): Promise<Page> {
  return (
    await browser.newContext({
      baseURL: E.cw,
      locale: "vi-VN",
      viewport: { width: 1440, height: 900 },
    })
  ).newPage();
}
async function openMembers(page: Page, user: string): Promise<void> {
  await uiLogin(page, user);
  await goCompany(page, "/company/staff?tab=members");
  await expect(page.getByTestId("company-staff-tab")).toBeVisible({ timeout: 30_000 });
}
const REOPEN = "Mở lại tài khoản";
const menuOf = (page: Page, u: string) => page.getByTestId(`staff-menu-${u}`);

let roleLow = "";
let opTok = "";
let hrTok = "";
const pages: Page[] = [];

test.beforeAll(async () => {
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
  roleLow = await ensureRole(ROLE.low, {
    contracts: "read",
    staff: "view",
    perm: "none",
    task: "own",
  });
  const setVi = async (token: string) => {
    const r = await fetch(`${API}/auth/me`, {
      method: "PATCH",
      headers: { ...JSON_HEADERS, authorization: `Bearer ${token}` },
      body: JSON.stringify({ locale: "vi" }),
    });
    if (r.status >= 300) throw new Error(`đặt ngôn ngữ → ${r.status}`);
  };
  opTok = await firstLogin(P.op.u, await createStaff(P.op, roleOp, mailOf(P.op)));
  await setVi(opTok);
  hrTok = await firstLogin(P.hr.u, await createStaff(P.hr, roleHr));
  await setVi(hrTok);
  await createStaff(P.nghi, roleLow);
  await createStaff(P.trung, roleLow);
  await createStaff(P.cu, roleOp, mailOf(P.cu)); // từng là quản trị…
  await setRoleId(P.cu.u, roleLow); // …bị hạ xuống nhóm thường rồi mới cho nghỉ
  for (const p of [P.nghi, P.trung, P.cu]) await leave(p.u);
  // Q13: người đang làm, từng là quản trị (có email), đã đăng nhập, rồi được An hạ xuống nhóm thường.
  await firstLogin(P.ha.u, await createStaff(P.ha, roleOp, mailOf(P.ha)));
  await setRoleId(P.ha.u, roleLow);
});

/**
 * Đưa mọi người ĐANG LÀM do spec này tạo (quản trị `op`, HR `hr`, `cu`/`ha` nếu chưa kịp hạ) về nhóm thường, kể cả khi `beforeAll` hỏng giữa chừng:
 * không để quản trị/HR thừa trong công ty dùng chung. Tìm nhóm thường theo tên (không dựa biến có thể chưa gán); người đã nghỉ bỏ qua.
 */
test.afterAll(async () => {
  try {
    const all = async () =>
      (
        (await api(CO.off, WHO.an, "GET", "/admin/company/staff?limit=100")).json as unknown as {
          items: Row[];
        }
      ).items.filter(
        (x) =>
          ([P.op.u, P.hr.u, P.cu.u, P.ha.u] as string[]).includes(x.username) &&
          x.status !== "left",
      );
    const todo = (await all()).filter((x) => x.role?.name !== ROLE.low);
    if (todo.length > 0) {
      const roles = (await api(CO.off, WHO.an, "GET", "/admin/company/roles")).json as unknown as {
        items: { id: string; name: { vi: string } }[];
      };
      const low = roles.items.find((r) => r.name.vi === ROLE.low)?.id;
      if (!low) throw new Error(`dọn: không thấy nhóm «${ROLE.low}»`);
      for (const x of todo) await setRoleId(x.username, low);
      const left = (await all()).filter((x) => x.role?.name !== ROLE.low);
      if (left.length > 0)
        throw new Error(`dọn: ${left.map((x) => x.username).join(", ")} chưa về nhóm thường`);
    }
  } finally {
    for (const pg of pages)
      await pg
        .context()
        .close()
        .catch(() => undefined);
  }
});

test("CR-196 Q12 · BR-NV-2 · người chỉ có Nhân viên: Quản trị: chip «Đã nghỉ» không có «Mở lại tài khoản», gọi thẳng reopen và unlock đều 403, người đó vẫn «Đã nghỉ»", async ({
  browser,
}) => {
  const page = await ctxPage(browser);
  pages.push(page);
  await openMembers(page, P.hr.u);
  await page.getByRole("button", { name: /^Đã nghỉ/ }).click();
  await expect(page.getByTestId(`staff-row-${P.nghi.u}`)).toBeVisible();
  if ((await menuOf(page, P.nghi.u).count()) > 0) await menuOf(page, P.nghi.u).click();
  await expect(page.getByRole("menuitem", { name: REOPEN })).toHaveCount(0);
  await page.keyboard.press("Escape");
  const id = await userIdOf(CO.off, P.nghi.u);
  expect((await authPost(`/admin/company/staff/${id}/reopen`, {}, hrTok)).status).toBe(403);
  expect((await authPost(`/admin/users/${id}/unlock`, {}, hrTok)).status).toBe(403);
  expect((await rowOf(P.nghi.u))?.status).toBe("left");
});

test("CR-196 Q12 · BR-NV-4 · người từng là quản trị đã bị hạ xuống nhóm thường rồi cho nghỉ: dòng không có «Mở lại tài khoản», gọi thẳng reopen và unlock ra 403 kể cả bằng quản trị công ty", async ({
  browser,
}) => {
  const page = await ctxPage(browser);
  pages.push(page);
  await openMembers(page, P.op.u);
  await page.getByRole("button", { name: /^Đã nghỉ/ }).click();
  await expect(page.getByTestId(`staff-row-${P.cu.u}`)).toBeVisible();
  if ((await menuOf(page, P.cu.u).count()) > 0) await menuOf(page, P.cu.u).click();
  await expect(page.getByRole("menuitem", { name: REOPEN })).toHaveCount(0);
  await page.keyboard.press("Escape");
  const id = await userIdOf(CO.off, P.cu.u);
  expect((await rowOf(P.cu.u))?.role?.name).toBe(ROLE.low);
  for (const tok of [opTok, hrTok]) {
    expect((await authPost(`/admin/company/staff/${id}/reopen`, {}, tok)).status).toBe(403);
    expect((await authPost(`/admin/users/${id}/unlock`, {}, tok)).status).toBe(403);
  }
  expect((await rowOf(P.cu.u))?.status).toBe("left");
});

test("CR-196 Q12 · BR-NV-2 · hộp Thêm nhân viên trùng người đã nghỉ: người chỉ có Nhân viên: Quản trị thấy lời nhắc nhờ quản trị công ty, không có nút mở lại", async ({
  browser,
}) => {
  const page = await ctxPage(browser);
  pages.push(page);
  await openMembers(page, P.hr.u);
  await page.getByRole("button", { name: "Thêm nhân viên" }).click();
  const dlg = page.getByRole("dialog", { name: "Thêm nhân viên" });
  await dlg.getByRole("textbox", { name: "Họ và tên" }).fill(P.trung.name);
  await dlg.getByRole("textbox", { name: "Tên đăng nhập" }).fill(P.trung.u);
  await dlg.getByRole("textbox", { name: /^Email/ }).fill(mailOf(P.trung));
  await dlg.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(
    dlg.getByText("Tài khoản này đã nghỉ việc. Nhờ quản trị công ty mở lại tài khoản."),
  ).toBeVisible();
  await expect(dlg.getByRole("button", { name: REOPEN })).toHaveCount(0);
});

test("CR-196 Q12 · BR-NV-2 · hộp Thêm nhân viên trùng người đã nghỉ: quản trị công ty thấy lời hỏi và nút «Mở lại tài khoản»", async ({
  browser,
}) => {
  const page = await ctxPage(browser);
  pages.push(page);
  await openMembers(page, P.op.u);
  await page.getByRole("button", { name: "Thêm nhân viên" }).click();
  const dlg = page.getByRole("dialog", { name: "Thêm nhân viên" });
  await dlg.getByRole("textbox", { name: "Họ và tên" }).fill(P.trung.name);
  await dlg.getByRole("textbox", { name: "Tên đăng nhập" }).fill(P.trung.u);
  await dlg.getByRole("textbox", { name: /^Email/ }).fill(mailOf(P.trung));
  await dlg.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(dlg.getByText("Tài khoản này đã nghỉ việc. Mở lại tài khoản cũ?")).toBeVisible();
  await expect(dlg.getByRole("button", { name: REOPEN })).toBeVisible();
});

const STALE = "Dữ liệu vừa được người khác cập nhật — tải lại để xem.";
const LEFT_ASK = "Tài khoản này đã nghỉ việc";
/** Ghi lại mọi lần câu `STALE` xuất hiện trong trang (kể cả thoáng qua) từ lúc gọi; đọc bằng `staleSeen`. */
async function watchStale(page: Page): Promise<void> {
  await page.evaluate((s) => {
    const w = window as unknown as { __stale: boolean };
    w.__stale = false;
    new MutationObserver(() => {
      if (document.body.textContent?.includes(s)) w.__stale = true;
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }, STALE);
}
const staleSeen = (page: Page): Promise<boolean> =>
  page.evaluate(() => (window as unknown as { __stale: boolean }).__stale);

async function submitAdd(page: Page, p: { u: string; name: string }) {
  await page.getByRole("button", { name: "Thêm nhân viên" }).click();
  const dlg = page.getByRole("dialog", { name: "Thêm nhân viên" });
  await dlg.getByRole("textbox", { name: "Họ và tên" }).fill(p.name);
  await dlg.getByRole("textbox", { name: "Tên đăng nhập" }).fill(p.u);
  await dlg.getByRole("textbox", { name: /^Email/ }).fill(mailOf(p));
  await watchStale(page);
  const resp = page.waitForResponse(
    (r) => r.request().method() === "POST" && /\/admin\/company\/staff$/.test(r.url()),
  );
  await dlg.getByRole("button", { name: "Tạo tài khoản" }).click();
  return { dlg, status: (await resp).status() };
}

test("CR-196 N11 · trùng người đã nghỉ (409 thật): lời hỏi hiện, không có toast «Dữ liệu vừa được người khác cập nhật — tải lại để xem.»", async ({
  browser,
}) => {
  const page = await ctxPage(browser);
  pages.push(page);
  await openMembers(page, P.op.u);
  const { dlg, status } = await submitAdd(page, P.trung);
  expect(status).toBe(409);
  await expect(dlg.getByRole("alert").filter({ hasText: LEFT_ASK })).toBeVisible();
  expect(await staleSeen(page)).toBe(false);
});

test("CR-196 N11 · trùng tên đăng nhập người đang làm (409 USERNAME_TAKEN): báo lỗi tại ô, không có toast «Dữ liệu vừa được người khác cập nhật — tải lại để xem.»", async ({
  browser,
}) => {
  const page = await ctxPage(browser);
  pages.push(page);
  await openMembers(page, P.op.u);
  const { dlg, status } = await submitAdd(page, P.ha);
  expect(status).toBe(409);
  await expect(dlg.getByText("Người này đã có trong công ty.")).toBeVisible();
  await expect(dlg.getByRole("alert").filter({ hasText: LEFT_ASK })).toHaveCount(0);
  expect(await staleSeen(page)).toBe(false);
});

type Rect = { top: number; bottom: number; left: number; right: number };
type Measure = {
  alert: Rect | null;
  btn: Rect | null;
  scroll: Rect | null;
  footTop: number;
  vw: number;
  hOverflow: boolean;
};
/**
 * Dò 9 điểm của nút «Mở lại tài khoản» (4 góc thụt vào quá phần bo, 4 trung điểm cạnh cách mép 1px, tâm).
 * Trả "" nếu phần tử trên cùng tại mọi điểm là chính nút; không thì nêu điểm bị che và thẻ/data-slot của phần tử che (không in nội dung).
 */
function buttonCovered(page: Page): Promise<string> {
  return page.evaluate(() => {
    const btn = [...document.querySelectorAll('[role="dialog"] [role="alert"] button')].find((b) =>
      b.textContent?.includes("Mở lại tài khoản"),
    );
    if (!btn) return "không có nút";
    const r = btn.getBoundingClientRect();
    const rad = Number.parseFloat(getComputedStyle(btn).borderTopLeftRadius) || 0;
    const ix = Math.min(rad + 1, r.width / 2);
    const iy = Math.min(rad + 1, r.height / 2);
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const pts: [string, number, number][] = [
      ["góc trên-trái", r.left + ix, r.top + iy],
      ["góc trên-phải", r.right - ix, r.top + iy],
      ["góc dưới-trái", r.left + ix, r.bottom - iy],
      ["góc dưới-phải", r.right - ix, r.bottom - iy],
      ["cạnh trên", cx, r.top + 1],
      ["cạnh dưới", cx, r.bottom - 1],
      ["cạnh trái", r.left + 1, cy],
      ["cạnh phải", r.right - 1, cy],
      ["tâm", cx, cy],
    ];
    for (const [name, x, y] of pts) {
      const el = document.elementFromPoint(x, y);
      if (!el || !btn.contains(el))
        return `bị che ở ${name} bởi <${el?.tagName.toLowerCase()}> data-slot=${el?.getAttribute("data-slot")}`;
    }
    return "";
  });
}
/** Đo thô trong trình duyệt: lời hỏi, nút, vùng cuộn, chân hộp. */
function measureAsk(page: Page): Promise<Measure> {
  return page.evaluate((ask) => {
    const rc = (e: Element): Rect => {
      const r = e.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
    };
    const dlg = document.querySelector('[role="dialog"]') as HTMLElement;
    const alert = [...dlg.querySelectorAll('[role="alert"]')].find((e) =>
      e.textContent?.includes(ask),
    );
    let sc = alert?.parentElement ?? null;
    while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
    const foot = [...dlg.querySelectorAll("button")].find((b) =>
      b.textContent?.includes("Tạo tài khoản"),
    )?.parentElement;
    const btn = [...(alert?.querySelectorAll("button") ?? [])].find((b) =>
      b.textContent?.includes("Mở lại tài khoản"),
    );
    return {
      alert: alert ? rc(alert) : null,
      btn: btn ? rc(btn) : null,
      scroll: sc ? rc(sc) : null,
      footTop: foot ? foot.getBoundingClientRect().top : Number.NaN,
      vw: document.documentElement.clientWidth,
      hOverflow: sc ? sc.scrollWidth > sc.clientWidth + 1 : false,
    };
  }, LEFT_ASK);
}
/** Chấm: lời hỏi (và nút nếu có) nằm trọn giữa mép trên vùng cuộn và mép trên chân hộp, trong bề ngang màn hình. */
async function askGeometry(page: Page, withButton: boolean): Promise<string> {
  const m = await measureAsk(page);
  if (!m.alert || !m.scroll || Number.isNaN(m.footTop)) return "thiếu lời hỏi/vùng cuộn/chân hộp";
  const { top, bottom: sb } = m.scroll;
  const bottom = Math.min(sb, m.footTop);
  const inside = (r: Rect) =>
    r.top >= top - 0.5 && r.bottom <= bottom + 0.5 && r.left >= -0.5 && r.right <= m.vw + 0.5;
  if (!inside(m.alert)) return "lời hỏi không trọn trong vùng nhìn thấy";
  if (m.hOverflow) return "tràn ngang";
  if (!withButton) return m.btn ? "có nút mở lại" : "ok";
  if (!m.btn) return "không có nút";
  if (!inside(m.btn)) return "nút không trọn trong vùng nhìn thấy";
  if (m.btn.bottom - m.btn.top < 44)
    return `nút cao ${Math.round(m.btn.bottom - m.btn.top)}px < 44`;
  return (await buttonCovered(page)) || "ok";
}
async function phonePage(browser: import("@playwright/test").Browser): Promise<Page> {
  return (
    await browser.newContext({
      baseURL: E.cw,
      locale: "vi-VN",
      viewport: { width: 390, height: 844 },
    })
  ).newPage();
}

test("CR-196 N12 · 390×844: lời hỏi và nút «Mở lại tài khoản» nằm trọn vùng cuộn, không bị chân hộp che, nút cao ≥ 44px, không tràn ngang", async ({
  browser,
}) => {
  const page = await phonePage(browser);
  pages.push(page);
  await openMembers(page, P.op.u);
  const { dlg, status } = await submitAdd(page, P.trung);
  expect(status).toBe(409);
  await expect(dlg.getByRole("button", { name: REOPEN })).toBeVisible();
  await expect.poll(() => askGeometry(page, true), { timeout: 10_000 }).toBe("ok");
  expect(await staleSeen(page)).toBe(false);
});

test("CR-196 N12 · 390×844: người chỉ có Nhân viên: Quản trị thấy trọn lời nhắc nhờ quản trị công ty, không có nút mở lại", async ({
  browser,
}) => {
  const page = await phonePage(browser);
  pages.push(page);
  await openMembers(page, P.hr.u);
  const { dlg, status } = await submitAdd(page, P.trung);
  expect(status).toBe(409);
  await expect(
    dlg.getByText("Tài khoản này đã nghỉ việc. Nhờ quản trị công ty mở lại tài khoản."),
  ).toBeVisible();
  await expect.poll(() => askGeometry(page, false), { timeout: 10_000 }).toBe("ok");
});

test("CR-196 Q12 · BR-NV-2 · quản trị công ty (không phải người tạo dữ liệu) mở lại nhân viên thường đã nghỉ: mật khẩu tạm hiện một lần, người đó vào lại", async ({
  browser,
}) => {
  const page = await ctxPage(browser);
  pages.push(page);
  await openMembers(page, P.op.u);
  await page.getByRole("button", { name: /^Đã nghỉ/ }).click();
  await menuOf(page, P.nghi.u).click();
  await page.getByRole("menuitem", { name: REOPEN }).click();
  await expect(toast(page, `Đã mở lại tài khoản ${P.nghi.name}.`)).toBeVisible();
  const box = page.getByTestId("temp-password");
  await expect(box).toBeVisible();
  const temp = (await box.innerText()).trim();
  expect(temp.length).toBeGreaterThanOrEqual(8);
  // Mật khẩu tạm đăng nhập được và bị bắt đổi mật khẩu (chỉ so boolean, không in).
  expect((await loginApi(P.nghi.u, temp)).json.status === "password_change_required").toBe(true);
  await page.getByRole("button", { name: "Đóng" }).first().click();
  await expect(page.getByTestId("temp-password")).toHaveCount(0);
  expect((await page.content()).includes(temp)).toBe(false);
  expect((await rowOf(P.nghi.u))?.status).not.toBe("left");
});

test("CR-196 Q13 · BR-NV-8 · người đang làm từng là quản trị, nay ở nhóm thường: quản trị công ty khác có «Chuyển phòng ban» nhưng không có «Cấp lại mật khẩu tạm», gọi thẳng cả hai API đều 403 was_admin, người đó vẫn đăng nhập được", async ({
  browser,
}) => {
  const page = await ctxPage(browser);
  pages.push(page);
  await openMembers(page, P.op.u);
  await expect(page.getByTestId(`staff-row-${P.ha.u}`)).toBeVisible();
  await menuOf(page, P.ha.u).click();
  await expect(page.getByRole("menuitem", { name: "Chuyển phòng ban" })).toBeVisible();
  // CR-197 mục 1: nay hiện mờ kèm lý do thay vì ẩn.
  await expect(page.getByRole("menuitem", { name: "Cấp lại mật khẩu tạm" })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  await page.keyboard.press("Escape");
  const id = await userIdOf(CO.off, P.ha.u);
  expect((await rowOf(P.ha.u))?.role?.name).toBe(ROLE.low);
  for (const path of [
    `/admin/company/staff/${id}/reset-password`,
    `/admin/users/${id}/reset-password`,
  ]) {
    const r = await authPost(path, {}, opTok);
    expect(r.status).toBe(403);
    expect(JSON.stringify(r.json).includes("was_admin")).toBe(true);
  }
  // Mật khẩu cũ vẫn dùng được (không bị cấp lại): chỉ so boolean.
  expect(typeof (await loginApi(P.ha.u, PW2)).json.access_token).toBe("string");
});
