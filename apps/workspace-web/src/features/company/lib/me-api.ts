// CR-196 A13 · đọc khối `company` của `GET /auth/me`. Đăng nhập/refresh (`TokenGrant.user`) KHÔNG kèm khối này (chỉ `GET /auth/me` có),
// nên phiên web không có `me.company` ⇒ phải đọc riêng, một lần, rồi dùng cache.

import { MeSchema } from "@ai/contracts/auth";
import type { CompanyMe } from "@ai/contracts/company";
import { api } from "@ai/web-kit/http";

export const meCompanyKey = ["company", "me"] as const;

export async function fetchMeCompany(signal?: AbortSignal): Promise<CompanyMe | null> {
  const me = MeSchema.parse(await api<unknown>("/auth/me", { signal }));
  return me.company ?? null;
}

/** Ưu tiên khối của phiên (nếu có), không thì khối vừa đọc từ `/auth/me`. */
export const resolveCompany = (
  fromSession: CompanyMe | null | undefined,
  fetched: CompanyMe | null | undefined,
): CompanyMe | null | undefined => fromSession ?? fetched;
