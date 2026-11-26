// CR-196 A9 · BR-NV-1..7: nhân viên (danh sách gộp, tạo kèm phòng/chức danh/quản lý/nhóm, mở lại, cấp lại mật khẩu, đổi phòng/quản lý).
// Mọi ghi = một tx `configWrite`: lockAreaAdmins ĐẦU tiên (trừ PATCH phòng/quản lý, không đổi quản trị) → … → assertAreaAdmins.
import { randomBytes } from "node:crypto";
import type {
  StaffCreate,
  StaffCreateResponse,
  StaffListQuery,
  StaffListResponse,
  StaffRejectReason,
  StaffResetResponse,
  StaffUpdate,
  UsernameSuggestResponse,
} from "@ai/contracts/company";
import { type ConfigSink, type Db, type DbScope, hashPassword, type Tx, withScope } from "@ai/db";
import { auditOf } from "../../lib/audit/audit.write";
import { configWrite } from "../../lib/config/config-write";
import { appError, companyError } from "../../lib/errors";
import type { TestHooks } from "../../lib/test-hooks";
import { generateTempPassword } from "../auth/auth.rules";
import { setManagerIn } from "../org/org.service";
import { lockOrgTree, tenantOf } from "../org/org.shared";
import { joinContractsGroup } from "../users/users.company-role";
import { mapUserConflict, toUser, userAudit } from "../users/users.dto";
import * as users from "../users/users.repo";
import { type Actor, isEmailRequired } from "../users/users.rules";
import { resetPassword, type Call as UsersCall } from "../users/users.service";
import { findGuardRow } from "./company.repo";
import { assertAreaAdmins, lockAreaAdmins } from "./company.service";
import { companyRoleIdByKey, findCompanyRole } from "./company-seed.repo";
import { syncContractsMembership } from "./roles.repo";
import * as repo from "./staff.repo";
import { baseUsername, canSeeEmail, pickUsername, resolveCreateRole } from "./staff.rules";
import * as titles from "./titles.repo";

export type StaffCall = {
  ctx: { db: Db; hooks?: TestHooks };
  actor: Actor;
  scope: DbScope;
  /** Lý do hỗ trợ của người Evolu → `summary.support_reason`. */
  supportReason?: string;
};

const reject = (reason: StaffRejectReason) => appError("VALIDATION_ERROR", { reason });

const isPlatform = (c: StaffCall) => c.actor.role === "platform_admin";

/** Mức khu vực của người gọi (người Evolu: toàn quyền). Một câu. */
async function callerLevels(tx: Tx, c: StaffCall, t: string) {
  if (isPlatform(c)) return { staff: "admin" as const, perm: "admin" as const };
  const g = await findGuardRow(tx, t, c.actor.userId);
  return { staff: g?.levels?.staff, perm: g?.levels?.perm };
}

export function listStaff(c: StaffCall, q: StaffListQuery): Promise<StaffListResponse> {
  const t = tenantOf(c, q.tenant_id, "read");
  return withScope(c.ctx.db, c.scope, async (tx) => {
    const lv = await callerLevels(tx, c, t);
    const email = canSeeEmail({ platform: isPlatform(c), staff: lv.staff });
    return repo.listStaff(tx, t, q, email);
  });
}

export function suggestUsername(
  c: StaffCall,
  q: { name: string; tenant_id?: string },
): Promise<UsernameSuggestResponse> {
  const t = tenantOf(c, q.tenant_id, "read");
  const base = baseUsername(q.name);
  return withScope(c.ctx.db, c.scope, async (tx) => ({
    username: pickUsername(base, new Set(await repo.usernamesLike(tx, t, base))),
  }));
}

async function newTemp(): Promise<{ pw: string; hash: string }> {
  const pw = generateTempPassword((n) => randomBytes(n));
  return { pw, hash: await hashPassword(pw) };
}

/** BR-NV-4: trùng người đang làm ⇒ 409 USERNAME_TAKEN/EMAIL_TAKEN; trùng người đã nghỉ ⇒ 409 STAFF_LEFT_EXISTS kèm user_id. */
async function assertFree(tx: Tx, t: string, who: { username: string; email: string | null }) {
  const clashes = await repo.findClashes(tx, t, who);
  const live = clashes.find((x) => x.active || x.kind !== "internal");
  if (live) throw appError(live.by === "username" ? "USERNAME_TAKEN" : "EMAIL_TAKEN");
  const left = clashes[0];
  if (left) throw companyError("STAFF_LEFT_EXISTS", { user_id: left.id });
}

/** BR-CD-5: chọn nhóm quyền; người gọi không có Phân quyền: Quản trị ⇒ nhóm gợi ý của chức danh chính, không có ⇒ «Nhân viên». */
async function pickRole(tx: Tx, t: string, input: StaffCreate, canChoose: boolean) {
  const def = await companyRoleIdByKey(tx, t, "staff");
  if (!def) throw appError("INVALID_REFERENCE", { field: "role_id" });
  const sug = input.titles?.primary
    ? await repo.suggestedRoleOf(tx, t, input.titles.primary)
    : null;
  const want = resolveCreateRole({
    canChoose,
    requested: input.role_id,
    titleSuggested: sug,
    defaultId: def,
  });
  const role = await findCompanyRole(tx, t, want);
  if (!role) throw appError("INVALID_REFERENCE", { field: "role_id" });
  // Q4: gợi ý của chức danh không được nâng quyền người không có Phân quyền: Quản trị.
  if (!canChoose && role.perm_level === "admin") return (await findCompanyRole(tx, t, def)) ?? role;
  return role;
}

/** Chức danh chính + kiêm nhiệm của người mới (id phải thuộc công ty). */
async function applyTitles(tx: Tx, t: string, userId: string, input: StaffCreate): Promise<void> {
  const p = input.titles;
  if (!p) return;
  const ids = [...(p.primary ? [p.primary] : []), ...p.extras];
  if (ids.length > 0 && (await titles.countExistingTitles(tx, t, ids)) !== ids.length)
    throw appError("NOT_FOUND");
  await titles.replacePersonTitles(tx, t, userId, p.primary, p.extras);
}

async function applyOrg(
  tx: Tx,
  ch: ConfigSink,
  w: { t: string; actorId: string; userId: string },
  o: { department_id?: string | null; manager_id?: string | null },
): Promise<string[]> {
  let before: string[] = [];
  if (o.department_id !== undefined) {
    const d = await repo.setUserDepartment(tx, w.t, {
      userId: w.userId,
      groupId: o.department_id,
      actorId: w.actorId,
    });
    if (d.result === "head") throw reject("member_is_head");
    if (!d.result) throw appError("NOT_FOUND");
    before = d.before;
    ch.changed({ entity: "group", tenantId: w.t });
  }
  if (o.manager_id !== undefined) await setManagerIn(tx, ch, w, { manager_id: o.manager_id });
  return before;
}

export async function createStaff(
  c: StaffCall,
  q: string | undefined,
  input: StaffCreate,
): Promise<StaffCreateResponse> {
  const t = tenantOf(c, q, "write");
  const temp = await newTemp();
  const w = { t, actorId: c.actor.userId };
  const id = await configWrite(c, "user.save", async (tx, ch) => {
    await lockAreaAdmins(tx, t);
    const email = input.email ?? null;
    await assertFree(tx, t, { username: input.username, email });
    const lv = await callerLevels(tx, c, t);
    const role = await pickRole(tx, t, input, lv.perm === "admin");
    const derived = role.perm_level === "admin" ? "tenant_admin" : "member";
    if (!email && isEmailRequired(derived)) throw appError("EMAIL_REQUIRED");
    const tenant = await users.findTenantBrief(tx, t, { lock: "share" });
    if (!tenant) throw appError("NOT_FOUND");
    const newId = await tx
      .transaction((sp) =>
        users.insertUser(sp, {
          tenantId: t,
          username: input.username,
          displayName: input.display_name,
          email,
          role: derived,
          companyRoleId: role.id,
          locale: "vi",
          passwordHash: temp.hash,
          lockedByTenant: !tenant.active,
          updatedBy: c.actor.userId,
        }),
      )
      .catch(mapUserConflict);
    await applyTitles(tx, t, newId, input);
    await applyOrg(tx, ch, { ...w, userId: newId }, input);
    await joinContractsGroup(tx, ch, { tenantId: t, actorId: c.actor.userId, userId: newId });
    await assertAreaAdmins(tx, t);
    const row = await users.findUserRow(tx, t, newId);
    if (!row) throw new Error("staff: không đọc lại được user vừa tạo");
    ch.changed({ entity: "user", tenantId: t });
    ch.audit(userAudit("create", null, toUser(row)));
    return newId;
  });
  return { user_id: id, username: input.username, temp_password: temp.pw, reopened: false };
}

/** BR-NV-4: mở lại người đã nghỉ — active, nhóm «Nhân viên», mật khẩu tạm mới, group Hợp đồng theo nhóm; việc không quay lại. */
export async function reopenStaff(
  c: StaffCall,
  q: string | undefined,
  id: string,
): Promise<StaffCreateResponse> {
  const t = tenantOf(c, q, "write");
  const temp = await newTemp();
  const username = await configWrite(c, "user.save", async (tx, ch) => {
    await lockAreaAdmins(tx, t);
    const seen = await users.findUserRow(tx, t, id);
    const locked = seen ? await repo.lockStaff(tx, t, id) : null;
    if (!seen || !locked || locked.kind !== "internal") throw appError("NOT_FOUND");
    if (locked.active) throw reject("staff_not_left");
    const roleId = await companyRoleIdByKey(tx, t, "staff");
    if (!roleId) throw appError("NOT_FOUND");
    await users.updateUser(
      tx,
      seen,
      {
        active: true,
        companyRoleId: roleId,
        passwordHash: temp.hash,
        mustChangePassword: true,
        failedLogins: 0,
        lockedUntil: null,
        passwordChanged: true,
      },
      { by: c.actor.userId },
    );
    await syncContractsMembership(tx, t, c.actor.userId, { userId: id });
    await assertAreaAdmins(tx, t);
    const after = await users.findUserRow(tx, t, id);
    if (!after) throw appError("NOT_FOUND");
    ch.changed({ entity: "user", tenantId: t });
    ch.changed({ entity: "group", tenantId: t });
    ch.audit(userAudit("update", toUser(seen), toUser(after), { reopened: true }));
    return after.username;
  });
  return { user_id: id, username, temp_password: temp.pw, reopened: true };
}

/** BR-NV-3: «Cấp lại mật khẩu tạm» chỉ cho «Chưa đăng nhập» (huỷ mật khẩu cũ, thu hồi phiên); đã nghỉ/đã đăng nhập ⇒ 400. Người đã đăng nhập: dùng quên mật khẩu. */
export async function resetStaffPassword(
  c: StaffCall,
  q: string | undefined,
  id: string,
): Promise<StaffResetResponse> {
  const t = tenantOf(c, q, "write");
  const row = await withScope(c.ctx.db, c.scope, (tx) => users.findUserRow(tx, t, id));
  if (row?.kind !== "internal") throw appError("NOT_FOUND");
  if (!row.active) throw reject("staff_left");
  if (!row.mustChangePassword || row.lastLoginAt !== null) throw reject("already_logged_in");
  return resetPassword(c as UsersCall, id);
}

/** PATCH phòng ban/quản lý. Khoá cơ cấu (advisory) trước; không đổi quản trị nên không cần lockAreaAdmins (tránh đảo thứ tự khoá). */
export function updateStaff(
  c: StaffCall,
  q: string | undefined,
  id: string,
  input: StaffUpdate,
): Promise<{ user_id: string }> {
  const t = tenantOf(c, q, "write");
  const w = { t, actorId: c.actor.userId };
  return configWrite(c, "group.save", async (tx, ch) => {
    await lockOrgTree(tx, t);
    const u = await titles.lockInternalUser(tx, t, id);
    if (!u) throw appError("NOT_FOUND");
    const before = await applyOrg(tx, ch, { ...w, userId: id }, input);
    if (input.department_id !== undefined)
      ch.audit(
        auditOf("update", "user", {
          entityId: id,
          entityName: u.username,
          tenantId: t,
          before: null,
          after: null,
          summary: { department_id: input.department_id, before: { department_ids: before } },
        }),
      );
    ch.changed({ entity: "user", tenantId: t });
    return { user_id: id };
  });
}
