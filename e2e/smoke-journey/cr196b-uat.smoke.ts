// CR-196 đợt B (UAT thật, bản test) · «Việc»: B1–B8, A10 nghỉ việc, đối tác không thấy việc, hồi quy CR-200.
// Hai công ty tạm smoke-a / smoke-b do deploy/smoke/smoke-journey.ps1 dựng. Vai (smoke-a): gd = An (Quản lý), tp = Bình (trưởng phòng Kinh doanh, Nhân viên),
// nv = Quân (Nhân viên, Phòng Kinh doanh), ke = Khoa (Phòng Kế toán), tt = Tùng (Phòng Kế toán, đổi sang «Chỉ xem» ở S0). Mỗi bước do đúng vai, khác người tạo.
// Chạy: powershell -File deploy/smoke/smoke-journey.ps1 -Env test -Grep "CR-196B"
import path from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { noSecretArtifacts } from "../support/no-secret-artifacts";
import { E, login, type Role, Steps } from "./_kit";

noSecretArtifacts();

const RUN = new Date().toISOString().replace(/\D/g, "").slice(8, 14);
const T = (n: string) => `UAT-B ${n} ${RUN}`;
const NAME = {
  gd: "Giám đốc Smoke A",
  tp: "Trưởng phòng Smoke A",
  nv: "Nhân viên Smoke A",
  ke: "Khoa Kế toán",
  tt: "Tùng Thực tập",
};
const plusDays = (n: number): string => {
  const d = new Date(Date.now() + n * 86_400_000);
  return d.toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
};

test.describe("CR-196B", () => {
  test("Việc: B1–B8, A10, đối tác, CR-200", async ({ browser }) => {
    const S = new Steps(E.out);
    const pages = new Map<string, Page>();
    const ctxs: import("@playwright/test").BrowserContext[] = [];
    const as = async (
      c: "a" | "b",
      r: string,
      vp = { width: 1440, height: 900 },
    ): Promise<Page> => {
      const k = `${c}-${r}-${vp.width}x${vp.height}`;
      if (!pages.has(k)) {
        const ctx = await browser.newContext({ locale: "vi-VN", viewport: vp });
        ctxs.push(ctx);
        const p = await ctx.newPage();
        await login(p, E.cw, c, r as Role);
        pages.set(k, p);
      }
      return S.use(pages.get(k) as Page);
    };
    const snap = async (p: Page, n: string) => {
      await p.screenshot({ path: path.join(E.out, `${n}.png`) }).catch(() => undefined);
    };
    const dlg = (p: Page) => p.getByRole("dialog");
    const sheet = (p: Page) => p.getByTestId("work-detail");
    const rowOf = (p: Page, title: string) =>
      p.getByTestId("work-row").filter({ hasText: title }).first();
    const goWork = async (p: Page): Promise<number> => {
      const t0 = Date.now();
      await p.goto(`${E.cw}/contracts/approvals`);
      await expect(p.getByRole("button", { name: "+ Giao việc" })).toBeVisible({ timeout: 45_000 });
      return Date.now() - t0;
    };
    const tab = async (p: Page, name: string) => {
      await p.getByRole("tab", { name }).click();
    };
    const give = async (p: Page, title: string, to: string) => {
      await p.getByRole("button", { name: "+ Giao việc" }).click();
      await dlg(p).getByRole("textbox", { name: "Việc cần làm" }).fill(title);
      await dlg(p).getByRole("combobox", { name: "Người làm" }).click();
      await p.getByRole("option", { name: new RegExp(to) }).click();
      await dlg(p).getByRole("button", { name: "Giao việc", exact: true }).click();
      await expect(dlg(p)).toBeHidden({ timeout: 30_000 });
    };
    /** Mở chi tiết việc từ dòng trong danh sách; trả id việc (từ ?task=). */
    const open = async (p: Page, title: string): Promise<string> => {
      await rowOf(p, title).getByTestId("work-open").click();
      await expect(sheet(p).getByRole("heading", { name: title })).toBeVisible();
      await expect.poll(() => p.url()).toMatch(/task=/);
      return new URL(p.url()).searchParams.get("task") ?? "";
    };
    const bell = async (p: Page, re: RegExp) => {
      await p.goto(`${E.cw}/contracts/notifications`);
      await expect(p.getByText(re).first()).toBeVisible({ timeout: 30_000 });
    };
    const noOverflow = async (p: Page) =>
      expect(await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(
        false,
      );
    const big = async (p: Page, loc: import("@playwright/test").Locator, what: string) => {
      const b = await loc.boundingBox();
      expect(b?.height ?? 0, `${what} cao ≥ 44px`).toBeGreaterThanOrEqual(43.5);
    };

    let id1 = "";
    const t1 = T("giao-khoa");
    const ids: Record<string, string> = {};

    await S.run("S0", "Chuẩn bị: An đổi Tùng sang nhóm «Chỉ xem»", async () => {
      const p = await as("a", "gd");
      await p
        .getByRole("navigation", { name: "Điều hướng chính" })
        .getByRole("link", { name: "Nhân viên & sơ đồ", exact: true })
        .click();
      await p.getByTestId("company-tab-members").click();
      await expect(p.getByTestId("company-staff-tab")).toBeVisible({ timeout: 30_000 });
      const row = p.getByTestId("staff-row-smoke-a-tt");
      await row.getByRole("combobox", { name: /Nhóm quyền/ }).click();
      await p.getByRole("option", { name: "Chỉ xem" }).click();
      await expect(row.getByRole("combobox", { name: /Nhóm quyền/ })).toContainText("Chỉ xem");
      await snap(p, "00-gd-tung-chi-xem");
    });

    await S.run(
      "B1",
      "Quân giao việc cho Khoa; Khoa có chuông; ở «Tôi đã giao» của Quân",
      async () => {
        const p = await as("a", "nv");
        const ms = await goWork(p);
        await give(p, t1, "Khoa");
        await tab(p, "Tôi đã giao");
        await expect(rowOf(p, t1)).toContainText("Khoa");
        await snap(p, "01-nv-da-giao");
        const k = await as("a", "ke");
        await bell(k, new RegExp(`giao bạn: ${t1.slice(0, 20)}`));
        await snap(k, "01-ke-chuong");
        return `mở «Việc» ${ms} ms`;
      },
    );

    await S.run(
      "B2",
      "Tùng (Chỉ xem): ô Người làm chỉ có Tùng, không có tab «Tôi đã giao»",
      async () => {
        const p = await as("a", "tt");
        await goWork(p);
        await p.getByRole("button", { name: "+ Giao việc" }).click();
        const to = dlg(p).getByRole("combobox", { name: "Người làm" });
        await expect(to).toContainText("Tùng");
        await to.click();
        await expect(p.getByRole("option")).toHaveCount(1);
        await snap(p, "02-tt-giao-viec");
        await p.keyboard.press("Escape");
        await p.keyboard.press("Escape");
        await expect(p.getByRole("tab", { name: "Tôi đã giao" })).toHaveCount(0);
      },
      ["S0"],
    );

    await S.run(
      "B3",
      "Khoa: Bắt đầu làm → Báo xong; Quân nhận chuông «đã xong»; lịch sử 2 dòng đổi trạng thái",
      async () => {
        const p = await as("a", "ke");
        await goWork(p);
        await tab(p, "Việc được giao");
        id1 = await open(p, t1);
        await sheet(p).getByRole("button", { name: "Bắt đầu làm" }).click();
        await expect(sheet(p).getByText("Cần làm → Đang làm")).toBeVisible();
        await sheet(p).getByRole("button", { name: "Báo xong" }).click();
        await expect(sheet(p).getByText("Đang làm → Xong")).toBeVisible();
        await expect(sheet(p).getByTestId("work-event")).toHaveCount(3);
        await snap(p, "03-ke-xong");
        const q = await as("a", "nv");
        await bell(q, new RegExp(`đã xong: ${t1.slice(0, 20)}`));
        await snap(q, "03-nv-chuong-xong");
      },
      ["B1"],
    );

    await S.run(
      "B4",
      "Quân sửa hạn việc đã Xong; lịch sử ghi hạn cũ → mới",
      async () => {
        const p = await as("a", "nv");
        await goWork(p);
        await tab(p, "Tôi đã giao");
        await open(p, t1);
        await sheet(p).getByRole("button", { name: "Sửa", exact: true }).click();
        const d = p.getByRole("dialog", { name: "Sửa việc" });
        await d.getByLabel("Hạn").fill(plusDays(12));
        await d.getByRole("button", { name: "Lưu" }).click();
        await expect(d).toBeHidden({ timeout: 30_000 });
        await expect(
          sheet(p).getByText(/Hạn: \d{2}\/\d{2}\/\d{4} → \d{2}\/\d{2}\/\d{4}/),
        ).toBeVisible();
        await expect(sheet(p).getByText("Xong", { exact: true })).toBeVisible();
        await snap(p, "04-nv-sua-han");
      },
      ["B3"],
    );

    await S.run(
      "B5",
      "Tùng mở link việc của Quân: xem được, không có nút sửa",
      async () => {
        const p = await as("a", "tt");
        await p.goto(`${E.cw}/contracts/approvals?task=${id1}`);
        await expect(sheet(p).getByRole("heading", { name: t1 })).toBeVisible({ timeout: 30_000 });
        await expect(sheet(p).getByText(/Bạn chỉ xem/)).toBeVisible();
        for (const n of ["Sửa", "Bắt đầu làm", "Báo xong", "Huỷ việc", "Mở lại"])
          await expect(sheet(p).getByRole("button", { name: n, exact: true })).toHaveCount(0);
        await snap(p, "05-tt-chi-xem");
      },
      ["B3"],
    );

    // B6: Khoa giao 3 việc cho Quân; Bình (trưởng phòng của Quân) nhắc ở «Việc của phòng».
    await S.run(
      "B6",
      "Bình: «Việc của phòng» tick 3 việc → Nhắc; nhắc lại ngay ⇒ bỏ qua cả 3",
      async () => {
        const k = await as("a", "ke");
        await goWork(k);
        for (const n of ["p1", "p2", "p3"]) await give(k, T(n), "Nhân viên Smoke A");
        const p = await as("a", "tp");
        await goWork(p);
        await tab(p, "Việc của phòng");
        for (const n of ["p1", "p2", "p3"])
          await expect(rowOf(p, T(n))).toBeVisible({ timeout: 30_000 });
        const nhac = async () => {
          for (const n of ["p1", "p2", "p3"])
            await p.getByRole("checkbox", { name: new RegExp(T(n)) }).check();
          await p.getByRole("button", { name: "Nhắc (3)" }).click();
        };
        await nhac();
        await expect(p.getByText("Đã nhắc 3 việc")).toBeVisible({ timeout: 30_000 });
        await snap(p, "06-tp-nhac");
        await nhac();
        await expect(p.getByText(/Chưa nhắc được: việc đã Xong hoặc vừa được nhắc/)).toBeVisible({
          timeout: 30_000,
        });
        await snap(p, "06-tp-nhac-lai");
        const q = await as("a", "nv");
        await q.goto(`${E.cw}/contracts/notifications`);
        await expect(q.getByText("Bạn được nhắc 3 việc").first()).toBeVisible({ timeout: 30_000 });
        await expect(q.getByText(/Bạn được nhắc \d+ việc/)).toHaveCount(1); // một chuông gộp, lần 2 không thêm
        await snap(q, "06-nv-chuong-nhac");
      },
    );

    await S.run(
      "B7",
      "An đổi người làm việc Bình giao: về Cần làm, người cũ + mới nhận chuông",
      async () => {
        const b = await as("a", "tp");
        await goWork(b);
        await give(b, T("b7"), "Nhân viên Smoke A");
        const a = await as("a", "gd");
        await goWork(a);
        await tab(a, "Việc cả công ty");
        await open(a, T("b7"));
        await sheet(a).getByRole("button", { name: "Sửa", exact: true }).click();
        const d = a.getByRole("dialog", { name: "Sửa việc" });
        await d.getByRole("combobox", { name: "Người làm" }).click();
        await a.getByRole("option", { name: /Khoa Kế toán/ }).click();
        await expect(d.getByText("việc quay về «Cần làm»")).toBeVisible();
        await d.getByRole("button", { name: "Lưu" }).click();
        await expect(d).toBeHidden({ timeout: 30_000 });
        await expect(sheet(a).getByText(/Người làm: .* → Khoa Kế toán/)).toBeVisible();
        await expect(sheet(a).getByText("Cần làm", { exact: true })).toBeVisible();
        await snap(a, "07-gd-doi-nguoi");
        const k = await as("a", "ke");
        await bell(k, new RegExp(`giao bạn: ${T("b7").slice(0, 20)}|chuyển cho Khoa`));
        const q = await as("a", "nv");
        await bell(q, /đã chuyển cho Khoa/);
        await snap(q, "07-nv-chuong-chuyen");
      },
    );

    await S.run(
      "DT",
      "Đối tác (smoke-b) không thấy việc của smoke-a",
      async () => {
        const p = await as("b", "gd");
        await goWork(p);
        await expect(p.getByText(t1)).toHaveCount(0);
        await tab(p, "Việc cả công ty");
        await expect(p.getByText(/UAT-B /)).toHaveCount(0);
        await snap(p, "08-b-gd-khong-thay");
        await p.goto(`${E.cw}/contracts/approvals?task=${id1}`);
        await expect(sheet(p).getByRole("heading", { name: t1 })).toHaveCount(0, {
          timeout: 15_000,
        });
        await snap(p, "08-b-gd-link-a");
      },
      ["B3"],
    );

    await S.run("CR200-1", "Hồi quy: Bảng tin + «Chờ tôi duyệt» mở được", async () => {
      const p = await as("a", "tp");
      const nav = p.getByRole("navigation", { name: "Điều hướng chính" });
      await nav
        .getByRole("link", { name: /Bảng tin/ })
        .first()
        .click();
      await expect(p.getByText(/chưa có quyền/i)).toHaveCount(0);
      await snap(p, "09-tp-bang-tin");
      await nav.getByRole("link", { name: "Việc của tôi" }).click();
      const wait = p.getByRole("tab", { name: /Chờ tôi duyệt/ });
      await expect(wait).toBeVisible({ timeout: 30_000 });
      await wait.click();
      await expect(wait).toHaveAttribute("aria-selected", "true");
      await expect(p.getByText(/chưa có quyền/i)).toHaveCount(0);
      await snap(p, "09-tp-cho-duyet");
    });

    await S.run(
      "CR200-2",
      "Hồi quy: thanh trái ở màn 1280x600 cuộn được, không mất mục",
      async () => {
        const p = await as("a", "gd", { width: 1280, height: 600 });
        await goWork(p);
        const nav = p.getByRole("navigation", { name: "Điều hướng chính" });
        const last = nav.getByRole("link").last();
        await last.scrollIntoViewIfNeeded();
        const b = await last.boundingBox();
        expect((b?.y ?? 9999) + (b?.height ?? 0)).toBeLessThanOrEqual(600);
        await noOverflow(p);
        await snap(p, "10-gd-1280x600");
      },
    );

    const phone = { width: 390, height: 844 };
    await S.run(
      "B8",
      "Điện thoại 390px: A1/A4 (mở danh sách, giao việc), B1, B3: đủ thao tác, ≥44px, không tràn",
      async () => {
        const q = await as("a", "nv", phone);
        await goWork(q);
        await noOverflow(q);
        await big(q, q.getByRole("button", { name: "+ Giao việc" }), "+ Giao việc");
        const t = T("m1");
        await give(q, t, "Khoa");
        await tab(q, "Tôi đã giao");
        await expect(rowOf(q, t)).toBeVisible();
        await noOverflow(q);
        await snap(q, "11-nv-390-da-giao");
        const k = await as("a", "ke", phone);
        await goWork(k);
        await tab(k, "Việc được giao");
        await open(k, t);
        await noOverflow(k);
        await big(
          k,
          sheet(k).getByRole("button", { name: "Bắt đầu làm", exact: true }),
          "Bắt đầu làm",
        );
        await sheet(k).getByRole("button", { name: "Bắt đầu làm" }).click();
        await big(k, sheet(k).getByRole("button", { name: "Báo xong", exact: true }), "Báo xong");
        await sheet(k).getByRole("button", { name: "Báo xong" }).click();
        await expect(sheet(k).getByText("Đang làm → Xong")).toBeVisible();
        await noOverflow(k);
        await snap(k, "11-ke-390-xong");
        await goWork(k);
        await tab(k, "Việc được giao");
        await noOverflow(k);
        await snap(k, "11-ke-390-ds");
      },
    );

    // A10 cuối cùng: Quân nghỉ, việc dở sang Bình.
    await S.run(
      "A10",
      "An cho Quân nghỉ, nhận lại = Bình: Quân bị đăng xuất; việc dở sang Bình; một chuông gộp",
      async () => {
        const a = await as("a", "gd");
        await a.goto(`${E.cw}/contracts/approvals`);
        await a
          .getByRole("navigation", { name: "Điều hướng chính" })
          .getByRole("link", { name: "Nhân viên & sơ đồ", exact: true })
          .click();
        await a.getByTestId("company-tab-members").click();
        await a.getByTestId("staff-menu-smoke-a-nv").click();
        await a.getByRole("menuitem", { name: "Cho nghỉ việc…" }).click();
        const d = a.getByRole("dialog", { name: "Cho nghỉ việc" });
        await expect(d.getByTestId("offboard-preview")).toBeVisible();
        await d.getByRole("combobox", { name: "Người nhận lại" }).click();
        await a
          .getByRole("dialog")
          .last()
          .getByRole("option", { name: /^Trưởng phòng Smoke A/ })
          .click();
        await snap(a, "12-gd-nghi-viec-hop");
        await d.getByRole("button", { name: "Khoá đăng nhập & chuyển việc" }).click();
        await expect(
          a
            .getByRole("status")
            .filter({ hasText: /đã nghỉ việc\. Đã chuyển cho/ })
            .first(),
        ).toBeVisible({ timeout: 30_000 });
        await snap(a, "12-gd-da-nghi");
        const q = await as("a", "nv");
        await q.reload();
        await expect(q).toHaveURL(/\/login/, { timeout: 30_000 });
        await snap(q, "12-nv-dang-xuat");
        const b = await as("a", "tp");
        await goWork(b);
        await tab(b, "Việc được giao");
        await expect(rowOf(b, T("p1"))).toBeVisible({ timeout: 30_000 });
        await open(b, T("p1"));
        await expect(
          sheet(b)
            .getByText(/nghỉ việc/)
            .first(),
        ).toBeVisible();
        await snap(b, "12-tp-viec-chuyen");
        await b.goto(`${E.cw}/contracts/notifications`);
        await expect(b.getByText(/chuyển|nghỉ việc/i).first()).toBeVisible({ timeout: 30_000 });
        await snap(b, "12-tp-chuong");
      },
    );
    void ids;
    for (const c of ctxs) await c.close().catch(() => undefined);
    const bad = S.failed;
    expect(
      bad.map((r) => `${r.id}: ${r.note}`),
      "bước không đạt",
    ).toEqual([]);
  });
});
