// ADM-FR-04, ADM-FR-05, ADM-FR-63, ADM-BR-08, ADM-BR-09 · nghiệp vụ users (plan M1 §5). Không biết HTTP; ghi = một `configWrite` (tx + scope + bump/NOTIFY sau commit).
import { randomBytes } from "node:crypto";
import type { Locale } from "@ai/contracts/common";
import type {
  User,
  UserCreateRequest,
  UserCreateResponse,
  UserListQuery,
  UserListResponse,
  UserUpdateRequest,
} from "@ai/contracts/users";
import {
  type AuditActionValue,
  type Db,
  type DbScope,
  hashPassword,
  type Tx,
  withScope,
} from "@ai/db";
import { auditOf, recordAudit } from "../../lib/audit/audit.write";
import { type ConfigSink, configWrite } from "../../lib/config/config-write";
import { appError, companyError, extOrgError } from "../../lib/errors";
import { afterLock, type TestHooks } from "../../lib/test-hooks";
import { generateTempPassword } from "../auth/auth.rules";
import { revokeUserSessions } from "../auth/auth.service";
import type { LoginLimiter } from "../auth/limit/limit.redis";
import { auditLockClear, clearAccountLock } from "../auth/limit/limit.service";
import { canResetTotpFor } from "../auth/totp/totp.rules";
import { adminResetTotp } from "../auth/totp/totp.service";
import {
  assertAreaAdmins,
  companyRoleIdByKey,
  lockAreaAdmins,
  seedCompanyRoles,
} from "../company/public";
import { PLATFORM_TENANT_KEY } from "../tenants/tenants.rules";
import { companyRoleFor, joinContractsGroup, roleIsDerived } from "./users.company-role";
import { mapUserConflict, toUser, userAudit } from "./users.dto";
import { assertCreatePrivilege, assertReset, assertTargetPrivilege } from "./users.privilege";
import type { UserRow } from "./users.repo";
import * as repo from "./users.repo";
import {
  type Actor,
  canSeeUser,
  checkLastAdmin,
  checkRoleAssignment,
  checkRoleChange,
  checkSelfAction,
  externalRoleAllowed,
  isAdminRole,
  isEmailRequired,
  type Role,
  type RuleError,
  resolveTenantScope,
} from "./users.rules";
import { guardUnlock } from "./users.unlock";

export type UsersCtx = { db: Db; hooks?: TestHooks; limiter?: LoginLimiter; now?: () => Date };
export type Call = { ctx: UsersCtx; actor: Actor; scope: DbScope; supportReason?: string };

export { mapUserConflict, toUser, userAudit };

const fail = (e: RuleError | null): void => {
  if (e) throw appError(e.code, e.details);
};

async function insertAndRead(tx: Tx, u: repo.NewUser): Promise<User> {
  // Savepoint để lỗi 23505 không làm hỏng transaction ngoài trước khi dịch mã lỗi.
  const id = await tx.transaction((sp) => repo.insertUser(sp, u)).catch(mapUserConflict);
  const row = await repo.findUserRow(tx, u.tenantId, id);
  if (!row) throw new Error("users: không đọc lại được user vừa tạo");
  return toUser(row);
}

/** FR-60: tenant_admin đầu tiên, must_change_password. `email: null` chỉ từ tenant-owner-setup (DB 0020; API vẫn bắt). */
export async function createFirstAdmin(
  tx: Tx,
  input: {
    tenantId: string;
    username: string;
    displayName: string;
    email: string | null;
    locale: Locale;
  },
  passwordHash: string,
  actorId: string,
): Promise<User> {
  const u = { ...input, role: "tenant_admin", passwordHash, lockedByTenant: false } as const;
  // CR-196: công ty mới có 3 nhóm mặc định; người đầu tiên là «Quản lý» (trigger suy tenant_admin).
  await seedCompanyRoles(tx, [input.tenantId]);
  const companyRoleId = await companyRoleIdByKey(tx, input.tenantId, "manager");
  return insertAndRead(tx, { ...u, companyRoleId, updatedBy: actorId });
}

/** Khoá/mở khoá tenant (FR-61, M1-R10): đặt/gỡ `locked_by_tenant` cho user của tenant. */
export function setTenantLockFlags(
  tx: Tx,
  tenantId: string,
  locked: boolean,
  actorId: string,
): Promise<void> {
  return repo.setLockedByTenant(tx, tenantId, locked, actorId);
}

/** tenant_admin chỉ thấy tenant mình (BR-09); platform không lọc tenant (RLS scope platform vẫn áp). */
const tenantFilter = (a: Actor) => (a.role === "platform_admin" ? null : a.tenantId);

/** Không thấy (tenant khác, id lạ) → 404 cùng body (M1-R13). */
async function mustFindUser(tx: Tx, a: Actor, id: string): Promise<UserRow> {
  const u = await repo.findUserRow(tx, tenantFilter(a), id);
  if (!u || !canSeeUser(a, u)) throw appError("NOT_FOUND");
  return u;
}

async function reread(tx: Tx, u: { tenantId: string; id: string }): Promise<User> {
  const row = await repo.findUserRow(tx, u.tenantId, u.id);
  if (!row) throw appError("NOT_FOUND");
  return toUser(row);
}

/** Mọi ghi lên user: khoá hàng tenant rồi user (FOR NO KEY UPDATE: không deadlock với login/refresh), kiểm đặc quyền (Q4), trả bản đọc lại sau khoá. */
async function lockTarget(tx: Tx, a: Actor, seen: UserRow): Promise<UserRow> {
  await repo.findTenantBrief(tx, seen.tenantId, { lock: "no key update" });
  if (!(await repo.lockUserRow(tx, seen.tenantId, seen.id))) throw appError("NOT_FOUND");
  await assertTargetPrivilege(tx, a, seen);
  return mustFindUser(tx, a, seen.id);
}

/** BR-08 trên bản đã khoá (hai admin khoá nhau cùng lúc → đúng một thành công). */
async function guardLastAdmin(
  tx: Tx,
  u: UserRow,
  change: { active?: boolean; role?: Role },
): Promise<void> {
  if (!isAdminRole(u.role)) return;
  const others = await repo.countOtherActiveAdmins(tx, {
    role: u.role,
    tenantId: u.tenantId,
    excludeId: u.id,
  });
  fail(checkLastAdmin(u, change, others));
}

export async function listUsers(c: Call, q: UserListQuery): Promise<UserListResponse> {
  const r = resolveTenantScope(c.actor, q.tenant_id, "read");
  if ("code" in r) throw appError(r.code);
  const f = { ...q, tenantId: r.tenantId, externalOrgId: q.external_org_id };
  const { rows, counts } = await withScope(c.ctx.db, c.scope, (tx) => repo.listUsers(tx, f));
  return {
    items: rows.map(({ total: _t, ...u }) => toUser(u)),
    total: rows[0]?.total ?? 0,
    counts,
  };
}

export function getUser(c: Call, id: string): Promise<User> {
  return withScope(c.ctx.db, c.scope, async (tx) => toUser(await mustFindUser(tx, c.actor, id)));
}

/** CR-159: onboarding có thể truyền mật khẩu chung (`password`) và bỏ ép đổi (`mustChange=false`); API công khai không dùng. */
export type CreateOpts = { password?: string; mustChange?: boolean };

async function newTempPassword(given?: string): Promise<{ pw: string; hash: string }> {
  const pw = given ?? generateTempPassword((n) => randomBytes(n));
  return { pw, hash: await hashPassword(pw) };
}

/** FR-04: user mới luôn `must_change_password`; tenant đang khoá → `locked_by_tenant=true` (spec §3). */
export async function createUser(
  c: Call,
  queryTenantId: string | undefined,
  input: UserCreateRequest,
  opts?: CreateOpts,
): Promise<UserCreateResponse> {
  const r = resolveTenantScope(c.actor, queryTenantId, "write");
  if ("code" in r) throw appError(r.code);
  return createUserIn(c, r.tenantId as string, input, undefined, opts);
}

/**
 * CR-102a · user ngoài: role luôn `member`, `kind=external`, `external_org_id` = công ty. `guard` chạy trong cùng
 * transaction SAU khoá tenant (khoá + kiểm công ty còn active, cùng tenant) — do module external-orgs cấp.
 */
export function createExternalUser(
  c: Call,
  org: { id: string; tenantId: string },
  input: Omit<UserCreateRequest, "role">,
  guard: (tx: Tx) => Promise<void>,
): Promise<UserCreateResponse> {
  const ext = { orgId: org.id, guard };
  return createUserIn(c, org.tenantId, { ...input, role: "member" }, ext);
}

type ExtCreate = { orgId: string; guard: (tx: Tx) => Promise<void> };

async function createUserIn(
  c: Call,
  tenantId: string,
  input: UserCreateRequest,
  ext?: ExtCreate,
  opts?: CreateOpts,
): Promise<UserCreateResponse> {
  const temp = await newTempPassword(opts?.password);
  const user = await configWrite(c, "user.save", async (tx, ch) => {
    // FOR SHARE: tenant không bị khoá/mở khoá giữa lúc đọc `active` và lúc chèn user (locked_by_tenant đúng).
    const t = await repo.findTenantBrief(tx, tenantId, { lock: "share" });
    await afterLock(c.ctx.hooks, "user.save", "locked");
    if (!t) throw appError("NOT_FOUND");
    if (ext) await ext.guard(tx);
    fail(checkRoleAssignment(c.actor, t.key === PLATFORM_TENANT_KEY, input.role));
    const cr = await companyRoleFor(tx, tenantId, input, !!ext);
    await assertCreatePrivilege(tx, c.actor, input, cr);
    const email = input.email ?? null;
    const created = await insertAndRead(tx, {
      tenantId,
      username: input.username,
      displayName: input.display_name,
      email,
      role: cr?.role ?? input.role,
      companyRoleId: cr?.id ?? null,
      locale: input.locale,
      passwordHash: temp.hash,
      lockedByTenant: !t.active,
      updatedBy: c.actor.userId,
      ...(opts?.mustChange === false ? { mustChangePassword: false } : {}),
      ...(ext ? { kind: "external" as const, externalOrgId: ext.orgId } : {}),
    });
    ch.changed({ entity: "user", tenantId });
    ch.audit(userAudit("create", null, created));
    // CR-196: vào group contracts theo mức Hợp đồng của nhóm (chỉ khi công ty đang bật contracts; mức Không ⇒ không group).
    if (cr)
      await joinContractsGroup(tx, ch, { tenantId, actorId: c.actor.userId, userId: created.id });
    await afterLock(c.ctx.hooks, "user.save", "rows");
    return created;
  });
  return { user, temp_password: temp.pw };
}

/** Chỉ trường gửi lên và khác giá trị hiện tại (G8: trùng hết → không tăng version). */
function diffUser(u: UserRow, input: UserUpdateRequest): repo.UserSet {
  const set: repo.UserSet = {};
  if (input.display_name !== undefined && input.display_name !== u.displayName) {
    set.displayName = input.display_name;
  }
  if (input.email !== undefined && input.email !== u.email) set.email = input.email;
  if (input.role !== undefined && input.role !== u.role) set.role = input.role;
  if (input.locale !== undefined && input.locale !== u.locale) set.locale = input.locale;
  return set;
}

function checkUpdate(c: Call, u: UserRow, set: repo.UserSet): void {
  if (set.role && roleIsDerived(u)) throw companyError("ROLE_DERIVED");
  if (set.role && !externalRoleAllowed(u.kind, set.role)) {
    throw extOrgError("EXTERNAL_USER_NOT_ALLOWED");
  }
  if (set.role) {
    fail(checkRoleChange(c.actor, u, set.role));
    fail(checkRoleAssignment(c.actor, u.tenantKey === PLATFORM_TENANT_KEY, set.role));
  }
  const role = set.role ?? u.role;
  const email = set.email !== undefined ? set.email : u.email;
  if (isEmailRequired(role) && !email) throw appError("EMAIL_REQUIRED");
}

/** PATCH theo `version` trên bản đã khoá: lệch → 409 {current, updated_at}; PATCH song song → đúng một thắng. */
export function updateUser(c: Call, id: string, input: UserUpdateRequest): Promise<User> {
  return configWrite(c, "user.save", async (tx, ch) => {
    const u = await lockTarget(tx, c.actor, await mustFindUser(tx, c.actor, id));
    await afterLock(c.ctx.hooks, "user.save", "locked");
    if (u.version !== input.version) {
      const current = toUser(u);
      throw appError("VERSION_CONFLICT", { current, updated_at: current.updated_at });
    }
    const set = diffUser(u, input);
    checkUpdate(c, u, set);
    if (Object.keys(set).length === 0) return toUser(u);
    if (set.role) await guardLastAdmin(tx, u, { role: set.role });
    const by = { by: c.actor.userId };
    await tx.transaction((sp) => repo.updateUser(sp, u, set, by)).catch(mapUserConflict);
    if (set.companyRoleId) await assertAreaAdmins(tx, u.tenantId); // CR-196: còn ≥1 Quản trị Phân quyền/Nhân viên
    ch.changed({ entity: "user", tenantId: u.tenantId });
    return rereadAudited(tx, ch, "update", u);
  });
}

/** Đọc lại sau ghi + `ch.audit` (before = bản đã khoá, after = bản đọc lại). */
async function rereadAudited(
  tx: Tx,
  ch: ConfigSink,
  action: AuditActionValue,
  before: UserRow,
): Promise<User> {
  const after = await reread(tx, before);
  ch.audit(userAudit(action, toUser(before), after));
  return after;
}

/** FR-05: khoá → `active=false` + thu hồi mọi refresh token; đã khoá → trả bản hiện tại, không ghi. */
export function lockUser(c: Call, id: string): Promise<User> {
  return configWrite(c, "user.save", async (tx, ch) => {
    const seen = await mustFindUser(tx, c.actor, id);
    fail(checkSelfAction(c.actor, seen.id, "lock"));
    if (!seen.active) return toUser(seen);
    if (roleIsDerived(seen)) await lockAreaAdmins(tx, seen.tenantId);
    const u = await lockTarget(tx, c.actor, seen);
    await afterLock(c.ctx.hooks, "user.save", "locked");
    if (!u.active) return toUser(u);
    await guardLastAdmin(tx, u, { active: false });
    await repo.updateUser(tx, u, { active: false }, { by: c.actor.userId });
    await revokeUserSessions(tx, { tenantId: u.tenantId, userId: u.id, reason: "user_locked" });
    if (roleIsDerived(u)) await assertAreaAdmins(tx, u.tenantId);
    ch.changed({ entity: "user", tenantId: u.tenantId });
    await afterLock(c.ctx.hooks, "user.save", "rows");
    return rereadAudited(tx, ch, "lock", u);
  });
}

/** Mở khoá: `active=true` + xoá khoá tạm (DB + Redis L1); không gỡ `locked_by_tenant` (M1-R10). Lặp lại không tăng version. */
export function unlockUser(c: Call, id: string): Promise<User> {
  return configWrite(c, "user.save", async (tx, ch) => {
    const u = await guardUnlock(tx, c.actor, id, { find: mustFindUser, lock: lockTarget }); // Q12
    if (u.deactivatedAt !== null) throw extOrgError("USER_DEACTIVATED");
    const clear = { failedLogins: 0, lockedUntil: null };
    const redisLocked = await clearAccountLock(c.ctx.limiter, u, c.ctx.now?.() ?? new Date());
    // Chỉ bỏ khoá tạm (sổ sách đăng nhập) → không bump (M3-R15); mở lại active → bump.
    if (!u.active) {
      await repo.updateUser(tx, u, { ...clear, active: true }, { by: c.actor.userId });
      ch.changed({ entity: "user", tenantId: u.tenantId });
      return rereadAudited(tx, ch, "unlock", u);
    }
    if (u.lockedUntil === null && !redisLocked) return toUser(u);
    if (u.lockedUntil !== null) await repo.updateUser(tx, u, clear, false);
    const out = await reread(tx, u);
    await auditLockClear(tx, u, c.actor.userId);
    return out;
  });
}

/** Đăng xuất mọi thiết bị (FR-05): thu hồi refresh token, giữ `active`; access token đã cấp sống tới `exp`. */
export function logoutAll(c: Call, id: string): Promise<void> {
  return withScope(c.ctx.db, c.scope, async (tx) => {
    const u = await mustFindUser(tx, c.actor, id);
    await assertTargetPrivilege(tx, c.actor, u);
    await revokeUserSessions(tx, { tenantId: u.tenantId, userId: u.id, reason: "logout_all" });
  });
}

/** Reset (M1-R17): mật khẩu tạm 16 ký tự trả một lần, bắt đổi, xoá khoá tạm, thu hồi mọi phiên. Không bump config_version → audit tường minh, câu cuối tx (plan M4 §4.1). */
export async function resetPassword(c: Call, id: string): Promise<{ temp_password: string }> {
  fail(checkSelfAction(c.actor, id, "reset_password"));
  const temp = await newTempPassword();
  return withScope(c.ctx.db, c.scope, async (tx) => {
    const u = await lockTarget(tx, c.actor, await mustFindUser(tx, c.actor, id));
    await assertReset(tx, c.actor, u, c.supportReason);
    await clearAccountLock(c.ctx.limiter, u, c.ctx.now?.() ?? new Date()); // CR-199: sau mọi kiểm tra, trước khi ghi
    const set = { passwordHash: temp.hash, mustChangePassword: true, failedLogins: 0 };
    const by = { by: c.actor.userId };
    await repo.updateUser(tx, u, { ...set, lockedUntil: null, passwordChanged: true }, by);
    await revokeUserSessions(tx, { tenantId: u.tenantId, userId: u.id, reason: "password_reset" });
    const after = await reread(tx, u);
    const e = userAudit("update", toUser(u), after, { password_reset: true });
    await recordAudit(tx, { ...e, actorId: c.actor.userId, supportReason: c.supportReason });
    return { temp_password: temp.pw };
  });
}

/**
 * ADM-FR-08 · Admin tắt 2FA hộ (plan-cd §7): khoá tenant → user, `canResetTotpFor`, chưa bật → 409; xoá + audit
 * `delete user_totp` như tự tắt. Không thu hồi phiên (Q10); không bump config_version (như disableTotp).
 */
export function disableUserTotp(c: Call, id: string): Promise<User> {
  return withScope(c.ctx.db, c.scope, async (tx) => {
    const u = await lockTarget(tx, c.actor, await mustFindUser(tx, c.actor, id));
    fail(canResetTotpFor(c.actor, { id: u.id, tenantId: u.tenantId }));
    const who = { tenantId: u.tenantId, userId: u.id };
    const before = { enabled: true, ...(await adminResetTotp(tx, who)) };
    const target = { entityId: u.id, entityName: u.username, tenantId: u.tenantId };
    const e = auditOf("delete", "user_totp", { ...target, before, after: null });
    await recordAudit(tx, { ...e, actorId: c.actor.userId });
    return reread(tx, u);
  });
}

/**
 * CR-102a · vô hiệu user ngoài (câu 9: không xoá cứng): `active=false` + `deactivated_at` + thu hồi phiên. User phải
 * thuộc đúng công ty `orgId` (route đối tác) — user nội bộ / công ty khác ⇒ 404. Lặp lại ⇒ trả bản hiện tại.
 */
export function deactivateExternalUser(c: Call, orgId: string, id: string): Promise<User> {
  return configWrite(c, "user.save", async (tx, ch) => {
    const seen = await mustFindUser(tx, c.actor, id);
    if (seen.kind !== "external" || seen.externalOrgId !== orgId) throw appError("NOT_FOUND");
    const u = await lockTarget(tx, c.actor, seen);
    if (u.deactivatedAt !== null) return toUser(u);
    const set = { active: false, deactivatedAt: new Date() };
    await repo.updateUser(tx, u, set, { by: c.actor.userId });
    await revokeUserSessions(tx, { tenantId: u.tenantId, userId: u.id, reason: "user_locked" });
    ch.changed({ entity: "user", tenantId: u.tenantId });
    return rereadAudited(tx, ch, "lock", u);
  });
}
