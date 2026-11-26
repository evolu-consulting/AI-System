// CR-196 A6 · lockAreaAdmins + assertAreaAdmins (BR-NQ-4, BR-NG-7) + khối company của /auth/me.
import type { CompanyMe } from "@ai/contracts/company";
import type { Tx } from "@ai/db";
import { companyError } from "../../lib/errors";
import * as repo from "./company.repo";
import { checkAreaAdmins } from "./company.rules";

/**
 * BƯỚC 1 — gọi ĐẦU transaction, trước mọi ghi: khoá hàng tenant (NO KEY UPDATE). Thứ tự khoá bắt buộc:
 * tenant → company_roles → users (cùng `users.service.lockTarget`); khoá sau khi đã ghi users có thể deadlock (40P01).
 */
export async function lockAreaAdmins(tx: Tx, tenantId: string): Promise<void> {
  await repo.lockTenantRow(tx, tenantId);
}

/**
 * BƯỚC 2 — gọi SAU khi ghi, trong cùng transaction (đã `lockAreaAdmins` ở đầu): chỉ đếm; thiếu người ⇒ ném
 * LAST_PERM_ADMIN / LAST_STAFF_ADMIN (409) để giao dịch của bên gọi huỷ.
 */
export async function assertAreaAdmins(tx: Tx, tenantId: string): Promise<void> {
  const code = checkAreaAdmins(await repo.countAreaAdmins(tx, tenantId));
  if (code) throw companyError(code);
}

/** Tên nhóm theo ngôn ngữ người dùng, rơi về vi rồi giá trị đầu tiên. */
function pickName(name: Record<string, string>, locale: string): string {
  return name[locale] || name.vi || Object.values(name)[0] || "";
}

export async function getMeCompany(
  tx: Tx,
  tenantId: string,
  userId: string,
  locale: string,
): Promise<CompanyMe | null> {
  const r = await repo.findMeCompany(tx, tenantId, userId);
  if (!r) return null;
  return { role_id: r.roleId, role_name: pickName(r.name, locale), levels: r.levels };
}
