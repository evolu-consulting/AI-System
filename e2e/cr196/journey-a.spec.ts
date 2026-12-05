// CR-196 đợt A · HÀNH TRÌNH A1–A12 (nghiep-vu.md «Kịch bản nghiệm thu»): mỗi bước do đúng một vai làm, người sau KHÁC người tạo (N2).
//   An (giám đốc, quản trị công ty) · Bình (trưởng phòng KD) · Quân (nhân viên KD) · Khoa (trưởng phòng Kế toán) · Trang (tạo trong spec).
// A13 (backfill trên bản sao dữ liệu kiểu prod) KHÔNG ở đây: phủ bởi int `packages/db/src/cr196-backfill.int.test.ts`.
// Công ty `e2e-cr196-<hậu tố>` do `_ja-stack.ts` + `_cr196-stack.ts` dựng (nhóm Kế toán, chức danh Kế toán trưởng / Kế toán viên / Trưởng phòng Kinh doanh).
import { type Page, test } from "@playwright/test";
import { uploadPdfAndOpen } from "../cr127/_cr127-kit";
import { createSignatureIfAsked, samplePdf } from "../cr181/_cr181-kit";
import {
  API,
  api,
  CO,
  envOf,
  expect,
  goCompany,
  loginAs,
  newPage,
  pickReceiver,
  roleIdOf,
  sessionOf,
  setRole,
  toast,
  userIdOf,
  WHO,
} from "./_cr196-kit";

test.describe.configure({ mode: "serial" });
const E = envOf(CO.journey);
const TRANG = {
  name: "Phạm Thu Trang",
  username: "trang.pham",
  email: "trang.pham@e2e-cr196.test",
};
const BINH_NAME = "E2E Trưởng phòng Kinh doanh";
const row = (p: Page, u: string) => p.getByTestId(`staff-row-${u}`);
const members = async (p: Page) => {
  await goCompany(p, "/company/staff?tab=members");
  await expect(p.getByTestId("company-staff-tab")).toBeVisible({ timeout: 30_000 });
};
type StaffRow = {
  username: string;
  role: { name: string } | null;
  title_primary: { name: string } | null;
};
const staffOf = async (user: string) => {
  const j = (await api(CO.journey, WHO.an, "GET", "/admin/company/staff?limit=100"))
    .json as unknown as { items: StaffRow[] };
  return j.items.find((x) => x.username === user);
};

let an: Page;
let tempPw = "";
let contractId = "";

test.beforeAll(async ({ browser }) => {
  an = await newPage(browser);
  await loginAs(an, CO.journey, WHO.an);
});

test("A1 · An thêm chức danh «Phó giám đốc», gợi ý nhóm Quản lý", async () => {
  await goCompany(an, "/company/staff?tab=titles");
  await expect(an.getByTestId("company-titles-tab")).toBeVisible({ timeout: 30_000 });
  await an.getByRole("button", { name: "Thêm chức danh" }).click();
  await an.getByRole("textbox", { name: "Tên chức danh" }).fill("Phó giám đốc");
  await an.getByRole("dialog", { name: "Thêm chức danh" }).getByRole("combobox").first().click();
  await an.getByRole("option", { name: "Quản lý" }).click();
  await an.getByRole("button", { name: "Lưu" }).click();
  await expect(toast(an, "Đã thêm chức danh «Phó giám đốc»")).toBeVisible();
  await expect(an.getByRole("row", { name: /Phó giám đốc/ })).toContainText("Quản lý");
});

test("A2 · An gán Bình kiêm nhiệm «Phó giám đốc»: dòng Bình hiện Kiêm, quyền Bình không đổi", async () => {
  const before = (await staffOf(WHO.binh))?.role?.name;
  await members(an);
  await an.getByRole("button", { name: `Kiêm nhiệm ${BINH_NAME}` }).click();
  const dlg = an.getByRole("dialog", { name: "Kiêm nhiệm" });
  await dlg.getByLabel("Phó giám đốc").check();
  await dlg.getByRole("button", { name: "Lưu" }).click();
  await expect(row(an, WHO.binh)).toContainText("Kiêm Phó giám đốc");
  expect((await staffOf(WHO.binh))?.role?.name).toBe(before);
});

test("A3 · An đổi tên «Kế toán viên» thành «Chuyên viên kế toán»: Khoa đổi theo", async () => {
  await goCompany(an, "/company/staff?tab=titles");
  await an
    .getByRole("row", { name: /Kế toán viên/ })
    .getByRole("button", { name: /^Sửa/ })
    .click();
  await an.getByRole("textbox", { name: "Tên chức danh" }).fill("Chuyên viên kế toán");
  await an.getByRole("button", { name: "Lưu" }).click();
  await expect(an.getByRole("row", { name: /Chuyên viên kế toán/ })).toContainText("1 người");
  expect((await staffOf(WHO.khoa))?.title_primary?.name).toBe("Chuyên viên kế toán");
});

test("A4 · An thêm «Phạm Thu Trang», chức danh «Kế toán trưởng»: nhóm tự điền «Kế toán», mật khẩu tạm hiện một lần", async () => {
  await members(an);
  await an.getByRole("button", { name: "Thêm nhân viên" }).click();
  const dlg = an.getByRole("dialog", { name: "Thêm nhân viên" });
  await dlg.getByRole("textbox", { name: "Họ và tên" }).fill(TRANG.name);
  await dlg.getByRole("textbox", { name: "Tên đăng nhập" }).fill(TRANG.username);
  await dlg.getByRole("textbox", { name: /^Email/ }).fill(TRANG.email);
  await dlg.getByRole("combobox", { name: "Chức danh chính" }).click();
  await an.getByRole("option", { name: "Kế toán trưởng" }).click();
  await expect(dlg.getByRole("combobox", { name: "Nhóm quyền" })).toContainText("Kế toán");
  await dlg.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(toast(an, `Đã tạo tài khoản ${TRANG.name}.`)).toBeVisible();
  const box = an.getByTestId("temp-password");
  await expect(box).toBeVisible();
  const words = (await box.innerText()).split(/\s+/).sort((a, b) => b.length - a.length);
  tempPw = (words[0] ?? "").trim();
  expect(tempPw.length).toBeGreaterThanOrEqual(8);
  await an.getByRole("button", { name: "Đóng" }).first().click();
  await expect(an.getByTestId("temp-password")).toHaveCount(0);
});

test("A5 · Trang đăng nhập bằng email + mật khẩu tạm, đổi mật khẩu; An thấy trạng thái «Đang làm»", async ({
  browser,
}) => {
  const trang = await newPage(browser);
  await trang.goto(`${E.cw}/login`);
  await trang.getByRole("textbox", { name: "Mã công ty" }).fill(E.tenantKey);
  await trang.getByRole("textbox", { name: "Tên đăng nhập hoặc email" }).fill(TRANG.email);
  await trang.getByLabel("Mật khẩu", { exact: true }).fill(tempPw);
  await trang.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(trang.getByRole("heading", { name: "Đặt mật khẩu mới" })).toBeVisible();
  await trang.getByLabel("Mật khẩu mới", { exact: true }).fill(`${E.pw}-Moi1`);
  await trang.getByLabel("Nhập lại mật khẩu mới").fill(`${E.pw}-Moi1`);
  await trang.getByRole("button", { name: "Lưu mật khẩu" }).click();
  await expect(trang).not.toHaveURL(/change-password|\/login/);
  await an.reload(); // danh sách đã tải lúc thêm Trang: tải lại để thấy người mới
  await members(an);
  await expect(row(an, TRANG.username).getByRole("img", { name: "Đang làm" })).toBeVisible();
  await trang.context().close();
});

let binhPage: Page;
let binhToken = "";
const binhLevels = async (): Promise<string> => {
  const r = await fetch(`${API}/auth/me`, { headers: { authorization: `Bearer ${binhToken}` } });
  return JSON.stringify(((await r.json()) as { company?: unknown }).company);
};

test("A6 · An tạo nhóm «Kinh doanh cấp cao» (Hợp đồng Sửa, Việc Quản lý mọi việc), gán cho Bình: Bình có mức mới ngay, không đăng nhập lại", async ({
  browser,
}) => {
  binhPage = await newPage(browser);
  await loginAs(binhPage, CO.journey, WHO.binh);
  binhToken = (await sessionOf(CO.journey, WHO.binh)).token;
  expect(await binhLevels()).not.toContain('"all"');

  await goCompany(an, "/company/roles");
  await expect(an.getByTestId("company-roles-page")).toBeVisible({ timeout: 30_000 });
  await an.getByRole("button", { name: "Tạo nhóm quyền" }).click();
  await an.getByRole("textbox", { name: "Tên nhóm quyền" }).fill("Kinh doanh cấp cao");
  await an.getByRole("group", { name: "Hợp đồng" }).getByRole("radio", { name: "Sửa" }).click();
  await an
    .getByRole("group", { name: "Việc" })
    .getByRole("radio", { name: "Quản lý mọi việc" })
    .click();
  await an.getByRole("button", { name: "Lưu" }).click();
  await expect(toast(an, "Đã tạo nhóm quyền Kinh doanh cấp cao")).toBeVisible();

  await members(an);
  await an.getByRole("combobox", { name: `Nhóm quyền của ${BINH_NAME}` }).click();
  await an.getByRole("option", { name: "Kinh doanh cấp cao" }).click();
  await expect(toast(an, /Đã đổi nhóm quyền của .* sang Kinh doanh cấp cao/)).toBeVisible();
  expect(await binhLevels()).toContain('"all"'); // cùng token, không đăng nhập lại (NQ-7)
});

test("A7 · Bình mở Nhóm quyền chỉ xem; gọi thẳng API đổi nhóm của Quân bị từ chối", async () => {
  await goCompany(binhPage, "/company/roles");
  await expect(binhPage.getByTestId("roles-view-only")).toContainText("Chỉ xem.");
  await expect(binhPage.getByRole("button", { name: "Tạo nhóm quyền" })).toHaveCount(0);
  const quan = await userIdOf(CO.journey, WHO.quan);
  const staff = await roleIdOf(CO.journey, "Nhân viên");
  const r = await api(CO.journey, WHO.binh, "PUT", `/admin/company/members/${quan}/role`, {
    role_id: staff,
  });
  expect([401, 403]).toContain(r.status);
});

test("A8 · An tắt Phân quyền ở nhóm Quản lý (An là người duy nhất có): bị từ chối, báo cần ít nhất một người", async () => {
  await goCompany(an, "/company/roles");
  await an.getByRole("button", { name: "Sửa nhóm quyền Quản lý" }).click();
  await an.getByRole("group", { name: "Phân quyền" }).getByRole("radio", { name: "Không" }).click();
  await an.getByRole("button", { name: "Lưu" }).click();
  await expect(
    an.getByText("Công ty phải còn ít nhất một người có Phân quyền: Quản trị."),
  ).toBeVisible();
  await an.keyboard.press("Escape");
});

test("A9 · Khoa (nhóm Kế toán, Hợp đồng Xem) mở hợp đồng: không sửa được (không có ô tải hợp đồng mới)", async ({
  browser,
}) => {
  await setRole(CO.journey, WHO.khoa, "Kế toán");
  const khoa = await newPage(browser);
  await loginAs(khoa, CO.journey, WHO.khoa);
  await khoa.goto("/contracts/list");
  await expect(khoa.getByRole("heading", { name: /Hợp đồng/ }).first()).toBeVisible({
    timeout: 30_000,
  });
  await expect(khoa.locator('input[type="file"]')).toHaveCount(0);
  await khoa.context().close();
});

let quanPage: Page;

test("A10 · An cho Quân nghỉ, người nhận lại = Bình: hợp đồng Quân phụ trách sang Bình, Quân bị đăng xuất", async ({
  browser,
}) => {
  quanPage = await newPage(browser);
  await loginAs(quanPage, CO.journey, WHO.quan);
  await createSignatureIfAsked(quanPage, "E2E Nhân viên Kinh doanh");
  contractId = await uploadPdfAndOpen(
    quanPage,
    E,
    Date.now().toString(36),
    90_000_000,
    await samplePdf(),
  );

  await members(an);
  await an.getByTestId(`staff-menu-${WHO.quan}`).click();
  await an.getByRole("menuitem", { name: "Cho nghỉ việc…" }).click();
  const dlg = an.getByRole("dialog", { name: "Cho nghỉ việc" });
  await expect(dlg.getByTestId("offboard-preview")).toBeVisible();
  await pickReceiver(an, BINH_NAME);
  await dlg.getByRole("button", { name: "Khoá đăng nhập & chuyển việc" }).click();
  await expect(toast(an, /đã nghỉ việc\. Đã chuyển cho/)).toBeVisible();

  await quanPage.goto("/contracts/list");
  await expect(quanPage).toHaveURL(/\/login/, { timeout: 30_000 });
  // Từ CR-184 người phụ trách chỉ hiện bằng ảnh đại diện (không có chữ) ⇒ kiểm qua API hợp đồng: trường owner phải là Bình.
  const detail = await api(
    CO.journey,
    WHO.binh,
    "GET",
    `/pack/contracts/contracts/${contractId}`,
    undefined,
    "hub",
  );
  expect(detail.status).toBe(200);
  const ownerKeys = Object.keys(detail.json).filter((k) => /owner/i.test(k));
  expect(
    ownerKeys,
    `không thấy trường owner trong: ${Object.keys(detail.json).join(",")}`,
  ).not.toEqual([]);
  const binhId = await userIdOf(CO.journey, WHO.binh);
  expect(ownerKeys.map((k) => JSON.stringify(detail.json[k]))).toEqual(
    expect.arrayContaining([expect.stringContaining(binhId)]),
  );
  expect(contractId).toBeTruthy();
});

test("A11 · Bình: danh sách người đang làm không còn Quân (người nghỉ không xuất hiện ở ô chọn người)", async () => {
  await members(binhPage);
  await expect(row(binhPage, WHO.quan)).toHaveCount(0);
  await binhPage.getByRole("button", { name: /^Đã nghỉ/ }).click();
  await expect(row(binhPage, WHO.quan)).toBeVisible();
});

test("A12 · An mở lại tài khoản Quân: Quân đăng nhập lại, nhóm Nhân viên", async ({ browser }) => {
  await members(an);
  await an.getByRole("button", { name: /^Đã nghỉ/ }).click();
  await an.getByTestId(`staff-menu-${WHO.quan}`).click();
  await an.getByRole("menuitem", { name: "Mở lại tài khoản" }).click();
  await expect(toast(an, /Đã mở lại tài khoản/)).toBeVisible();
  // Mở lại cấp mật khẩu tạm (hiện một lần): Quân đăng nhập bằng mật khẩu tạm rồi đặt mật khẩu mới.
  // Mật khẩu tạm là toàn bộ chữ trong ô `temp-password`: không tách chữ (bản cũ tách theo `/s+/` = chữ «s», hỏng khi mật khẩu có «s»).
  const temp = (await an.getByTestId("temp-password").innerText()).trim();
  expect(temp.length).toBeGreaterThanOrEqual(8);
  const again = await newPage(browser);
  await again.goto(`${E.cw}/login`);
  await again.getByRole("textbox", { name: "Mã công ty" }).fill(E.tenantKey);
  await again.getByRole("textbox", { name: "Tên đăng nhập hoặc email" }).fill(WHO.quan);
  await again.getByLabel("Mật khẩu", { exact: true }).fill(temp);
  await again.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(again.getByRole("heading", { name: "Đặt mật khẩu mới" })).toBeVisible();
  await again.getByLabel("Mật khẩu mới", { exact: true }).fill(`${E.pw}-Moi2`);
  await again.getByLabel("Nhập lại mật khẩu mới").fill(`${E.pw}-Moi2`);
  await again.getByRole("button", { name: "Lưu mật khẩu" }).click();
  await expect(again).not.toHaveURL(/change-password|\/login/);
  expect((await staffOf(WHO.quan))?.role?.name).toBe("Nhân viên");
  await again.context().close();
});
