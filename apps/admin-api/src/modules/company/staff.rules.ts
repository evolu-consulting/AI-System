// CR-196 A9 · luật thuần của Nhân viên: gợi ý tên đăng nhập (BR-NV-5), ai thấy email (§5.13), chọn nhóm quyền khi tạo (BR-CD-5).
import type { AreaLevels, StaffLevel } from "@ai/contracts/company";
import { levelRank } from "./company.rules";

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

/** Việc của gói Hợp đồng (hub: feature `contracts-<việc>` cấp riêng từng việc, admin KHÔNG kéo theo write/read). */
export type ContractsActions = readonly string[];

/** Người gọi: `platform` = người Evolu (không so mức). `levels` = nhóm quyền (staff/perm/task thực thi qua requireArea).
 *  `contracts` = việc THẬT hub cho phép (chỉ group + entitlement; không mức danh nghĩa, không grant user lẻ). */
export type AccountActor = {
  id: string;
  platform: boolean;
  levels: AreaLevels | null;
  contracts: ContractsActions;
};
/** Đối tượng: `contracts` = TẬP THẬN TRỌNG (quyền thật ∪ mức danh nghĩa ∪ grant user lẻ). */
export type AccountFacts = {
  id: string;
  active: boolean;
  kind: string;
  role: string;
  levels: AreaLevels | null;
  contracts: ContractsActions;
};
export type AccountDenial =
  | "not_found"
  | "self"
  | "left"
  | "no_staff_admin"
  | "protected"
  | "unknown_level"
  | "higher";

const LINEAR_AREAS = ["staff", "perm", "task"] as const;

/**
 * BR-NV-8 · Q7–Q8: cấp lại mật khẩu / tắt 2FA có được áp cho `t` không? null = được. Thứ tự kiểm cố định:
 * đối tác (404) → chính mình → đã nghỉ → người gọi thiếu Nhân viên: Quản trị → quản trị công ty → không rõ mức →
 * cao hơn: staff/perm/task so hạng; Hợp đồng so TỪNG VIỆC (tập của đối tượng phải nằm trong tập của người gọi).
 * Người Evolu (hỗ trợ): chỉ bị chặn ở ba ca đầu.
 */
export function accountDenial(a: AccountActor, t: AccountFacts): AccountDenial | null {
  if (t.kind !== "internal") return "not_found";
  if (a.id === t.id) return "self";
  if (!t.active) return "left";
  if (a.platform) return null;
  if (a.levels?.staff !== "admin") return "no_staff_admin";
  if (t.role === "tenant_admin" || t.role === "platform_admin" || t.levels?.perm === "admin")
    return "protected";
  if (!t.levels) return "unknown_level";
  for (const area of LINEAR_AREAS) {
    const mine = levelRank(area, a.levels[area]);
    const theirs = levelRank(area, t.levels[area]);
    if (mine < 0 || theirs < 0) return "unknown_level";
    if (theirs > mine) return "higher";
  }
  return t.contracts.every((x) => a.contracts.includes(x)) ? null : "higher";
}
