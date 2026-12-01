// biome-ignore-all lint/suspicious/noUndeclaredEnvVars: biến e2e/test, không ảnh hưởng cache build
// ADM-FR-04, ADM-FR-05, ADM-BR-08, ADM-BR-09 · e2e Users (test-plan E3).
import { expect, type Page, test } from "@playwright/test";
import {
  loginToShell,
  PW,
  resetFixture,
  rowOf,
  seedAdmin,
  TENANT_ID,
  withOwner,
} from "./support/helpers";

test.describe.configure({ mode: "serial" });
// Có ca hiện mật khẩu tạm: tắt ảnh, vết, video và ARIA snapshot khi ca đỏ (xem đầu `cr199-evolu-support.spec.ts`).
test.use({ screenshot: "off", trace: "off", video: "off" });
process.env.PLAYWRIGHT_NO_COPY_PROMPT = "1";
test.afterAll(() => {
  delete process.env.PLAYWRIGHT_NO_COPY_PROMPT;
});
test.beforeAll(() => {
  resetFixture();
});

const asAdmin = async (page: Page, tenant = "acme") => {
  const a = seedAdmin();
  await loginToShell(page, "platform", a.username, a.password);
  // CR-112: `/users?tenant=<mã>` chuyển tới tab Người dùng của workspace công ty.
  await page.goto(`/users?tenant=${tenant}`);
  await expect(page.getByRole("table", { name: "Users" })).toBeVisible();
};
// CR-196 A12: tenant_admin không còn bảng Users ở admin-web ⇒ các ca thao tác người dùng chạy bằng platform_admin (nhân sự Evolu hỗ trợ).
const asBinh = (page: Page) => asAdmin(page);
const rowMenu = async (page: Page, username: string, item: string) => {
  await rowOf(page, "Users", username).getByRole("button", { name: "Thao tác khác" }).click();
  await page.getByRole("menuitem", { name: item, exact: true }).click();
};
const openCreate = async (page: Page) => {
  await page.getByRole("button", { name: "+ Tạo user" }).click();
  return page.getByRole("dialog", { name: "Tạo user" });
};

test("ADM-FR-04 · BR-09 · CR-196 A12 · binh (tenant_admin): /users không còn bảng Users, mở Hồ sơ công ty mình kèm banner chỉ sang CÔNG TY", async ({
  page,
}) => {
  await loginToShell(page, "acme", "binh", PW);
  await page.goto("/users");
  await expect(page.getByRole("tab", { name: "Hồ sơ", selected: true })).toBeVisible();
  await expect(page.getByTestId("tenant-admin-moved-banner")).toContainText("mục CÔNG TY");
  await expect(page.getByRole("table", { name: "Users" })).toHaveCount(0);
});

test("ADM-FR-04 · ADM-FR-76 · M1-R14 · admin: /users?tenant=acme → workspace acme tab Người dùng, không còn combobox Tenant, '+ Tạo user' bật", async ({
  page,
}) => {
  await asAdmin(page);
  await expect(page).toHaveURL(new RegExp(`/tenants/${TENANT_ID.acme}.*tab=members`));
  await expect(page.getByRole("tab", { name: "Thành viên", selected: true })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Công ty" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "+ Tạo user" })).not.toHaveAttribute(
    "aria-disabled",
    "true",
  );
});

test("ADM-FR-04 · M1-R17 · tạo user: khối mật khẩu tạm 16 ký tự; đóng khi chưa sao chép → hỏi xác nhận", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await asBinh(page);
  const dialog = await openCreate(page);
  await dialog.getByRole("textbox", { name: "Tên đăng nhập" }).fill("nam");
  await dialog.getByRole("textbox", { name: "Tên hiển thị" }).fill("Nam Le");
  await dialog.getByRole("button", { name: "Tạo user", exact: true }).click();
  const created = await dialog.getByRole("textbox", { name: "Mật khẩu tạm" }).inputValue();
  expect(/^[A-Za-z0-9]{16}$/.test(created), "mật khẩu tạm đúng dạng").toBe(true);
  await expect(dialog.getByRole("button", { name: "Sao chép tất cả" })).toBeVisible();
  await dialog.getByRole("button", { name: "Đóng", exact: true }).click();
  const confirm = page.getByRole("alertdialog", { name: "Đóng mà chưa sao chép mật khẩu tạm?" });
  await expect(confirm).toBeVisible();
  await confirm.getByRole("button", { name: "Quay lại" }).click();
  await dialog.getByRole("button", { name: "Sao chép tất cả" }).click();
  await dialog.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(rowOf(page, "Users", "nam")).toBeVisible();
});

test("ADM-FR-63 · M1-AC07 · username trùng → lỗi dưới ô; tenant_admin thiếu email → lỗi ở ô Email", async ({
  page,
}) => {
  await asBinh(page);
  const dialog = await openCreate(page);
  const username = dialog.getByRole("textbox", { name: "Tên đăng nhập" });
  await username.fill("an");
  await dialog.getByRole("textbox", { name: "Tên hiển thị" }).fill("An Khac");
  await dialog.getByRole("button", { name: "Tạo user", exact: true }).click();
  await expect(username).toHaveAttribute("aria-invalid", "true");
  await username.fill("pho");
  await dialog.getByRole("radio", { name: "tenant_admin" }).check();
  await dialog.getByRole("button", { name: "Tạo user", exact: true }).click();
  await expect(dialog.getByRole("textbox", { name: "Email" })).toHaveAttribute(
    "aria-invalid",
    "true",
  );
});

test("ADM-FR-05 · M1-R09 · khoá lan → alertdialog 'Khoá lan?' → badge 'Đã khoá'; CR-199 B: chỉ còn 'Mở lại tài khoản' (có lý do) → mật khẩu tạm", async ({
  page,
}) => {
  await asBinh(page);
  await rowMenu(page, "lan", "Khoá");
  const dialog = page.getByRole("alertdialog", { name: "Khoá lan?" });
  await dialog.getByRole("button", { name: "Khoá", exact: true }).click();
  await expect(rowOf(page, "Users", "lan").getByText("Đã khoá")).toBeVisible();
  // CR-199 B (Q14): lan là nhân viên công ty khách, đã khoá (active=false) ⇒ đội Evolu chỉ có «Mở lại tài khoản», bắt lý do, ra mật khẩu tạm.
  await rowOf(page, "Users", "lan").getByRole("button", { name: "Thao tác khác" }).click();
  await expect(page.getByRole("menuitem", { name: "Mở khoá", exact: true })).toHaveCount(0);
  await expect(
    page.getByRole("menuitem", { name: "Cấp lại mật khẩu tạm", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("menuitem", { name: "Mở lại tài khoản", exact: true }).click();
  const ask = page.getByRole("dialog", { name: "Mở lại tài khoản lan?" });
  await ask.getByRole("button", { name: "Mở lại tài khoản", exact: true }).click();
  await expect(ask.getByText("Nhập lý do hỗ trợ.")).toBeVisible();
  await ask.getByRole("textbox", { name: "Lý do hỗ trợ" }).fill("Khách báo khoá nhầm");
  await ask.getByRole("button", { name: "Mở lại tài khoản", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Mật khẩu tạm" })).toBeVisible();
});

test("ADM-FR-04 · M1-R17 · reset mật khẩu lan → hộp 'Cấp lại mật khẩu cho lan?' có lý do hỗ trợ → mật khẩu tạm mới", async ({
  page,
}) => {
  await asBinh(page);
  await rowMenu(page, "lan", "Cấp lại mật khẩu tạm");
  // CR-199 B (Q14): nhân viên công ty khách ⇒ hộp có ô «Lý do hỗ trợ» bắt buộc (không còn alertdialog xác nhận trơn).
  const dialog = page.getByRole("dialog", { name: "Cấp lại mật khẩu tạm cho lan?" });
  await dialog.getByRole("textbox", { name: "Lý do hỗ trợ" }).fill("Khách quên mật khẩu");
  await dialog.getByRole("button", { name: "Cấp lại mật khẩu", exact: true }).click();
  const issued = await page.getByRole("textbox", { name: "Mật khẩu tạm" }).inputValue();
  expect(/^[A-Za-z0-9]{16}$/.test(issued), "mật khẩu tạm đúng dạng").toBe(true);
});

test("ADM-FR-05 · M1-R09 · 'Đăng xuất mọi thiết bị' lan → alertdialog 'Đăng xuất lan khỏi mọi thiết bị?' rồi đóng", async ({
  page,
}) => {
  await asBinh(page);
  await rowMenu(page, "lan", "Đăng xuất mọi thiết bị");
  const dialog = page.getByRole("alertdialog", { name: "Đăng xuất lan khỏi mọi thiết bị?" });
  await dialog.getByRole("button", { name: "Đăng xuất", exact: true }).click();
  await expect(dialog).toBeHidden();
});

// CR-196 A12: ca «tenant_admin sửa chính mình: role khoá» chuyển sang `e2e/cr196/staff.spec.ts` (dòng của chính mình: nhóm quyền chỉ đọc).
test("ADM-BR-08 · M1-AC05 · admin khoá hoa (tenant_admin duy nhất) → 'Công ty phải còn ít nhất một quản trị công ty đang hoạt động'", async ({
  page,
}) => {
  await asAdmin(page, "globex");
  await rowMenu(page, "hoa", "Khoá");
  await page
    .getByRole("alertdialog", { name: "Khoá hoa?" })
    .getByRole("button", { name: "Khoá", exact: true })
    .click();
  await expect(
    page.getByText("Công ty phải còn ít nhất một quản trị công ty đang hoạt động"),
  ).toBeVisible();
});

test("ADM-FR-04 · M1-R19 · phân trang: tenant bulk có 55 user → trang 1 có 50 hàng, 'Sau' sang trang 2 còn 5 hàng", async ({
  page,
}) => {
  await asAdmin(page, "bulk");
  const rows = page.getByRole("table", { name: "Users" }).getByRole("row");
  await expect(rows).toHaveCount(51); // 50 hàng + hàng tiêu đề
  await page.getByRole("button", { name: "Sau", exact: true }).click();
  await expect(rows).toHaveCount(6);
});

test("ADM-FR-01 · M1-R07 · phiên hết hạn giữa chừng: dialog 'Phiên đăng nhập đã hết hạn', đăng nhập lại giữ form và không tự gửi lại", async ({
  page,
}) => {
  await asBinh(page);
  const drawer = await openCreate(page);
  await drawer.getByRole("textbox", { name: "Tên đăng nhập" }).fill("zz1");
  await drawer.getByRole("textbox", { name: "Tên hiển thị" }).fill("Zed Mot");
  await withOwner(
    (sql) => sql`update admin.users set active = false where username = ${seedAdmin().username}`,
  );
  await drawer.getByRole("button", { name: "Tạo user", exact: true }).click();
  const expired = page.getByRole("dialog", { name: "Phiên đăng nhập đã hết hạn" });
  await expect(expired).toBeVisible();
  await withOwner(
    (sql) => sql`update admin.users set active = true where username = ${seedAdmin().username}`,
  );
  await expired.getByLabel("Mật khẩu", { exact: true }).fill(seedAdmin().password);
  await expired.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(expired).toBeHidden();
  await expect(drawer.getByRole("textbox", { name: "Tên đăng nhập" })).toHaveValue("zz1");
  const created = await withOwner(
    (sql) => sql`select count(*)::int as n from admin.users where username = 'zz1'`,
  );
  expect(created[0]?.n).toBe(0);
  await drawer.getByRole("button", { name: "Tạo user", exact: true }).click();
  await expect
    .poll(async () => {
      const r = await withOwner(
        (sql) => sql`select count(*)::int as n from admin.users where username = 'zz1'`,
      );
      return r[0]?.n;
    })
    .toBe(1);
});
