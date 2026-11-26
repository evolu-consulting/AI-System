// CR-196 A12 · tenant_admin trong admin-web chỉ còn việc cấp công ty; banner trỏ sang workspace.
import { expect, test } from "@playwright/test";
import { loginAs, resetFixture } from "./support/helpers";

test.describe.configure({ mode: "serial" });
test.beforeEach(() => {
  resetFixture();
});

test("CR-196 A12 · tenant_admin: banner 'CÔNG TY', không có tab Thành viên, URL cũ ?tab=members mở Hồ sơ", async ({
  page,
}) => {
  await loginAs(page, "acme", "binh");
  await page.goto("/tenants/00000000-0000-0000-0000-000000000000?tab=members");
  await expect(page.getByTestId("tenant-admin-moved-banner")).toContainText("mục CÔNG TY");
  await expect(page.getByRole("tab", { name: "Thành viên" })).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Hồ sơ" })).toHaveAttribute("aria-selected", "true");
});
