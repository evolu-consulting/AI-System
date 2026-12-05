// CR-197 mục 3, 4, 5, 8 · HÀNH TRÌNH bảng nhân viên và chức danh: cuộn riêng, tiêu đề dính, chip cùng hàng nút Thêm, nút icon, khoảng cách hộp.
// Người làm: quản trị công ty `an` (Nhân viên: Quản trị). Dữ liệu dài được GIẢ bằng page.route theo đúng StaffListResponse (kiểm bằng schema),
// vì không tạo hàng loạt tài khoản thật; mỗi ca xác nhận `scrollHeight > clientHeight` để không xanh giả.
import { type StaffListResponse, StaffListResponseSchema } from "@ai/contracts/company";
import { expect, type Page, test } from "@playwright/test";
import { api, CO, goCompany, loginAs, WHO } from "./_cr196-kit";

const TOTAL = 45;
type Role = { id: string; name: string } | null;
const fakeRow = (i: number, role: Role) => ({
  user_id: crypto.randomUUID(),
  username: `bang.${i}`,
  display_name: `Nhân viên bảng ${i}`,
  email: `bang.${i}@example.com`,
  status: "active" as const,
  role,
  department: null,
  manager: null,
  title_primary: null,
  title_extras: [],
  version: 1,
  can_reset_password: false,
  can_reopen: false,
  can_delete: false,
});

/** Nhóm quyền THẬT của công ty (GET /admin/company/roles) để dòng giả có tên nhóm thật. */
async function realRole(): Promise<{ id: string; name: string }> {
  const r = (await api(CO.slice, WHO.an, "GET", "/admin/company/roles")).json as {
    items: { id: string; name: { vi: string } }[]; // tên nhóm theo ngôn ngữ (LocalizedText)
  };
  expect(r.items.length).toBeGreaterThan(0);
  return { id: r.items[0].id, name: r.items[0].name.vi };
}

/** Giả danh sách (chỉ GET, không PUT); trả đúng lát theo limit/offset và kiểm schema. */
async function fakeList(
  page: Page,
  role: Role = null,
  total = TOTAL,
  extra: Partial<StaffListResponse["items"][number]> = {},
) {
  const all = Array.from({ length: total }, (_, i) => ({ ...fakeRow(i + 1, role), ...extra }));
  await page.route(
    (u) => u.pathname.endsWith("/admin/company/staff"),
    async (route) => {
      if (route.request().method() !== "GET") return route.fallback();
      const q = new URL(route.request().url()).searchParams;
      const limit = Number(q.get("limit") ?? 20);
      const offset = Number(q.get("offset") ?? 0);
      const body: StaffListResponse = StaffListResponseSchema.parse({
        items: all.slice(offset, offset + limit),
        total,
        counts: { all: total, active: total, locked: 0, left: 0 },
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

  test("ít dòng thì vùng cuộn cao vừa nội dung, không thừa khoảng trắng", async ({ page }) => {
    await fakeList(page, null, 2);
    await openStaff(page);
    const region = page.getByRole("region", { name: "Bảng nhân viên" });
    await expect(page.getByTestId("staff-row-bang.2")).toBeVisible();
    const m = await region.evaluate((el) => ({
      sh: el.scrollHeight,
      ch: el.clientHeight,
      table: el.querySelector("table")?.getBoundingClientRect().height ?? 0,
    }));
    expect(m.table).toBeGreaterThan(0);
    expect(m.sh).toBeLessThanOrEqual(m.ch + 1);
    expect(m.ch).toBeLessThanOrEqual(m.table + 2);
  });

  test("nhóm quyền và tiêu đề nằm trên một dòng, nút thao tác luôn trong khung bảng", async ({
    page,
  }) => {
    const role = await realRole();
    await fakeList(page, role, 3);
    await openStaff(page);
    const row = page.getByTestId("staff-row-bang.1");
    const pick = row.getByRole("combobox", { name: /^Nhóm quyền của/ });
    await expect(pick).toContainText(role.name);
    const lines = await pick
      .locator("span")
      .first()
      .evaluate((el) => el.getClientRects().length);
    expect(lines).toBe(1);
    const head = page.getByRole("columnheader", { name: "Cấp quản lý" });
    expect((await head.boundingBox())?.height ?? 999).toBeLessThanOrEqual(44);
    const region = (await page.getByRole("region", { name: "Bảng nhân viên" }).boundingBox()) as {
      x: number;
      width: number;
    };
    const menu = (await page.getByTestId("staff-menu-bang.1").boundingBox()) as {
      x: number;
      width: number;
    };
    expect(menu.x).toBeGreaterThanOrEqual(region.x);
    expect(menu.x + menu.width).toBeLessThanOrEqual(region.x + region.width);
  });

  test("không còn dòng mức quyền dưới Nhóm quyền (người có nhóm thật)", async ({ page }) => {
    const role = await realRole();
    await fakeList(page, role, 3);
    const roles = page.waitForResponse(
      (r) => r.url().includes("/admin/company/roles") && r.request().method() === "GET",
    );
    await openStaff(page);
    await roles;
    await expect(page.getByTestId("staff-row-bang.1")).toContainText(role.name); // nhóm đã hiện
    await expect(page.getByText(/Hợp đồng .+ · Nhân viên .+ · Phân quyền/)).toHaveCount(0);
  });
});

for (const [width, height] of [
  [1440, 900],
  [1400, 800], // hai bên điểm chuyển cột Email: email luôn hiện đúng một chỗ
  [1399, 800],
  [1280, 720],
] as const)
  test(`tên phòng và email dài ở ${width}px: bảng vừa khung, không cuộn ngang, nhãn trạng thái không bị che`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const role = await realRole();
    const longName = "Nguyễn Hoàng Thảo Nguyên Phương Linh";
    await fakeList(page, role, 3, {
      display_name: longName, // tên dài không được đẩy các cột khác (CR-199)
      status: "locked", // nhãn dài nhất: «Chưa đăng nhập»
      email: "ten-dang-nhap-rat-dai@cong-ty-mau.example.com",
      department: { group_id: crypto.randomUUID(), name: "Phòng Kế toán – Tài chính" },
      manager: { user_id: crypto.randomUUID(), display_name: "Hoàng Văn Em" },
    });
    await openStaff(page);
    const row = page.getByTestId("staff-row-bang.1");
    await expect(row).toContainText(role.name);
    await expect(row.getByRole("img", { name: "Chưa đăng nhập" })).toBeVisible(); // ô Trạng thái chỉ còn biểu tượng (CR-201)
    const region = page.getByRole("region", { name: "Bảng nhân viên" });
    const over = await region.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(over).toBeLessThanOrEqual(1);
    const cells = row.getByRole("cell");
    const box = async (i: number) =>
      (await cells.nth(i).boundingBox()) as { x: number; width: number };
    const n = await cells.count();
    const [status, pinned] = [await box(n - 2), await box(n - 1)];
    expect(status.x + status.width).toBeLessThanOrEqual(pinned.x + 1);
    expect((await row.boundingBox())?.height ?? 999).toBeLessThanOrEqual(72); // phòng ban ≤ 2 dòng
    await expect(row.getByText("ten-dang-nhap-rat-dai@").filter({ visible: true })).toHaveCount(1);
    const nameBox = await row.getByText(longName).first().boundingBox();
    expect(nameBox?.width ?? 0, "tên còn đủ chỗ để đọc").toBeGreaterThanOrEqual(90);
  });

test.describe("điện thoại 390", () => {
  test.use({ viewport: { width: 390, height: 800 } });

  test("thẻ cuộn cả trang: không vùng cuộn riêng, chip không tràn ngang", async ({ page }) => {
    const role = await realRole();
    await fakeList(page, role);
    const roles = page.waitForResponse(
      (r) => r.url().includes("/admin/company/roles") && r.request().method() === "GET",
    );
    await openStaff(page);
    await roles;
    await expect(page.getByTestId("staff-row-bang.1")).toContainText(role.name);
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
    const name = `Chức danh bảng ${Date.now()}`;
    const made = await api(CO.slice, WHO.an, "POST", "/admin/company/titles", { name });
    expect(made.status).toBe(201);
    const id = String((made.json as { id?: string }).id);
    expect(id).not.toBe("undefined");
    try {
      await titleChecks(page, name);
    } finally {
      const del = await api(CO.slice, WHO.an, "DELETE", `/admin/company/titles/${id}`);
      expect([200, 204]).toContain(del.status);
    }
  });
});

async function titleChecks(page: Page, name: string) {
  {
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
  }
}

// CR-199 · các điều kiện làm bảng rộng DỒN vào một trang: tên + email dài, «Chưa đăng nhập», cấp quản lý không phải trưởng phòng với tên dài.
// Dữ liệu giả (staff + sơ đồ khớp nhau để cảnh báo hiện thật): người quản lý không nằm trong tập trưởng phòng của sơ đồ.
for (const [title, width] of [
  [
    "gộp: tên, email, «Chưa đăng nhập» và cảnh báo quản lý dài ở 1280px: không cuộn ngang, ⋯ không che trạng thái, dòng ≤ 72px",
    1280,
  ],
  [
    "gộp: tên, email, «Chưa đăng nhập» và cảnh báo quản lý dài ở 1399px: không cuộn ngang, ⋯ không che trạng thái, dòng ≤ 72px",
    1399,
  ],
  [
    "gộp: tên, email, «Chưa đăng nhập» và cảnh báo quản lý dài ở 1400px: không cuộn ngang, ⋯ không che trạng thái, dòng ≤ 72px",
    1400,
  ],
  [
    "gộp: tên, email, «Chưa đăng nhập» và cảnh báo quản lý dài ở 1440px: không cuộn ngang, ⋯ không che trạng thái, dòng ≤ 72px",
    1440,
  ],
] as const)
  test(title, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const role = await realRole();
    const [head, m1, m2] = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()];
    const person = (id: string, name: string) => ({
      user_id: id,
      username: `u.${id.slice(0, 6)}`,
      display_name: name,
      manager_id: null,
    });
    await page.route(/\/admin\/org(\?.*)?$/, (route) =>
      route.fulfill({
        json: {
          members: [
            person(head, "Trưởng Phòng Mẫu"),
            person(m1, "Quản Lý Một"),
            person(m2, "Lê Thị Thanh Hương Quỳnh Giao Linh Chi"),
          ],
          departments: [
            {
              group_id: crypto.randomUUID(),
              key: "pm",
              name: "Phòng Kế toán – Tài chính",
              head_user_id: head,
              parent_group_id: null,
              member_ids: [head],
            },
          ],
        },
      }),
    );
    const longEmail =
      "nguyen.thi.phuong.anh.thu.hoang.gia.bao.tran.quynh.nhu@ten-mien-cong-ty-rat-dai.example.com.vn";
    const rows = [
      {
        ...fakeRow(1, role),
        display_name: "Nguyễn Thị Phương Anh Thư Hoàng Gia Bảo Trân Quỳnh Như",
        email: longEmail,
      },
      { ...fakeRow(2, role), status: "locked" as const, display_name: "Trần Văn Bình" },
      { ...fakeRow(3, role), manager: { user_id: m1, display_name: "Quản Lý Một" } },
      {
        ...fakeRow(4, role),
        manager: { user_id: m2, display_name: "Lê Thị Thanh Hương Quỳnh Giao Linh Chi" },
        department: { group_id: crypto.randomUUID(), name: "Phòng Kế toán – Tài chính" },
      },
    ];
    await page.route(
      (u) => u.pathname.endsWith("/admin/company/staff"),
      async (route) => {
        if (route.request().method() !== "GET") return route.fallback();
        await route.fulfill({
          json: StaffListResponseSchema.parse({
            items: rows,
            total: rows.length,
            counts: { all: 4, active: 3, locked: 1, left: 0 },
          }),
        });
      },
    );
    await openStaff(page);
    const region = page.getByRole("region", { name: "Bảng nhân viên" });
    await expect(page.getByTestId("staff-row-bang.4")).toBeVisible();
    // Cảnh báo hiện thật ở hai dòng (không xanh giả vì sơ đồ không khớp) và chữ ≥ 12px.
    const warns = page.getByTestId("manager-not-head");
    await expect(warns).toHaveCount(2);
    await expect(warns.first()).toContainText("Không phải trưởng phòng");
    expect(
      await warns
        .first()
        .evaluate((el) => parseFloat(getComputedStyle(el.lastElementChild as Element).fontSize)),
    ).toBeGreaterThanOrEqual(12);
    expect(await region.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    for (const r of rows) {
      const row = page.getByTestId(`staff-row-${r.username}`);
      expect((await row.boundingBox())?.height ?? 999).toBeLessThanOrEqual(72);
      const cells = row.getByRole("cell");
      const n = await cells.count();
      const status = (await cells.nth(n - 2).boundingBox()) as { x: number; width: number };
      const pinned = (await cells.nth(n - 1).boundingBox()) as { x: number };
      expect(status.x + status.width).toBeLessThanOrEqual(pinned.x + 1);
    }
  });
