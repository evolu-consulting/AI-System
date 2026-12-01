// CR-197 · «Cấp quản lý» chỉ gồm trưởng phòng (BR-189-5). Lấy từ `/admin/org` đã tải (không thêm API): mỗi trưởng phòng một lần.
// CR-199 · loại chính người sửa và cấp dưới mọi tầng; gợi ý trưởng phòng của phòng đang chọn; cảnh báo quản lý cũ không phải trưởng phòng.
import type { OrgResponse } from "@ai/contracts/org";
import type { QueryClient } from "@tanstack/react-query";
import { fetchOrg, orgFullKey } from "~/features/org/api";

/** Bỏ dấu + hạ chữ thường: gõ «dang van anh» tìm được «Đặng Văn Ánh». */
const fold = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();

export type Head = { id: string; name: string };
type OrgData = Pick<OrgResponse, "members" | "departments">;

/** Cấp dưới mọi tầng của `userId` (không gồm chính họ); chịu được dữ liệu có vòng. */
export function reportsOf(members: OrgData["members"], userId: string): Set<string> {
  const under = new Map<string, string[]>();
  for (const m of members) {
    if (!m.manager_id) continue;
    const list = under.get(m.manager_id) ?? [];
    list.push(m.user_id);
    under.set(m.manager_id, list);
  }
  const out = new Set<string>();
  const todo = [userId];
  while (todo.length) {
    for (const r of under.get(todo.pop() as string) ?? []) {
      if (r !== userId && !out.has(r)) {
        out.add(r);
        todo.push(r);
      }
    }
  }
  return out;
}

/** Tập id trưởng phòng: tính MỘT lần cho mỗi dữ liệu org (bảng dùng chung, không tính theo dòng). */
export const headIdsOf = (departments: OrgData["departments"]): Set<string> =>
  new Set(departments.flatMap((d) => (d.head_user_id ? [d.head_user_id] : [])));

/**
 * Gợi ý: trưởng phòng của phòng `deptId`. Không gợi ý khi phòng chưa có trưởng phòng, hoặc đó là chính người sửa / cấp dưới
 * của họ (gán sẽ tạo vòng).
 */
export function suggestedHead(org: OrgData, deptId: string, userId?: string): Head | null {
  const id = org.departments.find((d) => d.group_id === deptId)?.head_user_id;
  const m = id ? org.members.find((x) => x.user_id === id) : undefined;
  if (!id || !m || id === userId) return null;
  if (userId && reportsOf(org.members, userId).has(id)) return null;
  return { id, name: m.display_name };
}

/** Cảnh báo: có cấp quản lý mà người đó không phải trưởng phòng. `heads` null (org đang tải/lỗi) ⇒ không cảnh báo. */
export const managerNotHead = (
  heads: ReadonlySet<string> | null,
  managerId: string | null | undefined,
): boolean => Boolean(heads && managerId && !heads.has(managerId));

/** Ứng viên cho người `excludeId`: trưởng phòng, trừ chính họ và cấp dưới mọi tầng; `firstId` (gợi ý) đứng đầu. */
export function headCandidates(
  org: OrgData,
  q: string,
  excludeId?: string,
  firstId?: string,
): Head[] {
  const byId = new Map(org.members.map((m) => [m.user_id, m]));
  const banned = excludeId ? reportsOf(org.members, excludeId) : new Set<string>();
  const seen = new Set<string>();
  const needle = fold(q.trim());
  const out: Head[] = [];
  for (const d of org.departments) {
    const id = d.head_user_id;
    const m = id ? byId.get(id) : undefined;
    if (!id || !m || id === excludeId || banned.has(id) || seen.has(id)) continue;
    seen.add(id);
    if (needle && !fold(`${m.display_name} ${m.username}`).includes(needle)) continue;
    out.push({ id, name: m.display_name });
  }
  return firstId ? out.sort((x, y) => Number(y.id === firstId) - Number(x.id === firstId)) : out;
}

/** Truy vấn `/admin/org` dùng chung (`useDepartments` và nguồn Cấp quản lý): cùng khoá, cùng `staleTime`. */
export const orgOptions = (load: (signal?: AbortSignal) => Promise<OrgResponse> = fetchOrg) => ({
  queryKey: orgFullKey,
  queryFn: ({ signal }: { signal: AbortSignal }) => load(signal),
  staleTime: 30_000,
});

/**
 * Nguồn cho `PersonPick`: đợi `/admin/org` tải xong nên không trống sai. KHÔNG truyền signal của ô chọn vào truy vấn chung
 * (đóng ô hay gõ từ mới sẽ huỷ luôn lượt tải mà nơi khác đang dùng); dữ liệu cũ quá `staleTime` thì tải lại.
 * `who`: người đang sửa (loại họ và cấp dưới) và trưởng phòng gợi ý (đứng đầu).
 */
export const headsSource = (
  qc: QueryClient,
  load?: (signal?: AbortSignal) => Promise<OrgResponse>,
  who: { userId?: string; firstId?: string } = {},
) =>
  async function fetchHeadsPage(q: string, offset: number) {
    if (offset > 0) return { items: [], next: null };
    const org = await qc.fetchQuery(orgOptions(load));
    return { items: headCandidates(org, q, who.userId, who.firstId), next: null };
  };
