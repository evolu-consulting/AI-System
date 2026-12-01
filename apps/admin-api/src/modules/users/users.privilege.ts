// CR-196 A9 fix (Q4): «Nhân viên: Quản trị» KHÔNG được nâng quyền — chỉ người có Phân quyền: Quản trị (hoặc Evolu) được tạo/đụng
// tài khoản quản trị. Mức đọc từ DB mỗi lần (không tin JWT), như requireArea.
import type { Tx } from "@ai/db";
import { appError, companyError } from "../../lib/errors";
import { assertAccountAllowed, findGuardRow } from "../company/public";
import type { UserRow } from "./users.repo";
import { type Actor, isSupportTarget } from "./users.rules";

export async function isPermAdmin(tx: Tx, a: Actor): Promise<boolean> {
  if (a.role === "platform_admin") return true;
  return (await findGuardRow(tx, a.tenantId, a.userId))?.levels?.perm === "admin";
}

/** Tạo user: không có Phân quyền: Quản trị ⇒ không được chọn nhóm, không được đặt role tenant_admin, không tạo ra người có perm=admin ⇒ 403. */
export async function assertCreatePrivilege(
  tx: Tx,
  a: Actor,
  input: { role: string; company_role_id?: string | null },
  resulting: { perm_level: string } | null,
): Promise<void> {
  const grants =
    !!input.company_role_id || input.role === "tenant_admin" || resulting?.perm_level === "admin";
  if (grants && !(await isPermAdmin(tx, a))) throw appError("FORBIDDEN");
}

/** Ghi lên người đang là quản trị (role suy ra ⇔ perm=admin) mà không có Phân quyền: Quản trị ⇒ 403. */
export async function assertTargetPrivilege(
  tx: Tx,
  a: Actor,
  target: { role: string },
): Promise<void> {
  if (target.role === "tenant_admin" && !(await isPermAdmin(tx, a))) throw appError("FORBIDDEN");
}

/**
 * CR-196 Q11 (sau `lockTarget`, cùng tx): người nội bộ + người gọi không phải Evolu ⇒ cùng một luật với API công ty
 * (`assertAccountAllowed`: đã nghỉ, người gọi bị khoá/thiếu Phân quyền: Quản trị, quản trị công ty). Đối tác, Evolu giữ luật cũ.
 */
export async function assertReset(
  tx: Tx,
  a: Actor,
  u: UserRow,
  supportReason?: string,
): Promise<void> {
  // CR-199 Q14: Evolu cấp lại cho nhân viên nội bộ công ty khác ⇒ bắt lý do (sau 404/tự thao tác, trước mọi ghi).
  if (isSupportTarget(a, u) && supportReason === undefined) throw companyError("REASON_REQUIRED");
  if (u.kind !== "internal" || a.role === "platform_admin") return;
  await assertAccountAllowed(tx, a.tenantId, { id: a.userId, platform: false }, u.id);
}
