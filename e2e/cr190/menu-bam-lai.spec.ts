// CR-198 ý 3 · lát cr198-menu-reopen · ĐO lỗi «bấm ⋯ lần nữa ngay sau khi chọn một mục thì menu không mở» ở cột trái trang Tin nhắn.
// Chuỗi chuột thật (page.mouse, sự kiện đáng tin) — KHÔNG dùng element.click(). Độ trễ giữa «thả chuột chọn mục» và «bấm lại ⋯» là ĐẦU VÀO của kịch bản
// (0/30/60/100/150/250 ms), lặp mỗi độ trễ nhiều lần; ghi số lần hỏng theo độ trễ. Chờ 700 ms sau lần bấm lại là cửa sổ ĐO, không phải chờ cho xanh.
// Nhân viên tự nhắn giám đốc ⇒ có cuộc trò chuyện riêng của nhân viên; chỉ đổi cờ đọc/chưa đọc của chính nhân viên, cuối ca trả về «đã đọc».

import type { Locator, Page } from "@playwright/test";
import { envOf, expect, loginCw, SPEC_TENANT, U } from "../cr127/_cr127-kit";
import { test } from "../journey-approval/_test";

const E = envOf(SPEC_TENANT.j01);
const TAG = Date.now().toString(36);
const DELAYS = [0, 30, 60, 100, 150, 250];
const REPS = 6;
const MEASURE_MS = 700;

type Row = { delay: number; rep: number; opened: boolean; log: string[] };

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

test("«⋯» bấm lại sau khi chọn một mục: đo số lần menu không mở theo độ trễ", async ({
  browser,
}) => {
  test.setTimeout(300_000);
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const a = await ctx.newPage();
  await loginCw(a, E, U.employee);
  await a.goto("/contracts/messages");

  // tạo cuộc trò chuyện riêng (nhân viên → giám đốc) để dòng có «⋯»
  const box = a.getByRole("searchbox", { name: "Tìm người, nhóm, công ty" });
  await box.fill("giam");
  await a.getByTestId("find-tab-people").click();
  await a.getByTestId("conv-row").first().click();
  const hello = `Đo menu ${TAG}`;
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
  const menu = a.locator('[role="menu"][data-state="open"]');
  await installRecorder(a);

  const rows: Row[] = [];
  for (const delay of DELAYS) {
    for (let rep = 0; rep < REPS; rep++) {
      await idle(a);
      const at = await centre(trigger);
      // lần 1: mở menu bằng chuột thật rồi chọn mục (đảo cờ đọc/chưa đọc)
      await press(a, at);
      await expect(menu).toHaveCount(1);
      const item = a.locator('[role="menuitem"][data-testid^="conv-mark-"]');
      const ip = await centre(item);
      await a.mouse.move(ip.x, ip.y);
      await a.mouse.down();
      await installRecorder(a); // gốc thời gian = lúc bấm chọn mục
      await a.mouse.up();
      // độ trễ là đầu vào, rồi bấm lại «⋯» bằng chuỗi chuột thật
      if (delay > 0) await a.waitForTimeout(delay);
      await press(a, at);
      await a.waitForTimeout(MEASURE_MS);
      const opened = (await a.locator('[role="menu"][data-state="open"]').count()) === 1;
      const log = await a.evaluate(() => (window as unknown as { __rec: string[] }).__rec);
      rows.push({ delay, rep, opened, log });
      // về trạng thái yên: đóng bằng Esc nếu đang mở
      if (opened) await a.keyboard.press("Escape");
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
    return { delay_ms: d, lan: rs.length, hong: rs.filter((r) => !r.opened).length };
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

  // bấm lại ⋯ phải mở menu ở MỌI độ trễ (đầu vào của kịch bản, không phải để chờ cho xanh)
  expect(table.filter((t) => t.hong > 0)).toEqual([]);
  await ctx.close();
});
