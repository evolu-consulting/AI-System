// CR-196 · BR-NV-8, Q5–Q9: cấp lại mật khẩu tạm (cả người đã đăng nhập) ở CÔNG TY.
// Một tx `withScope`: lockAreaAdmins (tenant NO KEY UPDATE, như mọi ghi đổi nhóm quyền/quản trị) → khoá hàng người → đọc
// mức THẬT của cả hai (một câu) → kiểm luật → ghi. Đổi nhóm quyền cần cùng khoá tenant nên không chen được giữa kiểm và ghi.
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
import type { StaffCall } from "./staff.service";

const isPlatform = (c: StaffCall) => c.actor.role === "platform_admin";

/** Lý do từ chối → lỗi HTTP (mã chuẩn có sẵn; chỉ protected/higher/unknown dùng mã mới ACCOUNT_ACTION_DENIED). */
function denyError(d: AccountDenial): Error {
  switch (d) {
    case "not_found":
      return appError("NOT_FOUND");
    case "self":
      return appError("SELF_ACTION_FORBIDDEN");
    case "left":
      return appError("VALIDATION_ERROR", { reason: "staff_left" });
    case "no_staff_admin":
      return appError("FORBIDDEN");
    case "protected":
      return companyError("ACCOUNT_ACTION_DENIED", { reason: "protected" });
    case "higher":
      return companyError("ACCOUNT_ACTION_DENIED", { reason: "higher_level" });
    case "unknown_level":
      return companyError("ACCOUNT_ACTION_DENIED", { reason: "unknown_level" });
  }
}

/** Người gọi dạng luật: người Evolu không so mức; người khác: mức thật đọc từ DB cùng câu với đối tượng. */
function actorOf(c: StaffCall, rows: repo.AccountRow[]): AccountActor {
  const platform = isPlatform(c);
  const mine = rows.find((r) => r.id === c.actor.userId);
  return {
    id: c.actor.userId,
    platform,
    levels: platform ? null : (mine?.levels ?? null),
    contracts: platform ? [] : (mine?.contractsReal ?? []),
  };
}

/**
 * Cờ `can_*` cho một trang: MỘT câu `accountFacts` cho cả trang + người gọi (số câu không phụ thuộc số hàng).
 * Người gọi không có Nhân viên: Quản trị ⇒ mọi cờ false.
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
  const canAny = actor.platform || actor.levels?.staff === "admin";
  const items = list.items.map((i) => {
    const row = byId.get(i.user_id);
    const ok = canAny && row !== undefined && accountDenial(actor, row) === null;
    return { ...i, can_reset_password: ok };
  });
  return { items, total: list.total, counts: list.counts };
}

/** Khoá + kiểm luật trong tx hiện tại; trả hàng đối tượng. */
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
