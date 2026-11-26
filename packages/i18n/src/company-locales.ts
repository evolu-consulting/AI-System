// CR-196 A13 · chuỗi màn CÔNG TY (`company.*`: menu, tab, nhân viên, chức danh, nhóm quyền, cho nghỉ việc, mã lỗi).
// `vi` là bản gốc + dự phòng (gói tĩnh); `en` nạp động thành chunk riêng. Các lát A14a/A14b/A15/A16/A17 chỉ dùng khoá, không thêm chữ.
import vi from "../locales/company/vi.json";
import type { Locale } from "./locales";

/** Bản VI (gốc, gói tĩnh để dùng đồng bộ trong logic thuần và test). */
export const companyVi = vi as Record<string, unknown>;

/** Nạp bản dịch company của một ngôn ngữ khi cần. */
export async function loadCompanyLocale(locale: Locale): Promise<Record<string, unknown>> {
  if (locale === "en")
    return (await import("../locales/company/en.json")).default as Record<string, unknown>;
  return companyVi;
}
