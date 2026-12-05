// CR-201 · «Xoá (tạo nhầm)»: ngoại lệ hẹp của BR-NG-4. Chỉ xoá khi chưa đăng nhập lần nào, không phải quản trị/chính mình, không còn quản lý ai,
// không còn tham chiếu nào ở Hub/gói (hub.staff_refs, kể cả đã đóng). MỘT luật `deleteDenial` cho cờ danh sách và cho DELETE.
import type { StaffDeleteReason } from "@ai/contracts/company";
import type { Tx } from "@ai/db";
import { auditOf } from "../../lib/audit/audit.write";
import { configWrite } from "../../lib/config/config-write";
import { appError, companyError } from "../../lib/errors";
import { foreignKeyViolation } from "../../lib/pg-errors";
import { tenantOf } from "../org/org.shared";
import * as users from "../users/public";
import { toUser } from "../users/users.dto";
import { assertAreaAdmins, lockAreaAdmins } from "./company.service";
import { actorFromRows } from "./staff.denial";
import * as repo from "./staff.repo";
import { type AccountActor, type DeleteDenial, deleteDenial } from "./staff.rules";
import type { StaffCall } from "./staff.types";

const isPlatform = (c: StaffCall) => c.actor.role === "platform_admin";
const who = (c: StaffCall) => ({ id: c.actor.userId, platform: isPlatform(c) });

/** Người gọi có thể xoá ai đó không (để khỏi tốn câu SQL cho người chỉ xem). */
const mayDelete = (a: AccountActor) => a.platform || (a.active && a.levels?.staff === "admin");

/** Đọc facts xoá cho cả tập `ids` (2 câu hub + 1 câu cơ cấu, không phụ thuộc số người) → `deleteDenial` từng người. */
export async function deleteDenials(
  tx: Tx,
  t: string,
  actor: AccountActor,
  rows: repo.AccountRow[],
): Promise<Map<string, DeleteDenial | null>> {
  const ids = rows.filter((r) => r.id !== actor.id).map((r) => r.id);
  const out = new Map<string, DeleteDenial | null>();
  if (!mayDelete(actor)) {
    for (const r of rows) out.set(r.id, "no_staff_admin");
    return out;
  }
  const [extra, refs] = await Promise.all([
    repo.deleteFacts(tx, t, ids),
    repo.hubRefCounts(tx, t, ids),
  ]);
  for (const r of rows) {
    const e = extra.get(r.id);
    const hub = refs === null ? true : (refs.get(r.id) ?? 0) > 0;
    out.set(
      r.id,
      deleteDenial(actor, {
        ...r,
        loggedIn: e?.loggedIn ?? true,
        orgRefs: e?.orgRefs ?? false,
        hubRefs: hub,
      }),
    );
  }
  return out;
}

/** Lý do từ chối → lỗi HTTP (404 / 403 / 409 `STAFF_DELETE_BLOCKED` kèm lý do). */
export function deleteDenyError(d: DeleteDenial): Error {
  if (d === "not_found") return appError("NOT_FOUND");
  if (d === "self") return appError("SELF_ACTION_FORBIDDEN");
  if (d === "no_staff_admin") return appError("FORBIDDEN");
  return companyError("STAFF_DELETE_BLOCKED", { reason: d satisfies StaffDeleteReason });
}

/**
 * DELETE /company/staff/:id — một tx `configWrite`: khoá tenant (lockAreaAdmins) → khoá hàng người → đọc lại MỌI điều kiện (kể cả `hub.staff_refs`)
 * ngay trước khi xoá → xoá (savepoint: FK bất ngờ ⇒ 409 `has_data`, không 500) → audit. Tên đăng nhập dùng lại được vì hàng bị xoá hẳn.
 */
export async function deleteStaff(
  c: StaffCall,
  q: string | undefined,
  id: string,
): Promise<{ user_id: string }> {
  const t = tenantOf(c, q, "write");
  await configWrite(c, "user.save", async (tx, ch) => {
    await lockAreaAdmins(tx, t);
    const seen = await users.findUserRow(tx, t, id);
    if (!seen || !(await repo.lockStaff(tx, t, id))) throw appError("NOT_FOUND");
    const rows = await repo.accountFacts(tx, t, isPlatform(c) ? [id] : [id, c.actor.userId]);
    const me = who(c);
    const denial = (
      await deleteDenials(
        tx,
        t,
        actorFromRows(me, rows),
        rows.filter((r) => r.id === id),
      )
    ).get(id);
    if (denial) throw deleteDenyError(denial);
    await tx
      .transaction((sp) => repo.deleteStaffRow(sp, t, id))
      .catch((e) => {
        if (foreignKeyViolation(e))
          throw companyError("STAFF_DELETE_BLOCKED", { reason: "has_data" });
        throw e;
      });
    await assertAreaAdmins(tx, t);
    ch.changed({ entity: "user", tenantId: t });
    ch.changed({ entity: "group", tenantId: t });
    ch.audit(
      auditOf("delete", "user", {
        entityId: id,
        entityName: seen.username,
        tenantId: t,
        before: toUser(seen),
        after: null,
        entityVersion: seen.version,
        summary: { mistaken_account: true },
      }),
    );
  });
  return { user_id: id };
}
