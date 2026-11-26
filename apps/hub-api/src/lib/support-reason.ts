// CR-196 A10 · BR-QT-3 · bản Hub của `apps/admin-api/src/lib/support-reason.ts` (A11b): người Evolu (platform_admin) thao tác trong
// công ty ⇒ bắt lý do qua header `X-Support-Reason` (client gửi `encodeURIComponent`, 1–500 ký tự sau trim). `%` hỏng ⇒ coi như thiếu.
import type { Context } from "hono";
import type { AuthVars } from "./auth.middleware";
import { AppError } from "./errors";

export const X_SUPPORT_REASON_HEADER = "X-Support-Reason";
export const SUPPORT_REASON_MAX = 500;

function decodeHeader(v: string | undefined): string | undefined {
  try {
    return v === undefined ? v : decodeURIComponent(v);
  } catch {
    return undefined;
  }
}

/** Thuần: trim; rỗng / quá 500 ⇒ null. */
export function normalizeSupportReason(raw: string | undefined | null): string | null {
  const t = raw?.trim() ?? "";
  return t.length === 0 || t.length > SUPPORT_REASON_MAX ? null : t;
}

/** Thuần: platform ⇒ lý do hoặc lỗi; người công ty ⇒ undefined. */
export function supportReasonOf(
  role: string,
  header: string | undefined,
): { reason: string | undefined } | { error: "REASON_REQUIRED" } {
  if (role !== "platform_admin") return { reason: undefined };
  const reason = normalizeSupportReason(decodeHeader(header));
  return reason === null ? { error: "REASON_REQUIRED" } : { reason };
}

/** Người Evolu: lý do đã trim, thiếu/rỗng/quá dài ⇒ 422 `REASON_REQUIRED`. Người công ty: undefined. */
export function requireSupportReason(c: Context<AuthVars>): string | undefined {
  const r = supportReasonOf(c.var.user.role, c.req.header(X_SUPPORT_REASON_HEADER));
  if ("error" in r) throw new AppError(r.error, 422, "Support reason is required");
  return r.reason;
}
