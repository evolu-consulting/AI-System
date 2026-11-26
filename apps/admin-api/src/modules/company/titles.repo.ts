// CR-196 A8 · SQL của chức danh (hub.job_titles / hub.person_titles). Mọi câu lọc tenant_id; số câu cố định, theo tập.
import type { JobTitle } from "@ai/contracts/company";
import type { Tx } from "@ai/db";
import { sql } from "drizzle-orm";

type Rows<T> = T[];
const rows = <T>(r: unknown): Rows<T> => r as Rows<T>;
const arr = (ids: readonly string[]) =>
  sql`select jsonb_array_elements_text(${JSON.stringify(ids)}::jsonb)::uuid`;

/** Tên trùng (không phân hoa/thường) ⇒ tên index này (xem 0173). */
export const TITLE_NAME_INDEX = "job_titles_tenant_name_uq";

export async function listTitles(tx: Tx, t: string, limit: number): Promise<JobTitle[]> {
  return rows<JobTitle>(
    await tx.execute(sql`select jt.id, jt.name, jt.suggested_role_id, jt.version,
      (select count(*)::int from hub.person_titles pt where pt.tenant_id = jt.tenant_id and pt.title_id = jt.id) as holder_count
      from hub.job_titles jt where jt.tenant_id = ${t}::uuid order by lower(jt.name), jt.id limit ${limit}::int`),
  );
}

export async function findTitle(tx: Tx, t: string, id: string, lock = false) {
  const q = lock
    ? sql`select id, name, version, suggested_role_id from hub.job_titles where tenant_id = ${t}::uuid and id = ${id}::uuid for update`
    : sql`select id, name, version, suggested_role_id from hub.job_titles where tenant_id = ${t}::uuid and id = ${id}::uuid`;
  return rows<{ id: string; name: string; version: number; suggested_role_id: string | null }>(
    await tx.execute(q),
  )[0];
}

export async function rolePerm(tx: Tx, t: string, roleId: string): Promise<string | null> {
  const r = rows<{ perm_level: string }>(
    await tx.execute(
      sql`select perm_level from admin.company_roles where tenant_id = ${t}::uuid and id = ${roleId}::uuid`,
    ),
  );
  return r[0]?.perm_level ?? null;
}

export async function insertTitle(
  tx: Tx,
  t: string,
  name: string,
  roleId: string | null,
  max: number,
): Promise<JobTitle | null> {
  const r = rows<Omit<JobTitle, "holder_count">>(
    await tx.execute(sql`insert into hub.job_titles (tenant_id, name, suggested_role_id)
      select ${t}::uuid, ${name}::text, ${roleId}::uuid
       where (select count(*) from hub.job_titles where tenant_id = ${t}::uuid) < ${max}::int
      returning id, name, suggested_role_id, version`),
  );
  return r[0] ? { ...r[0], holder_count: 0 } : null;
}

/** Sửa tên/nhóm gợi ý theo `version`; trả hàng mới hoặc undefined khi version lệch. */
export async function updateTitle(
  tx: Tx,
  t: string,
  id: string,
  v: { version: number; name?: string; role: { set: boolean; id: string | null } },
) {
  return rows<{ id: string; name: string; suggested_role_id: string | null; version: number }>(
    await tx.execute(sql`update hub.job_titles set
        name = coalesce(${v.name ?? null}::text, name),
        suggested_role_id = case when ${v.role.set}::boolean then ${v.role.id}::uuid else suggested_role_id end,
        version = version + 1, updated_at = now()
      where tenant_id = ${t}::uuid and id = ${id}::uuid and version = ${v.version}::int
      returning id, name, suggested_role_id, version`),
  )[0];
}

export async function holderCount(tx: Tx, t: string, id: string): Promise<number> {
  const r = rows<{ n: number }>(
    await tx.execute(
      sql`select count(*)::int as n from hub.person_titles where tenant_id = ${t}::uuid and title_id = ${id}::uuid`,
    ),
  );
  return r[0]?.n ?? 0;
}

/** Chuyển người giữ T sang R (3 câu theo tập): bỏ R kiêm nhiệm của người giữ T chính; bỏ T kiêm nhiệm nếu đã có R; đổi T→R. */
export async function moveHolders(tx: Tx, t: string, from: string, to: string): Promise<void> {
  await tx.execute(sql`delete from hub.person_titles r where r.tenant_id = ${t}::uuid and r.title_id = ${to}::uuid
    and exists (select 1 from hub.person_titles p where p.tenant_id = r.tenant_id and p.user_id = r.user_id
      and p.title_id = ${from}::uuid and p.is_primary)`);
  await tx.execute(sql`delete from hub.person_titles x where x.tenant_id = ${t}::uuid and x.title_id = ${from}::uuid
    and exists (select 1 from hub.person_titles r where r.tenant_id = x.tenant_id and r.user_id = x.user_id and r.title_id = ${to}::uuid)`);
  await tx.execute(sql`update hub.person_titles set title_id = ${to}::uuid
    where tenant_id = ${t}::uuid and title_id = ${from}::uuid`);
}

export async function deleteTitle(tx: Tx, t: string, id: string): Promise<void> {
  await tx.execute(
    sql`delete from hub.job_titles where tenant_id = ${t}::uuid and id = ${id}::uuid`,
  );
}

/** Người nội bộ, đang hoạt động, đúng công ty (khoá hàng) — null nếu không. */
export async function lockInternalUser(tx: Tx, t: string, userId: string) {
  return rows<{ username: string }>(
    await tx.execute(sql`select username from admin.users where id = ${userId}::uuid and tenant_id = ${t}::uuid
      and kind = 'internal' and active for no key update`),
  )[0];
}

export async function countExistingTitles(
  tx: Tx,
  t: string,
  ids: readonly string[],
): Promise<number> {
  const r = rows<{ n: number }>(
    await tx.execute(sql`select count(*)::int as n from hub.job_titles where tenant_id = ${t}::uuid
      and id in (${arr(ids)})`),
  );
  return r[0]?.n ?? 0;
}

export async function currentTitles(tx: Tx, t: string, userId: string) {
  const r = rows<{ title_id: string; is_primary: boolean }>(
    await tx.execute(sql`select title_id, is_primary from hub.person_titles
      where tenant_id = ${t}::uuid and user_id = ${userId}::uuid`),
  );
  return {
    primary: r.find((x) => x.is_primary)?.title_id ?? null,
    extras: r.filter((x) => !x.is_primary).map((x) => x.title_id),
  };
}

/**
 * Đặt trọn bộ chức danh của một người (4 câu, không phụ thuộc số dòng). Thứ tự tránh vượt ≤5 kiêm nhiệm / trùng chính:
 * xoá dòng ngoài bộ (+ dòng kiêm nhiệm sẽ lên chính) → hạ chính cũ → chèn phần còn thiếu. Trigger DB cập nhật bản sao job_title.
 */
export async function replacePersonTitles(
  tx: Tx,
  t: string,
  userId: string,
  primary: string | null,
  extras: readonly string[],
): Promise<void> {
  const all = primary ? [primary, ...extras] : [...extras];
  await tx.execute(sql`delete from hub.person_titles where tenant_id = ${t}::uuid and user_id = ${userId}::uuid
    and (title_id not in (${arr(all)}) or (title_id = ${primary}::uuid and not is_primary))`);
  await tx.execute(sql`update hub.person_titles set is_primary = false
    where tenant_id = ${t}::uuid and user_id = ${userId}::uuid and is_primary and title_id is distinct from ${primary}::uuid`);
  if (all.length === 0) return;
  await tx.execute(sql`insert into hub.person_titles (tenant_id, user_id, title_id, is_primary)
    select ${t}::uuid, ${userId}::uuid, x, coalesce(x = ${primary}::uuid, false) from (${arr(all)}) as s(x)
    on conflict (tenant_id, user_id, title_id) do nothing`);
}

/** Tìm hoặc tạo chức danh theo tên (không phân hoa/thường); trả id + tên ĐÃ LƯU. Quá `max` chức danh ⇒ `null` (không tạo). */
export async function findOrCreateByName(
  tx: Tx,
  t: string,
  name: string,
  max: number,
): Promise<{ id: string; name: string } | null> {
  await tx.execute(sql`insert into hub.job_titles (tenant_id, name)
    select ${t}::uuid, ${name}::text where (select count(*) from hub.job_titles where tenant_id = ${t}::uuid) < ${max}::int
    on conflict (tenant_id, lower(name)) do nothing`);
  const r = rows<{ id: string; name: string }>(
    await tx.execute(
      sql`select id, name from hub.job_titles where tenant_id = ${t}::uuid and lower(name) = lower(${name}::text)`,
    ),
  );
  return r[0] ?? null;
}

/** Khoá nhiều chức danh trong MỘT câu, theo id tăng (tránh deadlock khi xoá chéo A→B, B→A). */
export async function lockTitles(tx: Tx, t: string, ids: readonly string[]) {
  return rows<{ id: string; name: string }>(
    await tx.execute(sql`select id, name from hub.job_titles where tenant_id = ${t}::uuid
      and id in (${arr(ids)}) order by id for update`),
  );
}

/** Tên bản sao hiện có của một người (để ghi nhật ký). */
export async function copyTitle(tx: Tx, t: string, userId: string): Promise<string | null> {
  const r = rows<{ job_title: string | null }>(
    await tx.execute(
      sql`select job_title from hub.people_profiles where tenant_id = ${t}::uuid and user_id = ${userId}::uuid`,
    ),
  );
  return r[0]?.job_title ?? null;
}
