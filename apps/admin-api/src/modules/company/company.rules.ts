// CR-196 A6 · BR-NQ-4, BR-NQ-7, BR-QT-4: luật thuần của 4 khu vực quyền (thứ tự mức, đủ mức, còn quản trị cuối).
import type { Area } from "@ai/contracts/company";

/** Thứ tự mức tăng dần của từng khu vực (chỉ số = độ mạnh). */
export const AREA_LEVEL_ORDER = {
  contracts: ["none", "read", "write", "admin"],
  staff: ["view", "admin"],
  perm: ["none", "admin"],
  task: ["own", "assign", "all"],
} as const satisfies Record<Area, readonly string[]>;

/** Hạng của mức trong khu vực; mức lạ ⇒ -1 (không bao giờ đạt). */
export function levelRank(area: Area, level: string): number {
  return (AREA_LEVEL_ORDER[area] as readonly string[]).indexOf(level);
}

/** `have` đạt tối thiểu `min` của khu vực? Thiếu mức (`null`) hoặc mức lạ ⇒ false. */
export function meetsLevel(area: Area, have: string | null | undefined, min: string): boolean {
  if (!have) return false;
  const h = levelRank(area, have);
  const m = levelRank(area, min);
  return h >= 0 && m >= 0 && h >= m;
}

export type AreaAdminCounts = { perm: number; staff: number };

/** Sau một lần ghi còn đủ người quản trị? Phân quyền kiểm trước (BR-NQ-4). */
export function checkAreaAdmins(n: AreaAdminCounts): "LAST_PERM_ADMIN" | "LAST_STAFF_ADMIN" | null {
  if (n.perm < 1) return "LAST_PERM_ADMIN";
  if (n.staff < 1) return "LAST_STAFF_ADMIN";
  return null;
}

/** Được vào các khu vực: đang làm và là người nội bộ. Người ngoài hoặc đã nghỉ ⇒ không (BR-QT-4). */
export function canEnterAreas(u: { active: boolean; kind: string }): boolean {
  return u.active && u.kind === "internal";
}
