// CR-197 mục 3, 4, 5, 8 · HÀNH TRÌNH bảng nhân viên và chức danh: cuộn riêng, tiêu đề dính, chip cùng hàng nút Thêm, nút icon, khoảng cách hộp.
// Người làm: quản trị công ty `an` (Nhân viên: Quản trị). Dữ liệu dài được GIẢ bằng page.route theo đúng StaffListResponse (kiểm bằng schema),
// vì không tạo hàng loạt tài khoản thật; mỗi ca xác nhận `scrollHeight > clientHeight` để không xanh giả.
import { type StaffListResponse, StaffListResponseSchema } from "@ai/contracts/company";
import { expect, type Page, test } from "@playwright/test";
import { api, CO, goCompany, loginAs, WHO } from "./_cr196-kit";

const TOTAL = 45;
const fakeRow = (i: number) => ({
  user_id: crypto.randomUUID(),
  username: `bang.${i}`,
  display_name: `Nhân viên bảng ${i}`,
  email: `bang.${i}@example.com`,
  status: "active" as const,
  role: null,
  department: null,
  manager: null,
  title_primary: null,
  title_extras: [],
  version: 1,
  can_reset_password: false,
  can_reopen: false,
});
const ALL = Array.from({ length: TOTAL }, (_, i) => fakeRow(i + 1));

/** Giả danh sách dài; trả đúng lát theo limit/offset và kiểm schema. */
async function fakeList(page: Page) {
  await page.route(
    (u) => u.pathname.endsWith("/admin/company/staff"),
    async (route) => {
      if (route.request().method() !== "GET") return route.fallback();
      const q = new URL(route.request().url()).searchParams;
      const limit = Number(q.get("limit") ?? 20);
      const offset = Number(q.get("offset") ?? 0);
      const body: StaffListResponse = StaffListResponseSchema.parse({
        items: ALL.slice(offset, offset + limit),
        total: TOTAL,
        counts: { all: TOTAL, active: TOTAL, locked: 0, left: 0 },
      });
      await route.fulfill({ json: body });
    },
  );
}

async function openStaff(page: Page) {
  await loginAs(page, CO.slice, WHO.an);
  await goCompany(page, "/company/staff?tab=members");
  await expect(page.getByTestId("company-staff-tab")).toBeVisible({ timeout: 30_000 });
}

const main = (page: Page) => page.locator("main[data-scroll-restoration-id=main-scroll]");

test.describe("máy tính 1280×720", () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test("bảng cuộn riêng, tiêu đề dính, trang không cuộn dọc, phân trang ngoài vùng cuộn", async ({
    page,
  }) => {
    await fakeList(page);
    await openStaff(page);
    const region = page.getByRole("region", { name: "Bảng nhân viên" });
    await expect(region).toBeVisible();
    await expect(page.getByTestId("staff-row-bang.1")).toBeVisible();
    const m = await region.evaluate((el) => ({ sh: el.scrollHeight, ch: el.clientHeight }));
    expect(m.sh).toBeGreaterThan(m.ch); // có tràn thật, không xanh giả
    await expect(region).toHaveAttribute("tabindex", "0");
    const head = page.getByRole("columnheader", { name: "Nhân viên", exact: true });
    await region.evaluate((el) => el.scrollTo({ top: el.scrollHeight }));
    await expect(page.getByTestId("staff-row-bang.20")).toBeInViewport();
    const rb = (await region.boundingBox()) as { y: number; height: number };
    const hb = (await head.boundingBox()) as { y: number };
    expect(hb.y).toBeGreaterThanOrEqual(rb.y - 1);
    expect(hb.y).toBeLessThan(rb.y + 4); // tiêu đề vẫn dính ở đầu vùng cuộn
    const pg = page.getByRole("navigation", { name: "Phân trang" });
    await expect(pg).toBeVisible();
    const pb = (await pg.boundingBox()) as { y: number };
    expect(pb.y).toBeGreaterThanOrEqual(rb.y + rb.height - 1); // nằm dưới vùng cuộn
    const pageScroll = await main(page).evaluate((el) => el.scrollHeight - el.clientHeight);
    expect(pageScroll).toBeLessThanOrEqual(1);
  });

  test("đổi trang thì cuộn về đầu bảng", async ({ page }) => {
    await fakeList(page);
    await openStaff(page);
    const region = page.getByRole("region", { name: "Bảng nhân viên" });
    await region.evaluate((el) => el.scrollTo({ top: el.scrollHeight }));
    expect(await region.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    await page.getByRole("button", { name: "Trang sau" }).click();
    await expect(page.getByTestId("staff-row-bang.21")).toBeVisible();
    expect(
      await page.getByRole("region", { name: "Bảng nhân viên" }).evaluate((el) => el.scrollTop),
    ).toBe(0);
  });

  test("chip và nút Thêm nhân viên cùng một hàng, chip bên trái", async ({ page }) => {
    await openStaff(page);
    const chip = (await page.getByRole("button", { name: /^Đang làm/ }).boundingBox()) as {
      x: number;
      y: number;
      height: number;
    };
    const add = (await page.getByTestId("staff-add").boundingBox()) as {
      x: number;
      y: number;
      height: number;
    };
    expect(Math.abs(chip.y + chip.height / 2 - (add.y + add.height / 2))).toBeLessThan(12);
    expect(add.x).toBeGreaterThan(chip.x);
  });

  test("không còn dòng mức quyền dưới Nhóm quyền", async ({ page }) => {
    await openStaff(page);
    await expect(page.getByText(/Hợp đồng .+ · Nhân viên .+ · Phân quyền/)).toHaveCount(0);
  });
});

test.describe("điện thoại 390", () => {
  test.use({ viewport: { width: 390, height: 800 } });

  test("thẻ cuộn cả trang: không vùng cuộn riêng, chip không tràn ngang", async ({ page }) => {
    await fakeList(page);
    await openStaff(page);
    await expect(page.getByTestId("staff-cards")).toBeVisible();
    await expect(page.getByRole("region", { name: "Bảng nhân viên" })).toHaveCount(0);
    const over = await main(page).evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(over).toBeLessThanOrEqual(1);
    await expect(page.getByTestId("staff-add")).toBeVisible();
    await expect(page.getByText(/Hợp đồng .+ · Nhân viên .+ · Phân quyền/)).toHaveCount(0);
  });

  test("nút Sửa/Xoá chức danh: icon có tên đọc được, ≥ 44px, hộp Sửa tách đầu/thân/chân", async ({
    page,
  }) => {
    const name = "Chức danh bảng CR197";
    const made = await api(CO.slice, WHO.an, "POST", "/admin/company/titles", { name });
    expect([201, 409]).toContain(made.status);
    await loginAs(page, CO.slice, WHO.an);
    await goCompany(page, "/company/staff?tab=titles");
    const card = page.getByTestId("titles-cards").getByRole("listitem").filter({ hasText: name });
    const edit = card.getByRole("button", { name: `Sửa ${name}` });
    const del = card.getByRole("button", { name: `Xoá ${name}` });
    for (const b of [edit, del]) {
      const bb = (await b.boundingBox()) as { width: number; height: number };
      expect(bb.width).toBeGreaterThanOrEqual(44);
      expect(bb.height).toBeGreaterThanOrEqual(44);
      await expect(b).not.toHaveText(/Sửa|Xoá/); // chỉ icon, không chữ hiển thị
    }
    await edit.click();
    const dlg = page.getByRole("dialog");
    await expect(dlg).toBeVisible();
    const box = async (slot: string) =>
      (await dlg.locator(`[data-slot=${slot}]`).boundingBox()) as { y: number; height: number };
    const [h, b, f] = [
      await box("dialog-header"),
      await box("dialog-body"),
      await box("dialog-footer"),
    ];
    expect(b.y - (h.y + h.height)).toBeGreaterThanOrEqual(12);
    expect(f.y - (b.y + b.height)).toBeGreaterThanOrEqual(12);
    await expect(dlg.getByRole("button", { name: "Lưu" })).toBeInViewport();
    await page.keyboard.press("Escape");
  });
});
