// V2-M · HD-07 · Luật 4b: vai quản lý thấy "Xoá hợp đồng" ⇒ hộp xác nhận liệt kê tác động (xem trước) ⇒ "Xoá hẳn" ⇒ MỘT DELETE ⇒ về
// danh sách; editor không thấy nút. Backend giả `page.route`; chờ phần tử, không sleep. (Viết trong lát, chạy ở cuối đợt — Luật 0b.)
import { expect, type Route, test } from "@playwright/test";
import { listAsHub, ROWS } from "./dataset-list";
import { ACTIVE_ID } from "./dataset-v2f";
import { installV2f } from "./v2f-support";

test.skip(process.env.CW_MODE === "ref", "chỉ kiểm hành vi contracts-web");

const json = (r: Route, status: number, body: unknown) =>
  r.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
const impact = {
  contract: { id: ACTIVE_ID, number: "HD-1", title: "Hợp đồng thử" },
  milestones: 2,
  delivered_lines: 1,
  stock: [{ product: "Hàng A", component: "Hàng A", direction: "out", qty: "4" }],
  service_customers: 1,
  products: ["Dịch vụ B"],
  orphan_products: [
    { id: "00000000-0000-4000-8000-0000000000b1", name: "Dịch vụ B" },
    { id: "00000000-0000-4000-8000-0000000000b2", name: "Dịch vụ C" },
  ],
  partner_events: 3,
  appendices: 0,
  has_cks: false,
  stock_blocked: null,
};

// products-confirm: SP mồ côi hiện ô chọn (mặc định không chọn); tick ⇒ thân DELETE mang `remove_products`.
test("owner: xem trước tác động rồi xoá hẳn ⇒ một DELETE", async ({ page }) => {
  await installV2f(page, { role: "owner" });
  const deletes: string[] = [];
  const id = ROWS[0]?.id as string;
  const url = `**/pack/contracts/contracts/${id}`;
  await page.route(
    (u) => u.pathname === "/pack/contracts/contracts",
    (r) => {
      const list = listAsHub() as { items: Record<string, unknown>[] };
      list.items = list.items.map((i) => ({ ...i, can_delete: true })); // CR-128 (c): thùng rác theo `can_delete` từng dòng
      return json(r, 200, list);
    },
  );
  await page.route(`${url}/delete-preview`, (r) => json(r, 200, impact));
  await page.route(url, (r) => {
    if (r.request().method() !== "DELETE") return r.fallback();
    deletes.push(r.request().postData() ?? "");
    return json(r, 200, { deleted: true, audit_id: "1", impact: {} });
  });
  await page.goto("/contracts/list");
  await page.getByTestId("row-more").first().click(); // CR-197: «Xoá» nằm trong menu ⋯
  await page.getByTestId("row-delete").click();
  const list = page.getByTestId("delete-impact");
  await expect(list).toContainText("Hàng A");
  const orphans = page.getByTestId("delete-orphans");
  await expect(orphans).toContainText("Xoá các sản phẩm không còn hợp đồng nào dùng?");
  await expect(orphans.getByRole("checkbox", { name: "Dịch vụ B" })).not.toBeChecked();
  await expect(orphans.getByRole("checkbox", { name: "Dịch vụ C" })).not.toBeChecked();
  await orphans.getByRole("checkbox", { name: "Dịch vụ B" }).check();
  await page.getByTestId("delete-confirm").click();
  await expect(page).toHaveURL(/\/contracts\/list$/);
  await expect(page.getByTestId("delete-confirm")).toHaveCount(0);
  expect(deletes.map((b) => JSON.parse(b))).toEqual([
    { remove_products: ["00000000-0000-4000-8000-0000000000b1"] },
  ]);
});

const listRoute = (page: import("@playwright/test").Page, versions = 1, canDelete = true) =>
  page.route(
    (u) => u.pathname === "/pack/contracts/contracts",
    (r) => {
      const list = listAsHub() as { items: Record<string, unknown>[] };
      list.items = list.items.map((i) => ({ ...i, can_delete: canDelete })); // CR-128 (c): thùng rác theo `can_delete` từng dòng (máy chủ tính)
      list.items[0] = { ...list.items[0], versions_count: versions };
      return json(r, 200, list);
    },
  );

test("owner: mỗi dòng một nút ⋯, mở ra Xem + Xoá (không còn nút rời)", async ({ page }) => {
  await installV2f(page, { role: "owner" });
  await listRoute(page);
  await page.goto("/contracts/list");
  const more = page.getByTestId("row-more").first();
  await expect(more).toBeVisible();
  await expect(more).toHaveCSS("border-top-width", "0px");
  await expect(page.getByTestId("row-view")).toHaveCount(0); // chưa mở menu ⇒ không có nút rời
  await expect(page.getByTestId("row-delete")).toHaveCount(0);
  await more.click();
  await expect(page.getByTestId("row-view")).toBeVisible();
  await expect(page.getByTestId("row-delete")).not.toHaveAttribute("aria-disabled", "true");
});

test("editor: menu ⋯ chỉ có Xem, không có Xoá", async ({ page }) => {
  await installV2f(page, { role: "editor" });
  await listRoute(page, 1, false);
  await page.goto("/contracts/list");
  await page.getByTestId("row-more").first().click();
  await expect(page.getByTestId("row-view")).toBeVisible();
  await expect(page.getByTestId("row-delete")).toHaveCount(0); // đã mở menu ⇒ không xanh giả
});

test("owner: nhiều phiên bản ⇒ mục Xoá khoá, hiện lý do (cả khi chỉ dùng bàn phím)", async ({
  page,
}) => {
  await installV2f(page, { role: "owner" });
  await listRoute(page, 2);
  await page.goto("/contracts/list");
  await page.getByTestId("row-more").first().click();
  const del = page.getByTestId("row-delete");
  await expect(del).toHaveAttribute("aria-disabled", "true");
  await expect(del).toContainText(/nhiều phiên bản/);
  await expect(del).toHaveAttribute("aria-describedby", /.+/);
});

test("trang chi tiết: editor không có nút xoá", async ({ page }) => {
  await installV2f(page, { role: "editor" });
  await page.goto(`/contracts/c/${ACTIVE_ID}`);
  await expect(page.getByRole("heading").first()).toBeVisible();
  await expect(page.getByTestId("delete-contract")).toHaveCount(0);
});
