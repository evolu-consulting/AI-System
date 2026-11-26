// CR-196 A8 · `/admin/company/titles*` + `PUT /admin/company/members/:user_id/titles`. Đọc: Nhân viên ≥ Xem; ghi: Nhân viên: Quản trị.

import { UuidSchema } from "@ai/contracts/common";
import {
  JobTitleCreateSchema,
  JobTitleDeleteQuerySchema,
  JobTitleUpdateSchema,
  PersonTitlesSetSchema,
} from "@ai/contracts/company";
import { type Context, Hono, type MiddlewareHandler } from "hono";
import { requireArea } from "../../lib/area-guard";
import type { AppVars, AuthDeps } from "../../lib/auth-middleware";
import { parseIdParam, parseJson, parseQuery } from "../../lib/http";
import { requireSupportReason } from "../../lib/support-reason";
import type { TestHooks } from "../../lib/test-hooks";
import * as svc from "./titles.service";

type Deps = AuthDeps & { hooks?: TestHooks };
const TenantQuery = JobTitleDeleteQuerySchema.omit({ replace_with: true }).extend({
  tenant_id: UuidSchema.optional(),
});
const DeleteQuery = JobTitleDeleteQuerySchema.extend({ tenant_id: UuidSchema.optional() });

const guard = (d: Deps, min: "view" | "admin") =>
  requireArea(d, "staff", min) as unknown as MiddlewareHandler<AppVars>;

function callOf(d: Deps, c: Context<AppVars>): svc.TitleCall {
  return { ctx: d, actor: c.get("actor"), scope: c.get("scope") };
}
/** Route ghi: người Evolu phải có lý do (header `X-Support-Reason`, 422 REASON_REQUIRED) trước khi đọc body. */
const reasons = new WeakMap<Context<AppVars>, string | undefined>();
const reasonGuard: MiddlewareHandler<AppVars> = async (c, next) => {
  reasons.set(c, requireSupportReason(c)); // CR-196 A12: kiểm tra đúng một lần; writeCall chỉ đọc lại
  await next();
};
function writeCall(d: Deps, c: Context<AppVars>): svc.TitleCall {
  return { ...callOf(d, c), supportReason: reasons.get(c) };
}
const tenantQ = (c: Context<AppVars>) => parseQuery(c, TenantQuery).tenant_id;

/** Router con `/titles` (gắn trong `companyRoutes`, đã có requireAuth). */
export function titlesRoutes(d: Deps): Hono<AppVars> {
  const r = new Hono<AppVars>();
  r.get("/", guard(d, "view"), async (c) => c.json(await svc.listTitles(callOf(d, c), tenantQ(c))));
  r.post("/", guard(d, "admin"), reasonGuard, async (c) => {
    const body = await parseJson(c, JobTitleCreateSchema);
    return c.json(await svc.createTitle(writeCall(d, c), tenantQ(c), body), 201);
  });
  r.patch("/:id", guard(d, "admin"), reasonGuard, async (c) => {
    const id = parseIdParam(c);
    const body = await parseJson(c, JobTitleUpdateSchema);
    return c.json(await svc.updateTitle(writeCall(d, c), tenantQ(c), id, body));
  });
  r.delete("/:id", guard(d, "admin"), reasonGuard, async (c) => {
    const id = parseIdParam(c);
    const q = parseQuery(c, DeleteQuery);
    await svc.deleteTitle(writeCall(d, c), q.tenant_id, id, q.replace_with);
    return c.body(null, 204);
  });
  return r;
}

/** Router con `/members` (chỉ phần chức danh; A7 thêm `/:user_id/role` ở router riêng). */
export function memberTitlesRoutes(d: Deps): Hono<AppVars> {
  const r = new Hono<AppVars>();
  r.put("/:user_id/titles", guard(d, "admin"), reasonGuard, async (c) => {
    const id = parseIdParam(c, "user_id");
    const body = await parseJson(c, PersonTitlesSetSchema);
    return c.json(await svc.setPersonTitles(writeCall(d, c), tenantQ(c), id, body));
  });
  return r;
}
