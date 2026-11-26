// CR-196 A6 · khung route `/admin/company/*`; các lát sau điền: roles (A7), titles (A8), staff (A9).
import { Hono } from "hono";
import type { AppVars } from "../../lib/auth-middleware";

export function companyRoutes(): Hono<AppVars> {
  const r = new Hono<AppVars>();
  r.route("/roles", new Hono<AppVars>());
  r.route("/titles", new Hono<AppVars>());
  r.route("/staff", new Hono<AppVars>());
  return r;
}
