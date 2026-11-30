// CR-196 · «Cấp lại mật khẩu tạm» / «Tắt 2FA» sau khi đã xác nhận (BR-NV-3, BR-NV-8). Thuần để unit test được.
// Mật khẩu tạm chỉ đi từ API → showTemp: không vào thông báo, không được trả ra (nên không nằm trong cache của mutation).
import type { StaffRow } from "@ai/contracts/company";
import { ApiError } from "@ai/web-kit/http";

export type AccountKind = "reset" | "disable2fa";

export type AccountDeps = {
  call: (kind: AccountKind, id: string) => Promise<{ temp_password?: string } | object>;
  showTemp: (t: { title: string; username: string; password: string }) => void;
  success: (kind: AccountKind, row: StaffRow) => void;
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
  return async (kind: AccountKind, row: StaffRow): Promise<boolean> => {
    if (busy) return false;
    busy = true;
    try {
      const x = (await d.call(kind, row.user_id)) as { temp_password?: string };
      if (kind === "reset" && x.temp_password)
        d.showTemp({
          title: d.doneTitle(row),
          username: row.username,
          password: x.temp_password,
        });
      d.success(kind, row);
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
