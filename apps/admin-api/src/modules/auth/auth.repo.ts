// ADM-FR-01, ADM-FR-02, ADM-FR-03, ADM-FR-06, ADM-NFR-07 · truy vấn auth. Luôn chạy trong withScope (RLS)
// và vẫn lọc tenant_id tường minh. Thời gian của token dùng now() của DB (plan §10 G7).
import type { Locale, Role, Theme } from "@ai/contracts/common";
import type { UserKind } from "@ai/contracts/user-kind";
import { refreshTokens, type Tx, tenants, userBackupCodes, users, userTotp } from "@ai/db";
import { and, eq, isNull, ne, type SQL, sql } from "drizzle-orm";
import type { LockState, RevokeReason } from "./auth.rules";

export type AuthUser = {
  id: string;
  tenantId: string;
  username: string;
  displayName: string;
  email: string | null;
  role: Role;
  locale: Locale;
  theme: Theme;
  active: boolean;
  lockedByTenant: boolean;
  mustChangePassword: boolean;
  failedLogins: number;
  lockedUntil: Date | null;
  passwordHash: string;
  passwordChangedAt: Date;
  /** 2FA (M4): `enabled_at` của `user_totp` (NULL = chưa bật/đang setup) và số mã dự phòng chưa dùng. */
  totpEnabledAt: Date | null;
  backupCodesLeft: number;
  /** CR-102a: `external` ⇒ `externalOrgId` = công ty đối tác (claim `kind`/`xorg` + /me). */
  kind: UserKind;
  externalOrgId: string | null;
  tenant: { id: string; key: string; name: string; active: boolean };
};

const userCols = {
  id: users.id,
  tenantId: users.tenantId,
  username: users.username,
  displayName: users.displayName,
  email: users.email,
  role: users.role,
  locale: users.locale,
  theme: users.theme,
  active: users.active,
  lockedByTenant: users.lockedByTenant,
  mustChangePassword: users.mustChangePassword,
  failedLogins: users.failedLogins,
  lockedUntil: users.lockedUntil,
  passwordHash: users.passwordHash,
  passwordChangedAt: users.passwordChangedAt,
  kind: users.kind,
  externalOrgId: users.externalOrgId,
  // Subquery theo PK user_totp / index một phần user_backup_codes_unused_idx; RLS cùng scope tenant.
  totpEnabledAt: sql<Date | null>`(select ${userTotp.enabledAt} from ${userTotp}
    where ${userTotp.userId} = ${users.id} and ${userTotp.tenantId} = ${users.tenantId})`.mapWith(
    userTotp.enabledAt,
  ),
  backupCodesLeft: sql<number>`(select count(*)::int from ${userBackupCodes}
    where ${userBackupCodes.userId} = ${users.id} and ${userBackupCodes.tenantId} = ${users.tenantId}
      and ${userBackupCodes.usedAt} is null)`.mapWith(Number),
  tenant: { id: tenants.id, key: tenants.key, name: tenants.name, active: tenants.active },
};

async function scalarUuid(tx: Tx, query: ReturnType<typeof sql>): Promise<string | null> {
  const rows = (await tx.execute(query)) as unknown as { id: string | null }[];
  return rows[0]?.id ?? null;
}

/** Hàm SECURITY DEFINER: chỉ trả tenant_id, gọi được trước khi có scope. */
export function tenantIdByKey(tx: Tx, key: string): Promise<string | null> {
  return scalarUuid(tx, sql`select admin.tenant_id_by_key(${key}) as id`);
}

export function tenantIdByRefreshHash(tx: Tx, hash: Buffer): Promise<string | null> {
  return scalarUuid(tx, sql`select admin.tenant_id_by_refresh_hash(${hash}) as id`);
}

async function findUser(tx: Tx, tenantId: string, cond: SQL) {
  const [row] = await tx
    .select(userCols)
    .from(users)
    .innerJoin(tenants, eq(tenants.id, users.tenantId))
    .where(and(eq(users.tenantId, tenantId), cond))
    .limit(1);
  return (row as AuthUser | undefined) ?? null;
}

export function findUserByUsername(tx: Tx, tenantId: string, username: string) {
  return findUser(tx, tenantId, eq(users.username, username));
}

/** Email duy nhất theo công ty không phân biệt hoa thường (users_tenant_email_uq). */
export function findUserByEmail(tx: Tx, tenantId: string, email: string) {
  return findUser(tx, tenantId, sql`lower(${users.email}) = lower(${email})`);
}

export function findUserById(tx: Tx, tenantId: string, userId: string) {
  return findUser(tx, tenantId, eq(users.id, userId));
}

/** Khoá hàng user để cập nhật bộ đếm an toàn khi nhiều request sai cùng lúc. */
export async function lockCounter(tx: Tx, tenantId: string, userId: string) {
  const [row] = await tx
    .select({ failedLogins: users.failedLogins, lockedUntil: users.lockedUntil })
    .from(users)
    .where(and(eq(users.tenantId, tenantId), eq(users.id, userId)))
    .for("no key update");
  return row ?? null;
}

/** Bộ đếm đăng nhập không tăng `version` (spec §3). */
export async function setCounter(tx: Tx, tenantId: string, userId: string, s: LockState) {
  await tx
    .update(users)
    .set({ failedLogins: s.failedLogins, lockedUntil: s.lockedUntil })
    .where(and(eq(users.tenantId, tenantId), eq(users.id, userId)));
}

export async function markLoginSuccess(tx: Tx, tenantId: string, userId: string, now: Date) {
  await tx
    .update(users)
    .set({ failedLogins: 0, lockedUntil: null, lastLoginAt: now })
    .where(and(eq(users.tenantId, tenantId), eq(users.id, userId)));
}

export type NewRefresh = {
  id: string;
  userId: string;
  tenantId: string;
  familyId: string;
  tokenHash: Buffer;
  client: "web" | "extension";
  userAgent: string | null;
  /** null = đầu chuỗi: now() + 30 ngày theo giờ DB. */
  expiresAt: Date | null;
};

export async function insertRefresh(tx: Tx, r: NewRefresh): Promise<void> {
  await tx.insert(refreshTokens).values({
    ...r,
    expiresAt: r.expiresAt ?? sql`now() + interval '30 days'`,
  });
}

export type RefreshRow = {
  id: string;
  userId: string;
  familyId: string;
  expiresAt: Date;
  revokedAt: Date | null;
  revokedReason: RevokeReason | null;
  dbNow: Date;
};

export async function findRefresh(tx: Tx, tenantId: string, hash: Buffer) {
  const [row] = await tx
    .select({
      id: refreshTokens.id,
      userId: refreshTokens.userId,
      familyId: refreshTokens.familyId,
      expiresAt: refreshTokens.expiresAt,
      revokedAt: refreshTokens.revokedAt,
      revokedReason: refreshTokens.revokedReason,
      dbNow: sql<string>`now()`.mapWith((v: string) => new Date(v)),
    })
    .from(refreshTokens)
    .where(and(eq(refreshTokens.tenantId, tenantId), eq(refreshTokens.tokenHash, hash)))
    .limit(1);
  return (row as RefreshRow | undefined) ?? null;
}

const revokeSet = (reason: RevokeReason) => ({ revokedAt: sql`now()`, revokedReason: reason });
const active = (tenantId: string) =>
  and(eq(refreshTokens.tenantId, tenantId), isNull(refreshTokens.revokedAt));

/** Thu hồi token cũ khi xoay; false = request khác đã xoay trước (thua race). */
export async function rotateRefresh(tx: Tx, tenantId: string, id: string, replacedBy: string) {
  const rows = await tx
    .update(refreshTokens)
    .set({ ...revokeSet("rotated"), replacedBy })
    .where(and(active(tenantId), eq(refreshTokens.id, id)))
    .returning({ id: refreshTokens.id });
  return rows.length === 1;
}

/** "swapped" = token kế nhiệm chưa dùng đã bị thay; "reuse" = kế nhiệm đã dùng/thu hồi; "gone" = token cũ không còn trong ân hạn. */
export type SwapResult = "swapped" | "reuse" | "gone";

/**
 * Cấp lại trong ân hạn, GIỮ MỘT LÁ SỐNG MỖI CHUỖI. `oldId` = token đã xoay ≤ `graceMs` mà bị trình lại.
 * (1) khoá hàng `oldId` FOR UPDATE — các lượt thua race / kẻ trộm phát lại xếp hàng tại đây, mỗi lượt đọc
 *     `replaced_by` MỚI NHẤT sau khi chờ; (2) một câu SQL: thu hồi kế nhiệm CHƯA DÙNG (còn sống) và trỏ
 *     `oldId.replaced_by` sang token mới `newId`. Kế nhiệm đã bị dùng (rotated/thu hồi) ⇒ "reuse": người gọi thu hồi
 *     cả chuỗi. Lá bị thay mang lý do `reuse` (CHECK của cột không có giá trị riêng; thêm cần migration): trình lại nó ⇒
 *     `classifyRefresh` = reuse ⇒ thu hồi chuỗi, KHÔNG mở thêm ân hạn (chống ping-pong). Thứ tự khoá toàn cục giữa các
 *     hàng token: id tăng dần (uuidv7 = cũ → mới); `revokeFamily` khoá cùng thứ tự.
 */
export async function swapUnusedSuccessor(
  tx: Tx,
  t: { tenantId: string; oldId: string; newId: string; graceMs: number },
): Promise<SwapResult> {
  const locked = (await tx.execute(
    sql`select replaced_by as sid from admin.refresh_tokens
      where tenant_id = ${t.tenantId} and id = ${t.oldId} and revoked_reason = 'rotated'
        and revoked_at > now() - make_interval(secs => ${t.graceMs / 1000}) for update`,
  )) as unknown as { sid: string | null }[];
  const sid = locked[0]?.sid;
  if (!sid) return "gone";
  const swapped = (await tx.execute(
    sql`with s as (
        update admin.refresh_tokens set revoked_at = now(), revoked_reason = 'reuse', replaced_by = ${t.newId}
        where tenant_id = ${t.tenantId} and id = ${sid} and revoked_at is null returning id)
      update admin.refresh_tokens set replaced_by = ${t.newId}
      where tenant_id = ${t.tenantId} and id = ${t.oldId} and exists (select 1 from s) returning id`,
  )) as unknown as { id: string }[];
  return swapped.length === 1 ? "swapped" : "reuse";
}

export async function revokeRefresh(tx: Tx, tenantId: string, id: string, reason: RevokeReason) {
  await tx
    .update(refreshTokens)
    .set(revokeSet(reason))
    .where(and(active(tenantId), eq(refreshTokens.id, id)));
}

/**
 * Thu hồi mọi token sống của chuỗi. Thứ tự khoá chung (tránh deadlock): hàng token theo id tăng dần (uuidv7 = cũ → mới,
 * cùng thứ tự rotate/cấp lại). SELECT … FOR UPDATE trước rồi UPDATE là câu thứ hai (snapshot mới): token vừa được
 * rotate chèn xong trong lúc ta chờ khoá vẫn bị UPDATE thấy. (`lockUserShared` là FOR SHARE nên không tuần tự hoá gì.)
 */
export async function revokeFamily(tx: Tx, tenantId: string, familyId: string, r: RevokeReason) {
  await tx.execute(
    sql`select id from admin.refresh_tokens
      where tenant_id = ${tenantId} and family_id = ${familyId} and revoked_at is null
      order by id for update`,
  );
  await tx
    .update(refreshTokens)
    .set(revokeSet(r))
    .where(and(active(tenantId), eq(refreshTokens.familyId, familyId)));
}

/** Thu hồi mọi token đang sống của user; `keepFamily` = phiên hiện tại được giữ (tự đổi mật khẩu). */
export async function revokeUserTokens(
  tx: Tx,
  t: { tenantId: string; userId: string; reason: RevokeReason; keepFamily?: string | null },
): Promise<void> {
  const keep = t.keepFamily ? ne(refreshTokens.familyId, t.keepFamily) : undefined;
  await tx
    .update(refreshTokens)
    .set(revokeSet(t.reason))
    .where(and(active(t.tenantId), eq(refreshTokens.userId, t.userId), keep));
}

/** Đổi mật khẩu: tăng version, đặt lại bộ đếm, đổi password_changed_at (change_token cũ mất hiệu lực). */
export async function updatePassword(tx: Tx, tenantId: string, userId: string, hash: string) {
  await tx
    .update(users)
    .set({
      passwordHash: hash,
      mustChangePassword: false,
      passwordChangedAt: sql`now()`,
      failedLogins: 0,
      lockedUntil: null,
      version: sql`${users.version} + 1`,
      updatedAt: sql`now()`,
    })
    .where(and(eq(users.tenantId, tenantId), eq(users.id, userId)));
}

/**
 * N5B-FR-03 · rehash legacy ⇒ argon2id: CAS theo hash cũ (login song song ⇒ đúng một lần). Không đổi version,
 * password_changed_at, phiên (cùng mật khẩu — readiness R7). Trả true khi CAS trúng.
 */
export async function rehashLegacy(
  tx: Tx,
  k: { tenantId: string; userId: string },
  from: string,
  to: string,
): Promise<boolean> {
  const rows = await tx
    .update(users)
    .set({ passwordHash: to })
    .where(
      and(eq(users.tenantId, k.tenantId), eq(users.id, k.userId), eq(users.passwordHash, from)),
    )
    .returning({ id: users.id });
  return rows.length === 1;
}

export async function lockPasswordRow(tx: Tx, tenantId: string, userId: string) {
  const [row] = await tx
    .select({ passwordChangedAt: users.passwordChangedAt, lockedUntil: users.lockedUntil })
    .from(users)
    .where(and(eq(users.tenantId, tenantId), eq(users.id, userId)))
    .for("no key update");
  return row ?? null;
}

/** PATCH /auth/me: ghi sau thắng, vẫn tăng version. */
export async function updatePrefs(
  tx: Tx,
  tenantId: string,
  userId: string,
  prefs: { locale?: Locale; theme?: Theme },
) {
  await tx
    .update(users)
    .set({ ...prefs, version: sql`${users.version} + 1`, updatedAt: sql`now()` })
    .where(and(eq(users.tenantId, tenantId), eq(users.id, userId)));
}

/** Khoá tenant (M1-R10): thu hồi mọi token đang sống của tenant. */
export async function revokeTenantTokens(tx: Tx, tenantId: string, reason: RevokeReason) {
  await tx.update(refreshTokens).set(revokeSet(reason)).where(active(tenantId));
}

/**
 * Refresh: giữ hàng user FOR SHARE trong lúc xoay token để lock/reset/khoá tenant (FOR NO KEY UPDATE trên user)
 * chờ rotate commit rồi mới thu hồi — câu UPDATE thu hồi khi đó thấy cả token mới (review vòng 2 N1). Chỉ khoá
 * hàng user (không khoá tenant) để không tạo vòng chờ với khoá tenant.
 */
export async function lockUserShared(tx: Tx, tenantId: string, userId: string): Promise<void> {
  await tx.execute(
    sql`select 1 from admin.users where tenant_id = ${tenantId} and id = ${userId} for share`,
  );
}
