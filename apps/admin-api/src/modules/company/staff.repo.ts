// CR-196 A9 · SQL nhân viên. Mỗi hàm MỘT câu cố định, theo tập; mọi câu lọc tenant_id (RLS vẫn áp).
import type { AreaLevels, StaffListQuery, StaffListResponse } from "@ai/contracts/company";
import type { Tx } from "@ai/db";
import { type SQL, sql } from "drizzle-orm";
import { likeArg, pgArray } from "../../lib/sql";
import type { AccountFacts } from "./staff.rules";

/** Hàng danh sách do SQL trả (cờ `can_*` do service gắn sau, từ `accountFacts`). */
export type StaffListRaw = Omit<StaffListResponse, "items"> & {
  items: Omit<
    StaffListResponse["items"][number],
    "can_reset_password" | "can_reopen" | "can_delete"
  >[];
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

export type AccountRow = AccountFacts;

/** Hàng thô của câu `accountFacts` (tên cột DB). */
type RawAccountRow = {
  id: string;
  active: boolean;
  kind: string;
  role: string;
  staff: string | null;
  perm: string | null;
  task: string | null;
  contracts: string | null;
  was_admin: boolean;
};

/** BR-NV-8 · MỘT câu cho cả tập `ids`: trạng thái, vai trò và nhóm quyền (staff/perm/task thực thi thật qua `findGuardRow`). */
export async function accountFacts(
  tx: Tx,
  t: string,
  ids: readonly string[],
): Promise<AccountRow[]> {
  if (ids.length === 0) return [];
  const rows = await run<RawAccountRow>(
    tx,
    sql`select u.id, u.active, u.kind, u.role, u.was_company_admin as was_admin, cr.contracts_level as contracts, cr.staff_level as staff,
        cr.perm_level as perm, cr.task_level as task
      from admin.users u
      left join admin.company_roles cr on cr.tenant_id = u.tenant_id and cr.id = u.company_role_id
      where u.tenant_id = ${t}::uuid and u.id = any(${pgArray(ids, "uuid")})`,
  );
  return rows.map((r) => ({
    id: r.id,
    active: r.active,
    kind: r.kind,
    role: r.role,
    wasAdmin: r.was_admin,
    levels:
      r.contracts && r.staff && r.perm && r.task
        ? ({ contracts: r.contracts, staff: r.staff, perm: r.perm, task: r.task } as AreaLevels)
        : null,
  }));
}

/** CR-201 · MỘT câu cho cả tập `ids`: đã từng đăng nhập; còn là quản lý của người khác / trưởng phòng / giám đốc (xoá làm người khác mất quản lý). */
export async function deleteFacts(
  tx: Tx,
  t: string,
  ids: readonly string[],
): Promise<Map<string, { loggedIn: boolean; orgRefs: boolean }>> {
  if (ids.length === 0) return new Map();
  const rows = await run<{ id: string; logged_in: boolean; org_refs: boolean }>(
    tx,
    sql`select u.id, u.last_login_at is not null as logged_in,
        (exists (select 1 from admin.user_managers m where m.tenant_id = u.tenant_id and m.manager_id = u.id)
          or exists (select 1 from admin.departments d where d.tenant_id = u.tenant_id and d.head_user_id = u.id)
          or exists (select 1 from admin.tenants x where x.id = u.tenant_id and (x.ceo_user_id = u.id or x.director_user_id = u.id))) as org_refs
      from admin.users u where u.tenant_id = ${t}::uuid and u.id = any(${pgArray(ids, "uuid")})`,
  );
  return new Map(rows.map((r) => [r.id, { loggedIn: r.logged_in, orgRefs: r.org_refs }]));
}

/**
 * CR-201 · số tham chiếu Hub/gói theo người (hàm DEFINER `hub.staff_refs`, hub 0177; n = số nguồn còn tham chiếu, chỉ cần > 0). Một câu kiểm hàm + một câu đếm.
 * DB không có Hub ⇒ không có gì để mất (rỗng). Có Hub mà không gọi được hàm ⇒ `null` (fail-closed: người gọi coi như còn dữ liệu).
 */
export async function hubRefCounts(
  tx: Tx,
  t: string,
  ids: readonly string[],
): Promise<Map<string, number> | null> {
  if (ids.length === 0) return new Map();
  const [st] = await run<{ fn: boolean; real: boolean }>(
    tx,
    sql`select coalesce(has_function_privilege(to_regprocedure('hub.staff_refs(uuid,uuid[])'), 'EXECUTE'), false) as fn,
      to_regclass('hub.review_tasks') is not null as real`,
  );
  if (!st?.fn) return st?.real ? null : new Map();
  const rows = await run<{ user_id: string; n: number }>(
    tx,
    sql`select user_id, sum(n)::int as n from hub.staff_refs(${t}::uuid, ${pgArray(ids, "uuid")}) group by user_id`,
  );
  return new Map(rows.map((r) => [r.user_id, Number(r.n)]));
}

/** CR-201 · xoá hàng người + chức danh của họ (hub.person_titles không có FK). group_members/user_managers tự theo (CASCADE). */
export async function deleteStaffRow(tx: Tx, t: string, id: string): Promise<void> {
  await tx.execute(
    sql`delete from hub.person_titles where tenant_id = ${t}::uuid and user_id = ${id}::uuid`,
  );
  await tx.execute(sql`delete from admin.users where tenant_id = ${t}::uuid and id = ${id}::uuid`);
}
