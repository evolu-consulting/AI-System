// CR-199 B · khi nào chặn rời trang lúc mật khẩu tạm còn trong state (hàm thuần, so hai location).
type Loc = { pathname: string; search?: unknown };

const pick = (l: Loc, k: "tab" | "view"): unknown =>
  (l.search as Record<string, unknown> | undefined)?.[k];

/**
 * Chặn khi đổi trang, hoặc đổi `tab`/`view` (Users nhúng trong trang công ty bị gỡ khi hai tham số này đổi).
 * Đổi bộ lọc, tìm kiếm, phân trang ở `/users` không chặn.
 */
export function shouldBlockLeave(active: boolean, current: Loc, next: Loc): boolean {
  if (!active) return false;
  if (current.pathname !== next.pathname) return true;
  return pick(current, "tab") !== pick(next, "tab") || pick(current, "view") !== pick(next, "view");
}
