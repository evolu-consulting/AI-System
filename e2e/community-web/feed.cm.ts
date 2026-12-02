// CR-102 · C5 · e2e luồng chính của community-web với adapter mock (persona switcher chỉ có ở mock).

import { expect, test } from "@playwright/test";
import { pickOption } from "../_kit/ui";

import { openComposer } from "./_composer";

const as = async (page: import("@playwright/test").Page, id: string) => {
  await pickOption(page.getByLabel("Chọn nhân vật"), id);
};

test("chủ quản: đăng Cần bán, sửa (đã sửa), lưu trữ, xoá có xác nhận", async ({ page }) => {
  await page.goto("/community");
  // khung chung hiện thương hiệu công ty chủ quản (GET /brand); nhóm "Sổ Hợp Tác" nằm ở sidebar (chủ quản Admin có quyền)
  await expect(page.getByTestId("shell-brand")).toBeVisible();
  await expect(page.getByText("Sổ Hợp Tác").first()).toBeVisible();
  // composer thu gọn: nút loại bài "Cần bán" (aria-label) + ô gợi ý có chữ "cần bán" trong tên ⇒ chọn đúng tên (exact)
  await openComposer(page, "Cần bán");
  await expect(page.locator("#draft-body")).toBeVisible();
  await page.getByTestId("goods-input").fill("Keo dán thử");
  await page.getByLabel("Số lượng").fill("10 thùng");
  await page.getByRole("button", { name: "Đăng bài" }).click();
  const posted = page.getByTestId("post").filter({ hasText: "Keo dán thử" }).first();
  await expect(posted).toBeVisible();
  // Khoá theo id: khi sửa, tiêu đề chuyển thành ô nhập nên lọc theo chữ không còn khớp (dải deal không lặp tên hàng).
  const card = page.locator(`[data-post-id="${await posted.getAttribute("data-post-id")}"]`);
  await card.getByRole("button", { name: "Sửa bài" }).click();
  await card.getByLabel("Sửa nội dung").fill("Nội dung đã chỉnh");
  await card.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(card.getByText("đã sửa")).toBeVisible();
  await card.getByRole("button", { name: "Xoá bài" }).click();
  // CR-175: xác nhận là hộp thoại (không inline trong thẻ bài); Huỷ ⇒ bài còn; Xoá ⇒ bài mất ngay, không tải lại.
  const dlg = page.getByRole("dialog");
  await expect(dlg.getByText("Xoá vĩnh viễn bài đăng này?")).toBeVisible();
  await expect(card.getByText("Xoá vĩnh viễn bài đăng này?")).toHaveCount(0);
  await dlg.getByRole("button", { name: "Huỷ" }).click();
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: "Xoá bài" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Xoá", exact: true }).click();
  await expect(card).toHaveCount(0);
  await expect(page.getByText("Keo dán thử")).toHaveCount(0);
});

test("đối tác: bài của NCC bị che liên hệ, không có Lưu báo giá, không chatbot, ghi chú chỉ chủ quản", async ({
  page,
}) => {
  await page.goto("/community");
  await as(page, "tp");
  await openComposer(page);
  const mine = page.locator('[data-post-id="p5"]');
  await expect(mine).toContainText("[SỐ ĐIỆN THOẠI]");
  await expect(mine).not.toContainText("0903");
  await expect(page.getByText("Lưu báo giá")).toHaveCount(0);
  // cách ly đối tác (P2-AC04/06): không có callout giá vốn / báo giá đã lưu / rail Đối tác trong DOM
  await expect(page.getByTestId("host-hint")).toHaveCount(0);
  await expect(page.getByTestId("quote-saved")).toHaveCount(0);
  await expect(page.getByTestId("rail-partners")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Mở trợ lý giá" })).toHaveCount(0);
  await expect(page.getByTestId("partner-note")).toHaveText("Chỉ chủ quản thấy bài này");
  await expect(page.getByTestId("post").filter({ hasText: "Chữ ký số HSM" })).toHaveCount(0); // audience chỉ người mua
});

test("chủ quản: bình luận phẳng (không tab công ty) + audience preview + nút Lưu báo giá bật và mở form (C7b)", async ({
  page,
}) => {
  await page.goto("/community");
  await openComposer(page);
  await expect(page.locator("#draft-body")).toBeVisible();
  await page.getByRole("combobox", { name: "Ai thấy bài" }).click();
  await page.getByRole("option", { name: "Nhà cung cấp", exact: true }).click();
  await expect(page.getByTestId("audience-preview")).toHaveText(
    /^3\/\d+ công ty đối tác thấy bài$/,
  );
  await page.keyboard.press("Escape"); // hộp «Viết bài…» là hộp thoại: đóng để chạm bài bên dưới
  await expect(page.getByTestId("composer-dialog")).toHaveCount(0);
  const post = page.locator('[data-post-id="p1"]');
  await expect(post.getByTestId("thread")).toBeVisible(); // p1 có bình luận ⇒ mở sẵn (CR-186)
  await expect(post.getByRole("tab")).toHaveCount(0); // CR-129: không còn luồng riêng theo công ty
  await expect(post.getByRole("combobox", { name: "Viết bình luận" })).toBeVisible();
  const tp = page.locator('[data-post-id="p5"]');
  const saveBtn = tp.getByRole("button", { name: /Lưu báo giá/ });
  await expect(saveBtn).toBeEnabled(); // C7b: chủ quản được lưu báo giá của NCC
  await saveBtn.click();
  await expect(tp.getByTestId("quote-form")).toBeVisible();
});

test("thông báo, cài đặt và hồ sơ qua user-menu", async ({ page }) => {
  await page.goto("/community");
  await page.getByTestId("topbar-bell").getByRole("button").first().click(); // chuông (khe thanh trên chung); chip lọc "Thông báo" cùng tên nên không dùng getByRole
  await expect(page.getByRole("dialog", { name: "Thông báo" })).toBeVisible();
  await page.getByTestId("topbar-bell").getByRole("button").first().click(); // bấm lại chuông để đóng popover (che user-menu)
  await expect(page.getByRole("dialog", { name: "Thông báo" })).toHaveCount(0);
  // cài đặt + hồ sơ nay nằm trong user-menu (avatar) của Shell
  await page.getByRole("button", { name: "Tài khoản" }).click();
  await page.getByRole("menuitem", { name: "Hồ sơ của tôi" }).click();
  await expect(page.getByTestId("nav-group-contracts").getByRole("link").first()).toBeVisible(); // menu trái chung có nhóm Sổ Hợp Tác
  await page.getByRole("button", { name: "Tài khoản" }).click();
  await page.getByRole("menuitem", { name: "Cài đặt Sổ Hợp Tác" }).click();
  await expect(page.getByRole("dialog", { name: "Cài đặt" })).toBeVisible(); // màu nhấn = thương hiệu công ty, không còn chọn màu cá nhân (COM-FR-39)
});

test("bảng tin một cột: dải deal hiển thị giá chào, không còn cột phụ (rail) và hàng chip loại bài", async ({
  page,
}) => {
  await page.goto("/community");
  await expect(page.getByRole("tab")).toHaveCount(0);
  await expect(page.locator(".rail")).toHaveCount(0);
  await expect(page.getByRole("complementary", { name: "Cột phụ bảng tin" })).toHaveCount(0);
  await expect(page.getByTestId("rail-partners")).toHaveCount(0);
  await page.getByTestId("feed-filter-btn").click();
  await page.getByTestId("filter-type-sell").click();
  await page.getByRole("button", { name: "Xong" }).click();
  const deal = page.getByTestId("deal").first();
  await expect(deal).toBeVisible();
  await expect(deal.locator(".hero .k")).toHaveText("Giá chào");
});

for (const scheme of ["light", "dark"] as const) {
  test(`cr120-handson-fixes · thanh tab sticky không che dòng tác giả của bài đầu (${scheme})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/community");
    const first = page.getByTestId("post").first();
    await expect(first).toBeVisible();
    const head = first.locator(".ph").first();
    await expect(head).toBeVisible();
    const hit = await head.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { inside: !!top?.closest('[data-testid="post"]'), top: r.top };
    });
    expect(hit.inside).toBe(true);
    // Không còn khoảng trống lớn phía trên composer: composer bbắt đầu gần mép trên vùng nội dung.
    const comp = await page.getByTestId("composer").boundingBox();
    expect(comp?.y ?? 9999).toBeLessThan(200);
  });
}

// CR-198 · chỉ người đăng sửa bài: đồng nghiệp cùng công ty không thấy «Sửa bài». Mọi bước kiểm đều trong đúng thẻ p2
// (trang còn bài p1 do Cường đăng, có nút Sửa thật) và ở cỡ máy tính (thao tác hiện thành nút trên thẻ).
test("đồng nghiệp cùng công ty không thấy «Sửa bài» ở bài người khác đăng", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/community");
  await as(page, "cuong"); // bài p2 do Nguyễn Văn An đăng
  const card = page.locator('[data-post-id="p2"]');
  await expect(card.getByTestId("post-delete")).toHaveCount(0); // CR-200: cũng không xoá được
  await expect(card.getByTestId("post-edit")).toHaveCount(0);
  // đối chứng: Cường sửa được bài của mình (p1), An sửa được p2 nhưng không sửa được p1
  const p1 = page.locator('[data-post-id="p1"]');
  await expect(p1.getByTestId("post-edit")).toBeVisible();
  await expect(p1.getByTestId("post-delete")).toBeVisible(); // người đăng xoá được bài mình
  await as(page, "an");
  await expect(card.getByTestId("post-edit")).toBeVisible();
  await expect(p1.getByTestId("post-delete")).toHaveCount(0); // CR-200
  await expect(p1.getByTestId("post-edit")).toHaveCount(0);
});

// CR-200 · chỉ người đăng (và quản trị công ty, kiểm ở int) lưu trữ/xoá bài: đồng nghiệp không thấy «Lưu trữ»/«Xoá bài» ở bài người khác.
// Mock web không có vai quản trị ⇒ ca quản trị thấy nút nằm ở int (post-audience-edit.int.test.ts).
const MANAGE_LABELS = ["Lưu trữ", "Bỏ lưu trữ", "Đã xong", "Đã bán hết", "Đã có hàng", "Xoá bài"];
test("đồng nghiệp không thấy «Lưu trữ»/«Xoá bài» ở bài người khác đăng (1440px)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/community");
  await as(page, "cuong"); // bài p2 do Nguyễn Văn An đăng, p1 do Cường đăng
  const other = page.locator('[data-post-id="p2"]');
  await expect(other).toBeVisible();
  await expect(other.getByTestId("post-delete")).toHaveCount(0);
  await expect(other.getByRole("button", { name: "Xoá bài", exact: true })).toHaveCount(0);
  await expect(other.getByRole("button", { name: "Lưu trữ", exact: true })).toHaveCount(0);
  // đối chứng cùng cỡ: bài của chính Cường có cả hai
  const own = page.locator('[data-post-id="p1"]');
  await expect(own.getByTestId("post-delete")).toBeVisible();
  await expect(own.getByRole("button", { name: "Lưu trữ", exact: true })).toBeVisible();
});

test("đồng nghiệp không thấy «Lưu trữ»/«Xoá bài» ở bài người khác đăng (390px)", async ({
  page,
}) => {
  await page.goto("/community");
  await as(page, "cuong"); // chọn nhân vật ở cỡ mặc định (ở 390px thanh trên che ô chọn)
  await page.setViewportSize({ width: 390, height: 844 });
  const other = page.locator('[data-post-id="p2"]');
  await expect(other).toBeVisible();
  // đối chứng cùng cỡ: menu «Thao tác khác» bài của chính Cường CÓ «Lưu trữ» và «Xoá bài» (nếu không, ca này vô giá trị)
  const own = page.locator('[data-post-id="p1"]');
  await own.getByTestId("post-more").click();
  await expect(page.getByRole("menuitem", { name: "Lưu trữ", exact: true })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Xoá bài", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  // bài người khác: nếu có menu thì mở ra và không có thao tác quản lý bài; không có menu cũng đúng
  const more = other.getByTestId("post-more");
  if ((await more.count()) > 0) {
    await more.click();
    await expect(page.getByRole("menu")).toBeVisible();
    for (const name of MANAGE_LABELS)
      await expect(page.getByRole("menuitem", { name, exact: true })).toHaveCount(0);
    await page.keyboard.press("Escape");
  } else {
    await expect(more).toHaveCount(0);
  }
});
