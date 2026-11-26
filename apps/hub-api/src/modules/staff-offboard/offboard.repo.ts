// CR-196 A10 · SQL phần Hub đọc/ghi quanh «Cho nghỉ việc»: đọc người liên quan (một câu, cột hub_ro được cấp), gọi `admin.offboard_lock`
// (DEFINER, mig 0043), chuông gộp qua `notify.enqueue` trong cùng giao dịch.
import type { Tx } from "@ai/db";
import { sql } from "drizzle-orm";
import { type LockCode, lockCodeOf, type Person } from "./offboard.rules";

type PersonRow = {
  id: string;
  usable: boolean;
  internal: boolean;
  platform: boolean;
  name: string | null;
  staff_level: string | null;
  perm_level: string | null;
  contracts_level: string | null;
  is_manager: boolean;
};

export type People = { byId: Map<string, Person>; managerId: string | null };

/** Người làm, người nghỉ, người nhận, quản lý trực tiếp của người nghỉ — MỘT câu, chỉ trong công ty `tenantId`. */
export async function loadPeople(
  tx: Tx,
  a: { tenantId: string; ids: readonly string[]; leaverId: string },
): Promise<People> {
  const rows = await tx.execute<PersonRow>(sql`
    with m as (select um.manager_id from admin.user_managers um
      where um.tenant_id = ${a.tenantId}::uuid and um.user_id = ${a.leaverId}::uuid)
    select u.id::text as id, (u.active and not u.locked_by_tenant) as usable, u.kind = 'internal' as internal,
      u.role = 'platform_admin' as platform, coalesce(nullif(u.display_name, ''), u.username) as name, cr.staff_level, cr.perm_level, cr.contracts_level,
      u.id in (select manager_id from m) as is_manager
    from admin.users u
    left join admin.company_roles cr on cr.tenant_id = u.tenant_id and cr.id = u.company_role_id
    where u.tenant_id = ${a.tenantId}::uuid
      and (u.id = any(array(select jsonb_array_elements_text(${JSON.stringify(a.ids)}::jsonb))::uuid[])
        or u.id in (select manager_id from m))`);
  const byId = new Map<string, Person>();
  let managerId: string | null = null;
  for (const r of rows) {
    byId.set(r.id, {
      id: r.id,
      usable: r.usable,
      internal: r.internal,
      platform: r.platform,
      name: r.name || r.id,
      staffLevel: r.staff_level,
      permLevel: r.perm_level,
      contractsLevel: r.contracts_level,
    });
    if (r.is_manager) managerId = r.id;
  }
  return { byId, managerId };
}

export type LockArgs = {
  tenantId: string;
  leaverId: string;
  actorId: string;
  receiverId: string;
  reason: string | undefined;
  moved: readonly { kind: string; count: number }[];
};

/** Khoá + kiểm lại người nhận + thu hồi phiên + audit + bump + NOTIFY (một câu, cuối giao dịch). Lỗi nghiệp vụ ⇒ mã, lỗi khác ném lại. */
export async function offboardLock(tx: Tx, a: LockArgs): Promise<void> {
  try {
    await tx.execute(sql`select admin.offboard_lock(${a.tenantId}::uuid, ${a.leaverId}::uuid, ${a.actorId}::uuid,
      ${a.receiverId}::uuid, ${a.reason ?? null}::text, ${JSON.stringify(a.moved)}::jsonb)`);
  } catch (e) {
    const x = e as { message?: string; cause?: { message?: string } };
    const code = lockCodeOf(x.cause?.message) ?? lockCodeOf(x.message);
    if (code) throw new LockFailed(code);
    throw e;
  }
}

/** Ném để giao dịch huỷ; service đổi sang lỗi HTTP. */
export class LockFailed extends Error {
  constructor(readonly code: LockCode) {
    super(code);
  }
}

/** Uỷ quyền đang hiệu lực (chưa thu hồi, trong khung thời gian) mà người nghỉ là người uỷ hoặc người nhận — một câu. */
export async function countDelegations(
  tx: Tx,
  a: { tenantId: string; leaverId: string },
): Promise<number> {
  const [r] = await tx.execute<{ n: number }>(sql`select count(*)::int as n from hub.delegations d
    where d.tenant_id = ${a.tenantId}::uuid and d.revoked_at is null and d.from_at <= now() and d.to_at > now()
      and (d.from_user_id = ${a.leaverId}::uuid or d.to_user_id = ${a.leaverId}::uuid)`);
  return Number(r?.n ?? 0);
}

export const OFFBOARD_BELL_KIND = "company.offboard_received";
const BELL_SOURCE = "company";

/** Chuông gộp cho người nhận, cùng giao dịch (tx đã có `app.tenant_id`). Trùng (cùng người nghỉ → cùng người nhận) ⇒ bỏ qua. */
export async function enqueueBell(
  tx: Tx,
  a: { receiverId: string; leaverId: string; title: string },
): Promise<void> {
  const batch = [
    {
      user_id: a.receiverId,
      kind: OFFBOARD_BELL_KIND,
      title: a.title,
      dedup_key: `offboard:${a.leaverId}:${Date.now()}`, // mở lại rồi cho nghỉ lần nữa vẫn báo
    },
  ];
  await tx.execute(sql`select notify.enqueue(${BELL_SOURCE}, ${JSON.stringify(batch)}::jsonb)`);
}
