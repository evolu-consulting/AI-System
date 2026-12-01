// biome-ignore-all lint/suspicious/noUndeclaredEnvVars: biến e2e/test, không ảnh hưởng cache build
// CR-199 B · chặn rời trang khi mật khẩu tạm đang gửi/đang hiện (Back trong app, tải lại, «Ở lại», «Vẫn rời trang»). Chạy cùng nhóm, cùng lệnh với
// `cr199-evolu-support.spec.ts` (cấu hình gốc `playwright.config.ts`). Mật khẩu chỉ so bằng boolean; ca đỏ không để lộ (xem `support/no-secret-artifacts.ts`).
import { expect, type Page, test } from "@playwright/test";
import {
  binhCreates,
  binhLocks,
  closeTemp,
  menuBtn,
  openMenu,
  readTemp,
  secretOnPage,
} from "./support/cr199-evolu-kit";
import { loginToShell, resetFixture, rowOf, seedAdmin } from "./support/helpers";
import { noSecretArtifacts } from "./support/no-secret-artifacts";

noSecretArtifacts();
test.beforeAll(() => resetFixture());

/** Vào Users như người dùng thật (Công ty → acme → tab Thành viên), để Back là điều hướng của router chứ không phải nạp tài liệu mới. */
async function asEvoluSpa(page: Page) {
  const a = seedAdmin();
  await loginToShell(page, "platform", a.username, a.password);
  await page
    .getByRole("navigation", { name: "Điều hướng chính" })
    .getByRole("link", { name: "Công ty", exact: true })
    .click();
  await page.getByRole("table").getByRole("link", { name: "acme", exact: true }).click();
  await page.getByRole("tab", { name: "Thành viên", exact: true }).click();
  await expect(page.getByRole("table", { name: "Users" })).toBeVisible();
}
const leaveAsk = (page: Page) =>
  page.getByRole("alertdialog", { name: "Rời trang sẽ mất mật khẩu tạm" });
const pwBoxOf = (page: Page) =>
  page.getByRole("dialog").filter({ has: page.getByRole("textbox", { name: "Mật khẩu tạm" }) });

/** Mở hộp lý do «Mở lại tài khoản» và gửi (trả khi đã bấm gửi). */
async function submitReopen(page: Page, u: string, reason: string) {
  await openMenu(page, u);
  await page.getByRole("menuitem", { name: "Mở lại tài khoản", exact: true }).click();
  const ask = page.getByRole("dialog", { name: `Mở lại tài khoản ${u}?` });
  await ask.getByRole("textbox", { name: "Lý do hỗ trợ" }).fill(reason);
  await ask.getByRole("button", { name: "Mở lại tài khoản", exact: true }).click();
  return ask;
}

async function personForBack(page: Page, username: string) {
  const { id } = await binhCreates(username);
  await binhLocks(id);
  await asEvoluSpa(page);
  await expect(rowOf(page, "Users", username)).toBeVisible();
}

test("CR-199 B (g1) · Back khi hộp mật khẩu đang mở bị chặn bằng cảnh báo trong app, hộp mật khẩu ẩn tạm, Ở lại thì mật khẩu còn và focus ở trong hộp", async ({
  page,
}) => {
  await personForBack(page, "cr199.back1");
  await submitReopen(page, "cr199.back1", "Thử nút Back");
  const temp = await readTemp(page);
  await page.goBack();
  const guard = leaveAsk(page);
  await expect(guard).toBeVisible();
  await expect(guard.getByText("Cấp lại mật khẩu tạm")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Mật khẩu tạm" })).toBeHidden();
  await guard.getByRole("button", { name: "Ở lại", exact: true }).click();
  await expect(guard).toBeHidden();
  await expect(page.getByRole("textbox", { name: "Mật khẩu tạm" })).toBeVisible();
  expect(await secretOnPage(page, temp), "mật khẩu còn sau khi ở lại").toBe(true);
  await expect(pwBoxOf(page).locator(":focus")).toHaveCount(1);
  await closeTemp(page, temp);
});

test("CR-199 B (g2) · Back khi request mở lại còn bị giữ: cảnh báo hiện, Ở lại, thả phản hồi ⇒ hộp mật khẩu hiện, có giá trị, focus ở trong hộp, không còn hộp lý do hay cảnh báo sót", async ({
  page,
}) => {
  await personForBack(page, "cr199.back2");
  let release: () => void = () => {};
  const gate = new Promise<void>((r) => {
    release = r;
  });
  await page.route(/\/company\/staff\/[^/]+\/reopen/, async (route) => {
    await gate;
    await route.continue();
  });
  const ask = await submitReopen(page, "cr199.back2", "Back lúc đang gửi");
  await page.goBack();
  const guard = leaveAsk(page);
  await expect(guard).toBeVisible();
  await expect(ask).toBeHidden();
  await guard.getByRole("button", { name: "Ở lại", exact: true }).click();
  await expect(guard).toBeHidden();
  release();
  const temp = await readTemp(page);
  await expect(ask).toHaveCount(0);
  await expect(guard).toHaveCount(0);
  await expect(pwBoxOf(page).locator(":focus")).toHaveCount(1);
  await closeTemp(page, temp);
  await expect(menuBtn(page, "cr199.back2")).toBeFocused();
});

test("CR-199 B (g1b) · Back khi hộp «chưa sao chép» đang mở: hộp xác nhận ẩn, Ở lại thì hộp mật khẩu còn giá trị, Đóng mở lại hộp xác nhận, xác nhận thì đóng hẳn", async ({
  page,
}) => {
  await personForBack(page, "cr199.back5");
  await submitReopen(page, "cr199.back5", "Xác nhận chưa chép");
  const temp = await readTemp(page);
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  const confirm = page.getByRole("alertdialog", { name: "Đóng mà chưa sao chép mật khẩu tạm?" });
  await expect(confirm).toBeVisible();
  await page.goBack();
  const guard = leaveAsk(page);
  await expect(guard).toBeVisible();
  await expect(confirm).toBeHidden();
  await guard.getByRole("button", { name: "Ở lại", exact: true }).click();
  await expect(guard).toBeHidden();
  await expect(confirm).toHaveCount(0);
  expect(await secretOnPage(page, temp), "mật khẩu còn sau khi ở lại").toBe(true);
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(confirm).toBeVisible();
  await confirm.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(confirm).toBeHidden();
  await expect(page.getByRole("textbox", { name: "Mật khẩu tạm" })).toHaveCount(0);
  expect(await secretOnPage(page, temp), "mật khẩu không còn trên trang").toBe(false);
});

test("CR-199 B (g2b) · phản hồi mở lại về khi cảnh báo còn mở: cảnh báo vẫn hiện, hộp mật khẩu chưa hiện, Ở lại ⇒ hộp mật khẩu hiện, có giá trị, focus ở trong hộp, không còn hộp lý do", async ({
  page,
}) => {
  await personForBack(page, "cr199.back6");
  let release: () => void = () => {};
  const gate = new Promise<void>((r) => {
    release = r;
  });
  await page.route(/\/company\/staff\/[^/]+\/reopen/, async (route) => {
    await gate;
    await route.continue();
  });
  try {
    const ask = await submitReopen(page, "cr199.back6", "Phản hồi về lúc cảnh báo mở");
    await page.goBack();
    const guard = leaveAsk(page);
    await expect(guard).toBeVisible();
    const done = page.waitForResponse(/\/company\/staff\/[^/]+\/reopen/);
    release();
    await done;
    await expect(guard).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Mật khẩu tạm" })).toBeHidden();
    await guard.getByRole("button", { name: "Ở lại", exact: true }).click();
    await expect(guard).toBeHidden();
    const temp = await readTemp(page);
    await expect(ask).toHaveCount(0);
    await expect(pwBoxOf(page).locator(":focus")).toHaveCount(1);
    await closeTemp(page, temp);
  } finally {
    release();
  }
});

test("CR-199 B (g3) · «Vẫn rời trang» khi hộp mật khẩu đang mở ⇒ đã rời trang, mật khẩu không còn trong DOM", async ({
  page,
}) => {
  await personForBack(page, "cr199.back3");
  await submitReopen(page, "cr199.back3", "Rời trang");
  const temp = await readTemp(page);
  await page.goBack();
  await leaveAsk(page).getByRole("button", { name: "Vẫn rời trang", exact: true }).click();
  await expect(page).toHaveURL(/\/tenants(\?.*)?$/); // mục lịch sử trước đó là danh sách công ty
  await expect(page.getByRole("textbox", { name: "Mật khẩu tạm" })).toHaveCount(0);
  expect(await secretOnPage(page, temp), "mật khẩu không còn trên trang").toBe(false);
});

test("CR-199 B (g4) · tải lại trang khi hộp mật khẩu đang mở: trình duyệt hỏi (beforeunload), huỷ thì trang và mật khẩu còn nguyên", async ({
  page,
}) => {
  await personForBack(page, "cr199.back4");
  await submitReopen(page, "cr199.back4", "Tải lại");
  const temp = await readTemp(page);
  const types: string[] = [];
  page.on("dialog", (d) => {
    types.push(d.type());
    void d.dismiss();
  });
  // Trình duyệt chỉ hỏi sau khi người dùng đã tương tác với trang.
  await pwBoxOf(page).getByRole("heading", { name: "Đã mở lại tài khoản cr199.back4" }).click();
  await page.evaluate(() => location.reload());
  await expect.poll(() => types.includes("beforeunload")).toBe(true);
  await expect(page.getByRole("textbox", { name: "Mật khẩu tạm" })).toBeVisible();
  expect(await secretOnPage(page, temp), "mật khẩu còn sau khi huỷ tải lại").toBe(true);
  page.removeAllListeners("dialog");
  await closeTemp(page, temp);
});
