// biome-ignore-all lint/suspicious/noUndeclaredEnvVars: biến e2e/test, không ảnh hưởng cache build
// CR-199 B · đồ dùng chung của `cr199-evolu-support.spec.ts` và `cr199-evolu-back.spec.ts`: gọi API thật bằng token từng vai (N2), nhật ký công ty, đọc/đóng hộp mật khẩu.
import { expect, type Page } from "@playwright/test";
import { loginToShell, PW, rowOf, seedAdmin } from "./helpers";

export const API = process.env.E2E_API_URL ?? "http://localhost:3001";
export type Json = Record<string, unknown>;

export async function call(method: string, path: string, body?: unknown, token?: string) {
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
export const login = (tenant: string, username: string, password: string) =>
  call("POST", "/auth/login", { tenant_key: tenant, username, password });
export const tokenOf = async (tenant: string, username: string, password: string) =>
  String((await login(tenant, username, password)).json.access_token);
export const binhToken = () => tokenOf("acme", "binh", PW);
export const evoluToken = () => {
  const a = seedAdmin();
  return tokenOf("platform", a.username, a.password);
};

/** Quản trị công ty acme tạo một người (tên riêng của ca); `admin` ⇒ từng là quản trị rồi hạ về thành viên. */
export async function binhCreates(
  username: string,
  opts: { admin?: boolean } = {},
): Promise<{ id: string; oldPw: string }> {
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
  const user = c.json.user as { id: string };
  if (opts.admin) {
    // Vai do nhóm quyền suy ra (PATCH role ⇒ 422 ROLE_DERIVED): hạ bằng API nhóm quyền của công ty.
    const before = (await call("GET", `/admin/users/${user.id}`, undefined, tok)).json;
    expect(before.role, "đang là quản trị công ty trước khi hạ").toBe("tenant_admin");
    const roles = (await call("GET", "/admin/company/roles", undefined, tok)).json.items as {
      id: string;
      key: string | null;
    }[];
    const staff = roles.find((r) => r.key === "staff")?.id;
    expect(staff, "công ty có nhóm Nhân viên").toBeTruthy();
    const down = await call(
      "PUT",
      `/admin/company/members/${user.id}/role`,
      { role_id: staff },
      tok,
    );
    expect(down.status).toBe(200);
    const after = (await call("GET", `/admin/users/${user.id}`, undefined, tok)).json;
    expect(after.role).toBe("member");
  }
  return { id: user.id, oldPw: String(c.json.temp_password) };
}
/** Quản trị công ty cho nghỉ/khoá (cùng một đường: `active=false`). */
export const binhLocks = async (id: string) =>
  expect((await call("POST", `/admin/users/${id}/lock`, {}, await binhToken())).status).toBe(200);

export const asEvolu = async (page: Page, tenant = "acme") => {
  const a = seedAdmin();
  await loginToShell(page, "platform", a.username, a.password);
  await page.goto(`/users?tenant=${tenant}`);
  await expect(page.getByRole("table", { name: "Users" })).toBeVisible();
};
export const menuBtn = (page: Page, u: string) =>
  rowOf(page, "Users", u).getByRole("button", { name: "Thao tác khác" });
export const openMenu = (page: Page, u: string) => menuBtn(page, u).click();

/** Dòng nhật ký công ty (đọc bằng token QUẢN TRỊ CÔNG TY) của một người. */
export async function auditOf(id: string) {
  const r = await call(
    "GET",
    `/admin/audit?entity_id=${id}&limit=50`,
    undefined,
    await binhToken(),
  );
  expect(r.status).toBe(200);
  return (r.json.items ?? []) as { action: string; summary?: Json | null }[];
}
export const supportRows = async (id: string) =>
  (await auditOf(id)).filter((x) => x.summary?.support === true);

/** Khoá nhóm quyền hiện tại của một người (đọc bằng token quản trị công ty). */
export async function groupKeyOf(username: string): Promise<string | null | undefined> {
  const tok = await binhToken();
  const rows = (await call("GET", `/admin/company/staff?limit=100&q=${username}`, undefined, tok))
    .json.items as { username: string; role: { id: string } | null }[];
  const roles = (await call("GET", "/admin/company/roles", undefined, tok)).json.items as {
    id: string;
    key: string | null;
  }[];
  const roleId = rows.find((r) => r.username === username)?.role?.id;
  return roles.find((r) => r.id === roleId)?.key;
}

/** Mật khẩu còn ở đâu đó trên trang không: giá trị mọi ô nhập hoặc chữ hiện có. Chỉ trả boolean. */
export const secretOnPage = (page: Page, secret: string): Promise<boolean> =>
  page.evaluate(
    (v) =>
      [...document.querySelectorAll("input, textarea")].some(
        (e) => (e as HTMLInputElement).value === v,
      ) || document.body.innerText.includes(v),
    secret,
  );

/** Mở hộp mật khẩu tạm: đọc mật khẩu (không in), khẳng định đang hiện, trả về để so sánh. */
export async function readTemp(page: Page): Promise<string> {
  const pw = page.getByRole("textbox", { name: "Mật khẩu tạm" });
  await expect(pw).toBeVisible();
  const v = await pw.inputValue();
  expect(await secretOnPage(page, v), "mật khẩu đang hiện trong ô").toBe(true);
  return v;
}
/** Đóng hộp mật khẩu: tìm nút theo tên; nếu hỏi «chưa sao chép» thì xác nhận đóng. */
export async function closeTemp(page: Page, temp: string) {
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  const ask = page.getByRole("alertdialog", { name: "Đóng mà chưa sao chép mật khẩu tạm?" });
  await ask.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(ask).toBeHidden();
  await expect(page.getByRole("textbox", { name: "Mật khẩu tạm" })).toHaveCount(0);
  expect(await secretOnPage(page, temp), "mật khẩu không còn ô hay chữ nào trên trang").toBe(false);
}

export async function reopenVia(page: Page, u: string, reason: string) {
  await openMenu(page, u);
  await page.getByRole("menuitem", { name: "Mở lại tài khoản", exact: true }).click();
  const ask = page.getByRole("dialog", { name: `Mở lại tài khoản ${u}?` });
  await ask.getByRole("textbox", { name: "Lý do hỗ trợ" }).fill(reason);
  await ask.getByRole("button", { name: "Mở lại tài khoản", exact: true }).click();
  await expect(ask).toBeHidden();
}
