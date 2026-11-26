// CR-196 A7 · BR-NQ-2, BR-NQ-6: luật thuần của nhóm quyền — trần Hợp đồng, nối vai app Hợp đồng theo mức, bảo vệ nhóm mặc định.
import type { AreaLevels, ContractsLevel } from "@ai/contracts/company";
import { levelRank } from "./company.rules";

/** Trần app (null = app tắt) → mức Hợp đồng hiển thị; null ⇒ `none`. */
export function ceilingLevel(ceiling: "read" | "write" | "admin" | null): ContractsLevel {
  return ceiling ?? "none";
}

/** Mức Hợp đồng vượt trần Evolu? `none` không bao giờ vượt (BR-NQ-6). */
export function aboveCeiling(level: ContractsLevel, ceiling: ContractsLevel): boolean {
  return levelRank("contracts", level) > levelRank("contracts", ceiling);
}

/** Bucket vai app mặc định theo mức Hợp đồng (`none` ⇒ không nối). */
export const CONTRACTS_BUCKET: Record<ContractsLevel, string | null> = {
  none: null,
  read: "viewer",
  write: "editor",
  admin: "owner",
};

export type LinkedAppRole = { id: string; isDefault: boolean; refs: number };
export type ContractsLinkPlan =
  | { kind: "bucket"; key: string | null }
  | { kind: "custom"; roleId: string; level: "read" | "write" | "admin" };

/**
 * Đổi mức Hợp đồng của nhóm: vai tuỳ biến chỉ nhóm này dùng (1:1, CR-112) ⇒ đổi mức vai đó (giữ id Group); còn lại
 * (vai mặc định, chưa nối, vai dùng chung, hoặc mức mới là Không) ⇒ trỏ sang bucket mặc định của mức mới.
 */
export function planContractsLink(
  next: ContractsLevel,
  linked: LinkedAppRole | null,
): ContractsLinkPlan {
  if (next !== "none" && linked && !linked.isDefault && linked.refs === 1)
    return { kind: "custom", roleId: linked.id, level: next };
  return { kind: "bucket", key: CONTRACTS_BUCKET[next] };
}

/** Hai tên đa ngôn ngữ bằng nhau (không phụ thuộc thứ tự khoá). */
export function sameName(a: Record<string, string>, b: Record<string, string>): boolean {
  const ka = Object.keys(a).filter((k) => a[k] !== undefined);
  const kb = Object.keys(b).filter((k) => b[k] !== undefined);
  return ka.length === kb.length && ka.every((k) => a[k] === b[k]);
}

/** Khu vực có mức đổi giữa hai bộ mức (để ghi nhật ký cũ → mới, BR-NQ-7). */
export function changedAreas(a: AreaLevels, b: AreaLevels): (keyof AreaLevels)[] {
  return (Object.keys(a) as (keyof AreaLevels)[]).filter((k) => a[k] !== b[k]);
}
