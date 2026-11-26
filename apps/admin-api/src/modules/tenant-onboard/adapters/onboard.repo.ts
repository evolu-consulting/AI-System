// niti-onboard · SQL theo tập của onboarding tenant: mỗi hàm MỘT câu văn bản cố định, dữ liệu lô qua MỘT tham số JSON (Luật 4c).
// Chạy dưới `admin_api` scope platform (RLS bật); mọi câu ghi mang `tenant_id` tường minh.
import type { Tx } from "@ai/db";
import { type SQL, sql } from "drizzle-orm";
import { seedCompanyRoles } from "../../company/company-seed.repo";
import type { NewTenant, OnboardRepo, TenantNow } from "../application/ports";
import { type DeptRow, splitProfile, type UserNow } from "../domain/onboard.rules";

const run = async <T>(tx: Tx, q: SQL): Promise<T[]> => (await tx.execute(q)) as unknown as T[];
const json = (x: unknown): string => JSON.stringify(x);

export async function actorOk(tx: Tx, actorId: string): Promise<boolean> {
  const [r] = await run<{ ok: boolean }>(
    tx,
    sql`select exists (select 1 from admin.users u join admin.tenants t on t.id = u.tenant_id
      where u.id = ${actorId}::uuid and u.role = 'platform_admin' and u.active and not u.locked_by_tenant
        and t.active) as ok`,
  );
  return r?.ok === true;
}

/** Tenant theo key, khoá hàng (chạy đồng thời hai lần ⇒ tuần tự). */
export async function lockTenant(tx: Tx, key: string): Promise<TenantNow | null> {
  const [r] = await run<
    TenantNow & {
      legal_name: string | null;
      address: string | null;
      tax_code: string | null;
      contact_email: string | null;
    }
  >(
    tx,
    sql`select id, name, timezone, profile - 'legal_name' - 'address' - 'tax_id' - 'email' as profile,
        legal_name, address, tax_code, contact_email,
        settings->>'mgmt_source' as src, settings->>'mgmt_org_id' as org
      from admin.tenants where key = ${key} for no key update`,
  );
  if (!r) return null;
  // CR-121 · D6: 4 khoá chuyển-cột đọc từ CỘT (jsonb đã bỏ các khoá này) rồi gộp lại theo tên khoá spec để so sánh.
  const { legal_name, address, tax_code, contact_email, ...now } = r;
  const moved = { legal_name, address, tax_id: tax_code, email: contact_email };
  const profile = { ...now.profile };
  for (const [k, v] of Object.entries(moved)) if (v !== null) profile[k] = v;
  return { ...now, profile };
}

/** Tenant KHÁC đang giữ marker org này (một org ⇒ một tenant). */
export async function orgTakenBy(tx: Tx, orgId: string, tenantId: string | null) {
  const [r] = await run<{ key: string }>(
    tx,
    sql`select key from admin.tenants where settings->>'mgmt_org_id' = ${orgId}
      and id is distinct from ${tenantId}::uuid limit 1`,
  );
  return r?.key ?? null;
}

/** Key đã có (đua) ⇒ không trả hàng. Trigger `tenants_beta_group` chạy như tạo tenant qua API. */
export async function insertTenant(tx: Tx, t: NewTenant, actorId: string): Promise<boolean> {
  const { cols, rest } = splitProfile(t.profile as Record<string, unknown>);
  const rows = await run<{ id: string }>(
    tx,
    sql`insert into admin.tenants (id, key, name, timezone, profile, settings, updated_by,
        legal_name, address, tax_code, contact_email)
      values (${t.id}::uuid, ${t.key}, ${t.name}, ${t.timezone}, ${json(rest)}::jsonb,
        ${json(t.settings)}::jsonb, ${actorId}::uuid,
        ${cols.legal_name ?? null}::text, ${cols.address ?? null}::text, ${cols.tax_code ?? null}::text, ${cols.contact_email ?? null}::text)
      on conflict (key) do nothing returning id`,
  );
  if (rows.length !== 1) return false;
  await seedCompanyRoles(tx, [t.id]); // CR-196 A5: công ty mới có 3 nhóm quyền mặc định
  return true;
}

/** Ghi tên/múi giờ/hồ sơ + gộp marker vào settings (chỉ gọi khi có đổi); tăng version như PATCH. */
export async function updateTenant(
  tx: Tx,
  id: string,
  set: { name: string; timezone: string; profile: unknown; mark: Record<string, string> },
  actorId: string,
): Promise<void> {
  // Khoá chuyển-cột: spec có ⇒ ghi cột; spec không khai ⇒ giữ giá trị cột (có thể do người dùng nhập tay ở tab Hồ sơ).
  const { cols, rest } = splitProfile(set.profile as Record<string, unknown>);
  await run(
    tx,
    sql`update admin.tenants set name = ${set.name}, timezone = ${set.timezone},
        profile = ${json(rest)}::jsonb, settings = settings || ${json(set.mark)}::jsonb,
        legal_name = coalesce(${cols.legal_name ?? null}::text, legal_name),
        address = coalesce(${cols.address ?? null}::text, address),
        tax_code = coalesce(${cols.tax_code ?? null}::text, tax_code),
        contact_email = coalesce(${cols.contact_email ?? null}::text, contact_email),
        version = version + 1, updated_at = now(), updated_by = ${actorId}::uuid
      where id = ${id}::uuid`,
  );
}

/** Group phòng ban: chèn mới hoặc đổi tên khi khác (không đổi ⇒ không ghi). Trả số hàng chèn/đổi. */
export async function upsertGroups(
  tx: Tx,
  tenantId: string,
  rows: readonly DeptRow[],
  actorId: string,
) {
  const [r] = await run<{ created: number; renamed: number }>(
    tx,
    sql`with up as (
        insert into admin.groups (tenant_id, key, name, updated_by)
        select ${tenantId}::uuid, x.key, x.name, ${actorId}::uuid
        from jsonb_to_recordset(${json(rows)}::jsonb) as x(key text, name jsonb)
        on conflict (tenant_id, key) do update
          set name = excluded.name, version = admin.groups.version + 1, updated_at = now(),
            updated_by = excluded.updated_by
          where admin.groups.name is distinct from excluded.name
        returning (xmax = 0) as created)
      select count(*) filter (where created)::int as created, count(*) filter (where not created)::int as renamed from up`,
  );
  return { created: r?.created ?? 0, renamed: r?.renamed ?? 0 };
}

/** Đánh dấu phòng ban + cha + thứ tự (khoá Group ⇒ id trong cùng câu); không đổi ⇒ không ghi. Trả số hàng chèn/đổi. */
export async function upsertDepartments(tx: Tx, tenantId: string, rows: readonly DeptRow[]) {
  const [r] = await run<{ n: number }>(
    tx,
    sql`with x as (select * from jsonb_to_recordset(${json(rows)}::jsonb) as x(key text, parent text, sort int)),
      g as (select id, key from admin.groups where tenant_id = ${tenantId}::uuid
        and key = any(array(select x.key from x))),
      up as (
        insert into admin.departments (tenant_id, group_id, parent_group_id, sort_order)
        select ${tenantId}::uuid, g.id, p.id, x.sort from x join g on g.key = x.key left join g p on p.key = x.parent
        on conflict (group_id) do update
          set parent_group_id = excluded.parent_group_id, sort_order = excluded.sort_order, updated_at = now()
          where admin.departments.parent_group_id is distinct from excluded.parent_group_id
             or admin.departments.sort_order is distinct from excluded.sort_order
        returning 1)
      select count(*)::int as n from up`,
  );
  return r?.n ?? 0;
}

/** Thành viên theo email (user đã có của tenant); email chưa có user ⇒ trả trong `pending` (chạy lại sau import). */
export async function addMembers(
  tx: Tx,
  tenantId: string,
  pairs: readonly { key: string; email: string }[],
  actorId: string,
) {
  const [r] = await run<{ added: number; pending: string[] }>(
    tx,
    sql`with x as (select * from jsonb_to_recordset(${json(pairs)}::jsonb) as x(key text, email text)),
      m as (select g.id as group_id, u.id as user_id, x.email from x
        join admin.groups g on g.tenant_id = ${tenantId}::uuid and g.key = x.key
        left join admin.users u on u.tenant_id = ${tenantId}::uuid and lower(u.email) = x.email),
      ins as (
        insert into admin.group_members (tenant_id, group_id, user_id, added_by)
        select ${tenantId}::uuid, m.group_id, m.user_id, ${actorId}::uuid from m where m.user_id is not null
        on conflict do nothing returning 1)
      select (select count(*)::int from ins) as added,
        coalesce((select array_agg(distinct m.email order by m.email) from m where m.user_id is null), '{}') as pending`,
  );
  return { added: r?.added ?? 0, pending: [...(r?.pending ?? [])] };
}

/** Trưởng phòng theo email (user đã có); khác hiện tại mới ghi. Trả số phòng đổi trưởng. */
export async function setHeads(
  tx: Tx,
  tenantId: string,
  heads: readonly { key: string; email: string }[],
) {
  const [r] = await run<{ n: number }>(
    tx,
    sql`with x as (select * from jsonb_to_recordset(${json(heads)}::jsonb) as x(key text, email text)),
      h as (select g.id as group_id, u.id as user_id from x
        join admin.groups g on g.tenant_id = ${tenantId}::uuid and g.key = x.key
        join admin.users u on u.tenant_id = ${tenantId}::uuid and lower(u.email) = x.email),
      up as (update admin.departments d set head_user_id = h.user_id, updated_at = now() from h
        where d.group_id = h.group_id and d.tenant_id = ${tenantId}::uuid
          and d.head_user_id is distinct from h.user_id returning 1)
      select count(*)::int as n from up`,
  );
  return r?.n ?? 0;
}

/** CR-159 · người dùng của tenant theo email (một câu); chức vụ ở `hub.people_profiles`. */
export async function readUsers(
  tx: Tx,
  key: string,
  emails: readonly string[],
): Promise<UserNow[]> {
  return run<UserNow>(
    tx,
    sql`select u.id, lower(u.email) as email, u.display_name, u.role, u.version, pp.job_title
      from admin.users u join admin.tenants t on t.id = u.tenant_id and t.key = ${key}
      left join hub.people_profiles pp on pp.user_id = u.id and pp.tenant_id = u.tenant_id
      where lower(u.email) = any(array(select jsonb_array_elements_text(${json(emails)}::jsonb)))`,
  );
}

/** Tenant của platform admin (actor cho users.service). */
export async function actorTenant(tx: Tx, actorId: string): Promise<string | null> {
  const [r] = await run<{ tenant_id: string }>(
    tx,
    sql`select u.tenant_id from admin.users u join admin.tenants t on t.id = u.tenant_id
      where u.id = ${actorId}::uuid and u.role = 'platform_admin' and u.active and not u.locked_by_tenant and t.active`,
  );
  return r?.tenant_id ?? null;
}

/** Entitlement còn hiệu lực của tenant với feature. */
export async function hasEntitlement(
  tx: Tx,
  featureId: string,
  tenantId: string,
): Promise<boolean> {
  const rows = await run<{ one: number }>(
    tx,
    sql`select 1 as one from admin.feature_entitlements where feature_id = ${featureId}::uuid
      and tenant_id = ${tenantId}::uuid and revoked_at is null`,
  );
  return rows.length > 0;
}

/** Nối các hàm SQL với một tx scope platform thành cổng `OnboardRepo` của use case. */
export const onboardRepo = (tx: Tx): OnboardRepo => ({
  actorOk: (a) => actorOk(tx, a),
  lockTenant: (k) => lockTenant(tx, k),
  orgTakenBy: (o, t) => orgTakenBy(tx, o, t),
  insertTenant: (t, a) => insertTenant(tx, t, a),
  updateTenant: (i, s, a) => updateTenant(tx, i, s, a),
  upsertGroups: (t, r, a) => upsertGroups(tx, t, r, a),
  upsertDepartments: (t, r) => upsertDepartments(tx, t, r),
  addMembers: (t, p, a) => addMembers(tx, t, p, a),
  setHeads: (t, h) => setHeads(tx, t, h),
});

/** Danh bạ công ty đang bật chưa (CR-159). */
export async function directoryOn(tx: Tx, tenantId: string): Promise<boolean> {
  const rows = await run<{ on: boolean }>(
    tx,
    sql`select directory_listed as on from admin.tenants where id = ${tenantId}::uuid`,
  );
  return rows[0]?.on === true;
}
