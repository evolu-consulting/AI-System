// CR-196 A13 · thuần: mức 4 khu vực của người đang đăng nhập (từ `/auth/me` · `company`) → các câu hỏi quyền cho giao diện.
// Chỉ để ẩn/hiện nút; máy chủ luôn kiểm lại (requireArea). Vắng khối `company` ⇒ mức thấp nhất (fail-closed).
import type { AreaLevels, CompanyMe, TaskLevel } from "@ai/contracts/company";

export const NO_LEVELS: AreaLevels = {
  contracts: "none",
  staff: "view",
  perm: "none",
  task: "own",
};

export type CompanyLevels = {
  levels: AreaLevels;
  roleName: string | null;
  canStaffAdmin: boolean;
  canPermAdmin: boolean;
  taskLevel: TaskLevel;
};

/** Chỉ kết luận «Chỉ xem» khi đã đọc xong quyền (đang đọc thì mức thấp nhất chỉ là tạm). */
export const showViewOnly = (canAdmin: boolean, loading: boolean): boolean => !canAdmin && !loading;

export function companyLevelsOf(me: CompanyMe | null | undefined): CompanyLevels {
  const levels = me?.levels ?? NO_LEVELS;
  return {
    levels,
    roleName: me?.role_name ?? null,
    canStaffAdmin: levels.staff === "admin",
    canPermAdmin: levels.perm === "admin",
    taskLevel: levels.task,
  };
}
