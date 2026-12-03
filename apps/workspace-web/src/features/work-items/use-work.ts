// CR-196 · lát (11) · hook dữ liệu «Việc»: người xem (tab hiện cho ai), danh sách tải dần theo con trỏ (20/lần), người làm được phép chọn.
import type { Work, WorkTab } from "@ai/contracts/pack-contracts";
import { todayVn } from "@ai/web-kit/date-math";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  fetchAssignees,
  fetchViewer,
  fetchWorkDetail,
  fetchWorkPage,
  type WorkFilter,
  workKeys,
} from "./api";

export const useWorkViewer = () =>
  useQuery({ queryKey: workKeys.viewer, queryFn: ({ signal }) => fetchViewer(signal) });

export const useAssignees = (enabled: boolean) =>
  useQuery({
    queryKey: workKeys.assignees,
    queryFn: ({ signal }) => fetchAssignees(signal),
    enabled,
    staleTime: 60_000,
  });

export function useWorkList(tab: WorkTab, filter: WorkFilter) {
  const q = useInfiniteQuery({
    queryKey: workKeys.list(tab, filter),
    queryFn: ({ pageParam, signal }) => fetchWorkPage(tab, filter, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.next_cursor ?? undefined,
  });
  const pages = q.data?.pages ?? [];
  const rows: Work[] = pages.flatMap((p) => p.items);
  return {
    q,
    rows,
    /** Ô số: chỉ trang đầu có, đếm trên TOÀN BỘ việc của tab. */
    counts: pages[0]?.counts ?? null,
    today: pages[0]?.today ?? todayVn(),
  };
}

export const useWorkDetail = (id: string) =>
  useQuery({
    queryKey: workKeys.detail(id),
    queryFn: ({ signal }) => fetchWorkDetail(id, signal),
    retry: false,
  });
