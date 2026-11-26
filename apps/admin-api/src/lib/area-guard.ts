// CR-196 A6 · BR-NQ-7, BR-QT-4: gác theo KHU VỰC quyền (Nhân viên/Phân quyền/Việc/Hợp đồng). Đọc mức từ DB mỗi
// request (đổi nhóm có hiệu lực ở thao tác kế, không cần đăng nhập lại). platform_admin qua và gắn `support=true`.
import type { Area } from "@ai/contracts/company";
import { withScope } from "@ai/db";
import type { MiddlewareHandler } from "hono";
import { canEnterAreas, findGuardRow, meetsLevel } from "../modules/company/public";
import { type AppVars, type AuthDeps, scopeOf } from "./auth-middleware";
import { appError } from "./errors";

/** `support=true` khi platform_admin đi qua gác (để lát audit gắn nhãn «Thao tác hỗ trợ của Evolu»). */
export type AreaVars = { Variables: AppVars["Variables"] & { support?: boolean } };

export function requireArea(
  d: Pick<AuthDeps, "db">,
  area: Area,
  min: string,
): MiddlewareHandler<AreaVars> {
  return async (c, next) => {
    const actor = c.get("actor");
    if (scopeOf(actor).kind === "platform") {
      c.set("support", true);
      return next();
    }
    if (actor.userKind === "external") throw appError("FORBIDDEN");
    const row = await withScope(d.db, { kind: "tenant", tenantId: actor.tenantId }, (tx) =>
      findGuardRow(tx, actor.tenantId, actor.userId),
    );
    // Người vừa bị khoá/cho nghỉ (token còn hạn) ⇒ 401 như middleware đăng nhập (M1-R09), không phải 403: khoá chéo đồng thời cho 401/409.
    if (row && !row.active) throw appError("UNAUTHORIZED");
    if (!row || !canEnterAreas(row) || !meetsLevel(area, row.levels?.[area], min)) {
      throw appError("FORBIDDEN");
    }
    await next();
  };
}
