// CR-196 · kiểu dùng chung của staff.service / staff.account / staff.routes (không import ngược service/account).
import type { Db, DbScope } from "@ai/db";
import type { TestHooks } from "../../lib/test-hooks";
import type { LoginLimiter } from "../auth/limit/limit.redis";
import type { Actor } from "../users/users.rules";

export type StaffCall = {
  /** `limiter` khai tường minh (undefined chỉ khi không có Redis, vd test): mở lại / cấp lại mật khẩu gỡ cả khoá tạm Redis. */
  ctx: { db: Db; hooks?: TestHooks; limiter: LoginLimiter | undefined; now: () => Date };
  actor: Actor;
  scope: DbScope;
  /** Lý do hỗ trợ của người Evolu → `summary.support_reason`. */
  supportReason?: string;
};
