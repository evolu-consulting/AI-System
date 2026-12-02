// CR-102 · com-c3 · D2 · hien-thi.md §1–2, §5: luật thuần người xem + việc được làm trên bài. Lớp 1 (không import).
// `audienceIncludes` TRÙNG hàm SQL `community.audience_ok` (migration community 0001) — RLS là nguồn thật; hàm này dùng để
// xem trước / unit test và giữ hai bên khớp nhau.

export type PostType = "sell" | "buy" | "note";
export type Label = "supplier" | "customer";
export type AudienceMode = "all" | "internal" | "suppliers" | "buyers" | "cats" | "companies";
export type Audience = {
  mode: AudienceMode;
  cats: readonly string[];
  /** id ext_org (đối tác trong cộng đồng) — DB `aud_orgs`. */
  companies: readonly string[];
  /** id TENANT của công ty đã kết nối (CR-191) — DB `aud_tenants`; vắng = rỗng (bài cũ). */
  tenants?: readonly string[];
};
export type PostStatus = "active" | "archived" | "done" | "expired";
export type PostAction =
  | "edit"
  | "archive"
  | "unarchive"
  | "done"
  | "delete"
  | "hide"
  | "unhide"
  | "saveQuote";

/** Người xem: `org = null` ⇔ chủ quản (thành viên tenant). */
export type Viewer = { org: string | null; labels: readonly Label[]; cats: readonly string[] };

/** Nhãn wire ⇒ vai SHT (cùng tên `supplier`|`customer`, CR-130 · ADR-0043), bỏ trùng. */
export function rolesOfLabels(labels: readonly Label[]): ("supplier" | "customer")[] {
  return [...new Set(labels.map((l) => (l === "customer" ? ("customer" as const) : l)))];
}

/** Mặc định D2: Cần bán ⇒ người mua nhóm hàng của bài; Cần mua ⇒ NCC nhóm hàng đó; Thông báo ⇒ tất cả bạn bè. */
export function defaultAudience(type: PostType): Audience {
  return { mode: type === "note" ? "all" : "cats", cats: [], companies: [] };
}

/** Công ty đối tác `v` thuộc audience của bài chủ quản? (trần = bạn bè: mọi đối tác còn hiệu lực đều là bạn bè). */
export function audienceIncludes(
  a: Audience,
  type: PostType,
  postCats: readonly string[],
  v: { org: string; labels: readonly Label[]; cats: readonly string[] },
): boolean {
  switch (a.mode) {
    case "all":
      return true;
    case "internal":
      return false; // CR-191: «Chỉ nội bộ» — đối tác trong cộng đồng không thấy (SQL `audience_ok` ELSE false)
    case "suppliers":
      return v.labels.includes("supplier");
    case "buyers":
      return v.labels.includes("customer");
    case "companies":
      return a.companies.includes(v.org);
    case "cats": {
      const wanted = a.cats.length > 0 ? a.cats : postCats;
      if (!v.cats.some((c) => wanted.includes(c))) return false;
      if (type === "sell") return v.labels.includes("customer");
      if (type === "buy") return v.labels.includes("supplier");
      return true;
    }
  }
}

/**
 * CR-191 (BR-191-1/7) · MỘT hàm cho mọi loại người xem bài CHỦ QUẢN — bảng chân trị ở `tests/acceptance/com-c3/_support/audience-truth.ts`:
 *  - `internal`: người nội bộ tenant đăng bài (mọi vai, KHÔNG cần là người đăng/được giao) — thấy mọi mức (RLS `posts_visible`).
 *  - `partner`: đối tác trong cộng đồng (ext_org) — luật cũ `audienceIncludes` (`internal` ⇒ không).
 *  - `connected`: người công ty ĐÃ KẾT NỐI (tenant khác): all ⇒ có · suppliers/buyers ⇒ theo nhãn vai của công ty họ ·
 *    companies ⇒ tenant của họ ∈ `tenants` (id ext_org ở `companies` KHÔNG áp) · internal/cats ⇒ không.
 */
export type AudienceViewer =
  | { kind: "internal" }
  | { kind: "partner"; org: string; labels: readonly Label[]; cats: readonly string[] }
  | { kind: "connected"; tenantId: string; labels: readonly Label[] };

export function audienceSees(
  a: Audience,
  type: PostType,
  postCats: readonly string[],
  v: AudienceViewer,
): boolean {
  if (v.kind === "internal") return true;
  if (v.kind === "partner") return audienceIncludes(a, type, postCats, v);
  switch (a.mode) {
    case "all":
      return true;
    case "suppliers":
      return v.labels.includes("supplier");
    case "buyers":
      return v.labels.includes("customer");
    case "companies":
      return (a.tenants ?? []).includes(v.tenantId);
    default: // internal, cats
      return false;
  }
}

/** Đối tác đăng được loại bài này? Cần bán: nhãn NCC; Cần mua: nhãn người mua; Thông báo: chỉ chủ quản. */
export function partnerMayPost(type: PostType, labels: readonly Label[]): boolean {
  if (type === "sell") return labels.includes("supplier");
  if (type === "buy") return labels.includes("customer");
  return false;
}

/** Trạng thái hiển thị: `active` quá hạn 30 ngày ⇒ `expired` (tự lưu trữ). */
export function effectiveStatus(
  status: "active" | "archived" | "done",
  expiresAt: Date,
  now: Date,
): PostStatus {
  return status === "active" && expiresAt.getTime() <= now.getTime() ? "expired" : status;
}

export type ActionPost = {
  type: PostType;
  authorOrg: string | null;
  status: PostStatus;
  hidden: boolean;
};

/**
 * Việc người xem được làm (server tính, UI chỉ hiện). Bài của bên mình (cùng công ty / cùng phía chủ quản): CHỈ người đăng
 * (`isAuthor`) có «Sửa» (CR-198) và lưu trữ/bỏ lưu trữ, đã xong, xoá (CR-200); thêm quản trị công ty (`isAdmin`, tenant_admin)
 * cho lưu trữ/xoá bài của công ty chủ quản (không có Sửa; bài đối tác: đối tác không có vai quản trị). Đồng nghiệp khác: không gì.
 * Chủ quản trên bài đối tác: ẩn/bỏ ẩn + Lưu báo giá (chỉ Cần bán). Đối tác KHÔNG BAO GIỜ có `saveQuote`/`hide` (HT-64).
 */
export function postActions(
  p: ActionPost,
  v: Pick<Viewer, "org"> & { isAuthor?: boolean; isAdmin?: boolean },
): PostAction[] {
  const own = p.authorOrg === v.org;
  if (own) {
    const out: PostAction[] = [];
    if (v.isAuthor) out.push("edit");
    else if (!(v.isAdmin && v.org === null)) return out;
    out.push(p.status === "active" ? "archive" : "unarchive");
    if (p.status === "active" && p.type !== "note") out.push("done");
    out.push("delete");
    return out;
  }
  if (v.org !== null) return [];
  const out: PostAction[] = [p.hidden ? "unhide" : "hide"];
  if (p.type === "sell") out.push("saveQuote");
  return out;
}
