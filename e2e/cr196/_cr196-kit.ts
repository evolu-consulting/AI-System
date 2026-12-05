// biome-ignore-all lint/suspicious/noUndeclaredEnvVars: biến e2e/test, không ảnh hưởng cache build
// CR-196 đợt A · bộ dùng chung của job e2e `cr196` (stack thật của journey-approval: admin-api + hub-api + workspace-web).
// Công ty do `_ja-stack.ts` dựng (4 tài khoản như `U`), cấu hình thêm bởi `_cr196-stack.ts`. Nhân vật trong «Kịch bản nghiệm thu» (nghiep-vu.md):
//   An = giám đốc (quản trị công ty, nhóm Quản lý) · Bình = trưởng phòng KD · Quân = nhân viên KD · Khoa = trưởng phòng Kế toán (người duyệt) · Trang = tạo trong spec.
import type { Browser, Locator, Page } from "@playwright/test";
import { apiLogin, type Session } from "../_kit/api";
import { API, envOf, HUB, PW } from "../cr127/_cr127-kit";
import { loginCw, U } from "../journey-approval/_journey";
import { expect } from "../journey-approval/_test";

export { API, envOf, expect, HUB, loginCw, PW };

/** Khoá rút gọn của công ty: `journey` (hành trình A1–A12), `slice` (4 spec màn hình), `off` (spec Cho nghỉ việc, phá dữ liệu). */
export const CO = { journey: "cr196", slice: "cr196s", off: "cr196o" } as const;
export const WHO = {
  an: U.director,
  binh: "e2e-kd-truong",
  quan: U.employee,
  khoa: U.accounting,
  /** Người chưa đăng nhập lần nào (cấp mật khẩu tạm) — dựng sẵn ở công ty `slice`. */
  moiVao: "moi.vao",
  /** Người đã nghỉ — dựng sẵn ở công ty `slice`. */
  cuNghi: "cu.nghi",
} as const;

export const newPage = async (browser: Browser, w = 1440): Promise<Page> =>
  (
    await browser.newContext({
      baseURL: envOf(CO.journey).cw,
      locale: "vi-VN",
      viewport: { width: w, height: 900 },
    })
  ).newPage();

/** Đăng nhập Sổ Hợp Tác bằng một nhân vật của công ty `co`. */
export async function loginAs(page: Page, co: string, user: string): Promise<void> {
  await loginCw(page, envOf(co), user);
  // Chờ trang đích sau đăng nhập (Tổng quan) rồi mới đi tiếp: không thì chuyển trang sau đăng nhập ghi đè lệnh goto của spec.
  await expect(page.getByRole("heading", { name: "Tổng quan", level: 1 })).toBeVisible({
    timeout: 30_000,
  });
}

export const toast = (page: Page, text: string | RegExp): Locator =>
  page.getByRole("status").filter({ hasText: text }).first();

/** Phiên API (admin-api) của một nhân vật. `app` ≠ admin ⇒ gọi được hub (`HUB`). */
export const sessionOf = (co: string, user: string, app = "admin"): Promise<Session> =>
  apiLogin({ base: API, tenantKey: envOf(co).tenantKey, username: user, password: PW, app });

/** Gọi API công ty bằng quyền một nhân vật; trả `{status, json}` (không ném khi ≠ 2xx để test nhánh lỗi). */
export async function api(
  co: string,
  user: string,
  method: string,
  path: string,
  body?: unknown,
  base: "admin" | "hub" = "admin",
): Promise<{ status: number; json: Record<string, unknown> }> {
  const s = await sessionOf(co, user, base === "hub" ? "contracts" : "admin");
  const r = await fetch(`${base === "hub" ? HUB : API}${path}`, {
    method,
    headers: { ...s.headers, "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await r.text();
  return { status: r.status, json: text ? (JSON.parse(text) as Record<string, unknown>) : {} };
}

/** id người dùng (theo tên đăng nhập) trong danh sách Nhân viên của công ty. */
export async function userIdOf(co: string, username: string): Promise<string> {
  const j = (await api(co, WHO.an, "GET", "/admin/company/staff?limit=100")).json as {
    items: { user_id: string; username: string }[];
  };
  const id = j.items.find((x) => x.username === username)?.user_id;
  if (!id) throw new Error(`công ty ${co}: không thấy ${username}`);
  return id;
}

/** id nhóm quyền (theo tên). */
export async function roleIdOf(co: string, name: string): Promise<string> {
  const j = (await api(co, WHO.an, "GET", "/admin/company/roles")).json as {
    items: { id: string; name: { vi: string }; key: string }[];
  };
  const key = ({ "Nhân viên": "staff", "Quản lý": "manager" } as Record<string, string>)[name];
  const id = j.items.find((x) => x.name.vi === name || (key !== undefined && x.key === key))?.id;
  if (!id) throw new Error(`công ty ${co}: không thấy nhóm «${name}»`);
  return id;
}

/** An đổi nhóm quyền của một người (đường API thật — cùng cửa với màn Nhóm quyền). */
export async function setRole(co: string, username: string, roleName: string): Promise<void> {
  const r = await api(
    co,
    WHO.an,
    "PUT",
    `/admin/company/members/${await userIdOf(co, username)}/role`,
    { role_id: await roleIdOf(co, roleName) },
  );
  if (r.status !== 200) throw new Error(`setRole ${username}→${roleName}: ${r.status}`);
}

/**
 * Mở trang CÔNG TY bằng thanh bên + tab (điều hướng trong app), KHÔNG `goto` thẳng: `page.goto("/company/…")` bị `requireSession` đẩy về Tổng quan
 * vì `capsOf` (login-machine.ts) chỉ biết contracts/community, không biết module `company` (lỗi sản phẩm — tasks.md «Lỗi sản phẩm»).
 */
export async function goCompany(page: Page, url: string): Promise<void> {
  const u = new URL(url, "http://x");
  const nav = page.getByRole("navigation", { name: "Điều hướng chính" });
  if (u.pathname === "/company/roles") {
    await nav.getByRole("link", { name: "Nhóm quyền", exact: true }).click();
    return;
  }
  const phone = (page.viewportSize()?.width ?? 1440) < 768;
  if (phone) {
    // Điện thoại (CR-201): thanh bên ẩn, lối vào CÔNG TY nằm trong khung «Thêm» của thanh dưới.
    await page.getByTestId("bottom-more").click();
    await page
      .getByTestId("bottom-more-sheet")
      .getByRole("link", { name: "Nhân viên & sơ đồ", exact: true })
      .click();
  } else {
    await nav.getByRole("link", { name: "Nhân viên & sơ đồ", exact: true }).click();
  }
  const tab = u.searchParams.get("tab");
  if (tab) await page.getByTestId(`company-tab-${tab}`).click();
}

/** Hộp «Cho nghỉ việc»: chọn «Người nhận lại» (công ty seed chưa có cấp quản lý ⇒ không có mặc định). */
export async function pickReceiver(page: Page, name: string): Promise<void> {
  const dlg = page.getByRole("dialog", { name: "Cho nghỉ việc" });
  await dlg.getByRole("combobox", { name: "Người nhận lại" }).click();
  await page
    .getByRole("dialog")
    .last()
    .getByRole("option", { name: new RegExp(`^${name}`) })
    .click();
}
