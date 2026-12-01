// CR-197 mục 9: menu «⋯» CHUNG mỗi dòng danh sách hợp đồng (1440 và 390px). Backend giả `page.route`; chờ phần tử, không sleep.
// Viết trong lát, chạy ở cuối đợt (Luật 0b).
import { expect, type Page, type Route, test } from "@playwright/test";
import { listAsHub, ROWS } from "./dataset-list";
import { installV2f } from "./v2f-support";

test.skip(process.env.CW_MODE === "ref", "chỉ kiểm hành vi contracts-web");

const json = (r: Route, status: number, body: unknown) =>
  r.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
const ID = ROWS[0]?.id as string;
const impact = {
  contract: { id: ID, number: "HD-1", title: "Hợp đồng thử" },
  milestones: 0,
  delivered_lines: 0,
  stock: [],
  service_customers: 0,
  products: [],
  orphan_products: [],
  partner_events: 0,
  appendices: 0,
  has_cks: false,
  stock_blocked: null,
};

/** Nút ⋯ đầu tiên ĐANG THẤY (ở 390px bảng máy tính vẫn có trong DOM nhưng bị ẩn). */
const moreOf = (page: Page) => page.getByTestId("row-more").filter({ visible: true }).first();

async function setup(page: Page, o: { role?: "owner" | "editor"; versions?: number } = {}) {
  const role = o.role ?? "owner";
  await installV2f(page, { role });
  const deletes: string[] = [];
  await page.route(
    (u) => u.pathname === "/pack/contracts/contracts",
    (r) => {
      const list = listAsHub() as { items: Record<string, unknown>[] };
      list.items = list.items.map((i) => ({ ...i, can_delete: role === "owner" }));
      list.items[0] = { ...list.items[0], versions_count: o.versions ?? 1 };
      return json(r, 200, list);
    },
  );
  await page.route(`**/pack/contracts/contracts/${ID}/delete-preview`, (r) => json(r, 200, impact));
  await page.route(`**/pack/contracts/contracts/${ID}`, (r) => {
    if (r.request().method() !== "DELETE") return r.fallback();
    deletes.push(r.request().url());
    return json(r, 200, { deleted: true, audit_id: "1", impact: {} });
  });
  await page.goto("/contracts/list");
  return deletes;
}

for (const [name, viewport, rowSel] of [
  ["1440px", { width: 1440, height: 900 }, "tbody tr"],
  ["390px", { width: 390, height: 844 }, "ul > li"],
] as const) {
  test.describe(`menu ⋯ dòng hợp đồng · ${name}`, () => {
    test.use({ viewport, isMobile: viewport.width < 600, hasTouch: viewport.width < 600 });

    test("mỗi dòng đúng một nút ⋯, chưa mở thì không có nút Xem/Xoá rời", async ({ page }) => {
      await setup(page);
      const row = page
        .locator(rowSel)
        .filter({ has: page.getByTestId("row-more") })
        .first();
      await expect(row.getByTestId("row-more")).toHaveCount(1);
      await expect(page.getByTestId("row-view")).toHaveCount(0);
      await expect(page.getByTestId("row-delete")).toHaveCount(0);
      await expect(row.getByTestId("row-more")).toHaveAttribute("aria-label", /.+—.+/);
    });

    test("thứ tự mục: Xem rồi Xoá (cuối), mở và đóng menu không điều hướng", async ({ page }) => {
      await setup(page);
      await moreOf(page).click();
      const items = page.getByRole("menuitem");
      await expect(items.first()).toHaveAttribute("data-testid", "row-view");
      await expect(items.last()).toHaveAttribute("data-testid", "row-delete");
      await page.keyboard.press("Escape");
      await expect(page.getByRole("menu")).toHaveCount(0);
      await expect(page).toHaveURL(/\/contracts\/list$/);
    });

    test("Xem mở đúng hợp đồng, link có href đúng", async ({ page }) => {
      await setup(page);
      await moreOf(page).click();
      await expect(page.getByTestId("row-view")).toHaveAttribute("href", `/contracts/c/${ID}`);
      await page.getByTestId("row-view").click();
      await expect(page).toHaveURL(new RegExp(`/contracts/c/${ID}$`));
    });

    test("nhiều phiên bản: bàn phím tới mục Xoá, đọc được lý do, Enter không gọi DELETE", async ({
      page,
    }) => {
      const deletes = await setup(page, { versions: 2 });
      const more = moreOf(page);
      await more.focus();
      await page.keyboard.press("Enter");
      await page.keyboard.press("End");
      const del = page.getByTestId("row-delete");
      await expect(del).toBeFocused();
      await expect(del).toHaveAttribute("aria-disabled", "true");
      await expect(del).toContainText(/nhiều phiên bản/);
      await page.keyboard.press("Enter");
      await expect(page.getByRole("menu")).toBeVisible(); // không đóng, không hộp xác nhận
      await expect(page.getByTestId("delete-confirm")).toHaveCount(0);
      await del.click({ force: true });
      expect(deletes).toEqual([]);
    });

    test("Xoá mở đúng một hộp xác nhận, Huỷ thì không gọi DELETE", async ({ page }) => {
      const deletes = await setup(page);
      await moreOf(page).click();
      await page.getByTestId("row-delete").click();
      await expect(page.getByRole("dialog")).toHaveCount(1);
      await expect(page.getByRole("menu")).toHaveCount(0);
      await expect(page.getByTestId("delete-confirm")).toBeVisible();
      await page
        .getByRole("button", { name: /^Huỷ|Không xoá|Đóng/ })
        .first()
        .click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(page).toHaveURL(/\/contracts\/list$/);
      expect(deletes).toEqual([]);
    });

    test("Esc đóng menu và trả focus về nút ⋯", async ({ page }) => {
      await setup(page);
      const more = moreOf(page);
      await more.click();
      await expect(page.getByRole("menu")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(more).toBeFocused();
    });

    test("người không có quyền xoá: menu chỉ có Xem", async ({ page }) => {
      await setup(page, { role: "editor" });
      await moreOf(page).click();
      await expect(page.getByTestId("row-view")).toBeVisible();
      await expect(page.getByTestId("row-delete")).toHaveCount(0);
    });
  });
}

test("1440px: tiêu đề «Thao tác» nằm trên một dòng (cột hẹp không làm hàng tiêu đề cao lên)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await setup(page);
  const actions = page.getByRole("columnheader", { name: "Thao tác" });
  await expect(actions).toHaveCount(1);
  const h = (await actions.boundingBox())?.height ?? 999;
  expect(h).toBeLessThanOrEqual(44);
});
