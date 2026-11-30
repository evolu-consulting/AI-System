// CR-196 · N6: logic thuần của ô «Phạm vi xem hợp đồng» (đọc/ghi `/pack/contracts/visibility`).
import type { VisibilityMode } from "../../org/api";

export type VisibilityView =
  | { state: "loading"; mode: null; canEdit: false }
  | { state: "error"; mode: null; canEdit: false }
  | { state: "ready"; mode: VisibilityMode; canEdit: boolean };

/** Chưa đọc được giá trị thật ⇒ không có mức hiện, không cho sửa (tránh lưu đè). `owner` = admin gói (khớp cổng PUT). */
export function visibilityView(
  q: { data?: { mode: VisibilityMode }; isError: boolean },
  owner: boolean,
): VisibilityView {
  if (q.data) return { state: "ready", mode: q.data.mode, canEdit: owner };
  return q.isError
    ? { state: "error", mode: null, canEdit: false }
    : { state: "loading", mode: null, canEdit: false };
}

export async function changeMode(
  mode: VisibilityMode,
  put: (m: VisibilityMode) => Promise<{ mode: VisibilityMode }>,
): Promise<{ ok: true; mode: VisibilityMode } | { ok: false }> {
  try {
    const r = await put(mode);
    return { ok: true, mode: r.mode };
  } catch {
    return { ok: false };
  }
}
