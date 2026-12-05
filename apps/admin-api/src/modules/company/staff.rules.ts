// CR-196 A9 · luật thuần của Nhân viên: gợi ý tên đăng nhập (BR-NV-5), ai thấy email (§5.13), chọn nhóm quyền khi tạo (BR-CD-5).
import type { AreaLevels, StaffLevel } from "@ai/contracts/company";

const USERNAME_MAX = 32;
const NUMBER_MAX = 1000;

/** «Phạm Thu Trang» → `trang.pham` (tên + họ, không dấu); một từ → từ đó. Chỉ `[a-z0-9]`; rỗng → `user`. */
export function baseUsername(name: string): string {
  const words = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 0);
  const first = words[0];
  const last = words[words.length - 1];
  if (!first || !last) return "user";
  const base = words.length === 1 ? first : `${last}.${first}`;
  return base.slice(0, USERNAME_MAX - 4);
}

/** Base nếu còn trống (và ≥ 2 ký tự), không thì `base2`, `base3`… (BR-NV-5). */
export function pickUsername(base: string, taken: ReadonlySet<string>): string {
  if (base.length >= 2 && !taken.has(base)) return base;
  for (let n = 2; n <= NUMBER_MAX; n++) if (!taken.has(`${base}${n}`)) return `${base}${n}`;
  return `${base}${Date.now() % 100000}`;
}

/** Người Evolu hoặc Nhân viên: Quản trị mới thấy email (plan §5.13). */
export const canSeeEmail = (a: { platform: boolean; staff: StaffLevel | undefined }): boolean =>
  a.platform || a.staff === "admin";

/**
 * Nhóm quyền của người mới (BR-CD-5): người gọi có Phân quyền: Quản trị (hoặc Evolu) chọn tự do; người khác ⇒ nhóm gợi ý của
 * chức danh chính, không có ⇒ «Nhân viên». `defaultId` = nhóm «Nhân viên».
 */
export function resolveCreateRole(a: {
  canChoose: boolean;
  requested: string;
  titleSuggested: string | null;
  defaultId: string;
}): string {
  return a.canChoose ? a.requested : (a.titleSuggested ?? a.defaultId);
}

/** Người gọi: `platform` = người Evolu (hỗ trợ). `levels` = nhóm quyền đọc từ DB trong cùng giao dịch (không tin JWT). */
export type AccountActor = {
  id: string;
  platform: boolean;
  active: boolean;
  levels: AreaLevels | null;
};
/** Đối tượng: trạng thái, vai trò suy ra từ nhóm quyền, nhóm quyền (null = chưa gán). */
export type AccountFacts = {
  id: string;
  active: boolean;
  kind: string;
  role: string;
  levels: AreaLevels | null;
  /** Q12: từng là quản trị công ty (cột `was_company_admin`, trigger đặt, không tự tắt). */
  wasAdmin: boolean;
};
export type AccountDenial =
  | "not_found"
  | "self"
  | "left"
  | "no_perm_admin"
  | "protected"
  | "was_admin";

/**
 * BR-NV-8 · Q11, Q13: cấp lại mật khẩu có được áp cho `t` không? null = được. Thứ tự kiểm cố định:
 * đối tác (404) → chính mình → đã nghỉ → người Evolu (được) → người gọi không phải quản trị công ty (Phân quyền: Quản trị,
 * đang làm) → đối tượng ĐANG là quản trị (`protected`) hoặc TỪNG là quản trị (`was_admin`). Không so mức hay quyền nào khác.
 */
export function accountDenial(a: AccountActor, t: AccountFacts): AccountDenial | null {
  if (t.kind !== "internal") return "not_found";
  if (a.id === t.id) return "self";
  if (!t.active) return "left";
  if (a.platform) return null;
  if (!a.active || a.levels?.perm !== "admin") return "no_perm_admin";
  const s = adminState(t);
  return s === "current" ? "protected" : s === "former" ? "was_admin" : null;
}

/**
 * Q12, Q13 · MỘT chỗ định nghĩa «đang hoặc từng là quản trị công ty»: `current` = vai trò suy ra tenant_admin/platform_admin hoặc
 * nhóm quyền có Phân quyền: Quản trị; `former` = chỉ còn cờ `wasAdmin`; null = chưa từng.
 */
export function adminState(t: AccountFacts): "current" | "former" | null {
  if (t.role === "tenant_admin" || t.role === "platform_admin" || t.levels?.perm === "admin")
    return "current";
  return t.wasAdmin ? "former" : null;
}

export type ReopenDenial = "not_found" | "not_left" | "no_perm_admin" | "was_admin";

/**
 * Q12 (BR-NV-2, BR-NG-6): mở lại tài khoản đã nghỉ có được áp cho `t` không? null = được. Thứ tự kiểm cố định:
 * không phải nội bộ (404) → đang làm → người Evolu (được) → người gọi không phải quản trị công ty đang làm (Phân quyền: Quản trị)
 * → đối tượng từng hoặc đang là quản trị (chỉ Evolu mở lại được). Kiểm trong cùng giao dịch, sau các khoá.
 */
export function reopenDenial(a: AccountActor, t: AccountFacts): ReopenDenial | null {
  if (t.kind !== "internal") return "not_found";
  if (t.active) return "not_left";
  if (a.platform) return null;
  if (!a.active || a.levels?.perm !== "admin") return "no_perm_admin";
  return adminState(t) ? "was_admin" : null;
}

/** CR-201 · đối tượng của xoá tài khoản tạo nhầm: facts thường + đã từng đăng nhập + còn gắn cơ cấu + còn tham chiếu Hub/gói. */
export type DeleteFacts = AccountFacts & { loggedIn: boolean; orgRefs: boolean; hubRefs: boolean };
export type DeleteDenial =
  | "not_found"
  | "self"
  | "no_staff_admin"
  | "logged_in"
  | "admin"
  | "has_org"
  | "has_data";

/**
 * CR-201 (ngoại lệ hẹp của BR-NG-4): xoá tài khoản tạo nhầm có được áp cho `t` không? null = được. Thứ tự cố định: không phải nội bộ (404) →
 * chính mình → người gọi không có Nhân viên: Quản trị (người Evolu được) → đã đăng nhập → đang/từng là quản trị → còn là quản lý/trưởng phòng/giám đốc
 * (xoá sẽ làm người khác mất quản lý) → còn dữ liệu ở Hub/gói. Đã nghỉ mà chưa từng đăng nhập vẫn xoá được.
 */
export function deleteDenial(a: AccountActor, t: DeleteFacts): DeleteDenial | null {
  if (t.kind !== "internal") return "not_found";
  if (a.id === t.id) return "self";
  if (!a.platform && (!a.active || a.levels?.staff !== "admin")) return "no_staff_admin";
  if (t.loggedIn) return "logged_in";
  if (adminState(t)) return "admin";
  if (t.orgRefs) return "has_org";
  return t.hubRefs ? "has_data" : null;
}
