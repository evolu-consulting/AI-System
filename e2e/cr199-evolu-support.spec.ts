// biome-ignore-all lint/suspicious/noUndeclaredEnvVars: biến e2e/test, không ảnh hưởng cache build
// CR-199 B (Q14) · đội Evolu (platform_admin) mở lại / cấp lại mật khẩu cho nhân viên công ty khách ở Admin: bắt «Lý do hỗ trợ», mật khẩu tạm hiện một lần.
// Chạy: cấu hình gốc `playwright.config.ts` (admin-web + admin-api thật, DB test), vd
//   powershell -File deploy/evotest/run-tests.ps1 -Step e2e -Filter "e2e/cr199-evolu-support.spec.ts e2e/users.spec.ts"
// N2: người tạo và cho nghỉ/khoá là `binh` (quản trị công ty acme, qua API); người mở lại là platform_admin (UI).
// Mỗi ca tự dựng người của mình (tên riêng), không phụ thuộc ca khác. Ca (d) cần lát máy chủ `cr199-evolu-api` (chạy SAU khi gộp).
// Không in mật khẩu ra log, tên ca, ảnh hay thông báo lỗi: chỉ so boolean; ô nhập mật khẩu không bao giờ nằm trong `toHaveValue`.
// Ảnh/vết/video và ARIA snapshot (`error-context.md`) của ca đỏ: xem `support/no-secret-artifacts.ts`. Lệnh chạy:
//   powershell -File deploy/evotest/run-tests.ps1 -Step e2e -Filter "e2e/cr199-evolu-support.spec.ts e2e/users.spec.ts"
// Ca (c) đối tác: KHÔNG dựng ở e2e (cần tổ chức đối tác ngoài, xem `partners.spec.ts`); phủ bằng unit `lib/support-action.test.ts`
// (kind=external ⇒ không phải đối tượng) và `lib/status.test.ts` (đối tác đã vô hiệu: không hành động nào).
import { expect, type Page, test } from "@playwright/test";
import {
  asEvolu,
  binhCreates,
  binhLocks,
  binhToken,
  call,
  closeTemp,
  evoluToken,
  groupKeyOf,
  login,
  menuBtn,
  openMenu,
  readTemp,
  reopenVia,
  supportRows,
} from "./support/cr199-evolu-kit";
import { resetFixture, rowOf } from "./support/helpers";
import { noSecretArtifacts } from "./support/no-secret-artifacts";

// Mật khẩu tạm có lúc hiện trên màn hình: tắt ảnh/vết/video và xoá ARIA snapshot khỏi lỗi (xem helper).
noSecretArtifacts();
test.beforeAll(() => resetFixture());

test("CR-199 B (a) · người đã nghỉ chỉ có «Mở lại tài khoản»: thiếu lý do không gửi, có lý do ⇒ mật khẩu tạm bắt đổi, mật khẩu cũ hỏng, đóng hộp thì mật khẩu biến khỏi DOM", async ({
  page,
}) => {
  const { id, oldPw } = await binhCreates("cr199.nghi");
  // Đối chứng: mật khẩu cũ thật sự dùng được trước khi bị khoá (không thì «mật khẩu cũ hỏng» là xanh giả).
  expect((await login("acme", "cr199.nghi", oldPw)).json.status).toBe("password_change_required");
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
  expect(temp === oldPw, "mật khẩu tạm phải khác mật khẩu cũ").toBe(false);
  expect((await login("acme", "cr199.nghi", oldPw)).status, "mật khẩu cũ hỏng").toBe(401);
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
  const { id } = await binhCreates("cr199.huy");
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
  const { id } = await binhCreates("cr199.khoa");
  await binhLocks(id);
  await asEvolu(page);
  await reopenVia(page, "cr199.khoa", "Khách báo bị khoá nhầm");
  const temp = await readTemp(page);
  await closeTemp(page, temp);
  expect(await groupKeyOf("cr199.khoa")).toBe("staff");
  expect((await supportRows(id)).length).toBe(1);
});

test("CR-199 B (b3) · người TỪNG là quản trị rồi hạ xuống: Evolu vẫn mở lại được (Q14), về nhóm Nhân viên", async ({
  page,
}) => {
  const { id } = await binhCreates("cr199.cuqt", { admin: true });
  await binhLocks(id);
  await asEvolu(page);
  await reopenVia(page, "cr199.cuqt", "Quản trị cũ quay lại");
  const temp = await readTemp(page);
  await closeTemp(page, temp);
  expect(await groupKeyOf("cr199.cuqt")).toBe("staff");
});

test("CR-199 B (b) · cấp lại mật khẩu tạm cho người đang hoạt động phải có lý do, lý do vào nhật ký công ty", async ({
  page,
}) => {
  const { id } = await binhCreates("cr199.hd");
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
  // Công ty của chính Evolu: cần `tenant_id` khi tạo, và vai ở đây luôn là platform_admin (M1-R12).
  const me = (await call("GET", "/auth/me", undefined, tok)).json as { tenant: { id: string } };
  const own = me.tenant.id;
  const c = await call(
    "POST",
    `/admin/users?tenant_id=${own}`,
    {
      username: "cr199.evolu2",
      display_name: "Evolu Hai",
      email: "cr199.evolu2@evolu.test",
      role: "platform_admin",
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
  const { id } = await binhCreates("cr199.api");
  await binhLocks(id);
  const r = await call("POST", `/admin/users/${id}/unlock`, {}, await evoluToken());
  expect(r.status).toBe(409);
  expect(JSON.stringify(r.json)).toContain("USE_REOPEN");
});

const luminance = (rgb: string): number => {
  const m = rgb.match(/\d+(\.\d+)?/g)?.map(Number) ?? [255, 255, 255];
  return (0.2126 * (m[0] ?? 0) + 0.7152 * (m[1] ?? 0) + 0.0722 * (m[2] ?? 0)) / 255;
};

const setEvoluTheme = async (theme: "light" | "dark") =>
  expect((await call("PATCH", "/auth/me", { theme }, await evoluToken())).status).toBe(200);
test.afterAll(() => setEvoluTheme("light"));

async function mobileTheme(page: Page, theme: "light" | "dark") {
  const { id } = await binhCreates(`cr199.m${theme}`);
  await binhLocks(id);
  // Giao diện lưu ở máy chủ thắng localStorage: đặt cả hai, rồi khẳng định nền thật bên dưới.
  await setEvoluTheme(theme);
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
  const submit = ask.getByRole("button", { name: "Mở lại tài khoản", exact: true });
  // hộp mở có hoạt ảnh phóng 0.95 → 1: chờ kích thước ổn định, ngưỡng giữ 44px
  await expect
    .poll(async () => (await submit.boundingBox())?.height ?? 0)
    .toBeGreaterThanOrEqual(44);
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

/** Dựng người đã nghỉ của công ty acme, mở danh sách của Evolu ở trạng thái đó (hàng sẽ cũ khi ca đổi trạng thái qua API). */
async function lockedPerson(page: Page, username: string): Promise<string> {
  const { id } = await binhCreates(username);
  await binhLocks(id);
  await asEvolu(page);
  await expect(rowOf(page, "Users", username)).toBeVisible();
  return id;
}

test("CR-199 B (h1) · hàng cũ: nút «Mở khoá» của người bị khoá tạm, rồi công ty cho người đó nghỉ ⇒ câu «dùng Mở lại tài khoản», danh sách tải lại, menu có thao tác mới", async ({
  page,
}) => {
  const { id } = await binhCreates("cr199.tam");
  for (let i = 0; i < 5; i++) await login("acme", "cr199.tam", "sai-mat-khau-gia");
  await asEvolu(page);
  await expect(rowOf(page, "Users", "cr199.tam").getByText(/Tạm khoá/)).toBeVisible();
  await openMenu(page, "cr199.tam");
  await expect(page.getByRole("menuitem", { name: "Mở khoá", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await binhLocks(id); // N2: quản trị công ty cho nghỉ SAU khi màn hình đã vẽ
  await openMenu(page, "cr199.tam");
  await page.getByRole("menuitem", { name: "Mở khoá", exact: true }).click();
  await expect(page.getByText("Hãy dùng «Mở lại tài khoản»").first()).toBeVisible();
  await expect(rowOf(page, "Users", "cr199.tam").getByText("Đã khoá")).toBeVisible();
  await openMenu(page, "cr199.tam");
  await expect(page.getByRole("menuitem", { name: "Mở lại tài khoản", exact: true })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Mở khoá", exact: true })).toHaveCount(0);
});

test("CR-199 B (h2) · hàng cũ: nút «Mở lại tài khoản» của người vừa được công ty mở lại ⇒ hộp giữ chữ, báo «đang hoạt động», không gửi lại được, Đóng rồi menu có «Cấp lại mật khẩu tạm»", async ({
  page,
}) => {
  const id = await lockedPerson(page, "cr199.cu2");
  const re = await call("POST", `/admin/company/staff/${id}/reopen`, {}, await binhToken());
  expect(re.status, "quản trị công ty mở lại người nghỉ").toBe(200);
  await openMenu(page, "cr199.cu2");
  await page.getByRole("menuitem", { name: "Mở lại tài khoản", exact: true }).click();
  const ask = page.getByRole("dialog", { name: "Mở lại tài khoản cr199.cu2?" });
  const box = ask.getByRole("textbox", { name: "Lý do hỗ trợ" });
  await box.fill("Khách nhờ mở lại");
  await ask.getByRole("button", { name: "Mở lại tài khoản", exact: true }).click();
  await expect(ask.getByText("đang hoạt động, không cần mở lại")).toBeVisible();
  await expect(box).toHaveValue("Khách nhờ mở lại");
  await expect(ask.getByRole("button", { name: "Mở lại tài khoản", exact: true })).toBeDisabled();
  await ask.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(ask).toBeHidden();
  await openMenu(page, "cr199.cu2");
  await expect(
    page.getByRole("menuitem", { name: "Cấp lại mật khẩu tạm", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Mở lại tài khoản", exact: true })).toHaveCount(
    0,
  );
});

test("CR-199 B (f) · tải lại danh sách chậm không giữ hộp lý do: hộp lý do đóng ngay khi có kết quả, đóng hộp mật khẩu sớm không lộ lại hộp lý do, focus về ⋯", async ({
  page,
}) => {
  await lockedPerson(page, "cr199.cham");
  let hold = false;
  let reachedList: () => void = () => {};
  const reached = new Promise<void>((r) => {
    reachedList = r;
  });
  let release: () => void = () => {};
  const gate = new Promise<void>((r) => {
    release = r;
  });
  // Mẫu khớp request danh sách thật của trang công ty: GET /admin/users?... (cùng `useUserList`).
  await page.route(/\/admin\/users\?/, async (route) => {
    if (hold && route.request().method() === "GET") {
      reachedList();
      await gate;
    }
    await route.continue();
  });
  try {
    await openMenu(page, "cr199.cham");
    await page.getByRole("menuitem", { name: "Mở lại tài khoản", exact: true }).click();
    const ask = page.getByRole("dialog", { name: "Mở lại tài khoản cr199.cham?" });
    await ask.getByRole("textbox", { name: "Lý do hỗ trợ" }).fill("Thử tải chậm");
    hold = true;
    await ask.getByRole("button", { name: "Mở lại tài khoản", exact: true }).click();
    await reached; // lượt tải lại THẬT SỰ đã tới route và đang bị giữ
    const temp = await readTemp(page);
    await expect(ask).toBeHidden();
    await closeTemp(page, temp);
    await expect(ask).toHaveCount(0);
  } finally {
    release();
  }
  await expect(menuBtn(page, "cr199.cham")).toBeFocused();
});
