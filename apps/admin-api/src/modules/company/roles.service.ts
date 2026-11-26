// CR-196 A7 · BR-NQ-2..7, BR-QT-2/4: nhóm quyền công ty (danh sách, tạo, sửa mức, xoá, gán người). Mọi ghi: một tx `configWrite`
// — khoá tenant ĐẦU tiên (lockAreaAdmins) → company_roles → users → app_roles/group_members, kiểm quản trị cuối SAU khi ghi.
// Mức Hợp đồng là nguồn; thực thi qua vai app + group contracts (CR-112): đổi mức ⇒ trỏ bucket mặc định mới và chuyển ĐÚNG
// người của nhóm, hoặc đổi mức vai tuỳ biến 1:1 (giữ id group). users.role do trigger DB suy ra (tenant_admin ⇔ perm=admin).
import { randomUUID } from "node:crypto";
import {
  COMPANY_ROLES_MAX,
  type CompanyRole,
  type CompanyRoleAssign,
  type CompanyRoleCreate,
  type CompanyRolesResponse,
  type CompanyRoleUpdate,
  type ContractsLevel,
} from "@ai/contracts/company";
import { type ConfigSink, type Db, type DbScope, type Tx, withScope } from "@ai/db";
import { auditOf } from "../../lib/audit/audit.write";
import { configWrite } from "../../lib/config/config-write";
import { appError, companyError } from "../../lib/errors";
import { uniqueViolation } from "../../lib/pg-errors";
import type { TestHooks } from "../../lib/test-hooks";
import { ceilingOf, generatedRoleKey } from "../app-roles/app-roles.rules";
import { setCustomRoleLevel } from "../app-roles/app-roles.service";
import { type Actor, resolveTenantScope } from "../users/users.rules";
import { assertAreaAdmins, lockAreaAdmins } from "./company.service";
import { activeMemberIds, type BellArgs, nameOf, sendRoleBell } from "./roles.bell";
import * as repo from "./roles.repo";
import {
  aboveCeiling,
  ceilingLevel,
  changedAreas,
  planContractsLink,
  sameName,
} from "./roles.rules";

export type RoleCall = {
  ctx: { db: Db; hooks?: TestHooks };
  actor: Actor;
  scope: DbScope;
  /** CR-196 A11b: lý do hỗ trợ của người Evolu → `summary.support_reason`. */
  supportReason?: string;
};

function tenantOf(c: RoleCall, q: string | undefined, op: "read" | "write"): string {
  const r = resolveTenantScope(c.actor, q, op);
  if ("code" in r) throw appError(r.code);
  if (r.tenantId === null) throw appError("TENANT_REQUIRED");
  return r.tenantId;
}

const iso = (d: Date | string) => new Date(d).toISOString();
function toRole(r: repo.RoleRow): CompanyRole {
  return {
    id: r.id,
    key: r.key,
    name: r.name as CompanyRole["name"],
    is_default: r.is_default,
    levels: { contracts: r.contracts, staff: r.staff, perm: r.perm, task: r.task },
    member_count: r.member_count,
    active_count: r.active_count,
    version: r.version,
    updated_at: iso(r.updated_at),
  };
}

async function contractsCeiling(tx: Tx, t: string): Promise<ContractsLevel> {
  return ceilingLevel(ceilingOf("contracts", await repo.contractsEntitledKeys(tx, t)));
}

async function assertCeiling(tx: Tx, t: string, level: ContractsLevel): Promise<void> {
  if (level === "none") return;
  const ceiling = await contractsCeiling(tx, t);
  if (aboveCeiling(level, ceiling))
    throw companyError("ABOVE_CEILING", { area: "contracts", ceiling });
}

async function readRole(tx: Tx, t: string, id: string): Promise<CompanyRole> {
  const [r] = await repo.selectRoles(tx, t, 1, id);
  if (!r) throw appError("NOT_FOUND");
  return toRole(r);
}

/** Bắt unique tên ⇒ 409 NAME_TAKEN (BR-NQ-2). */
async function nameGuard<T>(p: Promise<T>): Promise<T> {
  try {
    return await p;
  } catch (e) {
    if (uniqueViolation(e) === repo.ROLE_NAME_INDEX) throw appError("NAME_TAKEN");
    throw e;
  }
}

/** Màn Nhóm quyền: 2 câu (danh sách kèm số người + trần Hợp đồng). */
export function listRoles(c: RoleCall, q: string | undefined): Promise<CompanyRolesResponse> {
  const t = tenantOf(c, q, "read");
  return withScope(c.ctx.db, c.scope, async (tx) => ({
    items: (await repo.selectRoles(tx, t, COMPANY_ROLES_MAX)).map(toRole),
    contracts_ceiling: await contractsCeiling(tx, t),
  }));
}

function roleAudit(
  action: "create" | "update" | "delete",
  t: string,
  r: { id: string; key: string; name: Record<string, string> },
  extra: Record<string, unknown>,
) {
  return auditOf(action, "config", {
    entityId: r.id,
    entityName: r.name.vi ?? r.key,
    tenantId: t,
    before: null,
    after: null,
    summary: { kind: "company_role", key: r.key, ...extra },
  });
}

export function createRole(
  c: RoleCall,
  q: string | undefined,
  input: CompanyRoleCreate,
): Promise<CompanyRole> {
  const t = tenantOf(c, q, "write");
  return configWrite(c, "group.save", async (tx, ch) => {
    await lockAreaAdmins(tx, t);
    await assertCeiling(tx, t, input.levels.contracts);
    const id = randomUUID();
    const key = generatedRoleKey(id);
    const bucket = planContractsLink(input.levels.contracts, null);
    const row = await nameGuard(
      repo.insertRole(
        tx,
        t,
        {
          id,
          key,
          name: input.name,
          levels: input.levels,
          bucket: bucket.kind === "bucket" ? bucket.key : null,
        },
        COMPANY_ROLES_MAX,
      ),
    );
    if (!row) throw appError("VALIDATION_ERROR", { max: COMPANY_ROLES_MAX });
    ch.changed({ entity: "group", tenantId: t });
    ch.audit(roleAudit("create", t, { id, key, name: input.name }, { levels: input.levels }));
    return readRole(tx, t, id);
  });
}

/** M1-R16: nâng nhóm lên perm=admin khi còn người đang làm chưa có email ⇒ EMAIL_REQUIRED kèm số người. */
async function assertMembersHaveEmail(tx: Tx, t: string, roleId: string): Promise<void> {
  const n = await repo.countMembersWithoutEmail(tx, t, roleId);
  if (n > 0) throw appError("EMAIL_REQUIRED", { count: n });
}

/** Mức Hợp đồng đổi ⇒ nối lại bucket mặc định, hoặc đổi mức vai tuỳ biến 1:1 (giữ group, về Không vẫn giữ nối); rồi chuyển người. */
async function applyLevels(
  w: { tx: Tx; ch: ConfigSink; t: string; actorId: string },
  cur: repo.LockedRole,
  input: CompanyRoleUpdate,
): Promise<{ moved: { removed: number; added: number } | null }> {
  const next = input.levels?.contracts;
  const linkChange = next !== undefined && next !== cur.contracts;
  if (linkChange) await assertCeiling(w.tx, w.t, next);
  const linked = cur.contracts_role_id
    ? { id: cur.contracts_role_id, isDefault: cur.ar_default === true, refs: cur.ar_refs }
    : null;
  const plan = linkChange ? planContractsLink(next, linked) : null;
  const link = { set: plan?.kind === "bucket", bucket: plan?.kind === "bucket" ? plan.key : null };
  await nameGuard(
    repo.updateRole(w.tx, w.t, cur.id, { name: input.name, levels: input.levels, link }),
  );
  if (plan === null) return { moved: null };
  if (plan.kind === "custom") {
    const a = { tenantId: w.t, roleId: plan.roleId, level: plan.level, actorId: w.actorId };
    await setCustomRoleLevel(w, a);
  }
  // Mọi đổi mức Hợp đồng: người của nhóm rời group CŨ của nhóm (nếu khác group mới), vào group mới (người đang làm).
  const target = { roleId: cur.id, oldGroupId: cur.ar_group_id };
  const moved = await repo.syncContractsMembership(w.tx, w.t, w.actorId, target);
  if (moved.added + moved.removed > 0) w.ch.changed({ entity: "group", tenantId: w.t });
  return { moved };
}

/** BR-NQ-2: nhóm mặc định không đổi tên (mức sửa được). `version` lệch ⇒ 409. Hạ quản trị cuối ⇒ 409 LAST_*. */
export async function updateRole(
  c: RoleCall,
  q: string | undefined,
  id: string,
  input: CompanyRoleUpdate,
): Promise<CompanyRole> {
  const t = tenantOf(c, q, "write");
  let bell = null as BellArgs | null;
  const res = await configWrite(c, "group.save", async (tx, ch) => {
    await lockAreaAdmins(tx, t);
    const cur = await repo.lockRole(tx, t, id);
    if (!cur) throw appError("NOT_FOUND");
    if (cur.version !== input.version) throw appError("VERSION_CONFLICT");
    if (cur.is_default && input.name && !sameName(input.name, cur.name))
      throw companyError("DEFAULT_ROLE_PROTECTED");
    if (input.levels?.perm === "admin" && cur.perm !== "admin")
      await assertMembersHaveEmail(tx, t, id);
    const { moved } = await applyLevels({ tx, ch, t, actorId: c.actor.userId }, cur, input);
    await assertAreaAdmins(tx, t);
    const before = { contracts: cur.contracts, staff: cur.staff, perm: cur.perm, task: cur.task };
    const after = { ...before, ...input.levels };
    ch.changed({ entity: "group", tenantId: t });
    ch.audit(
      roleAudit("update", t, cur, {
        areas: changedAreas(before, after),
        before: { name: cur.name, levels: before },
        after: { name: input.name ?? cur.name, levels: after },
        contracts_members: moved,
      }),
    );
    if (changedAreas(before, after).length > 0)
      bell = {
        userIds: await activeMemberIds(tx, t, id, c.actor.userId),
        roleName: nameOf(input.name ?? cur.name, cur.key),
        mode: "levels",
        ref: `${id}:${cur.version + 1}`,
      };
    return readRole(tx, t, id);
  });
  if (bell) await sendRoleBell(c.ctx.db, c.scope, { tenantId: t, ...bell });
  return res;
}

/** BR-NQ-2, BR-NQ-5: chỉ nhóm công ty tạo và không còn ai (kể cả người đã nghỉ — FK RESTRICT). */
export function deleteRole(c: RoleCall, q: string | undefined, id: string): Promise<void> {
  const t = tenantOf(c, q, "write");
  return configWrite(c, "group.delete", async (tx, ch) => {
    await lockAreaAdmins(tx, t);
    const cur = await repo.lockRole(tx, t, id);
    if (!cur) throw appError("NOT_FOUND");
    if (cur.is_default) throw companyError("DEFAULT_ROLE_PROTECTED");
    if (cur.member_count > 0) throw companyError("ROLE_IN_USE", { member_count: cur.member_count });
    await repo.deleteRole(tx, t, id);
    ch.changed({ entity: "group", tenantId: t });
    const levels = { contracts: cur.contracts, staff: cur.staff, perm: cur.perm, task: cur.task };
    ch.audit(roleAudit("delete", t, cur, { levels }));
  });
}

/** `PUT /members/:user_id/role` (BR-NQ-1, BR-NQ-3, BR-NQ-4): người nội bộ đang làm cùng công ty; không đổi nhóm mình. */
export async function assignRole(
  c: RoleCall,
  q: string | undefined,
  userId: string,
  input: CompanyRoleAssign,
): Promise<{ user_id: string; role_id: string }> {
  const t = tenantOf(c, q, "write");
  let bell = null as BellArgs | null;
  const res = await configWrite(c, "group.save", async (tx, ch) => {
    if (userId === c.actor.userId) throw companyError("SELF_ROLE_CHANGE");
    await lockAreaAdmins(tx, t);
    const role = await repo.shareRole(tx, t, input.role_id);
    if (!role) throw appError("NOT_FOUND");
    const m = await repo.lockMember(tx, t, userId);
    if (!m) throw appError("NOT_FOUND");
    if (m.role_id === role.id) return { user_id: userId, role_id: role.id };
    if (role.perm_level === "admin" && !m.email?.trim()) throw appError("EMAIL_REQUIRED");
    await repo.setMemberRole(tx, t, { userId, roleId: role.id, actorId: c.actor.userId });
    const moved = await repo.syncContractsMembership(tx, t, c.actor.userId, { userId });
    await assertAreaAdmins(tx, t);
    ch.changed({ entity: "user", tenantId: t });
    if (moved.added + moved.removed > 0) ch.changed({ entity: "group", tenantId: t });
    ch.audit(
      auditOf("update", "user", {
        entityId: userId,
        entityName: m.username,
        tenantId: t,
        before: null,
        after: null,
        summary: {
          company_role: { id: role.id, name: role.name },
          before: { company_role: m.role_id ? { id: m.role_id, name: m.role_name } : null },
          contracts_members: moved,
        },
      }),
    );
    bell = {
      userIds: [userId],
      roleName: nameOf(role.name, role.id),
      mode: "assigned",
      ref: String(Date.now()),
    };
    return { user_id: userId, role_id: role.id };
  });
  if (bell) await sendRoleBell(c.ctx.db, c.scope, { tenantId: t, ...bell });
  return res;
}
