// CR-196 A19: chuông «Nhóm quyền của bạn đã đổi thành …» — gọi SAU commit; lỗi chỉ log, không đảo thay đổi đã commit.
import { type Db, type DbScope, type Tx, withScope } from "@ai/db";
import { sql } from "drizzle-orm";
import { logger } from "../../lib/logger";
import { safeErrorFields } from "../../lib/pg-errors";

const BELL_CAP = 1000; // khớp trần của hàm hub

/** Người đang làm (nội bộ) của nhóm — đọc trong tx ghi, trừ người thực hiện. */
export async function activeMemberIds(
  tx: Tx,
  t: string,
  roleId: string,
  actorId: string,
): Promise<string[]> {
  const rows = (await tx.execute(
    sql`select u.id from admin.users u where u.tenant_id = ${t}::uuid and u.company_role_id = ${roleId}::uuid
      and u.kind = 'internal' and u.active and u.id <> ${actorId}::uuid limit ${BELL_CAP}`,
  )) as unknown as { id: string }[];
  if (rows.length >= BELL_CAP)
    logger.warn("role bell capped", { module: "company", cap: BELL_CAP, roleId });
  return rows.map((r) => r.id);
}

export async function sendRoleBell(
  db: Db,
  scope: DbScope,
  a: {
    tenantId: string;
    userIds: string[];
    roleName: string;
    mode: "assigned" | "levels";
    ref: string;
  },
): Promise<void> {
  if (a.userIds.length === 0) return;
  try {
    await withScope(db, scope, (tx) =>
      tx.execute(
        sql`select hub.notify_company_role_changed(${a.tenantId}::uuid, array(select jsonb_array_elements_text(${JSON.stringify(a.userIds)}::jsonb)::uuid), ${a.roleName}, ${a.mode}, ${a.ref})`,
      ),
    );
  } catch (err) {
    logger.error("role bell failed", { module: "company", ...safeErrorFields(err) });
  }
}

export type BellArgs = {
  userIds: string[];
  roleName: string;
  mode: "assigned" | "levels";
  ref: string;
};

/** Tên hiển thị của nhóm: bản vi, không có thì bản đầu tiên, không có nữa thì `fallback`. */
export const nameOf = (name: Record<string, string>, fallback: string): string =>
  name.vi ?? Object.values(name)[0] ?? fallback;
