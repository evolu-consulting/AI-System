// CR-196 A10 · «Cho nghỉ việc» (module staff-offboard). Đợt B thêm cổng Việc vào `OFFBOARD_CONTRIBUTORS`.
import type { Hono } from "hono";
import type { AuthVars } from "../../lib/auth.middleware";
import type { Db } from "../../lib/db";
import { OFFBOARD_CONTRIBUTORS } from "./offboard.contributors";
import { staffOffboardRoutes } from "./offboard.routes";
import { StaffOffboardService } from "./offboard.service";

export type { OffboardContributor } from "./offboard.ports";
export { StaffOffboardService };

/** Gắn dưới `/company` (đã có JWT ở gốc, CR-181). */
export function mountStaffOffboard<E extends AuthVars>(app: Hono<E>, d: { db: Db }): void {
  app.route(
    "/company",
    staffOffboardRoutes(new StaffOffboardService(d.db, OFFBOARD_CONTRIBUTORS)) as never,
  );
}
