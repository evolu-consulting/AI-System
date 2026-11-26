// CR-196 A5 · gieo nhóm quyền công ty + nối Hợp đồng. Mỗi hàm MỘT câu SQL cố định, theo tập (tham số mảng/JSON), idempotent.
// Import trực tiếp (không qua public.ts) để tránh vòng users ⇄ company.
import type { Tx } from "@ai/db";
import { type SQL, sql } from "drizzle-orm";

const run = async <T>(tx: Tx, q: SQL): Promise<T[]> => (await tx.execute(q)) as unknown as T[];
const uuids = (xs: readonly string[]) => sql`${`{${xs.join(",")}}`}::uuid[]`;

/** 3 nhóm mặc định cho các công ty (đã có ⇒ bỏ qua). Trả số nhóm mới. */
export async function seedCompanyRoles(tx: Tx, tenantIds: readonly string[]): Promise<number> {
  if (tenantIds.length === 0) return 0;
  const [r] = await run<{ n: number }>(
    tx,
    sql`select coalesce(sum(admin.seed_company_roles(t)), 0)::int as n from unnest(${uuids(tenantIds)}) as t`,
  );
  return r?.n ?? 0;
}

/** Id nhóm mặc định (manager|staff|viewer) của công ty — null nếu chưa gieo. */
export async function companyRoleIdByKey(
  tx: Tx,
  tenantId: string,
  key: string,
): Promise<string | null> {
  const [r] = await run<{ id: string }>(
    tx,
    sql`select id from admin.company_roles where tenant_id = ${tenantId}::uuid and key = ${key}`,
  );
  return r?.id ?? null;
}

export type CompanyRoleRow = { id: string; key: string; perm_level: string };

/** Nhóm theo id, cùng công ty (khác công ty ⇒ không thấy). */
export async function findCompanyRole(
  tx: Tx,
  tenantId: string,
  id: string,
): Promise<CompanyRoleRow | null> {
  const [r] = await run<CompanyRoleRow>(
    tx,
    sql`select id, key, perm_level from admin.company_roles where tenant_id = ${tenantId}::uuid and id = ${id}::uuid`,
  );
  return r ?? null;
}

/**
 * Nối nhóm mặc định → vai app mặc định của contracts (manager→owner, staff→editor, viewer→viewer, contract-manager→owner);
 * chỉ nối khi chưa nối. Gọi sau khi vai app của gói đã có. Trả số nhóm vừa nối.
 */
export async function linkContractsRoles(tx: Tx, tenantIds: readonly string[]): Promise<number> {
  if (tenantIds.length === 0) return 0;
  const rows = await run<{ id: string }>(
    tx,
    sql`update admin.company_roles cr set contracts_role_id = ar.id
      from admin.app_roles ar
      where cr.tenant_id = any(${uuids(tenantIds)}) and cr.contracts_role_id is null
        and (cr.is_default or cr.key = 'contract-manager')
        and ar.tenant_id = cr.tenant_id and ar.pack = 'contracts' and ar.is_default
        and ar.key = case cr.key when 'manager' then 'owner' when 'contract-manager' then 'owner'
          when 'staff' then 'editor' else 'viewer' end
      returning cr.id`,
  );
  return rows.length;
}

export type AddedMembers = { groupId: string; groupKey: string; usernames: string[] };

/**
 * Người nội bộ đang hoạt động vào group contracts theo `contracts_role_id` của nhóm quyền mình (nhóm mức Không ⇒ không group).
 * `userIds` vắng ⇒ mọi người của công ty. Chỉ khi công ty đang có entitlement contracts. Trùng ⇒ bỏ qua.
 */
export async function addUsersToContractsGroups(
  tx: Tx,
  g: { tenantId: string; actorId: string; userIds?: readonly string[] },
): Promise<AddedMembers[]> {
  const only = g.userIds ? sql`and u.id = any(${uuids(g.userIds)})` : sql``;
  const rows = await run<{ group_id: string; key: string; username: string }>(
    tx,
    sql`with ins as (
        insert into admin.group_members (tenant_id, group_id, user_id, added_by)
        select ${g.tenantId}::uuid, ar.group_id, u.id, ${g.actorId}::uuid
        from admin.users u
        join admin.company_roles cr on cr.tenant_id = u.tenant_id and cr.id = u.company_role_id
        join admin.app_roles ar on ar.tenant_id = cr.tenant_id and ar.id = cr.contracts_role_id and ar.pack = 'contracts'
          and cr.contracts_level <> 'none'
        where u.tenant_id = ${g.tenantId}::uuid and u.kind = 'internal' and u.active and u.deactivated_at is null
          and not u.locked_by_tenant ${only}
          and exists (select 1 from admin.feature_entitlements e join admin.features f on f.id = e.feature_id
            where e.tenant_id = u.tenant_id and e.revoked_at is null and f.key = 'contracts-read')
        order by ar.group_id, u.id
        on conflict (group_id, user_id) do nothing
        returning group_id, user_id)
      select ins.group_id, gr.key, u.username from ins join admin.groups gr on gr.id = ins.group_id
        join admin.users u on u.id = ins.user_id order by gr.key, u.username`,
  );
  const by = new Map<string, AddedMembers>();
  for (const r of rows) {
    const e = by.get(r.group_id) ?? { groupId: r.group_id, groupKey: r.key, usernames: [] };
    e.usernames.push(r.username);
    by.set(r.group_id, e);
  }
  return [...by.values()];
}
