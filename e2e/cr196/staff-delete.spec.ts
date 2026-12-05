// CR-201 · «Xoá (tạo nhầm)»: An (Nhân viên: Quản trị) tạo nhầm một người ⇒ xoá được ngay; người đã đăng nhập thì mục mờ kèm lý do;
// tên đăng nhập dùng lại được. Công ty `slice`. Người tạo = An (API); ca «đã đăng nhập» = `quan` (đăng nhập thật qua API trước khi xem menu).
// VIẾT, CHƯA CHẠY (điều phối chạy cuối đợt).
import { expect, test } from "@playwright/test";
import {
  api,
  CO,
  goCompany,
  loginAs,
  roleIdOf,
  sessionOf,
  toast,
  userIdOf,
  WHO,
} from "./_cr196-kit";

const USER = "tao.nham.cr201";
const NAME = "Tạo Nhầm CR201";

test.describe.configure({ mode: "serial" });

async function createMistake(): Promise<void> {
  const roleId = await roleIdOf(CO.slice, "Nhân viên");
  const r = await api(CO.slice, WHO.an, "POST", "/admin/company/staff", {
    display_name: NAME,
    username: USER,
    email: `${USER}@e2e-cr201.test`,
    role_id: roleId,
  });
  if (r.status !== 201) throw new Error(`tạo người tạo nhầm → ${r.status}`);
}

test("xoá người tạo nhầm: hộp ghi tên + tên đăng nhập, xoá xong biến khỏi danh sách, tạo lại cùng tên đăng nhập được", async ({
  page,
}) => {
  await createMistake();
  await loginAs(page, CO.slice, WHO.an);
  await goCompany(page, "/company/staff?tab=members");
  await page.getByRole("button", { name: /^Chưa đăng nhập/ }).click(); // người mới chưa đăng nhập; mặc định lọc «Đang làm»
  await page.getByTestId(`staff-menu-${USER}`).click();
  await page.getByRole("menuitem", { name: "Xoá (tạo nhầm)" }).click();
  const dlg = page.getByTestId("staff-delete-dialog");
  await expect(dlg).toContainText(NAME);
  await expect(dlg).toContainText(USER);
  await page.getByTestId("staff-delete-confirm").click();
  await expect(toast(page, `Đã xoá tài khoản ${NAME}`)).toBeVisible();
  await expect(page.getByTestId(`staff-menu-${USER}`)).toHaveCount(0);
  await createMistake(); // tên đăng nhập dùng lại được
  const again = await userIdOf(CO.slice, USER);
  expect((await api(CO.slice, WHO.an, "DELETE", `/admin/company/staff/${again}`)).status).toBe(200); // dọn
});

test("người đã nghỉ/đã đăng nhập: mục «Xoá (tạo nhầm)» mờ kèm lý do «dùng Cho nghỉ việc»", async ({
  page,
}) => {
  await sessionOf(CO.slice, WHO.quan); // đăng nhập thật qua API ⇒ có last_login_at
  await loginAs(page, CO.slice, WHO.an);
  await goCompany(page, "/company/staff?tab=members");
  await page.getByTestId(`staff-menu-${WHO.quan}`).click();
  const denied = page.getByTestId(`staff-delete-denied-${WHO.quan}`);
  await expect(denied).toBeVisible();
  await expect(denied).toContainText("đã đăng nhập hoặc đã có dữ liệu");
  await expect(denied).toContainText("Cho nghỉ việc");
});
