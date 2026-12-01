// CR-196 Q12 · khoá + kiểm khi bật lại người dùng bằng API cũ `/admin/users/:id/unlock` (cùng luật với «Mở lại tài khoản»).
import type { Tx } from "@ai/db";
import { companyError } from "../../lib/errors";
import { assertReopenAllowed, lockAreaAdmins } from "../company/public";
import type { UserRow } from "./users.repo";
import { type Actor, isSupportTarget } from "./users.rules";

type Steps = {
  find: (tx: Tx, a: Actor, id: string) => Promise<UserRow>;
  lock: (tx: Tx, a: Actor, seen: UserRow) => Promise<UserRow>;
};

/**
 * Người nội bộ + người gọi không phải Evolu ⇒ `lockAreaAdmins` (tenant) TRƯỚC khi khoá hàng người (cùng thứ tự với «Mở lại tài
 * khoản»); sau khi khoá (cùng tx) mà đối tượng đang `active=false` ⇒ cùng luật `reopenDenial`. Người gọi là Evolu + người nội bộ
 * công ty khác + `active=false` ⇒ 409 `USE_REOPEN` (không ghi gì). Gỡ khoá tạm của người đang làm,
 * đối tác và Evolu giữ luật cũ. Trả hàng đã khoá.
 */
export async function guardUnlock(tx: Tx, a: Actor, id: string, steps: Steps): Promise<UserRow> {
  const seen = await steps.find(tx, a, id);
  const rule = seen.kind === "internal" && a.role !== "platform_admin";
  if (rule) await lockAreaAdmins(tx, seen.tenantId);
  const u = await steps.lock(tx, a, seen);
  // CR-199 Q14: Evolu bật lại người nội bộ công ty khách đang `active=false` ⇒ phải qua «Mở lại tài khoản». Kiểm trên hàng đã khoá;
  // ném ở đây, TRƯỚC mọi ghi (kể cả xoá khoá tạm Redis).
  if (!u.active && isSupportTarget(a, u)) throw companyError("USE_REOPEN");
  if (rule && !u.active)
    await assertReopenAllowed(tx, a.tenantId, { id: a.userId, platform: false }, u.id);
  return u;
}
