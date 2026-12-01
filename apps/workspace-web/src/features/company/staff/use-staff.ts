// CR-196 A14 · react-query cho tab Nhân viên: danh sách (tìm + phân trang ở máy chủ), phòng ban (từ sơ đồ), tải lại.
import type { StaffListQuery } from "@ai/contracts/company";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { orgFullKey } from "~/features/org/api";
import { fetchStaff, staffKeys } from "./api";
import { headIdsOf, orgOptions } from "./heads";

export type StaffParams = Pick<
  StaffListQuery,
  "q" | "status" | "role_id" | "department_id" | "limit" | "offset"
>;

export const useStaffList = (p: StaffParams) =>
  useQuery({
    queryKey: staffKeys.list(p),
    queryFn: ({ signal }) => fetchStaff(p, signal),
    placeholderData: keepPreviousData,
    retry: false,
  });

/** Phòng ban lấy từ sơ đồ (BR-NV-1: không có danh sách thứ hai). */
export function useDepartments() {
  const q = useQuery({
    ...orgOptions(),
    retry: false,
  });
  return q.data?.departments ?? [];
}

export function useReloadStaff() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: staffKeys.all });
    qc.invalidateQueries({ queryKey: orgFullKey });
  };
}

/** Dữ liệu sơ đồ dùng chung (một truy vấn cho cả màn); chưa tải xong hoặc lỗi ⇒ undefined. */
export function useOrgData() {
  return useQuery({ ...orgOptions(), retry: false }).data;
}

/** Tập id trưởng phòng, tính một lần cho mỗi dữ liệu org. null = chưa tải xong hoặc lỗi ⇒ không được cảnh báo. */
export function useHeadIds(): ReadonlySet<string> | null {
  const org = useOrgData();
  return useMemo(() => (org ? headIdsOf(org.departments) : null), [org]);
}
