// CR-196 · BR-NV-8, Q5, Q7, Q9, Q11: cấp lại mật khẩu tạm (cả người đã đăng nhập) ở CÔNG TY.
// Một tx `withScope`: lockAreaAdmins (tenant NO KEY UPDATE, như mọi ghi đổi nhóm quyền/quản trị) → khoá hàng người → đọc
// nhóm quyền THẬT của cả hai (một câu) → kiểm luật → ghi. Đổi nhóm quyền cần cùng khoá tenant nên không chen được giữa kiểm và ghi.
import { randomBytes } from "node:crypto";
import type { StaffRow } from "@ai/contracts/company";
import { hashPassword, type Tx, withScope } from "@ai/db";
import { recordAudit } from "../../lib/audit/audit.write";
import { appError, companyError } from "../../lib/errors";
import { generateTempPassword } from "../auth/auth.rules";
import { revokeUserSessions } from "../auth/auth.service";
import { tenantOf } from "../org/org.shared";
import * as users from "../users/public";
import { toUser, userAudit } from "../users/users.dto";
import { lockAreaAdmins } from "./company.service";
import * as repo from "./staff.repo";
import { type AccountActor, type AccountDenial, accountDenial } from "./staff.rules";
import type { StaffCall } from "./staff.types";

const isPlatform = (c: StaffCall) => c.actor.role === "platform_admin";

/** Lý do từ chối → lỗi HTTP (mã chuẩn có sẵn; chỉ `protected` dùng mã mới ACCOUNT_ACTION_DENIED). */
function denyError(d: AccountDenial): Error {
  switch (d) {
    case "not_found":
      return appError("NOT_FOUND");
    case "self":
      return appError("SELF_ACTION_FORBIDDEN");
    case "left":
      return appError("VALIDATION_ERROR", { reason: "staff_left" });
    case "no_perm_admin":
      return appError("FORBIDDEN");
    case "protected":
      return companyError("ACCOUNT_ACTION_DENIED", { reason: "protected" });
  }
}

/** Người gọi dạng luật: người Evolu không so quyền; người khác: nhóm quyền THẬT đọc từ DB cùng câu với đối tượng (không tin JWT). */
function actorOf(c: StaffCall, rows: repo.AccountRow[]): AccountActor {
  const platform = isPlatform(c);
  const mine = rows.find((r) => r.id === c.actor.userId);
  return {
    id: c.actor.userId,
    platform,
    active: platform || mine?.active === true,
    levels: platform ? null : (mine?.levels ?? null),
  };
}

/**
 * Cờ `can_*` cho một trang: MỘT câu `accountFacts` cho cả trang + người gọi (số câu không phụ thuộc số hàng).
 * Cùng `accountDenial` với POST; người gọi không phải quản trị công ty ⇒ mọi cờ false.
 */
export async function withAccountFlags(
  tx: Tx,
  c: StaffCall,
  t: string,
  list: repo.StaffListRaw,
): Promise<{ items: StaffRow[]; total: number; counts: repo.StaffListRaw["counts"] }> {
  const ids = list.items.map((i) => i.user_id);
  const rows = await repo.accountFacts(tx, t, isPlatform(c) ? ids : [...ids, c.actor.userId]);
  const actor = actorOf(c, rows);
  const byId = new Map(rows.map((r) => [r.id, r]));
  const items = list.items.map((i) => {
    const row = byId.get(i.user_id);
    return { ...i, can_reset_password: row !== undefined && accountDenial(actor, row) === null };
  });
  return { items, total: list.total, counts: list.counts };
}

/** Khoá + kiểm luật trong tx hiện tại: tenant (lockAreaAdmins) → hàng người → đọc DB một câu → `accountDenial`. */
async function guarded(tx: Tx, c: StaffCall, t: string, id: string): Promise<void> {
  await lockAreaAdmins(tx, t);
  if (!(await repo.lockStaff(tx, t, id))) throw appError("NOT_FOUND");
  const rows = await repo.accountFacts(tx, t, isPlatform(c) ? [id] : [id, c.actor.userId]);
  const target = rows.find((r) => r.id === id);
  if (!target) throw appError("NOT_FOUND");
  const denial = accountDenial(actorOf(c, rows), target);
  if (denial) throw denyError(denial);
}

/** Q5: mật khẩu tạm mới (hiện một lần), bắt đổi ở lần đăng nhập kế, thu hồi mọi phiên, xoá khoá tạm. */
export async function resetStaffPassword(
  c: StaffCall,
  q: string | undefined,
  id: string,
): Promise<{ temp_password: string }> {
  const t = tenantOf(c, q, "write");
  const pw = generateTempPassword((n) => randomBytes(n));
  const passwordHash = await hashPassword(pw);
  await withScope(c.ctx.db, c.scope, async (tx) => {
    await guarded(tx, c, t, id);
    const before = await users.findUserRow(tx, t, id);
    if (!before) throw appError("NOT_FOUND");
    const set = { passwordHash, mustChangePassword: true, failedLogins: 0, lockedUntil: null };
    await users.updateUser(tx, before, { ...set, passwordChanged: true }, { by: c.actor.userId });
    await revokeUserSessions(tx, { tenantId: t, userId: id, reason: "password_reset" });
    const after = await users.findUserRow(tx, t, id);
    if (!after) throw appError("NOT_FOUND");
    const e = userAudit("update", toUser(before), toUser(after), { password_reset: true });
    await recordAudit(tx, { ...e, actorId: c.actor.userId, supportReason: c.supportReason });
  });
  return { temp_password: pw };
}
