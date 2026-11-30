// CR-196 · BR-NV-8, Q11: MỘT chỗ đọc DB + áp `accountDenial` + đổi lý do sang lỗi HTTP, dùng cho API công ty và API cũ `/admin/users`.
import type { Tx } from "@ai/db";
import { appError, companyError } from "../../lib/errors";
import * as repo from "./staff.repo";
import {
  type AccountActor,
  type AccountDenial,
  accountDenial,
  type ReopenDenial,
  reopenDenial,
} from "./staff.rules";

/** Lý do từ chối → lỗi HTTP (mã chuẩn có sẵn; `protected` (đang là quản trị) và `was_admin` (từng là, Q13) dùng mã ACCOUNT_ACTION_DENIED). */
export function denyError(d: AccountDenial): Error {
  switch (d) {
    case "not_found":
      return appError("NOT_FOUND");
    case "self":
      return appError("SELF_ACTION_FORBIDDEN");
    case "left":
      return appError("VALIDATION_ERROR", { reason: "staff_left" });
    case "no_perm_admin":
      return appError("FORBIDDEN");
    case "protected":
      return companyError("ACCOUNT_ACTION_DENIED", { reason: "protected" });
    case "was_admin":
      return companyError("ACCOUNT_ACTION_DENIED", { reason: "was_admin" });
  }
}

/** Lý do từ chối mở lại → lỗi HTTP: đang làm → VALIDATION_ERROR `staff_not_left`; người từng là quản trị → `was_admin`. */
export function reopenDenyError(d: ReopenDenial): Error {
  switch (d) {
    case "not_found":
      return appError("NOT_FOUND");
    case "not_left":
      return appError("VALIDATION_ERROR", { reason: "staff_not_left" });
    case "no_perm_admin":
      return appError("FORBIDDEN");
    case "was_admin":
      return denyError("was_admin");
  }
}

/** Người gọi dạng luật: người Evolu không so quyền; người khác: nhóm quyền THẬT đọc từ DB cùng câu với đối tượng (không tin JWT). */
export function actorFromRows(
  who: { id: string; platform: boolean },
  rows: repo.AccountRow[],
): AccountActor {
  const mine = rows.find((r) => r.id === who.id);
  return {
    id: who.id,
    platform: who.platform,
    active: who.platform || mine?.active === true,
    levels: who.platform ? null : (mine?.levels ?? null),
  };
}

/** Một câu `accountFacts` (người gọi + đối tượng) → `accountDenial` → ném lỗi HTTP. Gọi SAU khi đã khoá, trong cùng tx. */
export async function assertAccountAllowed(
  tx: Tx,
  t: string,
  who: { id: string; platform: boolean },
  targetId: string,
): Promise<void> {
  const rows = await repo.accountFacts(tx, t, who.platform ? [targetId] : [targetId, who.id]);
  const target = rows.find((r) => r.id === targetId);
  if (!target) throw appError("NOT_FOUND");
  const denial = accountDenial(actorFromRows(who, rows), target);
  if (denial) throw denyError(denial);
}

/** Q12: một câu `accountFacts` → `reopenDenial` → ném lỗi HTTP. Gọi SAU lockAreaAdmins + lockStaff, trong cùng tx. */
export async function assertReopenAllowed(
  tx: Tx,
  t: string,
  who: { id: string; platform: boolean },
  targetId: string,
): Promise<void> {
  const rows = await repo.accountFacts(tx, t, who.platform ? [targetId] : [targetId, who.id]);
  const target = rows.find((r) => r.id === targetId);
  if (!target) throw appError("NOT_FOUND");
  const denial = reopenDenial(actorFromRows(who, rows), target);
  if (denial) throw reopenDenyError(denial);
}
