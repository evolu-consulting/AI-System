// CR-196 A13 · `useCompanyLevels()`: mức quyền của người xem, đọc từ phiên (`/auth/me` · `company`) — không gọi API thêm.
import { useMemo } from "react";
import { useSession } from "~/features/auth/hooks/use-session";
import { type CompanyLevels, companyLevelsOf } from "./company-levels";

export type { CompanyLevels };

export function useCompanyLevels(): CompanyLevels {
  const company = useSession((s) => s.me?.company);
  return useMemo(() => companyLevelsOf(company), [company]);
}
