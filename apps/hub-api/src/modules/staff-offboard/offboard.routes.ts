// CR-196 A10 · `/company/staff/:user_id/offboard-preview` (GET) + `/company/staff/:user_id/offboard` (POST). JWT ở gốc `/company`
// (PROTECTED_PREFIXES). Gác Nhân viên: Quản trị trong service (cùng giao dịch); platform_admin chọn công ty bằng `?tenant_id`.

import { UuidSchema } from "@ai/contracts/common";
import { OffboardRequestSchema } from "@ai/contracts/company";
import { type Context, Hono } from "hono";
import type { AuthVars } from "../../lib/auth.middleware";
import { parseIdParam, parseJson } from "../../lib/http";
import { requireSupportReason } from "../../lib/support-reason";
import { StaffOffboardService } from "./offboard.service";

export function staffOffboardRoutes(svc: StaffOffboardService): Hono<AuthVars> {
  const r = new Hono<AuthVars>();
  const target = (c: Context<AuthVars>) => ({
    tenantId: StaffOffboardService.tenantOf(c.var.user, tenantIdQuery(c.req.query("tenant_id"))),
    leaverId: parseIdParam(c, "user_id"),
  });
  r.get("/staff/:user_id/offboard-preview", async (c) =>
    c.json(await svc.preview(c.var.user, target(c))),
  );
  r.post("/staff/:user_id/offboard", async (c) => {
    const reason = requireSupportReason(c);
    const body = await parseJson(c, OffboardRequestSchema);
    return c.json(await svc.execute(c.var.user, target(c), body, reason));
  });
  return r;
}

/** `?tenant_id` (chỉ platform_admin được tôn trọng, ở service); uuid sai ⇒ bỏ qua — như `runs.routes.tenantIdQuery`. */
const tenantIdQuery = (t: string | undefined): string | undefined =>
  t && UuidSchema.safeParse(t).success ? t : undefined;
