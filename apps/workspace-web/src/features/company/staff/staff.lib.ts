// CR-196 A14 · thuần: trạng thái → badge/chữ, menu ⋯ theo quyền, ô email, kiểm tra hộp Thêm, đổi lỗi API → khoá chữ, gom việc đã chuyển.
import {
  ACCOUNT_DENY_REASONS,
  OFFBOARD_ITEM_KINDS,
  type OffboardBlockedDetails,
  type OffboardItemKind,
  STAFF_NAME_MAX,
  STAFF_USERNAME_RE,
  type StaffRow,
  type StaffStatus,
} from "@ai/contracts/company";
import { ApiError } from "@ai/web-kit/http";

export type BadgeKind = "ok" | "warn" | "idle";
export const STATUS_META: Record<StaffStatus, { key: string; badge: BadgeKind }> = {
  active: { key: "company.staff.status.active", badge: "ok" },
  locked: { key: "company.staff.status.locked", badge: "warn" },
  left: { key: "company.staff.status.left", badge: "idle" },
};

/** Email chỉ có khi là Nhân viên: Quản trị (API bỏ cột này với người khác). */
export const showEmailCol = (canStaffAdmin: boolean) => canStaffAdmin;

export type MenuAction =
  | "move"
  | "reset"
  | "resetDenied"
  | "offboard"
  | "reopen"
  | "delete"
  | "deleteDenied";
/**
 * Mục menu ⋯ của một dòng. «Cấp lại mật khẩu» và «Mở lại tài khoản» theo cờ máy chủ (BR-NV-8 Q11, BR-NV-2 Q12), không tự suy ra,
 * và không cần Nhân viên: Quản trị. Các mục khác cần Nhân viên: Quản trị. Dòng của mình không tự nghỉ.
 * CR-197 mục 1: người xem có Phân quyền: Quản trị, dòng khác, chưa nghỉ, máy chủ không cho cấp lại ⇒ «resetDenied» (mục mờ kèm lý do).
 * Không có mục nào ⇒ mảng rỗng (không hiện nút ⋯).
 */
export function menuActions(
  row: StaffRow,
  canStaffAdmin: boolean,
  selfId: string,
  canPerm = false,
): MenuAction[] {
  if (row.status === "left") return row.can_reopen ? ["reopen"] : [];
  const denied = canPerm && row.user_id !== selfId && !row.can_reset_password;
  const reset = row.can_reset_password
    ? (["reset"] as const)
    : denied
      ? (["resetDenied"] as const)
      : [];
  if (!canStaffAdmin) return row.user_id === selfId ? [] : [...reset];
  if (row.user_id === selfId) return ["move"];
  // CR-201: «Xoá (tạo nhầm)» theo cờ máy chủ; không xoá được ⇒ mục mờ kèm lý do (chỉ người có Nhân viên: Quản trị, dòng khác).
  return ["move", ...reset, "offboard", row.can_delete ? "delete" : "deleteDenied"];
}

/** Chip trạng thái → tham số `status` của API (Tất cả ⇒ không lọc). */
export type Chip = "all" | StaffStatus;
export const CHIPS: readonly Chip[] = ["active", "locked", "left", "all"];
export const chipStatus = (c: Chip): StaffStatus | undefined => (c === "all" ? undefined : c);

// ---- Hộp Thêm nhân viên ----
export type CreateForm = { name: string; username: string; email: string; roleId: string };
export type CreateFieldErr = { field: keyof CreateForm; key: string; max?: number };
export type CreateCheck = { ok: true } | ({ ok: false } & CreateFieldErr);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** CR-197 mục 7: mọi ô sai cùng lúc, theo thứ tự trên form. */
export function checkCreateAll(f: CreateForm): CreateFieldErr[] {
  const out: CreateFieldErr[] = [];
  const name = f.name.trim();
  if (!name) out.push({ field: "name", key: "company.staff.create.nameRequired" });
  else if (name.length > STAFF_NAME_MAX)
    out.push({ field: "name", key: "company.staff.create.nameTooLong", max: STAFF_NAME_MAX });
  if (!STAFF_USERNAME_RE.test(f.username.trim().toLowerCase()))
    out.push({ field: "username", key: "company.staff.create.usernameInvalid" });
  const email = f.email.trim();
  if (!email) out.push({ field: "email", key: "company.staff.create.emailRequired" });
  else if (!EMAIL_RE.test(email))
    out.push({ field: "email", key: "company.staff.create.emailInvalid" });
  if (!f.roleId) out.push({ field: "roleId", key: "company.staff.create.roleRequired" });
  return out;
}
export function checkCreate(f: CreateForm): CreateCheck {
  const [first] = checkCreateAll(f);
  return first ? { ok: false, ...first } : { ok: true };
}

/** Nhóm quyền có Phân quyền: Quản trị (CR-197 mục 2, R7). */
export const isAdminRole = (r: { levels: { perm: string } } | undefined) =>
  r?.levels.perm === "admin";

/** Tên đăng nhập hiển thị: người dùng đã sửa thì giữ chữ họ gõ, chưa sửa thì theo gợi ý từ họ tên. */
export const pickUsername = (touched: boolean, typed: string, suggested: string | undefined) =>
  touched ? typed : (suggested ?? "");

/** Nhóm quyền tự điền: gợi ý của chức danh, không có thì nhóm mặc định «staff». */
export function autoRoleId(
  suggested: string | null | undefined,
  roles: readonly { id: string; key: string; is_default: boolean }[],
): string {
  if (suggested && roles.some((r) => r.id === suggested)) return suggested;
  return (roles.find((r) => r.key === "staff") ?? roles.find((r) => r.is_default))?.id ?? "";
}

export type StaffErr = { key: string; field?: "username" | "email"; leftUserId?: string };
const REJECTS = /^(member_is_head|staff_not_left|staff_left|manager_cycle|manager_not_head)$/;
const DIRECT = [
  "SELF_OFFBOARD",
  "RECEIVER_INVALID",
  "REASON_REQUIRED",
  "LAST_STAFF_ADMIN",
  "LAST_PERM_ADMIN",
];
/** Lỗi cấp lại mật khẩu (BR-NV-8). Mã lạ ⇒ null. */
function accountErrorKey(code: string, status: number, reason?: string): string | null {
  if (code === "ACCOUNT_ACTION_DENIED") {
    const known = (ACCOUNT_DENY_REASONS as readonly string[]).includes(reason ?? "");
    return known ? `company.staff.err.denied.${reason}` : "company.errors.ACCOUNT_ACTION_DENIED";
  }
  if (code === "SELF_ACTION_FORBIDDEN") return "company.staff.err.self";
  if (code === "NOT_FOUND" || status === 404) return "company.staff.err.not_found";
  return null;
}
/** Lỗi API nhân viên → khoá chữ. `STAFF_LEFT_EXISTS` kèm `user_id` để hỏi mở lại. */
export function staffErrorKey(e: unknown): StaffErr {
  if (!(e instanceof ApiError)) return { key: "company.errors.UNKNOWN" };
  const code = String(e.code);
  const d = (e.details ?? {}) as { user_id?: string; reason?: string };
  const dup = "company.staff.create.duplicateActive";
  if (code === "USERNAME_TAKEN") return { key: dup, field: "username" };
  if (code === "EMAIL_TAKEN") return { key: dup, field: "email" };
  if (code === "STAFF_LEFT_EXISTS")
    return {
      key: "company.errors.STAFF_LEFT_EXISTS",
      ...(d.user_id ? { leftUserId: d.user_id } : {}),
    };
  const acc = accountErrorKey(code, e.status, d.reason);
  if (acc) return { key: acc };
  if (code === "STAFF_DELETE_BLOCKED") return { key: "company.staff.err.deleteBlocked" };
  if (d.reason && REJECTS.test(d.reason)) return { key: `company.staff.err.${d.reason}` };
  if (DIRECT.includes(code)) return { key: `company.errors.${code}` };
  if (code === "VERSION_CONFLICT") return { key: "company.errors.VERSION_CONFLICT" };
  if (e.status === 403 || code === "FORBIDDEN") return { key: "company.errors.FORBIDDEN" };
  return { key: "company.errors.UNKNOWN" };
}

export type FormField = "name" | "username" | "email" | "dept" | "roleId" | "manager";
export type StaffFormErrs = {
  fields: Partial<Record<FormField, string>>;
  alert?: string;
  leftUserId?: string;
};
const ISSUE_FIELD: Record<string, FormField> = {
  display_name: "name",
  username: "username",
  email: "email",
  role_id: "roleId",
  department_id: "dept",
  manager_id: "manager",
};
const REASON_FIELD: Record<string, FormField> = {
  manager_cycle: "manager",
  manager_not_head: "manager",
  member_is_head: "dept",
};
const ISSUE_KEY: Record<FormField, (code: string) => string> = {
  name: (c) =>
    c === "too_big" ? "company.staff.create.nameTooLong" : "company.staff.create.nameRequired",
  username: () => "company.staff.create.usernameInvalid",
  email: (c) =>
    c === "invalid_type"
      ? "company.staff.create.emailRequired"
      : "company.staff.create.emailInvalid",
  roleId: () => "company.staff.create.roleRequired",
  dept: () => "company.staff.create.pickInvalid",
  manager: () => "company.staff.create.pickInvalid",
};
type FormDetails = {
  issues?: { path?: (string | number)[]; code?: string }[];
  reason?: string;
  field?: string;
};
const UNKNOWN_ERR: StaffFormErrs = { fields: {}, alert: "company.errors.UNKNOWN" };
const NOT_FOUND_ERR: StaffFormErrs = { fields: {}, alert: "company.staff.create.notFound" };
/** VALIDATION_ERROR: `reason` ⇒ ô theo lý do; `issues` có tên ô ⇒ dưới ô; có ô không rõ ⇒ alert. */
function validationFields(d: FormDetails): StaffFormErrs {
  const rf = d.reason ? REASON_FIELD[d.reason] : undefined;
  if (rf) return { fields: { [rf]: `company.staff.err.${d.reason}` } };
  const fields: Partial<Record<FormField, string>> = {};
  let rest = false;
  for (const i of d.issues ?? []) {
    const f = ISSUE_FIELD[String(i.path?.[0])];
    if (!f) rest = true;
    else fields[f] ??= ISSUE_KEY[f](i.code ?? "");
  }
  return !rest && Object.keys(fields).length > 0 ? { fields } : UNKNOWN_ERR;
}
/** CR-197 mục 7, R2: lỗi máy chủ khi tạo ⇒ dưới từng ô; không rõ ô ⇒ khối alert (dữ liệu đã nhập giữ nguyên). */
export function staffFormErrors(e: unknown): StaffFormErrs {
  if (!(e instanceof ApiError)) return UNKNOWN_ERR;
  const code = String(e.code);
  const d = (e.details ?? {}) as FormDetails;
  if (code === "VALIDATION_ERROR") return validationFields(d);
  if (code === "EMAIL_REQUIRED") return { fields: { email: "company.staff.create.emailRequired" } };
  if (code === "INVALID_REFERENCE" && d.field === "role_id")
    return { fields: { roleId: "company.staff.create.roleInvalid" } };
  if (code === "INVALID_REFERENCE" || code === "NOT_FOUND") return NOT_FOUND_ERR;
  const m = staffErrorKey(e);
  if (m.leftUserId) return { fields: {}, leftUserId: m.leftUserId };
  if (m.field) return { fields: { [m.field]: m.key } };
  return { fields: {}, alert: m.key };
}

// ---- Cho nghỉ việc ----
const BLOCKER_CODES = [
  "RECEIVER_IS_STARTER",
  "ALL_VOTE_TASK",
  "RECEIVER_ALREADY_ASSIGNED",
  "RECEIVER_NO_CONTRACTS",
  "EMAIL_REQUIRED",
  "LAST_STAFF_ADMIN",
  "LAST_PERM_ADMIN",
  "RECEIVER_INVALID",
] as const;
/** Mã chặn → hai khoá chữ: vì sao + cách xử lý (mã lạ ⇒ UNKNOWN). */
export function blockerKeys(reason: string): { why: string; todo: string } {
  const c = (BLOCKER_CODES as readonly string[]).includes(reason) ? reason : "UNKNOWN";
  return { why: `company.offboard.blocker.${c}.why`, todo: `company.offboard.blocker.${c}.todo` };
}
export const kindKey = (k: OffboardItemKind) => `company.offboard.kind.${k}`;
/** Gom danh sách chặn theo (loại, mã) để mỗi dòng nói «N mục». */
export function groupBlockers(b: OffboardBlockedDetails["blockers"]) {
  const m = new Map<string, { kind: OffboardItemKind; reason: string; count: number }>();
  for (const x of b) {
    const k = `${x.kind}|${x.reason}`;
    const cur = m.get(k);
    if (cur) cur.count += 1;
    else m.set(k, { kind: x.kind, reason: x.reason, count: 1 });
  }
  return [...m.values()];
}
export const blockedDetails = (e: unknown): OffboardBlockedDetails["blockers"] | null =>
  e instanceof ApiError && String(e.code) === "OFFBOARD_BLOCKED"
    ? (((e.details ?? {}) as Partial<OffboardBlockedDetails>).blockers ?? [])
    : null;
/** Số việc đã chuyển theo loại (bỏ loại 0), thứ tự cố định. */
export const movedParts = (moved: readonly { kind: OffboardItemKind; count: number }[]) =>
  OFFBOARD_ITEM_KINDS.flatMap((k) => {
    const n = moved.filter((m) => m.kind === k).reduce((s, m) => s + m.count, 0);
    return n > 0 ? [{ kind: k, count: n }] : [];
  });

// ---- Hộp Cho nghỉ việc ----
/** Có việc để chuyển ⇒ phải chọn người nhận. Không có ⇒ người thao tác đứng tên (server luôn ghi một người nhận); người Evolu/tự cho mình nghỉ vẫn phải chọn. */
export function receiverRule(i: {
  loaded: boolean;
  movable: number;
  selfId?: string | undefined;
  leaverId?: string | undefined;
  platform: boolean;
}): { nothing: boolean; fallback: string; needPick: boolean } {
  const nothing = i.loaded && i.movable === 0;
  const fallback = i.selfId && i.selfId !== i.leaverId && !i.platform ? i.selfId : "";
  return { nothing, fallback, needPick: !nothing || !fallback };
}
