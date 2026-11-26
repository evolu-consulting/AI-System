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

test("CR-196 #7 · tenant_admin: banner có nút «Mở CÔNG TY», bấm sang trang làm việc /company/staff", async ({
  page,
  context,
}) => {
  await loginAs(page, "acme", "binh");
  await page.goto(`/tenants/${TENANT_ID.acme}`);
  const btn = page.getByTestId("tenant-admin-open-company");
  await expect(btn).toHaveText("Mở CÔNG TY");
  const popup = context.waitForEvent("page");
  await btn.click();
  await (await popup).waitForURL(/company(\/|%2F)staff/);
});
