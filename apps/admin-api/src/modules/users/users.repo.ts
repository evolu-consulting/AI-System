// ADM-FR-04, ADM-FR-05, ADM-FR-63, ADM-NFR-07, ADM-FR-62 · truy vấn users (M3: `groups`/`group_count`, `?group`). Luôn trong withScope (RLS) và lọc tenant_id tường minh.
import type { Locale, Role } from "@ai/contracts/common";
import { USER_GROUPS_MAX } from "@ai/contracts/groups";
import type { UserKind } from "@ai/contracts/user-kind";
import { type Tx, tenants, users } from "@ai/db";
import { and, asc, eq, ilike, isNull, ne, or, type SQL, sql } from "drizzle-orm";
import { likeArg, outer, pgArray } from "../../lib/sql";

export type UserRow = {
  id: string;
  tenantId: string;
  tenantKey: string;
  username: string;
  displayName: string;
  email: string | null;
  role: Role;
  locale: Locale;
  active: boolean;
  lockedByTenant: boolean;
  lockedUntil: Date | null;
  mustChangePassword: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  version: number;
  /** M4-R17: username người ghi gần nhất; null khi chưa ai ghi hoặc không thấy qua RLS (vd platform admin). */
  updatedBy: string | null;
  /** M3-R13: ≤ 50 group (beta đầu rồi key) dạng jsonb thô — service parse bằng contract. */
  groups: unknown;
  groupCount: number;
  /** ADM-FR-08: có hàng `user_totp` đã bật (`enabled_at` not null); pending không tính. */
  totpEnabled: boolean;
  /** CR-102a: loại user + công ty đối tác + thời điểm vô hiệu. */
  kind: UserKind;
  externalOrgId: string | null;
  deactivatedAt: Date | null;
};

// Tham chiếu admin.users.id viết tay (subquery tương quan; Drizzle không in tên bảng cho cột trong select).
const groupsJsonOf = (
  uid: SQL,
) => sql<unknown>`coalesce((select json_agg(json_build_object('id', g.id, 'key', g.key, 'name', g.name)
    order by (g.key <> 'beta-testers'), g.key)
  from (select g.id, g.key, g.name from admin.group_members m join admin.groups g on g.id = m.group_id
    where m.user_id = ${uid} order by (g.key <> 'beta-testers'), g.key limit ${USER_GROUPS_MAX}) g), '[]'::json)`;
const groupCountOf = (uid: SQL) =>
  sql<number>`(select count(*)::int from admin.group_members m where m.user_id = ${uid})`;
const groupsJson = groupsJsonOf(sql`admin.users.id`);
const groupCount = groupCountOf(sql`admin.users.id`);
// PK user_totp(user_id) → index lookup; RLS user_totp cùng scope với users.
const totpEnabled = sql<boolean>`exists (select 1 from admin.user_totp t
  where t.user_id = admin.users.id and t.enabled_at is not null)`;
const updatedBy = sql<
  string | null
>`(select w.username from admin.users w where w.id = admin.users.updated_by)`;

export const userRowCols = {
  id: users.id,
  tenantId: users.tenantId,
  tenantKey: tenants.key,
  username: users.username,
  displayName: users.displayName,
  email: users.email,
  role: users.role,
  locale: users.locale,
  active: users.active,
  lockedByTenant: users.lockedByTenant,
  lockedUntil: users.lockedUntil,
  mustChangePassword: users.mustChangePassword,
  lastLoginAt: users.lastLoginAt,
  createdAt: users.createdAt,
  updatedAt: users.updatedAt,
  version: users.version,
  updatedBy,
  groups: groupsJson,
  groupCount,
  totpEnabled,
  kind: users.kind,
  externalOrgId: users.externalOrgId,
  deactivatedAt: users.deactivatedAt,
};

/** `tenantId` null = mọi tenant (chỉ platform scope, RLS vẫn áp). */
export async function findUserRow(
  tx: Tx,
  tenantId: string | null,
  id: string,
): Promise<UserRow | null> {
  const where = tenantId ? and(eq(users.tenantId, tenantId), eq(users.id, id)) : eq(users.id, id);
  const [row] = await tx
    .select(userRowCols)
    .from(users)
    .innerJoin(tenants, eq(tenants.id, users.tenantId))
    .where(where)
    .limit(1);
  return (row as UserRow | undefined) ?? null;
}

export type NewUser = {
  tenantId: string;
  username: string;
  displayName: string;
  email: string | null;
  role: Role;
  locale: Locale;
  passwordHash: string;
  lockedByTenant: boolean;
  /** Người tạo (M4-R17). */
  updatedBy: string;
  /** CR-102a: vắng ⇒ internal (DB default). */
  kind?: UserKind;
  externalOrgId?: string | null;
  /** CR-159: vắng => true (M1-R17); chỉ onboarding cố ý đặt false. */
  mustChangePassword?: boolean;
  /** CR-196: nhóm quyền công ty (người nội bộ); trigger DB suy `role` từ nhóm. */
  companyRoleId?: string | null;
};

/** Luôn `must_change_password=true` (M1-R17). 23505 do service dịch theo tên constraint. */
export async function insertUser(tx: Tx, u: NewUser): Promise<string> {
  const id = Bun.randomUUIDv7();
  await tx.insert(users).values({ id, ...u, mustChangePassword: u.mustChangePassword ?? true });
  return id;
}

/** Tăng version + updated_at và ghi `updated_by` = người ghi (M4-R17). */
const bumpBy = (by: string) => ({
  version: sql`${users.version} + 1`,
  updatedAt: sql`now()`,
  updatedBy: by,
});

/** Khoá tenant: user đang active → locked_by_tenant (M1-R10). Mở khoá: chỉ gỡ cờ này. */
export async function setLockedByTenant(
  tx: Tx,
  tenantId: string,
  locked: boolean,
  by: string,
): Promise<void> {
  const cond = locked
    ? and(eq(users.tenantId, tenantId), eq(users.active, true), eq(users.lockedByTenant, false))
    : and(eq(users.tenantId, tenantId), eq(users.lockedByTenant, true));
  await tx
    .update(users)
    .set({ lockedByTenant: locked, ...bumpBy(by) })
    .where(cond);
}

export type UserFilter = {
  tenantId: string | null;
  q?: string;
  role?: Role;
  status?: "active" | "locked";
  login?: "never";
  /** M3-R13: chỉ lọc hàng, không lọc `counts`. */
  group?: string;
  /** CR-102a: lọc loại user / công ty đối tác. */
  kind?: UserKind;
  externalOrgId?: string;
  limit: number;
  offset: number;
};

const isLocked = sql`(not ${users.active} or ${users.lockedByTenant})`;

/** Điều kiện chung của list và `counts` (trừ `status`). */
function baseWhere(f: UserFilter): SQL | undefined {
  const q = f.q ? likeArg(f.q) : undefined;
  return and(
    f.tenantId ? eq(users.tenantId, f.tenantId) : undefined,
    q
      ? or(ilike(users.username, q), ilike(users.displayName, q), ilike(users.email, q))
      : undefined,
    f.role ? eq(users.role, f.role) : undefined,
    f.login === "never" ? isNull(users.lastLoginAt) : undefined,
    f.kind ? eq(users.kind, f.kind) : undefined,
    f.externalOrgId ? eq(users.externalOrgId, f.externalOrgId) : undefined,
  );
}

/** `?group=`: thành viên của group (PK group_members); group tenant khác/không tồn tại → rỗng (RLS + tenant lọc). */
const groupWhere = (g?: string) =>
  g
    ? sql`exists (select 1 from admin.group_members m where m.group_id = ${g} and m.user_id = ${outer(users.id)})`
    : undefined;

/** `groups`/`group_count` của một trang user bằng MỘT câu (join `unnest` id) — không tính cho cả tập đã lọc. */
async function withGroups<T extends { id: string }>(tx: Tx, rows: T[]) {
  if (rows.length === 0) return rows;
  const x = sql`x.id`;
  const extra = (await tx.execute(
    sql`select x.id, ${groupsJsonOf(x)} as groups, ${groupCountOf(x)} as group_count
    from unnest(${pgArray(
      rows.map((r) => r.id),
      "uuid",
    )}) as x(id)`,
  )) as unknown as { id: string; groups: unknown; group_count: number }[];
  const byId = new Map(extra.map((e) => [e.id, e]));
  return rows.map((r) => ({
    ...r,
    groups: byId.get(r.id)?.groups ?? [],
    groupCount: byId.get(r.id)?.group_count ?? 0,
  }));
}

export async function listUsers(tx: Tx, f: UserFilter) {
  const status = f.status ? (f.status === "locked" ? isLocked : sql`not ${isLocked}`) : undefined;
  const page = await tx
    .select({
      ...userRowCols,
      groups: sql<unknown>`null`,
      groupCount: sql<number>`0`,
      total: sql<number>`count(*) over()`.mapWith(Number),
    })
    .from(users)
    .innerJoin(tenants, eq(tenants.id, users.tenantId))
    .where(and(baseWhere(f), status, groupWhere(f.group)))
    .orderBy(asc(users.username), asc(users.id))
    .limit(f.limit)
    .offset(f.offset);
  const rows = await withGroups(tx, page);
  const [c] = await tx
    .select({
      all: sql<number>`count(*)`.mapWith(Number),
      active: sql<number>`count(*) filter (where not ${isLocked})`.mapWith(Number),
      locked: sql<number>`count(*) filter (where ${isLocked})`.mapWith(Number),
    })
    .from(users)
    .where(baseWhere(f));
  return {
    rows: rows as (UserRow & { total: number })[],
    counts: c ?? { all: 0, active: 0, locked: 0 },
  };
}

export type TenantBrief = { id: string; key: string; active: boolean };

/** `lock`: `update` = khoá hàng tenant (BR-08, mọi thao tác ghi user — thứ tự khoá luôn tenant → user);
 * `share` = giữ tenant không đổi trạng thái khoá trong lúc tạo user. */
export async function findTenantBrief(
  tx: Tx,
  tenantId: string,
  o: { lock?: "no key update" | "share" } = {},
) {
  const q = tx
    .select({ id: tenants.id, key: tenants.key, active: tenants.active })
    .from(tenants)
    .where(eq(tenants.id, tenantId))
    .limit(1);
  const [row] = o.lock ? await q.for(o.lock) : await q;
  return (row as TenantBrief | undefined) ?? null;
}

/** Admin active khác target trong cùng phạm vi (BR-08): platform toàn hệ thống, tenant theo tenant (bỏ qua locked_by_tenant). */
export async function countOtherActiveAdmins(
  tx: Tx,
  t: { role: Role; tenantId: string; excludeId: string },
): Promise<number> {
  const scope = t.role === "platform_admin" ? undefined : eq(users.tenantId, t.tenantId);
  const [r] = await tx
    .select({ n: sql<number>`count(*)`.mapWith(Number) })
    .from(users)
    .where(and(scope, eq(users.role, t.role), eq(users.active, true), ne(users.id, t.excludeId)));
  return r?.n ?? 0;
}

export type UserSet = Partial<{
  displayName: string;
  email: string | null;
  role: Role;
  /** CR-196: đổi `role` kiểu cũ ⇒ chuyển nhóm Quản lý/Nhân viên (trigger suy role từ nhóm). */
  companyRoleId: string;
  locale: Locale;
  active: boolean;
  failedLogins: number;
  lockedUntil: Date | null;
  passwordHash: string;
  mustChangePassword: boolean;
  deactivatedAt: Date;
}>;

/**
 * `bump` = `{ by }`: tăng version + updated_at + `updated_by` (trường admin sửa được/trạng thái); `false` cho bộ đếm
 * đăng nhập (không đổi version/`updated_by`).
 */
export async function updateUser(
  tx: Tx,
  t: { tenantId: string; id: string },
  set: UserSet & { passwordChanged?: boolean },
  bump: { by: string } | false,
): Promise<void> {
  const { passwordChanged, ...cols } = set;
  await tx
    .update(users)
    .set({
      ...cols,
      ...(passwordChanged ? { passwordChangedAt: sql`now()` } : {}),
      ...(bump ? bumpBy(bump.by) : {}),
    })
    .where(and(eq(users.tenantId, t.tenantId), eq(users.id, t.id)));
}

/** Khoá hàng user (FOR NO KEY UPDATE chỉ bảng users; Drizzle `of` in tên kèm schema nên viết SQL tay). */
export async function lockUserRow(tx: Tx, tenantId: string, id: string): Promise<boolean> {
  const rows = await tx.execute(
    sql`select 1 from admin.users where tenant_id = ${tenantId} and id = ${id} for no key update`,
  );
  return (rows as unknown as unknown[]).length === 1;
}

/**
 * CR-102a · vô hiệu mọi user còn chưa vô hiệu của một công ty đối tác (theo tập, một câu): `active=false`,
 * `deactivated_at=now()`, tăng version. Trả id đã đổi (để thu hồi phiên ở câu sau — câu riêng để thấy token do
 * refresh vừa xoay trong lúc chờ khoá hàng user).
 */
export async function deactivateOrgUsers(
  tx: Tx,
  t: { tenantId: string; orgId: string; by: string },
): Promise<{ id: string; username: string; version: number }[]> {
  return (await tx.execute(sql`update admin.users
    set active = false, deactivated_at = now(), version = version + 1, updated_at = now(), updated_by = ${t.by}
    where tenant_id = ${t.tenantId} and external_org_id = ${t.orgId} and deactivated_at is null
    returning id, username, version`)) as unknown as {
    id: string;
    username: string;
    version: number;
  }[];
}

/** Thu hồi refresh token đang sống của một tập user (một câu, `= any(array)`). */
export async function revokeUsersTokens(tx: Tx, tenantId: string, ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  await tx.execute(sql`update admin.refresh_tokens set revoked_at = now(), revoked_reason = 'user_locked'
    where tenant_id = ${tenantId} and revoked_at is null and user_id = any(${pgArray(ids, "uuid")})`);
}
