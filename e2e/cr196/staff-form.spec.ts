// CR-197 mục 1, 2, 7 · hộp «Thêm nhân viên» và đổi nhóm trong bảng. Người làm: giám đốc `an` (Phân quyền: Quản trị) ở công ty `slice`.
// KHÔNG đưa tài khoản dùng chung vào nhóm quản trị (cờ was_company_admin không tự mất): chỉ dùng tài khoản riêng của test, có email, dọn trong afterAll.
import { expect, type Locator, type Page, test } from "@playwright/test";
import { api, CO, goCompany, loginAs, WHO } from "./_cr196-kit";

test.describe.configure({ mode: "serial" });

const ADMIN_ROLE = "CR197 Quản trị thử";
const ADMIN_TITLE = "CR197 Chức danh quản trị thử";
const WARN = /Người này sẽ là quản trị công ty\. Nếu quên mật khẩu, phải nhờ đội Evolu/;
const mine = { roleId: "", titleId: "", whoId: "", staffRoleId: "" };
const W = { u: "cr197sf.tester", name: "CR197 Người Thử Nhóm" };

async function must(
  method: string,
  path: string,
  body?: unknown,
): Promise<Record<string, unknown>> {
  const r = await api(CO.slice, WHO.an, method, path, body);
  if (r.status >= 300) throw new Error(`${method} ${path} → ${r.status}`);
  return r.json;
}

test.beforeAll(async () => {
  // Chỉ dọn phần đã tạo: mỗi id điền ngay sau khi tạo xong.
  const lv = { contracts: "none", staff: "view", perm: "admin", task: "own" };
  mine.roleId = String(
    (await must("POST", "/admin/company/roles", { name: { vi: ADMIN_ROLE }, levels: lv })).id,
  );
  mine.titleId = String(
    (
      await must("POST", "/admin/company/titles", {
        name: ADMIN_TITLE,
        suggested_role_id: mine.roleId,
      })
    ).id,
  );
  const roles = (await must("GET", "/admin/company/roles")) as unknown as {
    items: { id: string; key: string }[];
  };
  mine.staffRoleId = String(roles.items.find((r) => r.key === "staff")?.id);
  const made = await must("POST", "/admin/company/staff", {
    display_name: W.name,
    username: W.u,
    email: `${W.u}@e2e-cr196.test`,
    role_id: mine.staffRoleId,
  });
  mine.whoId = String(made.user_id);
});

test.afterAll(async () => {
  // Dọn theo thứ tự: người thử về nhóm «Nhân viên» (member_count tính cả người đã nghỉ, không thì xoá nhóm ⇒ 409) → cho nghỉ → xoá chức danh → xoá nhóm.
  // Một bước lỗi vẫn chạy các bước còn lại; cuối cùng báo lỗi gộp.
  const failed: string[] = [];
  const step = async (
    label: string,
    method: string,
    path: string,
    body?: unknown,
    base: "admin" | "hub" = "admin",
  ) => {
    const r = await api(CO.slice, WHO.an, method, path, body, base).catch(() => ({ status: 0 }));
    if (r.status >= 300 || r.status === 0) failed.push(`${label} → ${r.status}`);
  };
  if (mine.whoId) {
    const me = (await api(CO.slice, WHO.an, "GET", "/admin/company/staff?limit=100"))
      .json as unknown as { items: { user_id: string; username: string }[] };
    const an = me.items.find((x) => x.username === WHO.an)?.user_id;
    await step(
      "đưa người thử về nhóm Nhân viên",
      "PUT",
      `/admin/company/members/${mine.whoId}/role`,
      {
        role_id: mine.staffRoleId,
      },
    );
    await step(
      "cho người thử nghỉ",
      "POST",
      `/company/staff/${mine.whoId}/offboard`,
      { receiver_id: an },
      "hub",
    );
  }
  if (mine.titleId)
    await step("xoá chức danh thử", "DELETE", `/admin/company/titles/${mine.titleId}`);
  if (mine.roleId) await step("xoá nhóm thử", "DELETE", `/admin/company/roles/${mine.roleId}`);
  if (failed.length > 0) throw new Error(`Dọn dữ liệu CR-197 lỗi: ${failed.join("; ")}`);
});

async function openAdd(page: Page) {
  await loginAs(page, CO.slice, WHO.an);
  await goCompany(page, "/company/staff?tab=members");
  await page.getByRole("button", { name: "Thêm nhân viên" }).click();
  return page.getByRole("dialog", { name: "Thêm nhân viên" });
}

test("CR-197 mục 2 · hộp Thêm: tự chọn nhóm quản trị ⇒ có cảnh báo, chọn lại nhóm thường ⇒ hết", async ({
  page,
}) => {
  const dlg = await openAdd(page);
  await expect(dlg.getByTestId("add-staff-admin-warn")).toHaveCount(0);
  await dlg.getByRole("combobox", { name: "Nhóm quyền" }).click();
  await page.getByRole("option", { name: ADMIN_ROLE, exact: true }).click();
  await expect(dlg.getByTestId("add-staff-admin-warn")).toContainText(WARN);
  await dlg.getByRole("combobox", { name: "Nhóm quyền" }).click();
  await page.getByRole("option", { name: "Nhân viên", exact: true }).click();
  await expect(dlg.getByTestId("add-staff-admin-warn")).toHaveCount(0);
});

test("CR-197 mục 2 · hộp Thêm: nhóm được điền tự động theo chức danh là nhóm quản trị ⇒ cũng có cảnh báo", async ({
  page,
}) => {
  const dlg = await openAdd(page);
  await dlg.getByRole("combobox", { name: "Chức danh chính" }).click();
  await page.getByRole("option", { name: ADMIN_TITLE }).click();
  await expect(dlg.getByRole("combobox", { name: "Nhóm quyền" })).toContainText(ADMIN_ROLE);
  await expect(dlg.getByTestId("add-staff-admin-warn")).toContainText(WARN);
});

test("CR-197 mục 2 · đổi nhóm trong bảng sang nhóm quản trị: Huỷ ⇒ 0 PUT và ô về nhóm cũ, Xác nhận ⇒ đúng 1 PUT", async ({
  page,
}) => {
  await loginAs(page, CO.slice, WHO.an);
  await goCompany(page, "/company/staff?tab=members");
  // Người mới ở «Chưa đăng nhập», mặc định đang lọc «Đang làm» ⇒ chọn «Tất cả» và tìm đúng người.
  await page.getByRole("button", { name: /^Tất cả/ }).click();
  await page.getByRole("searchbox", { name: "Tìm theo tên hoặc tên đăng nhập" }).fill(W.u);
  const row = page.getByTestId(`staff-row-${W.u}`);
  await expect(row).toBeVisible();
  const puts: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "PUT" && /\/members\/[^/]+\/role$/.test(r.url())) puts.push(r.url());
  });
  const pick = row.getByRole("combobox", { name: `Nhóm quyền của ${W.name}` });
  await expect(pick).toContainText("Nhân viên");
  await pick.click();
  await page.getByRole("option", { name: ADMIN_ROLE }).click();
  const ask = page.getByRole("alertdialog");
  await expect(ask).toContainText("Nếu quên mật khẩu, phải nhờ đội Evolu");
  await ask.getByRole("button", { name: "Huỷ" }).click();
  await expect(ask).toHaveCount(0);
  await expect(pick).toContainText("Nhân viên");
  expect(puts).toHaveLength(0);
  await pick.click();
  await page.getByRole("option", { name: ADMIN_ROLE }).click();
  await page.getByTestId("role-admin-confirm").click();
  await expect(pick).toContainText(ADMIN_ROLE);
  expect(puts).toHaveLength(1);
});

/** Cuộn hộp lên đầu (mọi vùng cuộn bên trong) để alert ở đáy nằm ngoài vùng nhìn thấy. */
const scrollDialogTop = (dlg: Locator) =>
  dlg.evaluate((el) => {
    el.scrollTop = 0;
    for (const n of el.querySelectorAll<HTMLElement>("*"))
      if (n.scrollHeight > n.clientHeight) n.scrollTop = 0;
  });

/** `h` đủ thấp để thân hộp phải cuộn, nên thử được thật việc tự cuộn tới alert. */
async function alertInView(page: Page, w: number, h: number) {
  await page.setViewportSize({ width: w, height: h });
  await page.route("**/admin/company/staff", (route) =>
    route.request().method() === "POST"
      ? route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ error: { code: "INTERNAL", message: "x" } }),
        })
      : route.fallback(),
  );
  const dlg = await openAdd(page);
  await dlg.getByRole("textbox", { name: "Họ và tên" }).fill("Lỗi Lạ");
  await dlg.getByRole("textbox", { name: "Tên đăng nhập" }).fill("loi.la");
  await dlg.getByRole("textbox", { name: /^Email/ }).fill("loi.la@e2e-cr196.test");
  const alert = dlg.getByTestId("add-staff-alert");
  await dlg.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(alert).toContainText("Có lỗi xảy ra");
  await expect(alert).toBeInViewport({ ratio: 1 });
  // Lần hai, cùng một câu: cuộn lên đầu ⇒ alert phải ra ngoài vùng nhìn thấy, rồi bấm Tạo lại thì tự cuộn về.
  await scrollDialogTop(dlg);
  await expect(alert).not.toBeInViewport();
  await dlg.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(alert).toBeInViewport({ ratio: 1 });
  await expect(dlg.getByRole("textbox", { name: "Họ và tên" })).toHaveValue("Lỗi Lạ");
}

test("CR-197 mục 7 · lỗi lạ của máy chủ: khối alert nằm trong vùng nhìn thấy ở 1440px, dữ liệu giữ nguyên", async ({
  page,
}) => {
  await alertInView(page, 1440, 420);
});

test("CR-197 mục 7 · lỗi lạ của máy chủ: khối alert nằm trong vùng nhìn thấy ở 390px, dữ liệu giữ nguyên", async ({
  page,
}) => {
  await alertInView(page, 390, 520);
});

test("CR-197 BR-189-5 · Cấp quản lý trong hộp Thêm chỉ có trưởng phòng", async ({ page }) => {
  const org = (await api(CO.slice, WHO.an, "GET", "/admin/org")).json as unknown as {
    members: { user_id: string; display_name: string }[];
    departments: { head_user_id: string | null }[];
  };
  const heads = new Set(org.departments.flatMap((d) => (d.head_user_id ? [d.head_user_id] : [])));
  const headNames = [
    ...new Set(org.members.filter((m) => heads.has(m.user_id)).map((m) => m.display_name)),
  ];
  const other = org.members.find(
    (m) =>
      !heads.has(m.user_id) &&
      !headNames.some((n) => n === m.display_name || n.includes(m.display_name)),
  );
  // Dữ liệu mẫu phải có ít nhất một trưởng phòng và một người không phải trưởng phòng (không thì test xanh giả).
  expect(headNames.length).toBeGreaterThan(0);
  expect(other).toBeDefined();
  const dlg = await openAdd(page);
  await dlg.getByRole("combobox", { name: "Cấp quản lý" }).click();
  // «Chưa có» hiện ngay khi đang tải ⇒ chờ đúng số trưởng phòng hiện ra rồi mới so.
  const real = page.getByRole("option").filter({ hasNotText: /^\s*Chưa có\s*$/ });
  await expect(real).toHaveCount(headNames.length);
  const texts = (await real.allInnerTexts()).map((x) => x.trim());
  for (const t of texts) expect(headNames.some((n) => t.includes(n))).toBe(true);
  for (const n of headNames) expect(texts.some((t) => t.includes(n))).toBe(true);
  await expect(page.getByRole("option", { name: other?.display_name ?? "" })).toHaveCount(0);
  // Tìm đúng tên người không phải trưởng phòng ⇒ không có kết quả.
  await page
    .locator("[data-radix-popper-content-wrapper] input")
    .first()
    .fill(other?.display_name ?? "");
  await expect(page.getByText(/không có kết quả|không tìm thấy/i)).toBeVisible();
  await expect(page.getByRole("option", { name: other?.display_name ?? "" })).toHaveCount(0);
});

test("CR-197 mục 7 · bấm Tạo để trống rồi nhập họ tên: lỗi tên đăng nhập tự biến mất khi gợi ý về", async ({
  page,
}) => {
  const dlg = await openAdd(page);
  await dlg.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(dlg.getByText(/Tên đăng nhập gồm chữ thường không dấu/)).toBeVisible();
  await dlg.getByRole("textbox", { name: /^Họ và tên/ }).fill("Trang Phạm Mới");
  await expect(dlg.getByRole("textbox", { name: "Tên đăng nhập" })).toHaveValue(/\S/);
  await expect(dlg.getByText(/Tên đăng nhập gồm chữ thường không dấu/)).toHaveCount(0);
});
