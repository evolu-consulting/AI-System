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
      u.role = 'platform_admin' as platform, u.display_name as name, cr.staff_level, cr.contracts_level,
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
      contractsLevel: r.contracts_level,
    });
    if (r.is_manager) managerId = r.id;
  }
  return { byId, managerId };
}

/** Khoá + thu hồi phiên + audit + bump + NOTIFY (một câu). Lỗi nghiệp vụ ⇒ `{ code }`, lỗi khác ném lại. */
export async function offboardLock(
  tx: Tx,
  a: { tenantId: string; leaverId: string; actorId: string },
): Promise<LockCode | null> {
  try {
    await tx.execute(
      sql`select admin.offboard_lock(${a.tenantId}::uuid, ${a.leaverId}::uuid, ${a.actorId}::uuid)`,
    );
    return null;
  } catch (e) {
    const x = e as { message?: string; cause?: { message?: string } };
    const code = lockCodeOf(x.cause?.message) ?? lockCodeOf(x.message);
    if (code) return code;
    throw e;
  }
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
      dedup_key: `offboard:${a.leaverId}`,
    },
  ];
  await tx.execute(sql`select notify.enqueue(${BELL_SOURCE}, ${JSON.stringify(batch)}::jsonb)`);
}
