// CR-199 A1 · cấp quản lý (BR-189-5) ở màn Nhân viên: cảnh báo quản lý cũ không phải trưởng phòng, gợi ý trưởng phòng, loại cấp dưới.
// Dữ liệu dựng bằng API hợp lệ (gán trưởng phòng làm quản lý, rồi đổi trưởng phòng của phòng), không ghi thẳng DB; trả lại nguyên trạng ở cuối.
import type { OrgResponse } from "@ai/contracts/org";
import { expect, type Page, test } from "@playwright/test";
import { api, CO, goCompany, loginAs, newPage, userIdOf, WHO } from "./_cr196-kit";

const org = async () => (await api(CO.slice, WHO.an, "GET", "/admin/org")).json as OrgResponse;
const patchManager = (user: string, manager: string | null) =>
  api(CO.slice, WHO.an, "PATCH", `/admin/company/staff/${user}`, { manager_id: manager });
const managerOf = async (user: string) => {
  const j = (await api(CO.slice, WHO.an, "GET", "/admin/company/staff?limit=100")).json as {
    items: { user_id: string; manager?: { user_id: string } | null }[];
  };
  return j.items.find((x) => x.user_id === user)?.manager?.user_id ?? null;
};
const setHead = (group: string, head: string | null) =>
  api(CO.slice, WHO.an, "PUT", `/admin/org/departments/${group}`, { head_user_id: head });

test.describe("cấp quản lý: trưởng phòng", () => {
  test.describe.configure({ mode: "serial" });
  let quan = "";
  let binh = "";
  let khoa = "";
  let moi = "";
  let dept = "";
  let khoaName = "";
  const old: { head: string | null; quanMgr: string | null; khoaMgr: string | null } = {
    head: null,
    quanMgr: null,
    khoaMgr: null,
  };

  test.beforeAll(async () => {
    quan = await userIdOf(CO.slice, WHO.quan);
    binh = await userIdOf(CO.slice, WHO.binh);
    khoa = await userIdOf(CO.slice, WHO.khoa);
    moi = await userIdOf(CO.slice, WHO.moiVao);
    const o = await org();
    dept = o.departments.find((d) => d.member_ids.includes(quan))?.group_id ?? "";
    expect(dept, "Quân thuộc một phòng").not.toBe("");
    old.head = o.departments.find((d) => d.group_id === dept)?.head_user_id ?? null;
    khoaName = o.members.find((m) => m.user_id === khoa)?.display_name ?? "";
    [old.quanMgr, old.khoaMgr] = await Promise.all([managerOf(quan), managerOf(khoa)]);
    if (old.head !== binh)
      expect((await setHead(dept, binh)).status, "Bình làm trưởng phòng").toBe(200);
  });
  test.afterAll(async () => {
    await patchManager(quan, old.quanMgr);
    await patchManager(khoa, old.khoaMgr);
    await setHead(dept, old.head);
  });

  test("cấp dưới không nằm trong danh sách và máy chủ chặn vòng", async ({ browser }) => {
    expect((await patchManager(khoa, binh)).status, "Khoa dưới Bình").toBe(200);
    const page = await newPage(browser);
    await loginAs(page, CO.slice, WHO.an);
    await goCompany(page, "/company/staff?tab=members");
    await page.getByTestId(`staff-menu-${WHO.binh}`).click();
    await page.getByRole("menuitem", { name: "Chuyển phòng ban" }).click();
    const dlg = page.getByRole("dialog", { name: "Chuyển phòng ban" });
    await dlg.getByRole("combobox", { name: "Cấp quản lý mới" }).click();
    await expect(page.getByRole("listbox")).toBeVisible();
    await expect(page.getByRole("option", { name: khoaName })).toHaveCount(0);
    expect((await patchManager(binh, khoa)).status, "gán cấp dưới làm quản lý").toBe(400);
    expect(await managerOf(binh)).toBeNull();
    await patchManager(khoa, old.khoaMgr);
  });

  test("quản lý cũ không phải trưởng phòng: cảnh báo ở bảng và hộp, đổi phòng vẫn giữ quản lý", async ({
    browser,
  }) => {
    expect((await patchManager(quan, binh)).status, "Quân dưới Bình").toBe(200);
    expect((await setHead(dept, khoa)).status, "đổi trưởng phòng").toBe(200);
    const page = await newPage(browser);
    await loginAs(page, CO.slice, WHO.an);
    await goCompany(page, "/company/staff?tab=members");
    const row = page.getByTestId(`staff-row-${WHO.quan}`);
    await expect(row.getByTestId("manager-not-head")).toContainText("Không phải trưởng phòng");
    await page.getByTestId(`staff-menu-${WHO.quan}`).click();
    await page.getByRole("menuitem", { name: "Chuyển phòng ban" }).click();
    const dlg = page.getByRole("dialog", { name: "Chuyển phòng ban" });
    await expect(dlg.getByTestId("manager-not-head")).toContainText("vẫn giữ được");
    await expect(dlg.getByTestId("head-suggest")).toHaveCount(0); // ô không trống ⇒ không gợi ý
    await dlg.getByRole("button", { name: "Chuyển" }).click();
    await expect(dlg).toBeHidden();
    expect(await managerOf(quan), "quản lý cũ được giữ").toBe(binh);
  });

  test("ô trống: gợi ý trưởng phòng, bấm mới gán, lưu rồi kiểm bằng API", async ({ browser }) => {
    expect((await patchManager(quan, null)).status).toBe(200);
    const page = await newPage(browser);
    await loginAs(page, CO.slice, WHO.an);
    await goCompany(page, "/company/staff?tab=members");
    await page.getByTestId(`staff-menu-${WHO.quan}`).click();
    await page.getByRole("menuitem", { name: "Chuyển phòng ban" }).click();
    const dlg = page.getByRole("dialog", { name: "Chuyển phòng ban" });
    const box = dlg.getByRole("combobox", { name: "Cấp quản lý mới" });
    await expect(box).not.toContainText(khoaName); // không tự gán
    await expect(dlg.getByTestId("head-suggest")).toHaveText(`Gợi ý: ${khoaName}`);
    await dlg.getByTestId("head-suggest").click();
    await expect(box).toContainText(khoaName);
    await expect(dlg.getByTestId("head-suggest")).toHaveCount(0);
    await dlg.getByRole("button", { name: "Chuyển" }).click();
    await expect(dlg).toBeHidden();
    expect(await managerOf(quan)).toBe(khoa);
  });

  test("gọi thẳng API gán người không phải trưởng phòng: 400 và không ghi", async () => {
    expect((await patchManager(quan, null)).status).toBe(200);
    const r = await patchManager(quan, moi);
    expect(r.status).toBe(400);
    expect(JSON.stringify(r.json)).toContain("manager_not_head");
    expect(await managerOf(quan)).toBeNull();
  });

  test("390px: cảnh báo đọc được trên thẻ, không tràn ngang", async ({ browser }) => {
    expect((await patchManager(quan, binh)).status).toBe(200); // Bình không còn là trưởng phòng
    const page: Page = await newPage(browser, 390);
    await loginAs(page, CO.slice, WHO.an);
    await goCompany(page, "/company/staff?tab=members");
    const warn = page.getByTestId(`staff-row-${WHO.quan}`).getByTestId("manager-not-head");
    await expect(warn).toContainText("Không phải trưởng phòng");
    const w = await page.evaluate(() => ({
      s: document.documentElement.scrollWidth,
      c: document.documentElement.clientWidth,
    }));
    expect(w.s).toBeLessThanOrEqual(w.c);
  });
});
