// CR-196 A6 · khung route `/admin/company/*`; các lát sau điền: roles (A7), titles (A8), staff (A9).
import { Hono } from "hono";
import { type AppVars, type AuthDeps, requireAuth } from "../../lib/auth-middleware";
import { memberRoleRoutes, rolesRoutes } from "./roles.routes";
import { staffRoutes } from "./staff.routes";
import type { StaffCall } from "./staff.types";
import { memberTitlesRoutes, titlesRoutes } from "./titles.routes";

export function companyRoutes(
  d: AuthDeps & Pick<StaffCall["ctx"], "limiter" | "now">,
): Hono<AppVars> {
  const r = new Hono<AppVars>();
  r.use("*", requireAuth(d));
  r.route("/roles", rolesRoutes(d));
  r.route("/titles", titlesRoutes(d));
  r.route("/members", memberTitlesRoutes(d));
  r.route("/members", memberRoleRoutes(d));
  r.route("/staff", staffRoutes(d));
  return r;
}
