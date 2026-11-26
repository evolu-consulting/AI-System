// CR-196 A11b · BR-QT-3: lý do bắt buộc khi người Evolu (platform) thao tác trong công ty khác.
// Lý do đi qua header `X-Support-Reason` (HTTP chỉ cho ASCII ⇒ client gửi `encodeURIComponent(lý do)`; ≤ 500 ký tự sau trim) để DTO các endpoint không đổi; người công ty → undefined.
import type { Context } from "hono";
import { normalizeSupportReason } from "./audit/audit.rules";
import { type AppVars, scopeOf } from "./auth-middleware";
import { companyError } from "./errors";

export const X_SUPPORT_REASON_HEADER = "X-Support-Reason";

/** `%` hỏng (decodeURIComponent ném) ⇒ coi như thiếu (null ⇒ 422), không lưu nguyên văn. */
function decodeHeader(v: string | undefined): string | undefined {
  try {
    return v === undefined ? v : decodeURIComponent(v);
  } catch {
    return undefined;
  }
}

/** Người Evolu: trả lý do đã trim, thiếu/rỗng/quá dài ⇒ 422 `REASON_REQUIRED`. Người công ty: undefined. */
export function requireSupportReason(c: Context<AppVars>): string | undefined {
  if (scopeOf(c.get("actor")).kind !== "platform") return undefined;
  const reason = normalizeSupportReason(decodeHeader(c.req.header(X_SUPPORT_REASON_HEADER)));
  if (reason === null) throw companyError("REASON_REQUIRED");
  return reason;
}
