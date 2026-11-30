// CR-196 · kiểu dùng chung của staff.service / staff.account / staff.routes (không import ngược service/account).
import type { Db, DbScope } from "@ai/db";
import type { TestHooks } from "../../lib/test-hooks";
import type { Actor } from "../users/users.rules";

export type StaffCall = {
  ctx: { db: Db; hooks?: TestHooks };
  actor: Actor;
  scope: DbScope;
  /** Lý do hỗ trợ của người Evolu → `summary.support_reason`. */
  supportReason?: string;
};
