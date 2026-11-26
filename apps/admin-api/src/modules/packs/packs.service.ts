// PK-FR-05 · D-05 · N1 plan §2 "Route admin-api", §5 "Bật gói": bật/tắt gói nghiệp vụ cho tenant (platform admin).
// Bật = một tx `configWrite`: khoá 3 feature · upsert 3 entitlement · 3 Group vai · 6 grant · trợ lý gói (Hub, UAT B4:
// `packs.grant_agents` khoá + bump `hub.config_meta`, NOTIFY `hub_config_changed` trong tx) · đọc lại Group · bump + audit
// (chỉ khi có đổi — bất biến M3-R15/M4 sự kiện ⇔ audit) · NOTIFY `config_changed` sau commit. Tắt = thu hồi 3 entitlement,
// giữ Group/grant. Audit dùng enum M4 sẵn có (`grant`/`revoke` · entity `entitlement`, summary `op: pack.enable|disable`).
import {
  type PackAction,
  type PackListResponse,
  type PackState,
  packGroupKey,
} from "@ai/contracts/packs";
import { type AuditInput, type DbScope, type Tx, withScope } from "@ai/db";
import { auditOf } from "../../lib/audit/audit.write";
import { type ConfigCall, configWrite } from "../../lib/config/config-write";
import { AppError, appError } from "../../lib/errors";
import { afterLock } from "../../lib/test-hooks";
import { assertDefaultGroupsFree, insertDefaultRoles } from "../app-roles/app-roles.service";
import {
  addUsersToContractsGroups,
  linkContractsRoles,
  seedCompanyRoles,
} from "../company/company-seed.repo";
import { membersAudit } from "../groups/groups.service";
import * as repo from "./packs.repo";
import {
  entitledFeatureKeys,
  isInstalled,
  packFeatureKeys,
  packGroupKeys,
  packState,
  roleGrantPairs,
  roleGroupRows,
} from "./packs.rules";

export type PacksCall = ConfigCall;
const LIST_LIMIT = 50;

/** Tenant lạ ⇒ 404 NOT_FOUND; gói chưa cài (thiếu feature) ⇒ 404 PACK_NOT_FOUND. Trả 3 feature đã khoá. */
async function target(c: PacksCall, tx: Tx, tenantId: string, k: string) {
  if (!(await repo.tenantExists(tx, tenantId))) throw appError("NOT_FOUND");
  const feats = await repo.lockPackFeatures(tx, packFeatureKeys(k));
  if (!isInstalled(k, feats)) throw new AppError("PACK_NOT_FOUND", 404, "Pack not installed");
  await afterLock(c.ctx.hooks, "entitlement.save", "locked");
  return feats;
}

function packAudit(
  op: "pack.enable" | "pack.disable",
  k: string,
  tenantId: string,
  feats: readonly repo.PackFeature[],
): AuditInput {
  const read = feats.find((f) => f.key.endsWith("-read")) ?? feats[0];
  const dto = { feature_id: read?.id ?? null, tenant_id: tenantId };
  return auditOf(op === "pack.enable" ? "grant" : "revoke", "entitlement", {
    entityId: read?.id ?? null,
    entityName: k,
    tenantId,
    before: op === "pack.disable" ? dto : null,
    after: op === "pack.enable" ? dto : null,
    summary: { op, pack: k, features: feats.map((f) => f.key) },
  });
}

export function listPacks(
  c: { ctx: { db: PacksCall["ctx"]["db"] }; scope: DbScope },
  tenantId: string,
): Promise<PackListResponse> {
  return withScope(c.ctx.db, c.scope, async (tx) => {
    if (!(await repo.tenantExists(tx, tenantId))) throw appError("NOT_FOUND");
    const rows = await repo.listPacks(tx, tenantId, LIST_LIMIT);
    return {
      items: rows.map((r) => ({
        ...packState(r.key, r.enabled, r.groups),
        role_count: r.role_count,
        member_count: r.member_count,
      })),
    };
  });
}

/** Trợ lý của gói cho các Group vai + NOTIFY Hub (giao khi commit), cùng tx — dùng chung enablePack và importer. */
export async function grantAgentsAndNotify(
  tx: Tx,
  g: { tenantIds: readonly string[]; key: string; actorId: string },
): Promise<void> {
  const hubVersion = await repo.grantPackAgents(tx, g);
  if (hubVersion !== null) await repo.notifyHubConfig(tx, hubVersion);
}

async function ownerMembers(tx: Tx, tenantId: string, actorId: string, ownerGroupKey: string) {
  const r = await repo.addTenantAdminsToOwner(tx, { tenantId, actorId, ownerGroupKey });
  return r.usernames.length > 0
    ? [{ groupId: r.groupId, groupKey: ownerGroupKey, usernames: r.usernames }]
    : [];
}

/** CR-196 A5: nối nhóm quyền ↔ vai app contracts rồi đưa mọi người vào group theo mức Hợp đồng (3 câu, không theo số người). */
async function contractsMembers(tx: Tx, tenantId: string, actorId: string) {
  await seedCompanyRoles(tx, [tenantId]);
  await linkContractsRoles(tx, [tenantId]);
  return addUsersToContractsGroups(tx, { tenantId, actorId });
}

/**
 * `level` (CR-112): chỉ cấp entitlement tới mức đó (cộng dồn) — tab Ứng dụng bật gói đúng mức đích, lỗi bước sau không để trần
 * lên Quản trị; vắng ⇒ cả 3 (như cũ). Group vai mặc định đang thuộc vai tuỳ biến ⇒ 409 ROLE_GROUP_CONFLICT trước mọi ghi.
 */
export function enablePack(
  c: PacksCall,
  tenantId: string,
  k: string,
  ...[level, opts]: [level?: PackAction, opts?: { grantTenantAdmins?: boolean }]
): Promise<PackState> {
  return configWrite(c, "entitlement.save", async (tx, ch) => {
    const feats = await target(c, tx, tenantId, k);
    await assertDefaultGroupsFree(tx, tenantId, k);
    const actorId = c.actor.userId;
    const want = new Set(entitledFeatureKeys(k, level));
    const ent = await repo.enableEntitlements(tx, {
      tenantId,
      featureIds: feats.filter((f) => want.has(f.key)).map((f) => f.id),
      actorId,
    });
    const grp = await repo.insertRoleGroups(tx, { tenantId, actorId, rows: roleGroupRows(k) });
    const grants = await repo.insertRoleGrants(tx, { tenantId, actorId, pairs: roleGrantPairs(k) });
    // CR-112 · ADM-FR-81: 3 vai mặc định (viewer=read · editor=write · owner=admin) trỏ 3 Group vai; trùng ⇒ bỏ qua.
    const roles = await insertDefaultRoles(tx, tenantId, k);
    // UAT B4: trợ lý của gói cho 3 Group vai, cùng tx (không chờ `hub:seed`); NOTIFY Hub giao khi commit.
    await grantAgentsAndNotify(tx, { tenantIds: [tenantId], key: k, actorId });
    // CR-125 · S1 · C1 (contracts: CR-196 A5): quản trị công ty dùng được app ngay. Gói contracts ⇒ MỌI người nội bộ vào group theo
    // mức Hợp đồng của nhóm quyền mình (không chỉ admin); gói khác ⇒ chỉ tenant_admin vào vai Chủ gói như cũ.
    const ownerKey = packGroupKey(k, "owner");
    const added = opts?.grantTenantAdmins
      ? k === "contracts"
        ? await contractsMembers(tx, tenantId, actorId)
        : await ownerMembers(tx, tenantId, actorId, ownerKey)
      : [];
    const nAdmins = added.reduce((n, g) => n + g.usernames.length, 0);
    if (ent > 0) ch.changed({ entity: "entitlement", tenantId });
    if (grp + roles + nAdmins > 0) ch.changed({ entity: "group", tenantId });
    if (grants > 0) ch.changed({ entity: "grant", tenantId });
    if (ent + grp + grants + roles > 0) ch.audit(packAudit("pack.enable", k, tenantId, feats));
    // Ai được vào group luôn có dấu vết (kể cả khi gói đã bật từ trước): một dòng thành viên Group như gán tay.
    for (const g of added)
      ch.audit(membersAudit({ id: g.groupId, tenantId, key: g.groupKey }, { added: g.usernames }));
    await afterLock(c.ctx.hooks, "entitlement.save", "rows");
    return packState(k, true, await repo.findGroups(tx, tenantId, packGroupKeys(k)));
  });
}

/**
 * CR-159 · onboarding yaml: người dùng thường vào Group vai của gói đã bật (`<k>-owner|editor|viewer`) — một tx, lặp lại không đổi,
 * không xoá ai; có người mới ⇒ bump `group` + một dòng nhật ký thành viên mỗi Group (như gán tay).
 */
export function addPackMembers(
  c: PacksCall,
  tenantId: string,
  k: string,
  members: readonly { username: string; role: "owner" | "editor" | "viewer" }[],
): Promise<void> {
  if (members.length === 0) return Promise.resolve();
  return configWrite(c, "group.save", async (tx, ch) => {
    const added = await repo.addUsersToRoleGroups(tx, {
      tenantId,
      actorId: c.actor.userId,
      rows: members.map((m) => ({ groupKey: packGroupKey(k, m.role), username: m.username })),
    });
    if (added.length === 0) return;
    ch.changed({ entity: "group", tenantId });
    for (const g of added)
      ch.audit(membersAudit({ id: g.groupId, tenantId, key: g.groupKey }, { added: g.usernames }));
  });
}

/** Đã tắt ⇒ no-op (204, không bump, không audit). */
export function disablePack(c: PacksCall, tenantId: string, k: string): Promise<void> {
  return configWrite(c, "entitlement.save", async (tx, ch) => {
    const feats = await target(c, tx, tenantId, k);
    const n = await repo.revokeEntitlements(tx, { tenantId, featureIds: feats.map((f) => f.id) });
    if (n > 0) {
      ch.changed({ entity: "entitlement", tenantId });
      ch.audit(packAudit("pack.disable", k, tenantId, feats));
    }
    await afterLock(c.ctx.hooks, "entitlement.save", "rows");
  });
}
