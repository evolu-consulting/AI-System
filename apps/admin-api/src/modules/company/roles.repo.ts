// CR-196 A7 · SQL nhóm quyền công ty. Mỗi hàm MỘT câu cố định, theo tập (không vòng lặp hàng). Thứ tự khoá (người gọi đã khoá
// tenant): company_roles → users → app_roles/group_members.
import type { AreaLevels, ContractsLevel } from "@ai/contracts/company";
import type { Tx } from "@ai/db";
import { type SQL, sql } from "drizzle-orm";

const run = async <T>(tx: Tx, q: SQL): Promise<T[]> => (await tx.execute(q)) as unknown as T[];

export const ROLE_NAME_INDEX = "company_roles_tenant_name_uq";

export type RoleRow = {
  id: string;
  key: string;
  name: Record<string, string>;
  is_default: boolean;
  contracts: ContractsLevel;
  staff: AreaLevels["staff"];
  perm: AreaLevels["perm"];
  task: AreaLevels["task"];
  version: number;
  updated_at: Date | string;
  member_count: number;
  active_count: number;
};

const COLS = sql`cr.id, cr.key, cr.name, cr.is_default, cr.contracts_level as contracts, cr.staff_level as staff,
  cr.perm_level as perm, cr.task_level as task, cr.version, cr.updated_at,
  (select count(*) from admin.users u where u.tenant_id = cr.tenant_id and u.company_role_id = cr.id)::int as member_count,
  (select count(*) from admin.users u where u.tenant_id = cr.tenant_id and u.company_role_id = cr.id and u.kind = 'internal'
    and u.active and u.deactivated_at is null and not u.locked_by_tenant)::int as active_count`;

/** Danh sách (hoặc một nhóm khi có `id`): mặc định trước, rồi theo tên. Đếm người dùng index users_company_role_idx. */
export function selectRoles(tx: Tx, t: string, max: number, id?: string): Promise<RoleRow[]> {
  const only = id ? sql`and cr.id = ${id}::uuid` : sql``;
  return run<RoleRow>(
    tx,
    sql`select ${COLS} from admin.company_roles cr where cr.tenant_id = ${t}::uuid ${only}
      order by cr.is_default desc, array_position(array['manager','staff','viewer'], cr.key), lower(cr.name->>'vi')
      limit ${max}`,
  );
}

/** Khoá entitlement Hợp đồng còn hiệu lực của công ty (để tính trần). */
export async function contractsEntitledKeys(tx: Tx, t: string): Promise<string[]> {
  const [r] = await run<{ keys: string[] | null }>(
    tx,
    sql`select array_agg(f.key) as keys from admin.feature_entitlements e
      join admin.features f on f.id = e.feature_id
      where e.tenant_id = ${t}::uuid and e.revoked_at is null and f.key like 'contracts-%'`,
  );
  return r?.keys ?? [];
}

export type LockedRole = RoleRow & {
  contracts_role_id: string | null;
  ar_group_id: string | null;
  ar_default: boolean | null;
  ar_refs: number;
};

/** Khoá nhóm (FOR NO KEY UPDATE) + vai app Hợp đồng đang nối và số nhóm cùng nối vai đó. Khác công ty ⇒ null. */
export async function lockRole(tx: Tx, t: string, id: string): Promise<LockedRole | null> {
  const [r] = await run<LockedRole>(
    tx,
    sql`select ${COLS}, cr.contracts_role_id, ar.group_id as ar_group_id, ar.is_default as ar_default,
        (select count(*) from admin.company_roles o where o.tenant_id = cr.tenant_id
          and o.contracts_role_id = cr.contracts_role_id)::int as ar_refs
      from admin.company_roles cr
      left join admin.app_roles ar on ar.tenant_id = cr.tenant_id and ar.id = cr.contracts_role_id
      where cr.tenant_id = ${t}::uuid and cr.id = ${id}::uuid
      for no key update of cr`,
  );
  return r ?? null;
}

/** Id vai app mặc định Hợp đồng theo bucket (null ⇒ NULL). */
const bucketId = (t: string, key: string | null) =>
  sql`(select ar.id from admin.app_roles ar where ar.tenant_id = ${t}::uuid and ar.pack = 'contracts'
    and ar.is_default and ar.key = ${key}::text)`;

/** Chèn nhóm công ty tạo, nối bucket theo mức; quá `max` nhóm ⇒ null. */
export async function insertRole(
  tx: Tx,
  t: string,
  r: {
    id: string;
    key: string;
    name: Record<string, string>;
    levels: AreaLevels;
    bucket: string | null;
  },
  max: number,
): Promise<{ id: string } | null> {
  const [row] = await run<{ id: string }>(
    tx,
    sql`insert into admin.company_roles (id, tenant_id, key, name, contracts_level, contracts_role_id,
        staff_level, perm_level, task_level)
      select ${r.id}::uuid, ${t}::uuid, ${r.key}, ${JSON.stringify(r.name)}::jsonb, ${r.levels.contracts},
        ${bucketId(t, r.bucket)}, ${r.levels.staff}, ${r.levels.perm}, ${r.levels.task}
      where (select count(*) from admin.company_roles where tenant_id = ${t}::uuid) < ${max}
      returning id`,
  );
  return row ?? null;
}

/** Sửa tên/mức; `link.set` ⇒ nối lại bucket. Tăng version. Trigger 2 (0041) cập nhật users.role khi perm đổi. */
export async function updateRole(
  tx: Tx,
  t: string,
  id: string,
  s: {
    name?: Record<string, string>;
    levels?: AreaLevels;
    link: { set: boolean; bucket: string | null };
  },
): Promise<void> {
  const name = s.name ? JSON.stringify(s.name) : null;
  const l = s.levels;
  await tx.execute(sql`update admin.company_roles set
      name = coalesce(${name}::jsonb, name),
      contracts_level = coalesce(${l?.contracts ?? null}::text, contracts_level),
      staff_level = coalesce(${l?.staff ?? null}::text, staff_level),
      perm_level = coalesce(${l?.perm ?? null}::text, perm_level),
      task_level = coalesce(${l?.task ?? null}::text, task_level),
      contracts_role_id = case when ${s.link.set} then ${bucketId(t, s.link.bucket)} else contracts_role_id end,
      version = version + 1, updated_at = now()
    where tenant_id = ${t}::uuid and id = ${id}::uuid`);
}

export async function deleteRole(tx: Tx, t: string, id: string): Promise<void> {
  await tx.execute(
    sql`delete from admin.company_roles where tenant_id = ${t}::uuid and id = ${id}::uuid`,
  );
}

/** Nhóm đích (FOR SHARE, trước khi khoá người) — khác công ty ⇒ null. */
export async function shareRole(
  tx: Tx,
  t: string,
  id: string,
): Promise<{ id: string; name: Record<string, string>; perm_level: string } | null> {
  const [r] = await run<{ id: string; name: Record<string, string>; perm_level: string }>(
    tx,
    sql`select id, name, perm_level from admin.company_roles where tenant_id = ${t}::uuid and id = ${id}::uuid for share`,
  );
  return r ?? null;
}

export type MemberRow = {
  username: string;
  email: string | null;
  role_id: string | null;
  role_name: Record<string, string> | null;
};

/** Người nội bộ đang làm của công ty (FOR NO KEY UPDATE) + nhóm hiện tại. */
export async function lockMember(tx: Tx, t: string, userId: string): Promise<MemberRow | null> {
  const [r] = await run<MemberRow>(
    tx,
    sql`select u.username, u.email, u.company_role_id as role_id, cr.name as role_name
      from admin.users u
      left join admin.company_roles cr on cr.tenant_id = u.tenant_id and cr.id = u.company_role_id
      where u.tenant_id = ${t}::uuid and u.id = ${userId}::uuid and u.kind = 'internal' and u.active
      for no key update of u`,
  );
  return r ?? null;
}

/** Gán nhóm; trigger 1 (0041) suy users.role. */
export async function setMemberRole(
  tx: Tx,
  t: string,
  a: { userId: string; roleId: string; actorId: string },
): Promise<void> {
  const userId = a.userId;
  await tx.execute(sql`update admin.users set company_role_id = ${a.roleId}::uuid, version = version + 1,
      updated_at = now(), updated_by = ${a.actorId}::uuid
    where tenant_id = ${t}::uuid and id = ${userId}::uuid`);
}

export type SyncTarget = { roleId: string; oldGroupId: string | null } | { userId: string };

/**
 * Đồng bộ group Hợp đồng theo nhóm quyền, MỘT câu (CTE xoá + chèn), không đụng người nhóm khác. Group mong muốn = group vai
 * Hợp đồng của nhóm (mức Không ⇒ không group).
 * - `roleId` (đổi mức nhóm): người của nhóm rời group CŨ của nhóm (`oldGroupId`) và group dư (backfill) có mức CAO hơn mức
 *   mới (mức Hợp đồng là nguồn, V4); group dư mức ≤ mức mới (vd group người ký) giữ nguyên.
 * - `userId` (đổi nhóm của người): rời mọi group vai Hợp đồng khác group mong muốn (dọn phần dư, plan §5.3).
 * Xoá xét mọi người; chèn chỉ người đang làm, chưa nghỉ, không bị công ty khoá (như A5 `addUsersToContractsGroups`).
 */
export async function syncContractsMembership(
  tx: Tx,
  t: string,
  actorId: string,
  who: SyncTarget,
): Promise<{ removed: number; added: number }> {
  const role = "roleId" in who ? who : null;
  const userId = "userId" in who ? who.userId : null;
  const [r] = await run<{ removed: number; added: number }>(
    tx,
    sql`with m as (
        select u.id, case when cr.contracts_level = 'none' then null else ar.group_id end as want,
          (u.active and u.deactivated_at is null and not u.locked_by_tenant) as live,
          case cr.contracts_level when 'read' then 1 when 'write' then 2 when 'admin' then 3 else 0 end as lvl
        from admin.users u
        left join admin.company_roles cr on cr.tenant_id = u.tenant_id and cr.id = u.company_role_id
        left join admin.app_roles ar on ar.tenant_id = cr.tenant_id and ar.id = cr.contracts_role_id
          and ar.pack = 'contracts'
        where u.tenant_id = ${t}::uuid and u.kind = 'internal'
          and (u.company_role_id = ${role?.roleId ?? null}::uuid or u.id = ${userId}::uuid)),
      del as (
        delete from admin.group_members gm using m, admin.app_roles x
        where gm.tenant_id = ${t}::uuid and gm.user_id = m.id and x.tenant_id = ${t}::uuid
          and x.pack = 'contracts' and x.group_id = gm.group_id and gm.group_id is distinct from m.want
          and (${role === null}::boolean or gm.group_id = ${role?.oldGroupId ?? null}::uuid
            or case x.level when 'read' then 1 when 'write' then 2 when 'admin' then 3 else 0 end > m.lvl)
        returning 1),
      ins as (
        insert into admin.group_members (tenant_id, group_id, user_id, added_by)
        select ${t}::uuid, m.want, m.id, ${actorId}::uuid from m where m.want is not null and m.live
        order by m.want, m.id
        on conflict (group_id, user_id) do nothing
        returning 1)
      select (select count(*) from del)::int as removed, (select count(*) from ins)::int as added`,
  );
  return { removed: r?.removed ?? 0, added: r?.added ?? 0 };
}

/** Số người của nhóm (kể cả đã nghỉ cũng tính khi còn đăng nhập được: chỉ người đang làm) chưa có email — M1-R16 khi nhóm thành quản trị. */
export async function countMembersWithoutEmail(tx: Tx, t: string, roleId: string): Promise<number> {
  const [r] = await run<{ n: number }>(
    tx,
    sql`select count(*)::int as n from admin.users where tenant_id = ${t}::uuid and company_role_id = ${roleId}::uuid
      and kind = 'internal' and active and (email is null or btrim(email) = '')`,
  );
  return r?.n ?? 0;
}
