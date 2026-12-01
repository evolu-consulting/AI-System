// CR-196 A14 · react-query cho tab Nhân viên: danh sách (tìm + phân trang ở máy chủ), phòng ban (từ sơ đồ), tải lại.
import type { StaffListQuery } from "@ai/contracts/company";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { orgFullKey } from "~/features/org/api";
import { fetchStaff, staffKeys } from "./api";
import { orgOptions } from "./heads";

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
