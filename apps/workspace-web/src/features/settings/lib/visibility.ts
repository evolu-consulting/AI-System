// CR-196 · N6: logic thuần của ô «Phạm vi xem hợp đồng» (đọc/ghi `/pack/contracts/visibility`).
import type { VisibilityMode } from "../../org/api";

export type VisibilityView =
  | { state: "loading"; mode: null; canEdit: false }
  | { state: "error"; mode: null; canEdit: false }
  | { state: "ready"; mode: VisibilityMode; canEdit: boolean };

/**
 * Chưa chắc giá trị thật ⇒ không có mức hiện, không cho sửa. TanStack giữ `data` cũ khi refetch lỗi nên `isError` xét TRƯỚC `data`;
 * `unsure` = đang đọc lại sau khi lưu lỗi (máy chủ có thể đã ghi). `owner` = admin gói (khớp cổng PUT).
 */
export function visibilityView(
  q: { data?: { mode: VisibilityMode }; isError: boolean },
  owner: boolean,
  unsure = false,
): VisibilityView {
  if (q.isError) return { state: "error", mode: null, canEdit: false };
  if (!q.data || unsure) return { state: "loading", mode: null, canEdit: false };
  return { state: "ready", mode: q.data.mode, canEdit: owner };
}

/** PUT lỗi không chứng minh máy chủ chưa lưu (mất kết nối sau khi ghi) ⇒ đọc lại GET; kết quả đọc lại nằm ở cache của query. */
export async function changeMode(
  mode: VisibilityMode,
  put: (m: VisibilityMode) => Promise<{ mode: VisibilityMode }>,
  reload: () => Promise<unknown>,
): Promise<{ ok: true; mode: VisibilityMode } | { ok: false }> {
  try {
    const r = await put(mode);
    return { ok: true, mode: r.mode };
  } catch {
    await reload().catch(() => null);
    return { ok: false };
  }
}
