// CR-199 A1 · cấp quản lý (BR-189-5) ở màn Nhân viên: cảnh báo quản lý cũ không phải trưởng phòng, gợi ý trưởng phòng, loại cấp dưới.
// Người dựng dữ liệu: `an` (giám đốc, API). Người thao tác (giao diện và API «gọi thẳng»): một người HR chỉ có Nhân viên: Quản trị, tạo riêng cho spec này.
// Dữ liệu dựng bằng API hợp lệ (gán trưởng phòng làm quản lý rồi đổi trưởng phòng của phòng), không ghi thẳng DB. Mỗi ca TỰ dựng trạng thái; cuối spec trả lại nguyên trạng.
import type { OrgResponse } from "@ai/contracts/org";
import { expect, type Page, test } from "@playwright/test";
import { API, api, CO, envOf, goCompany, newPage, PW, setRole, userIdOf, WHO } from "./_cr196-kit";

const E = envOf(CO.slice);
const NEW_PW = `${PW}-Moi1`;
const H = { "content-type": "application/json", "X-App": "admin" };
const RUN = String(Date.now() % 1_000_000);
const HR = { u: `cr199.hr${RUN}`, name: "Hà Nhân Sự Chín" };
const TP = { u: `cr199.tp${RUN}`, name: "Tú Trưởng Phòng Chín" };
type Json = Record<string, unknown>;

const post = async (path: string, body: unknown) => {
  const r = await fetch(`${API}${path}`, {
    method: "POST",
    headers: H,
    body: JSON.stringify(body),
  });
  return { status: r.status, json: (await r.json().catch(() => ({}))) as Json };
};
let hrToken = "";
/** Gọi API bằng quyền của người HR (không phải `an`). */
async function hr(method: string, path: string, body?: unknown) {
  const r = await fetch(`${API}${path}`, {
    method,
    headers: { ...H, authorization: `Bearer ${hrToken}` },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { status: r.status, json: (await r.json().catch(() => ({}))) as Json };
}
const an = (method: string, path: string, body?: unknown) =>
  api(CO.slice, WHO.an, method, path, body);

async function firstLogin(user: string, temp: string): Promise<string> {
  const a = await post("/auth/login", { tenant_key: E.tenantKey, username: user, password: temp });
  const b = await post("/auth/change-password", {
    change_token: a.json.change_token,
    new_password: NEW_PW,
  });
  if (b.status !== 200 || typeof b.json.access_token !== "string")
    throw new Error(`${user}: đổi mật khẩu lần đầu → ${b.status}`);
  return b.json.access_token;
}
async function makeStaff(
  p: { u: string; name: string },
  role: string,
  department_id?: string,
): Promise<string> {
  const r = await an("POST", "/admin/company/staff", {
    display_name: p.name,
    username: p.u,
    role_id: role,
    email: `${p.u}@e2e-cr196.test`,
    ...(department_id ? { department_id } : {}),
  });
  if (r.status >= 300) throw new Error(`tạo ${p.u} → ${r.status}`);
  return String(r.json.temp_password);
}
async function uiLogin(page: Page): Promise<void> {
  await page.goto(`${E.cw}/login`);
  await page.getByRole("textbox", { name: "Mã công ty" }).fill(E.tenantKey);
  await page.getByRole("textbox", { name: "Tên đăng nhập hoặc email" }).fill(HR.u);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(NEW_PW);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Tổng quan", level: 1 })).toBeVisible({
    timeout: 30_000,
  });
}
async function openMembers(page: Page): Promise<void> {
  await uiLogin(page);
  await goCompany(page, "/company/staff?tab=members");
  await expect(page.getByTestId("company-staff-tab")).toBeVisible({ timeout: 30_000 });
}
async function openMove(page: Page, user: string) {
  await page.getByTestId(`staff-menu-${user}`).click();
  await page.getByRole("menuitem", { name: "Chuyển phòng ban" }).click();
  // Menu ⋯ còn hoạt ảnh đóng thì trả focus về ⋯ và có thể đóng ô vừa mở (TECH-DEBT #323): chờ menu gỡ hẳn.
  await expect(page.locator('[role="menu"]')).toHaveCount(0);
  return page.getByRole("dialog", { name: "Chuyển phòng ban" });
}

const org = async () => (await an("GET", "/admin/org")).json as unknown as OrgResponse;
const staffRows = async () =>
  (
    (await an("GET", "/admin/company/staff?limit=100")).json as unknown as {
      items: { user_id: string; username: string; manager?: { user_id: string } | null }[];
    }
  ).items;
const managerOf = async (user: string) =>
  (await staffRows()).find((x) => x.user_id === user)?.manager?.user_id ?? null;
const ok = (r: { status: number }, what: string) => expect(r.status, what).toBe(200);
const setHead = async (group: string, head: string | null) =>
  ok(
    await an("PUT", `/admin/org/departments/${group}`, { head_user_id: head }),
    "đặt trưởng phòng",
  );
const setMgr = async (user: string, mgr: string | null) =>
  ok(await an("PATCH", `/admin/company/staff/${user}`, { manager_id: mgr }), "đặt cấp quản lý");

/** Màu chữ và nền thật đã render → tỷ lệ tương phản WCAG. Đổi mọi dạng màu sang rgb bằng canvas. */
async function contrastOf(page: Page, testid: string): Promise<number> {
  return page.getByTestId(testid).evaluate((el) => {
    const px = (c: string) => {
      const x = document.createElement("canvas").getContext("2d") as CanvasRenderingContext2D;
      x.clearRect(0, 0, 1, 1);
      x.fillStyle = c;
      x.fillRect(0, 0, 1, 1);
      return Array.from(x.getImageData(0, 0, 1, 1).data);
    };
    let bg = [255, 255, 255];
    for (let n: Element | null = el; n; n = n.parentElement) {
      const p = px(getComputedStyle(n).backgroundColor);
      if ((p[3] ?? 0) === 255) {
        bg = p.slice(0, 3);
        break;
      }
    }
    const fg = px(getComputedStyle(el).color).slice(0, 3);
    const lum = (c: number[]) => {
      const f = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(c[0] ?? 0) + 0.7152 * f(c[1] ?? 0) + 0.0722 * f(c[2] ?? 0);
    };
    const [a, b] = [lum(fg), lum(bg)];
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  });
}

test.describe("cấp quản lý: trưởng phòng", () => {
  let quan = "";
  let binh = "";
  let khoa = "";
  let moi = "";
  let tp = "";
  let hrId = "";
  let dept = "";
  let dept2 = "";
  let deptName = "";
  let khoaName = "";
  const old = {
    head: null as string | null,
    head2: null as string | null,
    quanMgr: null as string | null,
    khoaMgr: null as string | null,
  };

  /** Dựng «quản lý cũ không phải trưởng phòng»: Bình làm trưởng phòng, Quân dưới Bình, rồi trưởng phòng đổi sang `tp`. */
  async function arrangeStale() {
    await setHead(dept, binh);
    await setMgr(quan, binh);
    await setHead(dept, tp);
    const heads = (await org()).departments.map((d) => d.head_user_id);
    expect(heads, "Bình không còn là trưởng phòng").not.toContain(binh);
  }

  test.beforeAll(async () => {
    quan = await userIdOf(CO.slice, WHO.quan);
    binh = await userIdOf(CO.slice, WHO.binh);
    khoa = await userIdOf(CO.slice, WHO.khoa);
    moi = await userIdOf(CO.slice, WHO.moiVao);
    const o = await org();
    dept = o.departments.find((d) => d.member_ids.includes(quan))?.group_id ?? "";
    dept2 = o.departments.find((d) => d.member_ids.includes(khoa))?.group_id ?? "";
    expect(dept, "Quân thuộc một phòng").not.toBe("");
    expect(dept2, "Khoa thuộc một phòng").not.toBe("");
    expect(dept2).not.toBe(dept);
    khoaName = o.members.find((m) => m.user_id === khoa)?.display_name ?? "";
    deptName = o.departments.find((d) => d.group_id === dept)?.name ?? "";
    old.head = o.departments.find((d) => d.group_id === dept)?.head_user_id ?? null;
    old.head2 = o.departments.find((d) => d.group_id === dept2)?.head_user_id ?? null;
    old.quanMgr = await managerOf(quan);
    old.khoaMgr = await managerOf(khoa);
    // Người HR (chỉ Nhân viên: Quản trị) và một người sẽ làm trưởng phòng, cùng phòng với Quân.
    const mk = await an("POST", "/admin/company/roles", {
      name: { vi: `Nhân sự CR199 ${RUN}`, en: `HR CR199 ${RUN}` },
      levels: { contracts: "read", staff: "admin", perm: "none", task: "own" },
    });
    if (mk.status >= 300) throw new Error(`tạo nhóm HR → ${mk.status}`);
    const lowRole = String(mk.json.id);
    hrToken = await firstLogin(HR.u, await makeStaff(HR, lowRole));
    const loc = await fetch(`${API}/auth/me`, {
      method: "PATCH",
      headers: { ...H, authorization: `Bearer ${hrToken}` },
      body: JSON.stringify({ locale: "vi" }),
    });
    if (loc.status >= 300) throw new Error(`đặt ngôn ngữ → ${loc.status}`);
    await makeStaff(TP, lowRole, dept);
    hrId = await userIdOf(CO.slice, HR.u);
    tp = await userIdOf(CO.slice, TP.u);
  });
  test.afterAll(async () => {
    // Thứ tự: trưởng phòng gốc TRƯỚC, rồi mới gán lại quản lý (quản lý gốc có thể cần là trưởng phòng); kiểm từng mã trả về.
    await setHead(dept, old.head);
    await setHead(dept2, old.head2);
    await setMgr(quan, old.quanMgr);
    await setMgr(khoa, old.khoaMgr);
    await setRole(CO.slice, HR.u, "Nhân viên"); // hạ HR để công ty dùng chung không còn quản trị thừa
    await an("PATCH", `/admin/company/staff/${hrId}`, { manager_id: null });
  });

  test("cấp dưới không nằm trong danh sách và máy chủ chặn vòng", async ({ browser }) => {
    await setHead(dept, binh);
    await setHead(dept2, khoa);
    await setMgr(khoa, binh); // Khoa là trưởng phòng và là cấp dưới của Bình
    const heads = (await org()).departments.map((d) => d.head_user_id);
    expect(heads, "Khoa chắc chắn là trưởng phòng").toContain(khoa);
    const before = await managerOf(binh);
    const page = await newPage(browser);
    await openMembers(page);
    // Đối chứng: hộp của Quân (Khoa không phải cấp trên của Quân) thì Khoa CÓ trong danh sách.
    let dlg = await openMove(page, WHO.quan);
    await dlg.getByRole("combobox", { name: "Cấp quản lý mới" }).click();
    await expect(page.getByRole("option", { name: khoaName })).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("listbox")).toBeHidden();
    await dlg.getByRole("button", { name: "Huỷ", exact: true }).click();
    await expect(dlg).toBeHidden(); // hộp trước phải đóng hẳn rồi mới mở hộp sau
    // Hộp của Bình: Khoa là cấp dưới nên không có.
    dlg = await openMove(page, WHO.binh);
    await dlg.getByRole("combobox", { name: "Cấp quản lý mới" }).click();
    await expect(page.getByRole("listbox")).toBeVisible();
    await expect(page.getByRole("option", { name: khoaName })).toHaveCount(0);
    const r = await hr("PATCH", `/admin/company/staff/${binh}`, { manager_id: khoa });
    expect(r.status).toBe(400);
    expect(JSON.stringify(r.json)).toContain("manager_cycle");
    expect(JSON.stringify(r.json)).not.toContain("manager_not_head");
    expect(await managerOf(binh)).toBe(before);
  });

  test("quản lý cũ không phải trưởng phòng: cảnh báo ở bảng và hộp, đổi phòng vẫn giữ quản lý", async ({
    browser,
  }) => {
    await arrangeStale();
    const page = await newPage(browser);
    await openMembers(page);
    await expect(
      page.getByTestId(`staff-row-${WHO.quan}`).getByTestId("manager-not-head"),
    ).toContainText("Không phải trưởng phòng");
    const dlg = await openMove(page, WHO.quan);
    await expect(dlg.getByTestId("manager-not-head")).toContainText("Vẫn giữ được");
    await expect(dlg.getByTestId("head-suggest")).toHaveCount(0); // ô không trống ⇒ không gợi ý
    await dlg.getByRole("button", { name: "Chuyển", exact: true }).click();
    await expect(dlg).toBeHidden();
    expect(await managerOf(quan), "quản lý cũ được giữ").toBe(binh);
  });

  test("ô trống: gợi ý trưởng phòng, bấm mới gán, lưu rồi kiểm bằng API", async ({ browser }) => {
    await setHead(dept, tp);
    await setMgr(quan, null);
    const page = await newPage(browser);
    await openMembers(page);
    const dlg = await openMove(page, WHO.quan);
    const box = dlg.getByRole("combobox", { name: "Cấp quản lý mới" });
    await expect(box).not.toContainText(TP.name); // không tự gán
    await expect(dlg.getByTestId("head-suggest")).toHaveText(`Gợi ý: ${TP.name}`);
    await dlg.getByTestId("head-suggest").click();
    await expect(box).toContainText(TP.name);
    await expect(dlg.getByTestId("head-suggest")).toHaveCount(0);
    await dlg.getByRole("button", { name: "Chuyển", exact: true }).click();
    await expect(dlg).toBeHidden();
    expect(await managerOf(quan)).toBe(tp);
  });

  for (const [title, scheme] of [
    ["chữ «Gợi ý» đủ tương phản (≥ 4,5:1) ở nền sáng", "light"],
    ["chữ «Gợi ý» đủ tương phản (≥ 4,5:1) ở nền tối", "dark"],
  ] as const)
    test(title, async ({ browser }) => {
      await setHead(dept, tp);
      await setMgr(quan, null);
      const page = await newPage(browser);
      // Giao diện lưu ở máy chủ (`/auth/me` thắng localStorage): đổi bằng chính tài khoản HR rồi xác nhận trang đã đổi nền.
      ok(await hr("PATCH", "/auth/me", { theme: scheme }), "đặt giao diện");
      await openMembers(page);
      await expect(page.locator("html")).toHaveAttribute("data-theme", scheme);
      await openMove(page, WHO.quan);
      await expect(page.getByTestId("head-suggest")).toBeVisible();
      expect(await contrastOf(page, "head-suggest")).toBeGreaterThanOrEqual(4.5);
    });

  // Màu thương hiệu công ty ghi đè `--primary` (brand.ts `brandCss`): chữ «Gợi ý» không được phụ thuộc màu này.
  for (const [title, scheme, primary] of [
    ["công ty màu cam: chữ «Gợi ý» đủ tương phản (≥ 4,5:1) ở nền sáng", "light", "#ea580c"],
    ["công ty màu cam: chữ «Gợi ý» đủ tương phản (≥ 4,5:1) ở nền tối", "dark", "#fb923c"],
  ] as const)
    test(title, async ({ browser }) => {
      await setHead(dept, tp);
      await setMgr(quan, null);
      const page = await newPage(browser);
      // Đổi đúng chỗ app đọc màu: phản hồi `/pack/contracts/company` (app áp qua `applyBrandDom`); không ghi gì lên máy chủ.
      await page.route(/\/pack\/contracts\/company$/, async (route) => {
        const res = await route.fetch();
        const j = (await res.json()) as { company: { accent: string } };
        j.company.accent = "orange";
        await route.fulfill({ response: res, json: j });
      });
      ok(await hr("PATCH", "/auth/me", { theme: scheme }), "đặt giao diện");
      await openMembers(page);
      await expect(page.locator("html")).toHaveAttribute("data-theme", scheme);
      await expect
        .poll(() =>
          page.evaluate(() =>
            getComputedStyle(document.documentElement).getPropertyValue("--primary").trim(),
          ),
        )
        .toBe(primary);
      await openMove(page, WHO.quan);
      await expect(page.getByTestId("head-suggest")).toBeVisible();
      expect(await contrastOf(page, "head-suggest")).toBeGreaterThanOrEqual(4.5);
    });

  test("hộp Thêm nhân viên: chọn phòng thì có «Gợi ý», bấm thì ô hiện tên, Huỷ không tạo tài khoản", async ({
    browser,
  }) => {
    await setHead(dept, tp);
    const total = (await staffRows()).length;
    const page = await newPage(browser);
    await openMembers(page);
    await page.getByTestId("staff-add").click();
    const dlg = page.getByRole("dialog", { name: "Thêm nhân viên" });
    await dlg.locator("#st-dept").click(); // ô chọn của kit (Radix), không phải <select> thường
    await page.getByRole("option", { name: deptName, exact: true }).click();
    await expect(dlg.getByTestId("head-suggest")).toHaveText(`Gợi ý: ${TP.name}`);
    await dlg.getByTestId("head-suggest").click();
    await expect(dlg.getByRole("combobox", { name: "Cấp quản lý", exact: true })).toContainText(
      TP.name,
    );
    await dlg.getByRole("button", { name: "Huỷ", exact: true }).click();
    await expect(dlg).toBeHidden();
    expect((await staffRows()).length, "không tạo tài khoản").toBe(total);
  });

  for (const [title, w] of [
    ["dòng có cảnh báo cao ≤ 72px và bảng không cuộn ngang ở 1280px", 1280],
    ["dòng có cảnh báo cao ≤ 72px và bảng không cuộn ngang ở 1399px", 1399],
    ["dòng có cảnh báo cao ≤ 72px và bảng không cuộn ngang ở 1440px", 1440],
  ] as const)
    test(title, async ({ browser }) => {
      await arrangeStale();
      const page = await newPage(browser, w);
      await openMembers(page);
      const row = page.getByTestId(`staff-row-${WHO.quan}`);
      await expect(row.getByTestId("manager-not-head")).toBeVisible();
      expect((await row.boundingBox())?.height ?? 999).toBeLessThanOrEqual(72);
      const region = page.getByRole("region", { name: "Bảng nhân viên" });
      expect(await region.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    });

  test("gọi thẳng API gán người không phải trưởng phòng: 400 và không ghi", async () => {
    await setHead(dept, tp);
    await setMgr(quan, tp);
    const before = await managerOf(quan);
    const r = await hr("PATCH", `/admin/company/staff/${quan}`, { manager_id: moi });
    expect(r.status).toBe(400);
    expect(JSON.stringify(r.json)).toContain("manager_not_head");
    expect(await managerOf(quan)).toBe(before);
  });

  test("390px: cảnh báo đọc được trên thẻ, nút gợi ý cao ≥ 44px, không tràn ngang", async ({
    browser,
  }) => {
    await arrangeStale();
    const page = await newPage(browser, 390);
    await openMembers(page);
    const warn = page.getByTestId(`staff-row-${WHO.quan}`).getByTestId("manager-not-head");
    await expect(warn).toContainText("Không phải trưởng phòng");
    const wide = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
    expect(await wide()).toBeLessThanOrEqual(0);
    await setMgr(quan, null);
    await page.reload();
    await expect(page.getByTestId("company-staff-tab")).toBeVisible({ timeout: 30_000 });
    await openMove(page, WHO.quan);
    const btn = page.getByTestId("head-suggest");
    await expect(btn).toBeVisible();
    // hộp mở có hoạt ảnh phóng 0.95 → 1: chờ kích thước ổn định, ngưỡng giữ 44px
    await expect
      .poll(async () => (await btn.boundingBox())?.height ?? 0)
      .toBeGreaterThanOrEqual(44);
    expect(await wide()).toBeLessThanOrEqual(0);
  });
});
