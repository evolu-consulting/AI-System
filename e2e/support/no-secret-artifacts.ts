// biome-ignore-all lint/suspicious/noUndeclaredEnvVars: biến e2e/test, không ảnh hưởng cache build
// Spec có lúc hiện mật khẩu tạm: không để ca đỏ ghi mật khẩu ra ảnh, vết, video hay `error-context.md`.
// Gọi MỘT lần ở đầu file spec (hoặc trong một `test.describe`).
//  - `test.use`: tắt ảnh, vết, video.
//  - Phép kiểm kiểu locator (`toBeVisible`...) khi đỏ tự chụp ARIA snapshot CẢ TRANG vào `error.errorContext`
//    (playwright-core `ariaSnapshot` → `worker/workerProcessEntry.js` `testInfoError`), rồi `playwright/lib/index.js` ghi nó vào `error-context.md`
//    lúc dọn fixture. `afterEach` chạy TRƯỚC bước dọn fixture (`teardownScope("test")`) nên xoá `errorContext` khỏi từng lỗi kịp thời.
//  - `PLAYWRIGHT_NO_COPY_PROMPT=1` chặn bản snapshot dự phòng (`_takePageSnapshot`). Đặt trong `beforeEach` (có hiệu lực suốt tiến trình worker).
// Còn lại: thông điệp lỗi của phép kiểm (`Received: ...`). Với ô nhập mật khẩu CHỈ so bằng boolean, không dùng `toHaveValue`.
import { test } from "@playwright/test";

export function noSecretArtifacts(): void {
  test.use({ screenshot: "off", trace: "off", video: "off" });
  test.beforeEach(() => {
    process.env.PLAYWRIGHT_NO_COPY_PROMPT = "1";
  });
  // Không khai tham số: Playwright bắt tham số đầu của hook phải là destructuring.
  test.afterEach(() => {
    for (const e of test.info().errors) delete (e as { errorContext?: string }).errorContext;
  });
}
