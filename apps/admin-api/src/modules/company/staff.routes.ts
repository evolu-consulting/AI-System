// CR-196 A9 · `/admin/company/staff*`. Đọc: Nhân viên ≥ Xem; ghi: Nhân viên: Quản trị (+ lý do hỗ trợ cho người Evolu); riêng cấp lại mật khẩu và mở lại tài khoản: Phân quyền: Quản trị (Q11, Q12).

import { UuidSchema } from "@ai/contracts/common";
import {
  StaffCreateSchema,
  StaffListQuerySchema,
  StaffUpdateSchema,
  UsernameSuggestQuerySchema,
} from "@ai/contracts/company";
import { type Context, Hono, type MiddlewareHandler } from "hono";
import { requireArea } from "../../lib/area-guard";
import type { AppVars, AuthDeps } from "../../lib/auth-middleware";
import { parseIdParam, parseJson, parseQuery } from "../../lib/http";
import { requireSupportReason } from "../../lib/support-reason";
import type { TestHooks } from "../../lib/test-hooks";
import * as account from "./staff.account";
import { deleteStaff } from "./staff.delete";
import * as svc from "./staff.service";
import type { StaffCall } from "./staff.types";

type Deps = AuthDeps & { hooks?: TestHooks } & Pick<StaffCall["ctx"], "limiter" | "now">;
const TenantQuery = StaffListQuerySchema.pick({ tenant_id: true }).extend({
  tenant_id: UuidSchema.optional(),
});

const guard = (d: Deps, min: "view" | "admin") =>
  requireArea(d, "staff", min) as unknown as MiddlewareHandler<AppVars>;

/** Q11, Q12: chỉ quản trị công ty (Phân quyền: Quản trị) cấp lại mật khẩu / mở lại tài khoản; không cần Nhân viên: Quản trị. */
const permGuard = (d: Deps) =>
  requireArea(d, "perm", "admin") as unknown as MiddlewareHandler<AppVars>;

const reasons = new WeakMap<Context<AppVars>, string | undefined>();
const reasonGuard: MiddlewareHandler<AppVars> = async (c, next) => {
  reasons.set(c, requireSupportReason(c));
  await next();
};
const call = (d: Deps, c: Context<AppVars>): StaffCall => ({
  ctx: d,
  actor: c.get("actor"),
  scope: c.get("scope"),
  supportReason: reasons.get(c),
});
const tenantQ = (c: Context<AppVars>) => parseQuery(c, TenantQuery).tenant_id;

/** Router con `/staff` (gắn trong `companyRoutes`, đã có requireAuth). */
export function staffRoutes(d: Deps): Hono<AppVars> {
  const r = new Hono<AppVars>();
  r.get("/", guard(d, "view"), async (c) =>
    c.json(await svc.listStaff(call(d, c), parseQuery(c, StaffListQuerySchema))),
  );
  r.get("/suggest-username", guard(d, "view"), async (c) =>
    c.json(await svc.suggestUsername(call(d, c), parseQuery(c, UsernameSuggestQuerySchema))),
  );
  r.post("/", guard(d, "admin"), reasonGuard, async (c) => {
    const q = tenantQ(c);
    const body = await parseJson(c, StaffCreateSchema);
    return c.json(await svc.createStaff(call(d, c), q, body), 201);
  });
  r.post("/:id/reopen", permGuard(d), reasonGuard, async (c) =>
    c.json(await svc.reopenStaff(call(d, c), tenantQ(c), parseIdParam(c))),
  );
  r.post("/:id/reset-password", permGuard(d), reasonGuard, async (c) =>
    c.json(await account.resetStaffPassword(call(d, c), tenantQ(c), parseIdParam(c))),
  );
  r.patch("/:id", guard(d, "admin"), reasonGuard, async (c) => {
    const id = parseIdParam(c);
    const body = await parseJson(c, StaffUpdateSchema);
    return c.json(await svc.updateStaff(call(d, c), tenantQ(c), id, body));
  });
  r.delete("/:id", guard(d, "admin"), reasonGuard, async (c) =>
    c.json(await deleteStaff(call(d, c), tenantQ(c), parseIdParam(c))),
  );
  return r;
}
