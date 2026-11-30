// CR-196 A9 · SQL nhân viên. Mỗi hàm MỘT câu cố định, theo tập; mọi câu lọc tenant_id (RLS vẫn áp).
import type { AreaLevels, StaffListQuery, StaffListResponse } from "@ai/contracts/company";
import type { Tx } from "@ai/db";
import { type SQL, sql } from "drizzle-orm";
import { likeArg, pgArray } from "../../lib/sql";
import type { AccountFacts } from "./staff.rules";

/** Hàng danh sách do SQL trả (cờ `can_*` do service gắn sau, từ `accountFacts`). */
export type StaffListRaw = Omit<StaffListResponse, "items"> & {
  items: Omit<StaffListResponse["items"][number], "can_reset_password" | "can_disable_2fa">[];
};

const run = async <T>(tx: Tx, q: SQL): Promise<T[]> => (await tx.execute(q)) as unknown as T[];
const parse = <T>(v: T | string): T => (typeof v === "string" ? (JSON.parse(v) as T) : v);

/** Trạng thái (§5.12): left = active=false; locked = «Chưa đăng nhập» (phải đổi mật khẩu, chưa từng đăng nhập); còn lại active. */
const STATUS_SQL = sql`case when not u.active then 'left'
  when u.must_change_password and u.last_login_at is null then 'locked' else 'active' end`;

type ListFilter = Pick<
  StaffListQuery,
  "q" | "status" | "role_id" | "department_id" | "limit" | "offset"
>;

/**
 * Danh sách gộp trong MỘT câu: lọc (q, phòng, nhóm) → số theo trạng thái → trang. Phòng/chức danh/quản lý/nhóm chỉ tra cho
 * hàng của trang. Không có email khi `email=false`.
 */
export async function listStaff(
  tx: Tx,
  t: string,
  f: ListFilter,
  email: boolean,
): Promise<StaffListRaw> {
  const like = f.q ? likeArg(f.q) : null;
  const st = f.status ?? null;
  const role = f.role_id ?? null;
  const dept = f.department_id ?? null;
  const [r] = await run<{ data: StaffListRaw | string }>(
    tx,
    sql`with base as (
        select u.id, u.username, u.display_name, u.email, u.company_role_id, u.version, ${STATUS_SQL} as status
        from admin.users u
        where u.tenant_id = ${t}::uuid and u.kind = 'internal'
          and (${like}::text is null or u.display_name ilike ${like}::text or u.username ilike ${like}::text)
          and (${role}::uuid is null or u.company_role_id = ${role}::uuid)
          and (${dept}::uuid is null or exists (select 1 from admin.group_members gm
            where gm.tenant_id = u.tenant_id and gm.user_id = u.id and gm.group_id = ${dept}::uuid))),
      page as (select * from base where ${st}::text is null or status = ${st}::text
        order by lower(display_name), id limit ${f.limit}::int offset ${f.offset}::int)
      select json_build_object(
        'counts', (select json_build_object('all', count(*), 'active', count(*) filter (where status = 'active'),
          'locked', count(*) filter (where status = 'locked'), 'left', count(*) filter (where status = 'left')) from base),
        'total', (select count(*) from base where ${st}::text is null or status = ${st}::text),
        'items', coalesce((select json_agg(json_build_object(
          'user_id', p.id, 'username', p.username, 'display_name', p.display_name,
          'email', case when ${email} then p.email end, 'status', p.status, 'version', p.version,
          'role', (select json_build_object('id', cr.id, 'name', coalesce(cr.name ->> 'vi', cr.key))
            from admin.company_roles cr where cr.tenant_id = ${t}::uuid and cr.id = p.company_role_id),
          'department', (select json_build_object('group_id', g.id, 'name', coalesce(g.name ->> 'vi', g.key))
            from admin.group_members gm
            join admin.departments d on d.group_id = gm.group_id and d.tenant_id = gm.tenant_id
            join admin.groups g on g.id = d.group_id and g.tenant_id = d.tenant_id
            where gm.tenant_id = ${t}::uuid and gm.user_id = p.id order by g.key limit 1),
          'manager', (select json_build_object('user_id', mu.id, 'display_name', mu.display_name)
            from admin.user_managers m join admin.users mu on mu.id = m.manager_id and mu.tenant_id = m.tenant_id
            where m.tenant_id = ${t}::uuid and m.user_id = p.id),
          'title_primary', (select json_build_object('id', jt.id, 'name', jt.name) from hub.person_titles pt
            join hub.job_titles jt on jt.id = pt.title_id and jt.tenant_id = pt.tenant_id
            where pt.tenant_id = ${t}::uuid and pt.user_id = p.id and pt.is_primary),
          'title_extras', coalesce((select json_agg(json_build_object('id', jt.id, 'name', jt.name) order by lower(jt.name), jt.id)
            from hub.person_titles pt join hub.job_titles jt on jt.id = pt.title_id and jt.tenant_id = pt.tenant_id
            where pt.tenant_id = ${t}::uuid and pt.user_id = p.id and not pt.is_primary), '[]'::json)
        ) order by lower(p.display_name), p.id) from page p), '[]'::json)) as data`,
  );
  return parse(r?.data as StaffListRaw | string);
}

/** Tên đăng nhập đã dùng quanh `base` (base, base2, …) — một câu, tối đa 200. */
export async function usernamesLike(tx: Tx, t: string, base: string): Promise<string[]> {
  const like = `${likeArg(base).slice(1, -1)}%`;
  const r = await run<{ username: string }>(
    tx,
    sql`select username from admin.users where tenant_id = ${t}::uuid and username like ${like}::text limit 200`,
  );
  return r.map((x) => x.username);
}

export type Clash = { id: string; active: boolean; kind: string; by: "username" | "email" };

/** Người đã dùng tên đăng nhập/email (email không phân hoa/thường), mọi trạng thái; trùng tên đăng nhập xếp trước. */
export async function findClashes(
  tx: Tx,
  t: string,
  who: { username: string; email: string | null },
): Promise<Clash[]> {
  return run<Clash>(
    tx,
    sql`select id, active, kind, case when username = ${who.username}::text then 'username' else 'email' end as by
      from admin.users where tenant_id = ${t}::uuid
        and (username = ${who.username}::text or (${who.email}::text is not null and lower(email) = lower(${who.email}::text)))
      order by (username = ${who.username}::text) desc, id`,
  );
}

/** Nhóm quyền gợi ý của chức danh (null nếu không có/chức danh lạ). */
export async function suggestedRoleOf(tx: Tx, t: string, titleId: string): Promise<string | null> {
  const [r] = await run<{ id: string | null }>(
    tx,
    sql`select suggested_role_id as id from hub.job_titles where tenant_id = ${t}::uuid and id = ${titleId}::uuid`,
  );
  return r?.id ?? null;
}

export type LockedStaff = {
  id: string;
  active: boolean;
  kind: string;
  deactivated_at: Date | null;
};

/** Khoá hàng người (FOR NO KEY UPDATE) để mở lại. */
export async function lockStaff(tx: Tx, t: string, id: string): Promise<LockedStaff | null> {
  const [r] = await run<LockedStaff>(
    tx,
    sql`select id, active, kind, deactivated_at from admin.users
      where tenant_id = ${t}::uuid and id = ${id}::uuid for no key update`,
  );
  return r ?? null;
}

/**
 * Đặt phòng ban của người (một phòng): bỏ khỏi mọi phòng ban khác rồi vào `groupId` (null = chỉ bỏ). Phòng không thuộc công
 * ty ⇒ `false`; người đang là trưởng một phòng khác ⇒ `"head"`; còn lại `true`.
 */
export async function setUserDepartment(
  tx: Tx,
  t: string,
  a: { userId: string; groupId: string | null; actorId: string },
): Promise<{ result: boolean | "head"; before: string[] }> {
  const g = a.groupId;
  const [h] = await run<{ n: number }>(
    tx,
    sql`select count(*)::int as n from admin.departments where tenant_id = ${t}::uuid
      and head_user_id = ${a.userId}::uuid and group_id is distinct from ${g}::uuid`,
  );
  if ((h?.n ?? 0) > 0) return { result: "head", before: [] };
  const [r] = await run<{ ok: boolean; before: string[] | string }>(
    tx,
    sql`with dept as (select group_id from admin.departments where tenant_id = ${t}::uuid and group_id = ${g}::uuid for share),
      del as (delete from admin.group_members gm using admin.departments d
        where gm.tenant_id = ${t}::uuid and gm.user_id = ${a.userId}::uuid and d.tenant_id = gm.tenant_id
          and d.group_id = gm.group_id and gm.group_id is distinct from ${g}::uuid returning gm.group_id),
      ins as (insert into admin.group_members (tenant_id, group_id, user_id, added_by)
        select ${t}::uuid, group_id, ${a.userId}::uuid, ${a.actorId}::uuid from dept
        on conflict (group_id, user_id) do nothing returning 1)
      select (${g}::uuid is null or exists (select 1 from dept)) as ok,
        (select coalesce(json_agg(group_id), '[]'::json) from del) as before`,
  );
  return { result: r?.ok ?? false, before: parse(r?.before ?? []) };
}

export type AccountRow = AccountFacts & { totp: boolean; contractsReal: readonly string[] };

const NOMINAL: Record<string, readonly string[]> = {
  none: [],
  read: ["read"],
  write: ["read", "write"],
  admin: ["read", "write", "admin"],
};

/**
 * BR-NV-8 · MỘT câu cho cả tập `ids`: trạng thái, role, nhóm quyền (staff/perm/task thực thi thật qua `requireArea` →
 * `findGuardRow`/`user_area_levels`), đã bật 2FA, và việc Hợp đồng:
 *  - `contractsReal` (NGƯỜI GỌI): việc của feature `contracts-<việc>` có entitlement chưa thu hồi và không `off`, cấp cho
 *    group người đó thuộc — như hub `pack-guard.middleware.ts` (`grantsOf`, `packAccessInput`); grant user lẻ bị bỏ qua
 *    (D-11). Gói không dùng được (`contracts-read` thiếu entitlement hoặc `off`) ⇒ rỗng cho mọi người.
 *  - `contracts` (ĐỐI TƯỢNG, thận trọng): quyền thật ∪ mọi grant group/user lẻ bất kể trạng thái feature (RLS
 *    `contracts.org_is_owner` chỉ nhìn group) ∪ mức danh nghĩa của nhóm quyền. Gói không dùng được ⇒ rỗng.
 */
export async function accountFacts(
  tx: Tx,
  t: string,
  ids: readonly string[],
): Promise<AccountRow[]> {
  if (ids.length === 0) return [];
  const rows = await run<{
    id: string;
    active: boolean;
    kind: string;
    role: string;
    contracts: string | null;
    staff: string | null;
    perm: string | null;
    task: string | null;
    real_acts: string[] | null;
    any_acts: string[] | null;
    pack_on: boolean;
    totp: boolean;
  }>(
    tx,
    sql`select u.id, u.active, u.kind, u.role, cr.contracts_level as contracts, cr.staff_level as staff,
        cr.perm_level as perm, cr.task_level as task, g.real_acts, g.any_acts,
        exists (select 1 from admin.features f
          join admin.feature_entitlements fe on fe.feature_id = f.id and fe.tenant_id = u.tenant_id and fe.revoked_at is null
          where f.key = 'contracts-read' and f.status <> 'off') as pack_on,
        exists (select 1 from admin.user_totp tt where tt.tenant_id = u.tenant_id and tt.user_id = u.id
          and tt.enabled_at is not null) as totp
      from admin.users u
      left join admin.company_roles cr on cr.tenant_id = u.tenant_id and cr.id = u.company_role_id
      left join lateral (
        select array_agg(distinct substr(f.key, 11)) filter (where fg.group_id is not null and f.status <> 'off'
            and exists (select 1 from admin.feature_entitlements fe where fe.tenant_id = u.tenant_id
              and fe.feature_id = f.id and fe.revoked_at is null)
            and fg.group_id in (select gm.group_id from admin.group_members gm
              where gm.tenant_id = u.tenant_id and gm.user_id = u.id)) as real_acts,
          array_agg(distinct substr(f.key, 11)) as any_acts
        from admin.feature_grants fg
        join admin.features f on f.id = fg.feature_id and f.key in ('contracts-read', 'contracts-write', 'contracts-admin')
        where fg.tenant_id = u.tenant_id and (fg.user_id = u.id or fg.group_id in (
          select gm.group_id from admin.group_members gm where gm.tenant_id = u.tenant_id and gm.user_id = u.id))) g on true
      where u.tenant_id = ${t}::uuid and u.id = any(${pgArray(ids, "uuid")})`,
  );
  return rows.map((r) => {
    const real = r.pack_on ? (r.real_acts ?? []) : [];
    const cons = r.pack_on
      ? [...new Set([...real, ...(r.any_acts ?? []), ...(NOMINAL[r.contracts ?? "none"] ?? [])])]
      : [];
    const has = r.contracts && r.staff && r.perm && r.task;
    const levels = has
      ? ({ contracts: r.contracts, staff: r.staff, perm: r.perm, task: r.task } as AreaLevels)
      : null;
    return {
      id: r.id,
      active: r.active,
      kind: r.kind,
      role: r.role,
      levels,
      totp: r.totp,
      contracts: cons,
      contractsReal: real,
    };
  });
}
