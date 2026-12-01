// CR-197 · danh sách tệp khi sửa bài (hàm thuần).
import type { MediaItem } from "@ai/contracts/community";

const key = (m: MediaItem): string => `${m.id}|${m.fileId ?? ""}|${m.url ?? ""}`;

/** Khác bản chụp lúc mở form (id / fileId / url, đúng thứ tự)? Về như cũ ⇒ false ⇒ không gửi `media` (khỏi bị duyệt lại). */
export function mediaChanged(snap: readonly MediaItem[], cur: readonly MediaItem[]): boolean {
  return snap.length !== cur.length || snap.some((m, i) => key(m) !== key(cur[i] as MediaItem));
}

/** Ghép kết quả tải lên (tính trên danh sách `before`) vào danh sách MỚI NHẤT: chỉ thêm mục mới, tệp vừa gỡ không quay lại. */
export function mergeUpload(
  latest: readonly MediaItem[],
  before: readonly MediaItem[],
  after: readonly MediaItem[],
): MediaItem[] {
  const added = after.filter(
    (x) => !before.some((b) => b.id === x.id) && !latest.some((l) => l.id === x.id),
  );
  return [...latest, ...added];
}
