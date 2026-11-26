// CR-196 A5 · nhóm quyền công ty của người nội bộ mới + group contracts theo mức Hợp đồng. Tách khỏi users.service (≤ 400 dòng).
import type { UserCreateRequest } from "@ai/contracts/users";
import type { ConfigSink, Tx } from "@ai/db";
import { appError } from "../../lib/errors";
import {
  addUsersToContractsGroups,
  companyRoleIdByKey,
  findCompanyRole,
  seedCompanyRoles,
} from "../company/company-seed.repo";
import { membersAudit } from "../groups/groups.service";
import type * as repo from "./users.repo";
import type { UserRow } from "./users.repo";
import { isEmailRequired } from "./users.rules";

/**
 * CR-196: nhóm quyền của người nội bộ mới. Có `company_role_id` ⇒ phải cùng công ty (khác ⇒ INVALID_REFERENCE); vắng ⇒ theo `role`
 * kiểu cũ (tenant_admin ⇒ Quản lý, còn lại ⇒ Nhân viên). `role` thật do trigger suy từ `perm_level` của nhóm.
 */
export async function resolveCompanyRole(tx: Tx, tenantId: string, input: UserCreateRequest) {
  await seedCompanyRoles(tx, [tenantId]);
  if (input.company_role_id) {
    const r = await findCompanyRole(tx, tenantId, input.company_role_id);
    if (!r) throw appError("INVALID_REFERENCE", { field: "company_role_id" });
    return r;
  }
  const key = input.role === "tenant_admin" ? "manager" : "staff";
  const id = await companyRoleIdByKey(tx, tenantId, key);
  return id ? { id, key, perm_level: key === "manager" ? "admin" : "none" } : null;
}

/** Nhóm quyền + role suy ra của người nội bộ mới (null cho người ngoài/platform_admin); quản trị cần email. */
export async function companyRoleFor(
  tx: Tx,
  tenantId: string,
  input: UserCreateRequest,
  external: boolean,
) {
  const r =
    !external && input.role !== "platform_admin"
      ? await resolveCompanyRole(tx, tenantId, input)
      : null;
  if (!r && input.company_role_id)
    throw appError("INVALID_REFERENCE", { field: "company_role_id" });
  const role = r ? (r.perm_level === "admin" ? "tenant_admin" : "member") : input.role;
  if (!input.email && isEmailRequired(role)) throw appError("EMAIL_REQUIRED");
  return r ? { ...r, role } : null;
}

export async function joinContractsGroup(
  tx: Tx,
  ch: ConfigSink,
  a: { tenantId: string; actorId: string; userId: string },
): Promise<void> {
  const added = await addUsersToContractsGroups(tx, { ...a, userIds: [a.userId] });
  for (const m of added)
    ch.audit(
      membersAudit(
        { id: m.groupId, tenantId: a.tenantId, key: m.groupKey },
        { added: m.usernames },
      ),
    );
  if (added.length > 0) ch.changed({ entity: "group", tenantId: a.tenantId });
}

/** CR-196: PATCH `role` kiểu cũ trên người nội bộ có nhóm ⇒ đổi nhóm Quản lý/Nhân viên (A9 sẽ thay bằng ROLE_DERIVED). */
export async function followLegacyRole(tx: Tx, u: UserRow, set: repo.UserSet): Promise<void> {
  if (u.kind !== "internal" || !set.role) return;
  const id = await companyRoleIdByKey(
    tx,
    u.tenantId,
    set.role === "tenant_admin" ? "manager" : "staff",
  );
  if (id) set.companyRoleId = id;
}
