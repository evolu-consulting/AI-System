// CR-196 A6 · đọc mức 4 khu vực từ DB (nguồn: admin.user_area_levels) và đếm quản trị còn lại. Một câu mỗi việc.
import type { AreaLevels } from "@ai/contracts/company";
import { type Tx, tenants } from "@ai/db";
import { eq, sql } from "drizzle-orm";

export type GuardRow = { active: boolean; kind: string; levels: AreaLevels | null };

/** Một câu: trạng thái người + mức (null khi chưa có nhóm quyền). Không thấy người ⇒ null. */
export async function findGuardRow(
  tx: Tx,
  tenantId: string,
  userId: string,
): Promise<GuardRow | null> {
  const rows = (await tx.execute(sql`
    select u.active, u.kind, l.contracts, l.staff, l.perm, l.task
    from admin.users u
    left join lateral admin.user_area_levels(u.tenant_id, u.id) l on true
    where u.tenant_id = ${tenantId} and u.id = ${userId}`)) as unknown as (AreaLevels & {
    active: boolean;
    kind: string;
  })[];
  const r = rows[0];
  if (!r) return null;
  const has = r.contracts !== null && r.contracts !== undefined;
  const levels = has
    ? { contracts: r.contracts, staff: r.staff, perm: r.perm, task: r.task }
    : null;
  return { active: r.active, kind: r.kind, levels };
}

export type MeCompanyRow = { roleId: string; name: Record<string, string>; levels: AreaLevels };

/** Khối `company` của /auth/me; người chưa có nhóm ⇒ null. */
export async function findMeCompany(
  tx: Tx,
  tenantId: string,
  userId: string,
): Promise<MeCompanyRow | null> {
  const rows = (await tx.execute(sql`
    select cr.id, cr.name, cr.contracts_level as contracts, cr.staff_level as staff,
           cr.perm_level as perm, cr.task_level as task
    from admin.users u
    join admin.company_roles cr on cr.tenant_id = u.tenant_id and cr.id = u.company_role_id
    where u.tenant_id = ${tenantId} and u.id = ${userId}`)) as unknown as (AreaLevels & {
    id: string;
    name: Record<string, string>;
  })[];
  const r = rows[0];
  if (!r) return null;
  const levels = { contracts: r.contracts, staff: r.staff, perm: r.perm, task: r.task };
  return { roleId: r.id, name: r.name, levels };
}

/** Khoá hàng tenant bằng NO KEY UPDATE (như users.service: FOR UPDATE deadlock với INSERT refresh_tokens). */
export async function lockTenantRow(tx: Tx, tenantId: string): Promise<void> {
  await tx
    .select({ id: tenants.id })
    .from(tenants)
    .where(eq(tenants.id, tenantId))
    .for("no key update");
}

/** Số người đang làm (nội bộ, không platform_admin) có Phân quyền/Nhân viên: Quản trị — một câu. */
export async function countAreaAdmins(
  tx: Tx,
  tenantId: string,
): Promise<{ perm: number; staff: number }> {
  const rows = (await tx.execute(sql`
    select (count(*) filter (where cr.perm_level = 'admin'))::int as perm,
           (count(*) filter (where cr.staff_level = 'admin'))::int as staff
    from admin.users u
    join admin.company_roles cr on cr.tenant_id = u.tenant_id and cr.id = u.company_role_id
    where u.tenant_id = ${tenantId} and u.active and u.kind = 'internal'
      and u.role <> 'platform_admin'`)) as unknown as { perm: number; staff: number }[];
  return { perm: rows[0]?.perm ?? 0, staff: rows[0]?.staff ?? 0 };
}
