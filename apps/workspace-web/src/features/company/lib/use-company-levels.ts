// CR-196 A13 · `useCompanyLevels()`: mức quyền của người xem. Phiên đăng nhập/refresh không mang khối `company` (chỉ `GET /auth/me`
// có) ⇒ nếu phiên thiếu thì đọc `/auth/me` một lần (cache), người ngoài không gọi. Chưa có ⇒ mức thấp nhất (fail-closed) và `loading`.
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useSession } from "~/features/auth/hooks/use-session";
import { type CompanyLevels, companyLevelsOf } from "./company-levels";
import { fetchMeCompany, meCompanyKey, resolveCompany } from "./me-api";

export type { CompanyLevels };

export function useCompanyLevels(): CompanyLevels & { loading: boolean } {
  const me = useSession((s) => s.me);
  const sessionCompany = me?.company;
  const q = useQuery({
    queryKey: [...meCompanyKey, me?.id],
    queryFn: ({ signal }) => fetchMeCompany(signal),
    enabled: Boolean(me) && me?.kind !== "external" && !sessionCompany,
    staleTime: 30_000,
    retry: false,
  });
  const company = resolveCompany(sessionCompany, q.data);
  const levels = useMemo(() => companyLevelsOf(company), [company]);
  return { ...levels, loading: q.isPending && q.fetchStatus !== "idle" };
}
