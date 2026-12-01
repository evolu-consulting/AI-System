// CR-197 mục 1, 2, 7 · hộp «Thêm nhân viên» và đổi nhóm trong bảng. Người làm: giám đốc `an` (Phân quyền: Quản trị) ở công ty `slice`.
// KHÔNG đưa tài khoản dùng chung vào nhóm quản trị (cờ was_company_admin không tự mất): chỉ dùng tài khoản riêng của test, có email, dọn trong afterAll.
import { expect, type Page, test } from "@playwright/test";
import { api, CO, goCompany, loginAs, WHO } from "./_cr196-kit";

test.describe.configure({ mode: "serial" });

const ADMIN_ROLE = "CR197 Quản trị thử";
const ADMIN_TITLE = "CR197 Chức danh quản trị thử";
const WARN = /Người này sẽ là quản trị công ty\. Nếu quên mật khẩu, phải nhờ đội Evolu/;
const mine = { roleId: "", titleId: "", whoId: "" };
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
  const made = await must("POST", "/admin/company/staff", {
    display_name: W.name,
    username: W.u,
    email: `${W.u}@e2e-cr196.test`,
    role_id: roles.items.find((r) => r.key === "staff")?.id,
  });
  mine.whoId = String(made.user_id);
});

test.afterAll(async () => {
  // Dọn: cho người thử nghỉ (nhận lại: giám đốc), rồi xoá chức danh và nhóm thử. Lỗi dọn không làm hỏng kết quả test.
  const me = (await api(CO.slice, WHO.an, "GET", "/admin/company/staff?limit=100"))
    .json as unknown as {
    items: { user_id: string; username: string }[];
  };
  const an = me.items.find((x) => x.username === WHO.an)?.user_id;
  await fetchHubOffboard(an);
  await api(CO.slice, WHO.an, "DELETE", `/admin/company/titles/${mine.titleId}`).catch(() => null);
  await api(CO.slice, WHO.an, "DELETE", `/admin/company/roles/${mine.roleId}`).catch(() => null);
});

async function fetchHubOffboard(receiver: string | undefined) {
  return api(
    CO.slice,
    WHO.an,
    "POST",
    `/company/staff/${mine.whoId}/offboard`,
    { receiver_id: receiver },
    "hub",
  ).catch(() => null);
}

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
  for (let i = 0; i < 2; i++) {
    await dlg.getByRole("button", { name: "Tạo tài khoản" }).click();
    const alert = dlg.getByTestId("add-staff-alert");
    await expect(alert).toContainText("Có lỗi xảy ra");
    await expect(alert).toBeInViewport({ ratio: 1 }); // lần 2: cùng một câu báo lại vẫn phải thấy
  }
  await expect(dlg.getByRole("textbox", { name: "Họ và tên" })).toHaveValue("Lỗi Lạ");
}

test("CR-197 mục 7 · lỗi lạ của máy chủ: khối alert nằm trong vùng nhìn thấy ở 1440px, dữ liệu giữ nguyên", async ({
  page,
}) => {
  await alertInView(page, 1440, 900);
});

test("CR-197 mục 7 · lỗi lạ của máy chủ: khối alert nằm trong vùng nhìn thấy ở 390px, dữ liệu giữ nguyên", async ({
  page,
}) => {
  await alertInView(page, 390, 844);
});

test("CR-197 BR-189-5 · Cấp quản lý trong hộp Thêm chỉ có trưởng phòng", async ({ page }) => {
  const org = (await api(CO.slice, WHO.an, "GET", "/admin/org")).json as unknown as {
    members: { user_id: string; display_name: string }[];
    departments: { head_user_id: string | null }[];
  };
  const heads = new Set(org.departments.flatMap((d) => (d.head_user_id ? [d.head_user_id] : [])));
  const headNames = org.members.filter((m) => heads.has(m.user_id)).map((m) => m.display_name);
  const other = org.members.find(
    (m) => !heads.has(m.user_id) && !headNames.includes(m.display_name),
  );
  const dlg = await openAdd(page);
  await dlg.getByRole("combobox", { name: "Cấp quản lý" }).click();
  const list = page.getByRole("option");
  await expect(list.first()).toBeVisible();
  for (const o of await list.allInnerTexts())
    expect(o.trim() === "Chưa có" || headNames.some((n) => o.includes(n))).toBe(true);
  if (other) await expect(page.getByRole("option", { name: other.display_name })).toHaveCount(0);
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
