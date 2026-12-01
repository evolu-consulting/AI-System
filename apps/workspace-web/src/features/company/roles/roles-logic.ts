// CR-196 A16 · thuần: bảng mức 4 khu vực, khoá câu mô tả, khoá nút vượt trần Evolu, đổi lỗi API → khoá chữ, đếm người dùng.
import {
  type AreaLevels,
  COMPANY_ROLE_NAME_MAX,
  CONTRACTS_LEVELS,
  type ContractsLevel,
  PERM_LEVELS,
  STAFF_LEVELS,
  TASK_LEVELS,
} from "@ai/contracts/company";
import { ApiError } from "@ai/web-kit/http";

export const AREA_ORDER = [
  "contracts",
  "staff",
  "perm",
  "task",
] as const satisfies readonly (keyof AreaLevels)[];
export type AreaKey = (typeof AREA_ORDER)[number];

export const LEVELS_OF: Record<AreaKey, readonly string[]> = {
  contracts: CONTRACTS_LEVELS,
  staff: STAFF_LEVELS,
  perm: PERM_LEVELS,
  task: TASK_LEVELS,
};

/** Mức mới tạo: thấp nhất mỗi khu vực. */
export const BLANK_LEVELS: AreaLevels = {
  contracts: "none",
  staff: "view",
  perm: "none",
  task: "own",
};

/** Khoá chữ câu mô tả mức đang chọn (một câu, nói mức cho làm gì). */
export const levelHelpKey = (area: AreaKey, level: string) =>
  `company.levels.help.${area}.${level}`;
export const levelLabelKey = (area: AreaKey, level: string) => `company.levels.${area}.${level}`;

/** BR-NQ-6: mức Hợp đồng cao hơn trần Evolu ⇒ nút khoá. Khu vực khác không có trần. */
export function levelDisabled(area: AreaKey, level: string, ceiling: ContractsLevel): boolean {
  if (area !== "contracts") return false;
  return CONTRACTS_LEVELS.indexOf(level as ContractsLevel) > CONTRACTS_LEVELS.indexOf(ceiling);
}

/** Tên nhóm: 1–64 ký tự sau khi cắt khoảng trắng (khớp `CompanyRoleNameSchema`). */
export function checkRoleName(
  raw: string,
): { ok: true; name: string } | { ok: false; key: string; max?: number } {
  const name = raw.trim();
  if (!name) return { ok: false, key: "company.roles.form.nameRequired" };
  if (name.length > COMPANY_ROLE_NAME_MAX)
    return { ok: false, key: "company.roles.form.nameTooLong", max: COMPANY_ROLE_NAME_MAX };
  return { ok: true, name };
}

const KNOWN = [
  "LAST_PERM_ADMIN",
  "LAST_STAFF_ADMIN",
  "ROLE_IN_USE",
  "DEFAULT_ROLE_PROTECTED",
  "ABOVE_CEILING",
  "SELF_ROLE_CHANGE",
  "EMAIL_REQUIRED",
  "NAME_TAKEN",
] as const;

/** Mã lỗi API → khoá chữ `company.errors.*` (không rõ ⇒ UNKNOWN). */
export function roleErrorKey(e: unknown): { key: string; values?: Record<string, unknown> } {
  if (!(e instanceof ApiError)) return { key: "company.errors.UNKNOWN" };
  const code = String(e.code);
  const d = (e.details ?? {}) as { member_count?: number; area?: string; count?: number };
  if (code === "EMAIL_REQUIRED" && typeof d.count === "number")
    return { key: "company.errors.EMAIL_REQUIRED_COUNT", values: { count: d.count } };
  if ((KNOWN as readonly string[]).includes(code))
    return {
      key: `company.errors.${code}`,
      values: { member_count: d.member_count ?? 0, area: d.area ?? "" },
    };
  if (code === "VERSION_CONFLICT" || e.status === 409)
    return { key: "company.errors.VERSION_CONFLICT" };
  if (e.status === 403 || code === "FORBIDDEN") return { key: "company.errors.FORBIDDEN" };
  return { key: "company.errors.UNKNOWN" };
}

/** Lỗi nên đóng hộp và tải lại (người khác vừa sửa). */
export const isVersionConflict = (e: unknown) =>
  e instanceof ApiError &&
  e.status === 409 &&
  !(KNOWN as readonly string[]).includes(String(e.code));

/** Lỗi gắn vào ô tên thay vì toast. */
export const isNameError = (e: unknown) => e instanceof ApiError && String(e.code) === "NAME_TAKEN";

/** «Đang dùng»: `active_count` người chưa nghỉ; phần còn lại của `member_count` là người đã nghỉ (chặn xoá). */
export const usageOf = (memberCount: number, activeCount: number) => ({
  active: activeCount,
  left: Math.max(0, memberCount - activeCount),
});

/** Nhóm mặc định hiển thị theo khoá dịch; nhóm công ty tạo theo tên hai ngôn ngữ. */
export const canDeleteRole = (r: { is_default: boolean; member_count: number }) =>
  !r.is_default && r.member_count === 0;

/** CR-197 mục 2, R7: đổi sang nhóm có Phân quyền: Quản trị khi nhóm cũ chưa phải ⇒ hỏi xác nhận trước. */
export function needsAdminConfirm(
  roles: readonly { id: string; levels: { perm: string } }[],
  currentId: string | null,
  nextId: string,
): boolean {
  const isAdmin = (id: string | null) => roles.find((r) => r.id === id)?.levels.perm === "admin";
  return isAdmin(nextId) && !isAdmin(currentId);
}
