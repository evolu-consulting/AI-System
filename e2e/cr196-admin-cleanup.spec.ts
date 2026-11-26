// CR-196 A12 · tenant_admin trong admin-web chỉ còn việc cấp công ty; banner trỏ sang workspace.
import { expect, test } from "@playwright/test";
import { loginAs, resetFixture, TENANT_ID } from "./support/helpers";

test.describe.configure({ mode: "serial" });
test.beforeEach(() => {
  resetFixture();
});

test("CR-196 A12 · tenant_admin: banner 'CÔNG TY', không có tab Thành viên, URL cũ ?tab=members mở Hồ sơ", async ({
  page,
}) => {
  await loginAs(page, "acme", "binh");
  await page.goto(`/tenants/${TENANT_ID.acme}?tab=members`);
  await expect(page.getByTestId("tenant-admin-moved-banner")).toContainText("mục CÔNG TY");
  await expect(page.getByRole("tab", { name: "Thành viên" })).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Hồ sơ" })).toHaveAttribute("aria-selected", "true");
});

test("CR-196 #7 · tenant_admin: banner có nút «Mở CÔNG TY», bấm mở trang làm việc /company/staff", async ({
  page,
}) => {
  // Ghi lại địa chỉ mở tab mới (không mở thật: fixture không có web Sổ Hợp Tác), nút phải gọi window.open tới /company/staff.
  await page.addInitScript(() => {
    (window as unknown as { __opened: string[] }).__opened = [];
    window.open = (u?: string | URL) => {
      (window as unknown as { __opened: string[] }).__opened.push(String(u));
      return {} as Window; // khác null ⇒ nút không chuyển tab hiện tại
    };
  });
  // Danh mục app và mã SSO giả: fixture admin-web không có web Sổ Hợp Tác; kiểm nút gọi đúng đường dẫn đích.
  await page.route("**/auth/me/apps", (r) =>
    r.fulfill({
      json: {
        items: [
          {
            key: "contracts",
            name: { vi: "Sổ Hợp Tác" },
            icon: "x",
            url: "http://ws.test",
            sso: true,
          },
        ],
      },
    }),
  );
  await page.route("**/auth/sso/code", (r) =>
    r.fulfill({ json: { code: "c0de", target_url: "http://ws.test" } }),
  );
  await loginAs(page, "acme", "binh");
  await page.goto(`/tenants/${TENANT_ID.acme}`);
  const btn = page.getByTestId("tenant-admin-open-company");
  await expect(btn).toHaveText("Mở CÔNG TY");
  await btn.click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __opened: string[] }).__opened.join()))
    .toMatch(/company(\/|%2F)staff/);
});
