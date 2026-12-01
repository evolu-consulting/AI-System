// CR-197 mục 6 · ô chọn người chung (PersonSelect) trong hộp «Thêm nhân viên» (ô «Cấp quản lý»): chuột, bàn phím, Esc trong Dialog, 390px.
// Không tạo dữ liệu (không bấm Tạo) nên không cần dọn; mỗi test tự mở hộp.
import { expect, type Page, test } from "@playwright/test";
import { api, CO, goCompany, loginAs, newPage, userIdOf, WHO } from "./_cr196-kit";

const MANAGER = "E2E Trưởng phòng Kinh doanh";

async function openAdd(page: Page) {
  await loginAs(page, CO.slice, WHO.an);
  await goCompany(page, "/company/staff?tab=members");
  await page.getByRole("button", { name: "Thêm nhân viên" }).click();
  const dlg = page.getByRole("dialog", { name: "Thêm nhân viên" });
  await expect(dlg).toBeVisible();
  return dlg;
}

test("chuột: mở danh sách, bấm một người ⇒ tên hiện trên ô, danh sách đóng, focus về ô", async ({
  page,
}) => {
  const dlg = await openAdd(page);
  const box = dlg.getByRole("combobox", { name: "Cấp quản lý" });
  await expect(box).toHaveAttribute("aria-expanded", "false");
  await box.click();
  await expect(box).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("option", { name: new RegExp(`^${MANAGER}`) }).click();
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(box).toContainText(MANAGER);
  await expect(box).toBeFocused();
  await expect(dlg).toBeVisible();
});

test("bàn phím: ↓ mở, gõ tên, chờ kết quả, Enter chọn, mở lại thì ✓ ở người đã chọn, «Chưa có» bỏ chọn", async ({
  page,
}) => {
  const dlg = await openAdd(page);
  const box = dlg.getByRole("combobox", { name: "Cấp quản lý" });
  await box.focus();
  await page.keyboard.press("ArrowDown");
  const search = page.getByRole("searchbox", { name: "Tìm theo tên" });
  await expect(search).toBeFocused();
  await search.fill(MANAGER);
  const row = page.getByRole("option", { name: new RegExp(`^${MANAGER}`) });
  await expect(row).toBeVisible();
  await expect(row).toHaveAttribute("data-active", "true"); // kết quả mới về ⇒ sáng người đầu, không chọn nhầm
  await page.keyboard.press("Enter");
  await expect(box).toContainText(MANAGER);
  await expect(box).toBeFocused();
  // mở lại: người đang chọn có ✓ (aria-selected)
  await box.click();
  await expect(page.getByRole("option", { name: new RegExp(`^${MANAGER}`) })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  // dòng «bỏ chọn» khác người: chọn nó ⇒ về chữ gợi ý
  await page.getByRole("option", { name: "Chưa có" }).click();
  await expect(box).toContainText("Chưa có");
});

test("Esc trong hộp: chỉ đóng danh sách, hộp vẫn mở, focus về ô", async ({ page }) => {
  const dlg = await openAdd(page);
  const box = dlg.getByRole("combobox", { name: "Cấp quản lý" });
  await box.click();
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(dlg).toBeVisible();
  await expect(box).toBeFocused();
  await page.keyboard.press("Escape"); // Esc lần hai mới đóng hộp
  await expect(dlg).toHaveCount(0);
});

test("390px: danh sách nằm trong màn hình, dòng cao ≥ 44px, trang không tràn ngang", async ({
  browser,
}) => {
  const page = await newPage(browser, 390);
  const dlg = await openAdd(page);
  await dlg.getByRole("combobox", { name: "Cấp quản lý" }).click();
  const pop = page.locator('[data-slot="popover-content"]');
  await expect(pop).toBeVisible();
  const b = await pop.boundingBox();
  expect(b).not.toBeNull();
  expect(b?.x ?? -1).toBeGreaterThanOrEqual(0);
  expect((b?.x ?? 0) + (b?.width ?? 999)).toBeLessThanOrEqual(390);
  const row = page.getByRole("option", { name: new RegExp(`^${MANAGER}`) });
  await expect(row).toBeVisible();
  expect((await row.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(wide).toBe(false);
  await page.context().close();
});

// Lỗi người chọn nhầm (CR-197): dùng ô «Cấp quản lý mới» của hộp Chuyển phòng ban. Không dùng ô «Cấp quản lý» của hộp Thêm
// (nguồn của ô đó đổi sang danh sách trưởng phòng). Dữ liệu: đặt cấp quản lý của `quan` = `binh` bằng API, trả lại như cũ ở cuối.
test.describe("không đổi nhầm người khi Enter", () => {
  test.describe.configure({ mode: "serial" });
  let quanId = "";
  let oldManager: string | null = null;
  test.beforeAll(async () => {
    quanId = await userIdOf(CO.slice, WHO.quan);
    const j = (await api(CO.slice, WHO.an, "GET", "/admin/company/staff?limit=100")).json as {
      items: { user_id: string; manager?: { user_id: string } | null }[];
    };
    oldManager = j.items.find((x) => x.user_id === quanId)?.manager?.user_id ?? null;
    const binhId = await userIdOf(CO.slice, WHO.binh);
    await api(CO.slice, WHO.an, "PATCH", `/admin/company/staff/${quanId}`, { manager_id: binhId });
  });
  test.afterAll(async () => {
    await api(CO.slice, WHO.an, "PATCH", `/admin/company/staff/${quanId}`, {
      manager_id: oldManager,
    });
  });

  async function openMove(page: Page) {
    await loginAs(page, CO.slice, WHO.an);
    await goCompany(page, "/company/staff?tab=members");
    await page.getByTestId(`staff-menu-${WHO.quan}`).click();
    await page.getByRole("menuitem", { name: "Chuyển phòng ban" }).click();
    const dlg = page.getByRole("dialog", { name: "Chuyển phòng ban" });
    return { dlg, box: dlg.getByRole("combobox", { name: "Cấp quản lý mới" }) };
  }

  test("tìm chuỗi không có ai rồi Enter: không bỏ chọn, người cũ vẫn còn sau khi đóng", async ({
    page,
  }) => {
    const { box } = await openMove(page);
    await expect(box).toContainText(MANAGER);
    await box.click();
    await page.getByRole("searchbox", { name: "Tìm theo tên" }).fill("zzkhongcoai");
    await expect(page.getByText("Không có kết quả")).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("listbox")).toBeVisible(); // Enter không chọn gì, danh sách còn mở
    await page.keyboard.press("Escape");
    await expect(box).toContainText(MANAGER);
  });

  test("danh sách tải chậm sau lúc mở: dòng sáng là người đang chọn, Enter giữ nguyên người đó", async ({
    page,
  }) => {
    // Trang mới + route làm chậm ⇒ chưa có cache của danh sách (cache 30 giây sẽ làm ca này xanh giả).
    await page.route("**/admin/org/members*", async (route) => {
      await new Promise((r) => setTimeout(r, 2000));
      await route.continue();
    });
    const { box } = await openMove(page);
    await box.click();
    await expect(page.getByText("Đang tải…")).toBeVisible();
    const row = page.getByRole("option", { name: new RegExp(`^${MANAGER}`) });
    await expect(row).toBeVisible({ timeout: 15_000 });
    await expect(row).toHaveAttribute("data-active", "true");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("listbox")).toHaveCount(0);
    await expect(box).toContainText(MANAGER);
  });
});
