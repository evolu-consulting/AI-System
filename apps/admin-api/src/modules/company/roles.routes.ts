// CR-196 A7 · `/admin/company/roles*` + `PUT /admin/company/members/:user_id/role`. Đọc: Nhân viên ≥ Xem (Bảng quyền);
// ghi: Phân quyền: Quản trị (BR-NQ-3). Người Evolu ghi phải có lý do (`X-Support-Reason`, mã hoá URL).

import { UuidSchema } from "@ai/contracts/common";
import {
  CompanyRoleAssignSchema,
  CompanyRoleCreateSchema,
  CompanyRoleUpdateSchema,
} from "@ai/contracts/company";
import { type Context, Hono, type MiddlewareHandler } from "hono";
import { z } from "zod";
import { requireArea } from "../../lib/area-guard";
import type { AppVars, AuthDeps } from "../../lib/auth-middleware";
import { parseIdParam, parseJson, parseQuery } from "../../lib/http";
import { requireSupportReason } from "../../lib/support-reason";
import type { TestHooks } from "../../lib/test-hooks";
import * as svc from "./roles.service";

type Deps = AuthDeps & { hooks?: TestHooks };
const TenantQuery = z.object({ tenant_id: UuidSchema.optional() });

const view = (d: Deps) => requireArea(d, "staff", "view") as unknown as MiddlewareHandler<AppVars>;
const permAdmin = (d: Deps) =>
  requireArea(d, "perm", "admin") as unknown as MiddlewareHandler<AppVars>;

/** Route ghi: người Evolu phải có lý do (422 REASON_REQUIRED) trước khi đọc body. */
const reasonGuard: MiddlewareHandler<AppVars> = async (c, next) => {
  requireSupportReason(c);
  await next();
};
const callOf = (d: Deps, c: Context<AppVars>): svc.RoleCall => ({
  ctx: d,
  actor: c.get("actor"),
  scope: c.get("scope"),
});
const writeCall = (d: Deps, c: Context<AppVars>): svc.RoleCall => ({
  ...callOf(d, c),
  supportReason: requireSupportReason(c),
});
const tenantQ = (c: Context<AppVars>) => parseQuery(c, TenantQuery).tenant_id;

/** Router con `/roles` (gắn trong `companyRoutes`, đã có requireAuth). */
export function rolesRoutes(d: Deps): Hono<AppVars> {
  const r = new Hono<AppVars>();
  r.get("/", view(d), async (c) => c.json(await svc.listRoles(callOf(d, c), tenantQ(c))));
  r.post("/", permAdmin(d), reasonGuard, async (c) => {
    const body = await parseJson(c, CompanyRoleCreateSchema);
    return c.json(await svc.createRole(writeCall(d, c), tenantQ(c), body), 201);
  });
  r.patch("/:id", permAdmin(d), reasonGuard, async (c) => {
    const id = parseIdParam(c);
    const body = await parseJson(c, CompanyRoleUpdateSchema);
    return c.json(await svc.updateRole(writeCall(d, c), tenantQ(c), id, body));
  });
  r.delete("/:id", permAdmin(d), reasonGuard, async (c) => {
    const id = parseIdParam(c);
    await svc.deleteRole(writeCall(d, c), tenantQ(c), id);
    return c.body(null, 204);
  });
  return r;
}

/** Router con `/members` — phần nhóm quyền (`/:user_id/role`); phần chức danh ở titles.routes. */
export function memberRoleRoutes(d: Deps): Hono<AppVars> {
  const r = new Hono<AppVars>();
  r.put("/:user_id/role", permAdmin(d), reasonGuard, async (c) => {
    const id = parseIdParam(c, "user_id");
    const body = await parseJson(c, CompanyRoleAssignSchema);
    return c.json(await svc.assignRole(writeCall(d, c), tenantQ(c), id, body));
  });
  return r;
}
