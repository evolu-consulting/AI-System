// CR-196 A16 · react-query cho nhóm quyền + người trong nhóm.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchRoleMembers, fetchRoles, roleKeys } from "./api";

export const useRoles = () =>
  useQuery({ queryKey: roleKeys.list, queryFn: ({ signal }) => fetchRoles(signal) });

/** Lỗi ⇒ `data` vắng: bảng rơi về `member_count` (không chặn màn hình). */
export const useRoleMembers = () =>
  useQuery({
    queryKey: roleKeys.members,
    queryFn: ({ signal }) => fetchRoleMembers(signal),
    retry: 0,
    staleTime: 15_000,
  });

export function useReloadRoles() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: roleKeys.list });
    qc.invalidateQueries({ queryKey: roleKeys.members });
  };
}
