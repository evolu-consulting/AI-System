// CR-197 mục 6 · ô chọn người chung (PersonSelect) trong hộp «Thêm nhân viên» (ô «Cấp quản lý»): chuột, bàn phím, Esc trong Dialog, 390px.
// Bốn ca đầu không tạo dữ liệu (không bấm Tạo); ca cuối đặt tạm cấp quản lý của một người bằng API và tự trả lại. Mỗi test tự mở hộp.
import { expect, type Page, test } from "@playwright/test";
import { api, CO, envOf, goCompany, loginAs, newPage, userIdOf, WHO } from "./_cr196-kit";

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

// Lỗi bỏ chọn nhầm (CR-197): dùng ô «Cấp quản lý mới» của hộp Chuyển phòng ban. Dữ liệu: đặt cấp quản lý của `quan` = `binh` bằng API, trả lại như cũ ở cuối.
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
    const r = await api(CO.slice, WHO.an, "PATCH", `/admin/company/staff/${quanId}`, {
      manager_id: binhId,
    });
    expect(r.status, "đặt cấp quản lý thử").toBe(200);
  });
  test.afterAll(async () => {
    const r = await api(CO.slice, WHO.an, "PATCH", `/admin/company/staff/${quanId}`, {
      manager_id: oldManager,
    });
    expect(r.status, "trả lại cấp quản lý cũ").toBe(200);
  });

  async function openMove(page: Page) {
    await loginAs(page, CO.slice, WHO.an);
    await goCompany(page, "/company/staff?tab=members");
    await page.getByTestId(`staff-menu-${WHO.quan}`).click();
    await page.getByRole("menuitem", { name: "Chuyển phòng ban" }).click();
    const dlg = page.getByRole("dialog", { name: "Chuyển phòng ban" });
    // Menu ⋯ còn hoạt ảnh đóng thì trả focus về ⋯ và có thể đóng ô vừa mở (TECH-DEBT #323): chờ menu gỡ hẳn.
    await expect(page.locator('[role="menu"]')).toHaveCount(0);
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
});

// L11 (CR-197): vuốt cảm ứng trong danh sách người (hộp Thêm nhân viên, 390px) phải cuộn danh sách, không cuộn thân hộp hay trang nền.
// Giả `GET /admin/org` với 15 trưởng phòng ⇒ danh sách chắc chắn tràn khung 240px. Đối chứng cùng ca: cùng kiểu vuốt cuộn được thân hộp.
test("390px cảm ứng: vuốt trong danh sách người cuộn danh sách, thân hộp và trang nền đứng yên", async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    baseURL: envOf(CO.slice).cw,
    locale: "vi-VN",
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await ctx.newPage();
  const ids = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const members = Array.from({ length: 15 }, (_, i) => ({
    user_id: ids(i + 1),
    username: `truong.${i + 1}`,
    display_name: `Trưởng phòng thử ${String(i + 1).padStart(2, "0")}`,
    manager_id: null,
    job_title: "Trưởng phòng",
  }));
  const departments = members.map((m, i) => ({
    group_id: ids(100 + i),
    key: `thu-${i + 1}`,
    name: `Phòng thử ${i + 1}`,
    head_user_id: m.user_id,
    parent_group_id: null,
    member_ids: [m.user_id],
  }));
  await page.route(/\/admin\/org(\?.*)?$/, (route) =>
    route.fulfill({ json: { members, departments } }),
  );
  const cdp = await ctx.newCDPSession(page);
  type Pt = { x: number; y: number };
  // Hai cách vuốt lên: (g) cử chỉ tổng hợp của Chromium, (t) chuỗi touchStart/Move/End thật.
  const gesture = (c: Pt) =>
    cdp.send("Input.synthesizeScrollGesture", {
      x: Math.round(c.x),
      y: Math.round(c.y),
      yDistance: -120,
      gestureSourceType: "touch",
      speed: 600,
    });
  const touches = async (c: Pt) => {
    const at = (dy: number) => [{ x: Math.round(c.x), y: Math.round(c.y + dy) }];
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(50) });
    for (let dy = 40; dy >= -70; dy -= 10)
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(dy) });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  const res: Record<string, number> = {};
  // Vuốt giữa `loc` bằng cả hai cách (về đầu trước mỗi lần), ghi scrollTop lớn nhất đạt được.
  const probe = async (key: string, loc: ReturnType<Page["locator"]>) => {
    res[`${key}.room`] = await loc.evaluate((e) => e.scrollHeight - e.clientHeight);
    for (const [how, swipe] of [
      ["g", gesture],
      ["t", touches],
    ] as const) {
      await loc.evaluate((e) => {
        e.scrollTop = 0;
        (e as HTMLElement & { __max?: number }).__max = 0;
        e.addEventListener("scroll", () => {
          const n = e as HTMLElement & { __max?: number };
          n.__max = Math.max(n.__max ?? 0, n.scrollTop);
        });
      });
      const b = await loc.boundingBox();
      if (!b) throw new Error(`không có khung: ${key}`);
      const bottom = Math.min(b.y + b.height, 844);
      await swipe({ x: b.x + b.width / 2, y: (Math.max(b.y, 0) + bottom) / 2 });
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
      );
      res[`${key}.${how}`] = await loc.evaluate(
        (e) => (e as HTMLElement & { __max?: number }).__max ?? 0,
      );
    }
  };
  const pad = (loc: ReturnType<Page["locator"]>) =>
    loc.evaluate((e) => {
      const d = document.createElement("div");
      d.dataset.e2ePad = "1";
      d.style.cssText = "height:1500px;flex-shrink:0";
      e.append(d);
    });

  // Đối chứng 1: trang thường (chưa có hộp nào mở).
  await loginAs(page, CO.slice, WHO.an);
  await goCompany(page, "/company/staff?tab=members");
  const main = page.locator("main[data-scroll-restoration-id=main-scroll]");
  await pad(main);
  await probe("trang", main);
  await main.evaluate((e) => {
    e.querySelector("[data-e2e-pad]")?.remove();
    e.scrollTop = 0;
  });
  // Đối chứng 2: thân hộp thoại.
  await page.getByRole("button", { name: "Thêm nhân viên" }).click();
  const dlg = page.getByRole("dialog", { name: "Thêm nhân viên" });
  const body = dlg.locator('[data-slot="dialog-body"]');
  await expect(body).toBeVisible();
  await pad(body);
  await probe("hop", body);
  await body.evaluate((e) => {
    e.querySelector("[data-e2e-pad]")?.remove();
    e.scrollTop = 0;
  });
  // Cần kiểm: danh sách người trong hộp.
  await dlg.getByRole("combobox", { name: "Cấp quản lý" }).click();
  const list = page.getByTestId("person-pick-list");
  await expect(list.getByRole("option")).toHaveCount(16); // «Chưa có» + 15
  const bodyTop = await body.evaluate((e) => e.scrollTop); // Playwright có thể đã cuộn tới ô khi bấm
  const mainTop = await main.evaluate((e) => e.scrollTop); // mốc ngay trước khi vuốt danh sách (như thân hộp)
  await probe("danhsach", list);
  res["hop.sau"] = (await body.evaluate((e) => e.scrollTop)) - bodyTop;
  res["trang.sau"] = (await main.evaluate((e) => e.scrollTop)) - mainTop;
  const info = JSON.stringify(res);
  test.info().annotations.push({ type: "L11", description: info });
  console.log(`[L11] ${info}`);

  for (const k of ["trang", "hop", "danhsach"]) expect(res[`${k}.room`], info).toBeGreaterThan(0);
  const moved = (k: string) => Math.max(res[`${k}.g`] ?? 0, res[`${k}.t`] ?? 0);
  expect(moved("trang"), `cách vuốt sai, chưa kết luận được: ${info}`).toBeGreaterThan(0);
  expect(moved("hop"), `thân hộp không vuốt được: ${info}`).toBeGreaterThan(0);
  expect(moved("danhsach"), `danh sách không vuốt được: ${info}`).toBeGreaterThan(0);
  expect(res["hop.sau"], info).toBe(0);
  expect(res["trang.sau"], info).toBe(0);
  await ctx.close();
});
