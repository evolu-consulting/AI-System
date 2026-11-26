// CR-196 A15 · react-query cho chức danh + danh sách nhóm quyền gợi ý (tuỳ chọn).
import type { CompanyRole, JobTitle } from "@ai/contracts/company";
import { ApiError } from "@ai/web-kit/http";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchRoles, fetchTitles, titleKeys } from "./api";

export function useTitles() {
  return useQuery({ queryKey: titleKeys.list, queryFn: ({ signal }) => fetchTitles(signal) });
}

/** `null` khi máy chủ chưa có `/admin/company/roles` (404) hoặc không có quyền ⇒ ẩn ô «Nhóm quyền gợi ý». */
// TODO(A7): bỏ nhánh null khi API nhóm quyền đã lên mọi môi trường.
export function useSuggestRoles(): CompanyRole[] | null {
  const q = useQuery({
    queryKey: titleKeys.roles,
    queryFn: ({ signal }) => fetchRoles(signal),
    retry: (n, e) => !(e instanceof ApiError && [403, 404].includes(e.status)) && n < 1,
    staleTime: 60_000,
  });
  return q.data?.items ?? null;
}

export function useReloadTitles() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: titleKeys.list });
}

export const titleName = (list: readonly JobTitle[] | undefined, id: string | null) =>
  list?.find((x) => x.id === id)?.name ?? "";
