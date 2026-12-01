// ADM-FR-04, ADM-FR-05, ADM-FR-63, ADM-BR-05, ADM-BR-09 · /admin/users* (spec M1 §3).
// CR-196 A9: MỌI route (cả đọc: có email) cần Nhân viên: Quản trị — người chỉ Xem dùng `/admin/company/staff`; platform_admin qua. Không đủ mức → 403 trước khi tra thực thể hay parse body.
import {
  UserCreateRequestSchema,
  UserListQuerySchema,
  UserUpdateRequestSchema,
} from "@ai/contracts/users";
import { type Context, Hono, type MiddlewareHandler } from "hono";
import { requireArea } from "../../lib/area-guard";
import { type AppVars, type AuthDeps, requireAuth } from "../../lib/auth-middleware";
import { parseIdParam, parseJson, parseQuery } from "../../lib/http";
import { readSupportReason } from "../../lib/support-reason";
import type { TestHooks } from "../../lib/test-hooks";
import {
  type Call,
  createUser,
  disableUserTotp,
  getUser,
  listUsers,
  lockUser,
  logoutAll,
  resetPassword,
  unlockUser,
  updateUser,
} from "./users.service";

const TenantIdQuery = UserListQuerySchema.pick({ tenant_id: true });

export function usersRoutes(d: AuthDeps & { hooks?: TestHooks }): Hono<AppVars> {
  const r = new Hono<AppVars>();
  const call = (c: Context<AppVars>): Call => ({
    ctx: d,
    actor: c.get("actor"),
    scope: c.get("scope"),
  });
  const admin = requireArea(d, "staff", "admin") as unknown as MiddlewareHandler<AppVars>;
  r.use("*", requireAuth(d), admin);

  r.get("/", async (c) => c.json(await listUsers(call(c), parseQuery(c, UserListQuerySchema))));
  r.post("/", async (c) => {
    const { tenant_id } = parseQuery(c, TenantIdQuery);
    const input = await parseJson(c, UserCreateRequestSchema);
    return c.json(await createUser(call(c), tenant_id, input), 201);
  });
  r.get("/:id", async (c) => c.json(await getUser(call(c), parseIdParam(c))));
  r.patch("/:id", async (c) => {
    const id = parseIdParam(c);
    const input = await parseJson(c, UserUpdateRequestSchema);
    return c.json(await updateUser(call(c), id, input));
  });
  r.post("/:id/lock", async (c) => c.json(await lockUser(call(c), parseIdParam(c))));
  r.post("/:id/unlock", async (c) => c.json(await unlockUser(call(c), parseIdParam(c))));
  r.post("/:id/logout-all", async (c) => {
    await logoutAll(call(c), parseIdParam(c));
    return c.body(null, 204);
  });
  // CR-199 Q14: lý do (`X-Support-Reason`) đọc ở đây; service tự quyết có bắt buộc hay không (cần hàng đã khoá để biết đối tượng).
  r.post("/:id/reset-password", async (c) => {
    const supportReason = readSupportReason(c) ?? undefined;
    return c.json(await resetPassword({ ...call(c), supportReason }, parseIdParam(c)));
  });
  // ADM-FR-08 · plan-cd §4.2: body rỗng (không parse); trả 200 User.
  r.post("/:id/totp/disable", async (c) => c.json(await disableUserTotp(call(c), parseIdParam(c))));
  return r;
}
