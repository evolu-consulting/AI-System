// CR-198 ý 3 · lát cr198-menu-reopen · ĐO lỗi «bấm ⋯ lần nữa ngay sau khi chọn một mục thì menu không mở» ở cột trái trang Tin nhắn.
// Chuỗi chuột thật (page.mouse, sự kiện đáng tin) — KHÔNG dùng element.click(). Độ trễ giữa «thả chuột chọn mục» và «bấm lại ⋯» là ĐẦU VÀO của kịch bản
// (0/30/60/100/150/250 ms), lặp mỗi độ trễ nhiều lần; ghi số lần hỏng theo độ trễ. Chờ 700 ms sau lần bấm lại là cửa sổ ĐO, không phải chờ cho xanh.
// Nhân viên tự nhắn giám đốc ⇒ có cuộc trò chuyện riêng của nhân viên; chỉ đổi cờ đọc/chưa đọc của chính nhân viên, cuối ca trả về «đã đọc».

import type { Browser, Locator, Page } from "@playwright/test";
import { envOf, expect, loginCw, SPEC_TENANT, U } from "../cr127/_cr127-kit";
import { test } from "../journey-approval/_test";

const E = envOf(SPEC_TENANT.j01);
const TAG = Date.now().toString(36);
const DELAYS = [0, 30, 60, 100, 150, 250];
const REPS = 6;
const MEASURE_MS = 700;

type Row = { delay: number; rep: number; opened: boolean; mounted: boolean; log: string[] };

/** Bộ ghi trong trang: sự kiện chuột (bắt + nổi bọt), thay đổi data-state / data-scroll-locked / aria-hidden / style body, số menu. Không ghi chữ của người dùng. */
async function installRecorder(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __rec: string[]; __t0: number; __recOn?: boolean };
    w.__rec = [];
    w.__t0 = performance.now();
    if (w.__recOn) return;
    w.__recOn = true;
    const d = document;
    const who = (n: EventTarget | null): string => {
      const el = n instanceof Element ? n : null;
      if (!el) return "?";
      const id = el.closest("[data-testid]")?.getAttribute("data-testid");
      return `${el.tagName.toLowerCase()}${id ? `#${id}` : ""}`;
    };
    const snap = (): string => {
      const menus = [...d.querySelectorAll('[role="menu"]')].map((m) =>
        m.getAttribute("data-state"),
      );
      const trig = d.querySelector('[data-testid="conv-more"]')?.getAttribute("data-state");
      const ah = [...d.body.children].filter(
        (c) => c.getAttribute("aria-hidden") === "true",
      ).length;
      return `pe=${d.body.style.pointerEvents || "-"} lock=${d.body.hasAttribute("data-scroll-locked") ? 1 : 0} ah=${ah} menus=[${menus.join(",")}] trig=${trig}`;
    };
    const push = (s: string) =>
      w.__rec.push(`${(performance.now() - w.__t0).toFixed(0)}ms ${s} | ${snap()}`);
    for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"]) {
      d.addEventListener(type, (e) => push(`${type}:cap target=${who(e.target)}`), true);
      d.addEventListener(type, (e) =>
        push(`${type}:bub target=${who(e.target)} prevented=${e.defaultPrevented}`),
      );
    }
    const keepAttr = (t: Element, name: string): boolean => {
      if (name === "style") return t === d.body;
      if (name === "data-state") return t.matches('[role="menu"],[data-testid="conv-more"]');
      return true;
    };
    const onNodes = (m: MutationRecord) => {
      for (const n of m.addedNodes) push(`body+ ${(n as Element).tagName?.toLowerCase()}`);
      for (const n of m.removedNodes) push(`body- ${(n as Element).tagName?.toLowerCase()}`);
    };
    const onMut = (m: MutationRecord) => {
      const t = m.target as Element;
      const name = m.attributeName ?? "";
      if (m.type === "childList") {
        if (t === d.body) onNodes(m);
      } else if (keepAttr(t, name)) push(`attr ${who(t)} ${name}=${t.getAttribute(name)}`);
    };
    new MutationObserver((ms) => ms.forEach(onMut)).observe(d.documentElement, {
      subtree: true,
      attributes: true,
      attributeFilter: ["data-state", "data-scroll-locked", "aria-hidden", "style"],
      childList: true,
    });
  });
}

async function centre(l: Locator): Promise<{ x: number; y: number }> {
  const b = await l.boundingBox();
  if (!b) throw new Error("không có hộp toạ độ");
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

async function press(page: Page, p: { x: number; y: number }) {
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  await page.mouse.up();
}

const idle = (page: Page) =>
  expect(async () => {
    const s = await page.evaluate(() => ({
      menus: document.querySelectorAll('[role="menu"]').length,
      lock: document.body.hasAttribute("data-scroll-locked"),
      pe: document.body.style.pointerEvents,
    }));
    expect(s).toEqual({ menus: 0, lock: false, pe: "" });
  }).toPass({ timeout: 10_000 });

/** Menu cũ còn gắn trong DOM (đang chạy hoạt ảnh đóng) ngay lúc pointerdown lần hai trên «⋯»: đọc từ ảnh chụp trạng thái trong nhật ký. */
const mountedAtSecondPress = (log: string[]): boolean => {
  const l = log.find((x) => /pointerdown:cap target=\w+#conv-more/.test(x));
  return Boolean(l) && !l?.includes("menus=[]");
};

/** Nhân viên nhắn giám đốc ⇒ có cuộc riêng, dòng có «⋯». Trả về trang, dòng, nút «⋯» của dòng đó. */
// Các ca dùng chung một cuộc: chữ mỗi lần gửi phải riêng, không thì khớp nhầm tin của ca trước.
let sent = 0;

async function startOwnConversation(browser: Browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const a = await ctx.newPage();
  await loginCw(a, E, U.employee);
  await a.goto("/contracts/messages");
  const box = a.getByRole("searchbox", { name: "Tìm người, nhóm, công ty" });
  await box.fill("giam");
  await a.getByTestId("find-tab-people").click();
  await a.getByTestId("conv-row").first().click();
  sent += 1;
  const hello = `Đo menu ${TAG} lần ${sent}.`;
  await a.getByRole("textbox", { name: "Nhập tin nhắn" }).fill(hello);
  await a.getByRole("button", { name: "Gửi", exact: true }).click();
  await expect(a.getByTestId("msg-row").filter({ hasText: hello })).toBeVisible();
  await box.fill("");
  await a.getByTestId("tab-all").click();
  const row = a
    .locator('[data-group="internal"]')
    .getByTestId("conv-row")
    .filter({ hasText: /giám đốc/i })
    .first();
  await expect(row).toBeVisible();
  const trigger = row.locator("xpath=..").getByTestId("conv-more");
  // Danh sách tìm biến mất rồi danh sách đầy đủ mới hiện, dòng dời xuống: chờ tới lúc đó, rồi `hover` chờ nút đứng yên và nhận được chuột
  // (tính toạ độ sớm hơn thì bấm nhầm vào tiêu đề nhóm).
  await expect(a.getByTestId("find-tab-people")).toHaveCount(0);
  await trigger.hover();
  return { ctx, a, row, trigger };
}

const openMenus = (a: Page) => a.locator('[role="menu"][data-state="open"]');
/** Chờ hoạt ảnh CỦA MENU xong (menu mở ổn định). Không chờ cả trang: nơi khác có thể có hoạt ảnh chạy lặp. */
const menuSettled = async (a: Page) => {
  const other = await openMenus(a)
    .first()
    .evaluate(async (el) => {
      await Promise.all(
        el.getAnimations({ subtree: true }).map((x) => x.finished.catch(() => undefined)),
      );
      // chẩn đoán: hoạt ảnh ngoài menu (chỉ tên, số lần lặp, trạng thái, testid gần nhất; không ghi chữ của người dùng)
      return document
        .getAnimations()
        .map((x) => {
          const fx = x.effect instanceof KeyframeEffect ? x.effect : null;
          const id = fx?.target?.closest("[data-testid]")?.getAttribute("data-testid");
          const name = x instanceof CSSAnimation ? x.animationName : x.constructor.name;
          return `${name} lặp=${fx?.getTiming().iterations} ${x.playState} tại=${id ?? fx?.target?.tagName}`;
        })
        .slice(0, 8);
    });
  if (other.length > 0) console.log(`CR198-MENU-ANIM ${JSON.stringify(other)}`);
};

test("«⋯» bấm lại sau khi chọn một mục: menu luôn mở, ở mọi độ trễ", async ({ browser }) => {
  test.setTimeout(300_000);
  const { ctx, a, trigger } = await startOwnConversation(browser);
  const menu = openMenus(a);
  await installRecorder(a);

  const rows: Row[] = [];
  for (const delay of DELAYS) {
    for (let rep = 0; rep < REPS; rep++) {
      await idle(a);
      const at = await centre(trigger);
      // lần 1: mở menu bằng chuột thật rồi chọn mục (đảo cờ đọc/chưa đọc)
      await press(a, at);
      await expect(menu).toHaveCount(1);
      const ip = await centre(a.locator('[role="menuitem"][data-testid^="conv-mark-"]'));
      await a.mouse.move(ip.x, ip.y);
      await a.mouse.down();
      await installRecorder(a); // gốc thời gian = lúc bấm chọn mục
      await a.mouse.up();
      // độ trễ là đầu vào, rồi bấm lại «⋯» bằng chuỗi chuột thật
      if (delay > 0) await a.waitForTimeout(delay);
      await press(a, at);
      await a.waitForTimeout(MEASURE_MS);
      const opened = (await menu.count()) === 1;
      const log = await a.evaluate(() => (window as unknown as { __rec: string[] }).__rec);
      rows.push({ delay, rep, opened, mounted: mountedAtSecondPress(log), log });
      if (opened) await a.keyboard.press("Escape"); // về trạng thái yên
    }
  }
  await idle(a);

  // cuối ca: trả cờ về «đã đọc» (nếu đang «chưa đọc» thì có mục «Đánh dấu đã đọc»)
  await press(a, await centre(trigger));
  await expect(menu).toHaveCount(1);
  const markRead = a.getByTestId("conv-mark-read");
  if ((await markRead.count()) > 0) await markRead.click();
  else await a.keyboard.press("Escape");

  const table = DELAYS.map((d) => {
    const rs = rows.filter((r) => r.delay === d);
    return {
      delay_ms: d,
      lan: rs.length,
      hong: rs.filter((r) => !r.opened).length,
      menu_con_gan: rs.filter((r) => r.mounted).length,
    };
  });
  console.log(`CR198-MENU-TABLE ${JSON.stringify(table)}`);
  const bad = rows.find((r) => !r.opened);
  const good = rows.find((r) => r.opened && r.delay >= 30);
  if (bad) console.log(`CR198-MENU-FAIL delay=${bad.delay}\n${bad.log.join("\n")}`);
  if (good) console.log(`CR198-MENU-OK delay=${good.delay}\n${good.log.join("\n")}`);
  await test.info().attach("menu-bam-lai.json", {
    body: JSON.stringify({ table, rows }, null, 1),
    contentType: "application/json",
  });

  // phải có ÍT NHẤT một lần bấm rơi vào lúc menu cũ còn gắn; không có ⇒ chưa kiểm đúng tình huống (máy chậm), ca phải đỏ
  expect(rows.filter((r) => r.mounted).length, "chưa kiểm đúng tình huống").toBeGreaterThan(0);
  // bấm lại ⋯ phải mở menu ở MỌI độ trễ (đầu vào của kịch bản, không phải để chờ cho xanh)
  expect(table.filter((t) => t.hong > 0)).toEqual([]);
  await ctx.close();
});

test("«⋯» hành vi giữ nguyên: bấm lại khi đang mở thì đóng, bấm ngoài đóng, Esc trả focus, mũi tên + Enter chọn mục", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const { ctx, a, row, trigger } = await startOwnConversation(browser);
  const menu = openMenus(a);
  const at = await centre(trigger);

  // menu mở ổn định ⇒ bấm lại ⋯ thì đóng và KHÔNG mở lại
  await press(a, at);
  await expect(menu).toHaveCount(1);
  await menuSettled(a);
  await press(a, at);
  await expect(a.locator('[role="menu"]')).toHaveCount(0);
  await a.waitForTimeout(MEASURE_MS); // cửa sổ đo: không được tự mở lại
  await expect(a.locator('[role="menu"]')).toHaveCount(0);

  // bấm ra ngoài ⇒ đóng, cuộc đang mở và địa chỉ không đổi
  const url = a.url();
  await press(a, at);
  await expect(menu).toHaveCount(1);
  await menuSettled(a);
  await press(a, { x: 760, y: 420 });
  await expect(a.locator('[role="menu"]')).toHaveCount(0);
  expect(a.url()).toBe(url);
  await expect(row).toHaveAttribute("aria-current", "true");
  await expect(a.getByTestId("chat-title")).toBeVisible();

  // Esc ⇒ đóng và trả focus đúng nút ⋯
  await press(a, at);
  await expect(menu).toHaveCount(1);
  await menuSettled(a);
  await a.keyboard.press("Escape");
  await expect(a.locator('[role="menu"]')).toHaveCount(0);
  await expect(trigger).toBeFocused();

  // bàn phím: Enter mở menu và chọn sẵn mục đầu (Ghim), mũi tên xuống sang mục hai, lên về mục đầu, Enter chọn; làm hai lần để trả về như cũ
  const pin = row.getByTestId("conv-pin");
  const pinItem = a.getByTestId("conv-pin-toggle");
  await expect(pin).toHaveCount(0);
  await a.mouse.move(760, 420); // người dùng bàn phím: chuột không nằm trên nút hay menu
  for (const want of [1, 0]) {
    await idle(a);
    await trigger.focus();
    await a.keyboard.press("Enter");
    await expect(menu).toHaveCount(1);
    await expect(pinItem).toBeFocused();
    await a.keyboard.press("ArrowDown");
    await expect(a.locator('[role="menuitem"][data-testid^="conv-mark-"]')).toBeFocused();
    await a.keyboard.press("ArrowUp");
    await expect(pinItem).toBeFocused();
    await a.keyboard.press("Enter");
    await expect(a.locator('[role="menu"]')).toHaveCount(0);
    await expect(pin).toHaveCount(want);
  }
  await ctx.close();
});

test("«⋯» của dòng A rồi dòng B lúc menu A đang đóng: menu B mở, A đóng, không có hai menu", async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const { ctx, a, row, trigger } = await startOwnConversation(browser);
  // dòng thứ hai: nhân viên nhắn một người khác (không phải giám đốc, không phải chính mình)
  const box = a.getByRole("searchbox", { name: "Tìm người, nhóm, công ty" });
  await box.fill("e2e");
  await a.getByTestId("find-tab-people").click();
  const other = a
    .getByTestId("conv-row")
    .filter({ hasNotText: /giám đốc|nhân viên kinh doanh/i })
    .first();
  await expect(other, "phải có người thứ hai để dựng dòng B (không bỏ qua ca)").toBeVisible();
  await other.click();
  const hello = `Đo hai dòng ${TAG}`;
  await a.getByRole("textbox", { name: "Nhập tin nhắn" }).fill(hello);
  await a.getByRole("button", { name: "Gửi", exact: true }).click();
  await expect(a.getByTestId("msg-row").filter({ hasText: hello })).toBeVisible();
  const nameB = (await a.getByTestId("chat-title").innerText()).trim();
  await box.fill("");
  await a.getByTestId("tab-all").click();
  await expect(a.getByTestId("find-tab-people")).toHaveCount(0);
  const rowB = a.getByTestId("conv-row").filter({ hasText: nameB }).first();
  await expect(rowB).toBeVisible();
  const triggerB = rowB.locator("xpath=..").getByTestId("conv-more");
  await triggerB.hover(); // dòng B đứng yên rồi mới tính toạ độ
  await expect(row).toBeVisible();

  for (let rep = 0; rep < 3; rep++) {
    await idle(a);
    await press(a, await centre(trigger));
    await expect(openMenus(a)).toHaveCount(1);
    await menuSettled(a);
    const ip = await centre(a.locator('[role="menuitem"][data-testid^="conv-mark-"]'));
    await press(a, ip); // chọn mục ⇒ menu A bắt đầu đóng
    await press(a, await centre(triggerB)); // ngay sau đó bấm ⋯ của dòng B
    await a.waitForTimeout(MEASURE_MS);
    await expect(openMenus(a)).toHaveCount(1);
    await expect(a.locator('[role="menu"]')).toHaveCount(1);
    await expect(triggerB).toHaveAttribute("data-state", "open");
    await expect(trigger).toHaveAttribute("data-state", "closed");
    await a.keyboard.press("Escape");
  }
  await ctx.close();
});
