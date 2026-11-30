// CR-196 · «Cấp lại mật khẩu tạm» sau khi đã xác nhận (BR-NV-3, BR-NV-8). Thuần để unit test được.
// Mật khẩu tạm chỉ đi từ API → showTemp: không vào thông báo, không được trả ra (nên không nằm trong cache của mutation).
import type { StaffRow } from "@ai/contracts/company";
import { ApiError } from "@ai/web-kit/http";

export type AccountDeps = {
  call: (id: string) => Promise<{ temp_password: string }>;
  showTemp: (t: { title: string; username: string; password: string }) => void;
  success: (row: StaffRow) => void;
  fail: (e: unknown) => void;
  reload: () => void;
  doneTitle: (row: StaffRow) => string;
};

/** Lỗi do quyền/cờ đã đổi ⇒ nạp lại danh sách để menu theo cờ mới. */
const stale = (e: unknown) =>
  e instanceof ApiError && (e.status === 403 || e.status === 404 || e.status === 409);

/** Một lần chạy tại một thời điểm: bấm lặp khi đang gửi bị bỏ (trả false). */
export function createAccountRunner(d: AccountDeps) {
  let busy = false;
  return async (row: StaffRow): Promise<boolean> => {
    if (busy) return false;
    busy = true;
    try {
      const x = await d.call(row.user_id);
      d.showTemp({ title: d.doneTitle(row), username: row.username, password: x.temp_password });
      d.success(row);
      d.reload();
    } catch (e) {
      d.fail(e);
      if (stale(e)) d.reload();
    } finally {
      busy = false;
    }
    return true;
  };
}
