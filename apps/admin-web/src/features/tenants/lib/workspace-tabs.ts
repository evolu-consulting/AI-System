// CR-121 c14 (R2, Q6) · trang công ty có ĐÚNG 5 tab cho CẢ platform_admin VÀ tenant_admin (artboard Tpl-Settings):
// Hồ sơ `profile` · Ứng dụng `apps` · Quy trình `processes` · Thành viên `members` · Cài đặt `settings`. Quyền ghi theo vai như trước.
// Nhóm · Đối tác · Phân quyền · Agents là MỤC CON của Thành viên (`?tab=members&view=groups|partners|access|agents`), Quota là phần của Cài đặt (`at=quota`).
// URL cũ (`tab=info|features|packs|users|groups|partners|access|agents|quota`) vẫn mở được: `legacyTab` đổi sang tab mới + mục con.
export type TenantTab = "profile" | "apps" | "processes" | "members" | "settings";

/** Mục con của tab Thành viên (mặc định `users`). */
export type MemberView = "users" | "groups" | "org" | "partners" | "access" | "agents";
export const MEMBER_VIEWS: readonly MemberView[] = [
  "users",
  "groups",
  "org",
  "partners",
  "access",
  "agents",
];

export const TENANT_TABS: readonly TenantTab[] = [
  "profile",
  "apps",
  "processes",
  "members",
  "settings",
];

export const TAB_LABEL = {
  profile: "tenants.tab.profile",
  apps: "tenants.tab.apps",
  processes: "tenants.tab.processes",
  members: "tenants.tab.members",
  settings: "tenants.tab.settings",
} as const satisfies Record<TenantTab, string>;

/**
 * CR-196 A12 (BR-QT-1/7): platform_admin thấy đủ 5 tab; tenant_admin KHÔNG thấy «Thành viên»
 * (nhân viên, chức danh, nhóm quyền quản lý ở mục CÔNG TY trong workspace-web).
 */
export const visibleTabs = (isPlatform: boolean): readonly TenantTab[] =>
  isPlatform ? TENANT_TABS : TENANT_TABS.filter((t) => t !== "members");

/** Mục con Thành viên theo vai: tenant_admin không có mục nào (tab ẩn). */
export const memberViewsFor = (isPlatform: boolean): readonly MemberView[] =>
  isPlatform ? MEMBER_VIEWS : [];

export type LegacyTabTarget = { tab: TenantTab; view?: MemberView; at?: "quota" };

/** Khóa `?tab=` cũ ⇒ tab mới (+ mục con / vị trí). `info` (Cài đặt cũ) ⇒ `settings`; khóa lạ ⇒ undefined. */
export function legacyTab(old: unknown): LegacyTabTarget | undefined {
  switch (old) {
    case "profile":
    case "apps":
    case "processes":
    case "members":
    case "settings":
      return { tab: old };
    case "info":
      return { tab: "settings" };
    case "features":
    case "packs":
      return { tab: "apps" };
    case "users":
      return { tab: "members", view: "users" };
    case "groups":
    case "partners":
    case "access":
    case "agents":
      return { tab: "members", view: old };
    case "quota":
      return { tab: "settings", at: "quota" };
    default:
      return undefined;
  }
}

/** Tab trên URL không hợp lệ hoặc không thuộc vai (vd `overview`, `members` của tenant_admin) ⇒ "profile". */
export function activeTab(tab: TenantTab | undefined, isPlatform: boolean): TenantTab {
  return tab && visibleTabs(isPlatform).includes(tab) ? tab : "profile";
}
