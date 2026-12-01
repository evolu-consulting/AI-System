// CR-197 · «Cấp quản lý» chỉ gồm trưởng phòng (BR-189-5). Lấy từ `/admin/org` đã tải (không thêm API): mỗi trưởng phòng một lần.
import type { OrgResponse } from "@ai/contracts/org";
import type { QueryClient } from "@tanstack/react-query";
import { fetchOrg, orgFullKey } from "~/features/org/api";

/** Bỏ dấu + hạ chữ thường: gõ «dang van anh» tìm được «Đặng Văn Ánh». */
const fold = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();

export type Head = { id: string; name: string };

export function headCandidates(
  org: Pick<OrgResponse, "members" | "departments">,
  q: string,
  excludeId?: string,
): Head[] {
  const byId = new Map(org.members.map((m) => [m.user_id, m]));
  const seen = new Set<string>();
  const needle = fold(q.trim());
  const out: Head[] = [];
  for (const d of org.departments) {
    const id = d.head_user_id;
    const m = id ? byId.get(id) : undefined;
    if (!id || !m || id === excludeId || seen.has(id)) continue;
    seen.add(id);
    if (needle && !fold(`${m.display_name} ${m.username}`).includes(needle)) continue;
    out.push({ id, name: m.display_name });
  }
  return out;
}

/** Nguồn cho `PersonPick`: đợi `/admin/org` tải xong (dùng chung cache với `useDepartments`) nên không trống sai. */
export const headsSource = (qc: QueryClient) =>
  async function fetchHeadsPage(q: string, offset: number, signal?: AbortSignal) {
    if (offset > 0) return { items: [], next: null };
    const org = await qc.ensureQueryData({
      queryKey: orgFullKey,
      queryFn: ({ signal: s }) => fetchOrg(signal ?? s),
      staleTime: 30_000,
    });
    return { items: headCandidates(org, q), next: null };
  };
