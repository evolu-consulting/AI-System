// CR-198 ý 2: cột «Thao tác» ghim mép phải ở /contracts/list (1280 và 1440). Backend giả `page.route`; chờ phần tử, không sleep.
// Viết trong lát, chạy ở cuối đợt. Bảng PHẢI tràn ngang thật — không tràn thì ca đỏ (không bỏ qua).
import { expect, type Page, type Route, test } from "@playwright/test";
import { listAsHub } from "./dataset-list";
import { installV2f } from "./v2f-support";

test.skip(process.env.CW_MODE === "ref", "chỉ kiểm hành vi contracts-web");

const base = listAsHub().items;
const FRAME_ROOT = "c1000000-0000-4000-8000-0000000000f0";
const CHILD_ID = "c1000000-0000-4000-8000-0000000000c1";
const doc = (id: string | undefined, doc_type: string) => ({
  id,
  doc_type,
  frame_root_id: null,
  root_id: doc_type === "framework" ? FRAME_ROOT : id,
  source: null,
  frame_restricted: false,
});
const child = {
  frame_root_id: FRAME_ROOT,
  id: CHILD_ID,
  doc_type: "deal",
  title: "Giao dịch lô 1",
  number: "GD-001",
  status: "active",
  value: 12_000_000,
};

async function setup(page: Page, theme: "light" | "dark") {
  await installV2f(page, { role: "owner" });
  await page.addInitScript((t) => {
    try {
      if (t === "dark") localStorage.setItem("ai.theme", "dark");
    } catch {
      /* storage bị chặn */
    }
  }, theme);
  await page.route(
    (u) => u.pathname === "/pack/contracts/contracts",
    (r: Route) => {
      const q = new URL(r.request().url()).searchParams;
      const items = base.slice(0, 3);
      const body =
        q.get("page_size") === "1"
          ? { ...listAsHub(), items: [], total: 3, page_size: 1 }
          : {
              ...listAsHub(),
              items,
              total: items.length,
              docs: items.map((i, n) => doc(i.id, n === 0 ? "framework" : "contract")),
              children: q.get("nest") === "1" ? [child] : [],
            };
      return r.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    },
  );
  await page.goto("/contracts/list");
  await expect(page.getByTestId("row-more").first()).toBeAttached();
}

const scroller = (page: Page) => page.locator("main table").first().locator("xpath=..");
/** Alpha của chuỗi màu tính toán: `rgb(...)` ⇒ 1; `rgba(..., a)` hoặc `... / a)` ⇒ a. */
const alphaOf = (c: string) => {
  const m = c.match(/\/\s*([\d.]+%?)\s*\)$/) ?? c.match(/^rgba\([^)]*,\s*([\d.]+)\)$/);
  if (!m) return 1;
  const v = m[1] ?? "1";
  return v.endsWith("%") ? Number.parseFloat(v) / 100 : Number.parseFloat(v);
};
const topIsSelf = (el: Element) => {
  const r = el.getBoundingClientRect();
  const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
  return t === el || el.contains(t);
};

for (const size of [
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
]) {
  for (const theme of ["light", "dark"] as const) {
    test.describe(`ghim cột Thao tác · ${size.width}px · ${theme}`, () => {
      test.use({ viewport: size });

      test("bảng tràn ngang, ⋯ đầu dòng nằm trọn khung cuộn và không bị che", async ({ page }) => {
        await setup(page, theme);
        const sc = scroller(page);
        const o = await sc.evaluate((e) => ({ sw: e.scrollWidth, cw: e.clientWidth }));
        expect(o.sw, "bảng phải tràn ngang để ca có nghĩa").toBeGreaterThan(o.cw);
        expect(await sc.evaluate((e) => e.scrollLeft)).toBe(0);
        const btn = page.getByTestId("row-more").first();
        const [b, f] = await Promise.all([btn.boundingBox(), sc.boundingBox()]);
        expect(b && f && b.x >= f.x && b.x + b.width <= f.x + f.width).toBe(true);
        expect(await btn.evaluate(topIsSelf)).toBe(true);
      });

      test("cuộn hết sang phải: cột cuối không che cột liền trước", async ({ page }) => {
        await setup(page, theme);
        await scroller(page).evaluate((e) => {
          e.scrollLeft = e.scrollWidth;
        });
        const cells = page.locator("main thead th");
        const n = await cells.count();
        const prev = await cells.nth(n - 2).boundingBox();
        const last = await cells.nth(n - 1).boundingBox();
        expect(prev && last && prev.x + prev.width <= last.x + 1).toBe(true);
      });

      test("menu ⋯ mở được, bấm ⋯ không chuyển trang, tooltip/menu không bị ô ghim che", async ({
        page,
      }) => {
        await setup(page, theme);
        await page.getByTestId("row-more").first().click();
        const view = page.getByTestId("row-view");
        await expect(view).toBeVisible();
        expect(await view.evaluate(topIsSelf)).toBe(true);
        await page.keyboard.press("Escape");
        await expect(page).toHaveURL(/\/contracts\/list$/);
      });

      test("ô ghim có nền đục (alpha 1), thường và hover, gồm dòng con", async ({ page }) => {
        await setup(page, theme);
        await expect(page.locator('main tbody tr[data-testid="child-row"]')).toHaveCount(1);
        const pinned = page.locator("main tbody tr > td:last-child");
        const count = await pinned.count();
        expect(count).toBeGreaterThan(1);
        const bgOf = (i: number) =>
          pinned.nth(i).evaluate((el) => getComputedStyle(el).backgroundColor);
        expect(await pinned.first().evaluate((el) => getComputedStyle(el).position)).toBe("sticky");
        for (let i = 0; i < count; i++) expect(alphaOf(await bgOf(i))).toBe(1);
        // hover: ô ghim đổi cùng màu với hàng và vẫn đục
        const row = pinned.first().locator("xpath=..");
        await row.hover({ position: { x: 20, y: 10 } });
        const hovered = await bgOf(0);
        expect(alphaOf(hovered)).toBe(1);
        expect(hovered).toBe(await row.evaluate((el) => getComputedStyle(el).backgroundColor));
        const head = await page
          .locator("main thead th")
          .last()
          .evaluate((el) => getComputedStyle(el).backgroundColor);
        expect(alphaOf(head)).toBe(1);
      });
    });
  }
}
