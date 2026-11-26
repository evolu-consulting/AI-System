// CR-196 A19: chuông «Nhóm quyền của bạn đã đổi thành …» — gọi SAU commit; lỗi chỉ log, không đảo thay đổi đã commit.
import { type Db, type DbScope, type Tx, withScope } from "@ai/db";
import { sql } from "drizzle-orm";
import { logger } from "../../lib/logger";
import { safeErrorFields } from "../../lib/pg-errors";

/** Người đang làm (nội bộ) của nhóm — đọc trong tx ghi, trừ người thực hiện. */
export async function activeMemberIds(
  tx: Tx,
  t: string,
  roleId: string,
  actorId: string,
): Promise<string[]> {
  const rows = (await tx.execute(
    sql`select u.id from admin.users u where u.tenant_id = ${t}::uuid and u.company_role_id = ${roleId}::uuid
      and u.kind = 'internal' and u.active and u.id <> ${actorId}::uuid limit 1000`,
  )) as unknown as { id: string }[];
  return rows.map((r) => r.id);
}

export async function sendRoleBell(
  db: Db,
  scope: DbScope,
  a: { tenantId: string; userIds: string[]; roleName: string },
): Promise<void> {
  if (a.userIds.length === 0) return;
  try {
    await withScope(db, scope, (tx) =>
      tx.execute(
        sql`select hub.notify_company_role_changed(${a.tenantId}::uuid, array(select jsonb_array_elements_text(${JSON.stringify(a.userIds)}::jsonb)::uuid), ${a.roleName})`,
      ),
    );
  } catch (err) {
    logger.error("role bell failed", { module: "company", ...safeErrorFields(err) });
  }
}
