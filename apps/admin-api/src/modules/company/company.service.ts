// CR-196 A6 · guardAreaAdmins (BR-NQ-4, BR-NG-7) + khối company của /auth/me.
import type { CompanyMe } from "@ai/contracts/company";
import type { Tx } from "@ai/db";
import { companyError } from "../../lib/errors";
import * as repo from "./company.repo";
import { checkAreaAdmins } from "./company.rules";

/**
 * Gọi SAU khi ghi, trong cùng transaction: khoá hàng tenant rồi đếm; thiếu người ⇒ ném LAST_PERM_ADMIN /
 * LAST_STAFF_ADMIN (409) để giao dịch của bên gọi huỷ. Hai lần ghi song song tuần tự nhờ khoá tenant.
 */
export async function guardAreaAdmins(tx: Tx, tenantId: string): Promise<void> {
  await repo.lockTenantRow(tx, tenantId);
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
