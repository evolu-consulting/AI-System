// CR-179 · hộp xem trước tệp có KÍCH THƯỚC CỐ ĐỊNH: so boundingBox lúc đang tải (chưa có blob) với lúc xong (chưa chạy trong lát — chạy một lần cuối đợt).
// A (nhân viên) gửi B (giám đốc) một PDF; B (người nhận, khác người gửi) mở «Xem trước» ⇒ hộp không đổi cỡ khi tệp về.

import { envOf, expect, loginCw, SPEC_TENANT, U } from "../cr127/_cr127-kit";
import { test } from "../journey-approval/_test";

const E = envOf(SPEC_TENANT.j01);
const TAG = Date.now().toString(36);
const PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n",
);

test("xem trước tệp: hộp nền đen giữ nguyên kích thước trước và sau khi tải xong", async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const a = await (await browser.newContext()).newPage();
  const b = await (await browser.newContext()).newPage();
  await loginCw(a, E, U.employee);
  await loginCw(b, E, U.director);

  await a.goto("/contracts/messages");
  await a.getByRole("button", { name: "Nhắn tin mới" }).first().click();
  const dlg = a.getByTestId("new-conv-dialog");
  await dlg.getByRole("searchbox", { name: "Tìm đồng nghiệp" }).fill("giam");
  await dlg.getByRole("checkbox").first().check();
  await dlg.getByRole("button", { name: "Nhắn tin", exact: true }).click();
  await a
    .getByTestId("composer-file-input")
    .setInputFiles({ name: `khung-${TAG}.pdf`, mimeType: "application/pdf", buffer: PDF });
  await a.getByRole("button", { name: "Gửi", exact: true }).click();
  await expect(a.getByTestId("msg-row").filter({ hasText: `khung-${TAG}.pdf` })).toBeVisible();

  // B: làm chậm tải nội dung để thấy trạng thái «đang tải», rồi so hộp trước/sau
  await b.route("**/files/*/content*", async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue();
  });
  await b.goto("/contracts/messages");
  await b.getByTestId("conv-row").filter({ hasText: "E2E Nhân viên Kinh doanh" }).click(); // cột trái là danh bạ theo phòng ban (CR-148), không có «hit» tin nhắn theo tên tệp
  await b.getByTestId("chat-attach").click();
  await b.getByTestId("attach-tab-file").click();
  await b
    .getByTestId("attach-file")
    .filter({ hasText: "khung" })
    .getByTestId("attach-preview")
    .click();
  const stage = b.getByTestId("preview-stage");
  await expect(stage).toBeVisible();
  // CR-180: chờ hoạt ảnh MỞ hộp thoại (phóng 0.95 → 1) xong; vòng xoay lặp vô hạn thì bỏ qua. Hai lần đo liền nhau bằng nhau chưa đủ:
  // khung đầu của hoạt ảnh vẫn đứng yên ở 0.95 nên đo trúng cỡ bé (1267x796) rồi lớn lên 1334x838 khi xong.
  await stage.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().iterations !== Number.POSITIVE_INFINITY)
        // hoạt ảnh bị HUỶ (vd phần tử bị gỡ) cũng là đã dừng: `finished` ném AbortError, không phải lỗi của hộp
        .map((a) => a.finished.catch(() => undefined)),
    ),
  );
  // hộp thoại có hoạt ảnh mở (phóng 0.95 → 1): đo khi đã ổn định (hai lần đo liên tiếp bằng nhau), vẫn còn trong 1,5 s chặn tải
  let last = "";
  await expect
    .poll(async () => {
      const cur = JSON.stringify(await stage.boundingBox());
      const same = cur === last;
      last = cur;
      return same;
    })
    .toBe(true);
  const loading = await stage.boundingBox();
  await expect(b.getByTestId("preview-pdf")).toHaveAttribute("src", /^blob:/);
  const done = await stage.boundingBox();
  expect(loading).not.toBeNull();
  expect(done).toEqual(loading);
});
