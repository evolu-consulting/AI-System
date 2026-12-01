// CR-199 B · hành động hỗ trợ của đội Evolu trên nhân viên công ty khách (hàm thuần): đối tượng, lý do, yêu cầu gửi đi, ánh xạ lỗi.
import type { TempPasswordResponse, User } from "@ai/contracts/users";

export const REASON_MAX = 500;

/** API gọi được từ menu: 5 hành động cũ + `reopen` (chỉ đường công ty). */
export type SupportAction =
  | "lock"
  | "unlock"
  | "logout-all"
  | "reset-password"
  | "totp/disable"
  | "reopen";

export type Actor = { role: string; tenantId: string } | null | undefined;

/** Đối tượng = người đăng nhập là platform_admin, user nội bộ (không phải đối tác) và thuộc công ty khác công ty của người đăng nhập. */
export function isEvoluTarget(actor: Actor, user: Pick<User, "kind" | "tenant_id">): boolean {
  return (
    actor?.role === "platform_admin" &&
    (user.kind ?? "internal") === "internal" &&
    user.tenant_id !== actor.tenantId
  );
}

export type ReasonCheck =
  | { ok: true; value: string }
  | { ok: false; error: "required" | "tooLong" };

/** Lý do hỗ trợ: bỏ khoảng trắng đầu cuối; rỗng hoặc quá 500 ký tự thì không gửi. */
export function checkReason(raw: string): ReasonCheck {
  const value = raw.trim();
  if (!value) return { ok: false, error: "required" };
  if (value.length > REASON_MAX) return { ok: false, error: "tooLong" };
  return { ok: true, value };
}

export type ActionVars = {
  id: string;
  action: SupportAction;
  /** Có `support` ⇒ đi đường công ty (`/admin/company/staff/...`) kèm lý do. */
  support?: { tenantId: string; reason: string };
  /** Nhận mật khẩu tạm; mật khẩu không nằm trong `data` của mutation. */
  onTemp?: (password: string) => void;
};

export type ActionRequest = {
  path: string;
  query?: Record<string, string>;
  headers?: Record<string, string>;
};

export function buildActionRequest(
  v: Pick<ActionVars, "id" | "action" | "support">,
): ActionRequest {
  if (!v.support) return { path: `/admin/users/${v.id}/${v.action}` };
  return {
    path: `/admin/company/staff/${v.id}/${v.action}`,
    query: { tenant_id: v.support.tenantId },
    headers: { "X-Support-Reason": encodeURIComponent(v.support.reason.trim()) },
  };
}

const isTemp = (r: unknown): r is TempPasswordResponse =>
  typeof r === "object" &&
  r !== null &&
  typeof (r as { temp_password?: unknown }).temp_password === "string";

/** Chuyển mật khẩu tạm cho `onTemp` và trả `undefined`: kết quả mutation không giữ mật khẩu. */
export function takeTemp<T>(res: T, onTemp?: (password: string) => void): unknown {
  if (isTemp(res)) {
    onTemp?.(res.temp_password);
    return undefined;
  }
  return res;
}

/** `reload` = tải lại danh sách; `stale` = thao tác không còn hợp lệ (hoặc chưa rõ kết quả) nên không cho gửi lại cùng thao tác. */
export type SupportErrorView = { key: string; field?: boolean; reload?: boolean; stale?: boolean };

type ErrLike = { code?: string; status?: number; details?: unknown };

const STALE = { reload: true, stale: true } as const;

/**
 * Kết quả có thể đã ghi hay chưa: mạng đứt, 502/504 và mọi 5xx do proxy (không có mã của API) ⇒ `unknown`;
 * 503 có mã của API (vd `AUTH_UNAVAILABLE`: Redis lỗi, trả TRƯỚC khi ghi DB) ⇒ `notDone` (chưa làm, gửi lại được).
 */
export function outcomeOf(err: ErrLike): "unknown" | "notDone" | null {
  const status = err.status ?? 0;
  if (err.code === "NETWORK_ERROR") return "unknown";
  if (status === 503 && err.code && err.code !== "HTTP_ERROR") return "notDone";
  return status >= 500 ? "unknown" : null;
}

function outcomeView(err: ErrLike, kind: "reopen" | "reset"): SupportErrorView | null {
  const o = outcomeOf(err);
  if (o === "notDone") return { key: "users.support.err.notDone" };
  if (o === "unknown")
    return {
      key: kind === "reset" ? "users.support.err.unknownReset" : "users.support.err.unknown",
      ...STALE,
    };
  return null;
}

/**
 * Lỗi KHÔNG phải `ApiError` (phản hồi 200 bị đứt, JSON hỏng: TypeError, SyntaxError…): máy chủ có thể đã ghi ⇒ chưa rõ kết quả,
 * tải lại danh sách, không cho gửi lại. Không đưa nội dung lỗi/phản hồi vào câu (có thể chứa mật khẩu).
 */
export function describeNonApiFailure(kind: "reopen" | "reset"): SupportErrorView {
  return {
    key: kind === "reset" ? "users.support.err.unknownReset" : "users.support.err.unknown",
    ...STALE,
  };
}

/** Lỗi nghiệp vụ của các hành động hỗ trợ; `null` ⇒ để nơi gọi dùng cách mô tả chung. */
export function describeSupportError(
  err: ErrLike,
  kind: "reopen" | "reset" = "reopen",
): SupportErrorView | null {
  const reason = (err.details as { reason?: unknown } | null | undefined)?.reason;
  if (err.code === "REASON_REQUIRED")
    return { key: "users.support.err.reasonRequired", field: true };
  if (err.code === "USE_REOPEN") return { key: "users.support.err.useReopen", ...STALE };
  if (err.code === "ACCOUNT_ACTION_DENIED") {
    const known = reason === "protected" || reason === "was_admin";
    return { key: `users.support.err.denied.${known ? reason : "other"}` };
  }
  if (err.code === "VALIDATION_ERROR" && reason === "staff_not_left")
    return { key: "users.support.err.notLeft", ...STALE };
  if (err.code === "VALIDATION_ERROR" && reason === "staff_left")
    return { key: "users.support.err.useReopen", ...STALE };
  const outcome = outcomeView(err, kind);
  if (outcome) return outcome;
  if (err.status === 404) return { key: "users.support.err.notFound", ...STALE };
  if (err.status === 409) return { key: "users.support.err.conflict", ...STALE };
  return null;
}

/**
 * Lỗi của hành động menu thường (khoá, mở khoá, đăng xuất…): CHỈ `USE_REOPEN` có câu riêng. Mã khác ⇒ `null` để giữ câu cụ thể của
 * `describeError` (vd quản trị cuối cùng), không bị câu 404/409 chung của hộp hỗ trợ che mất.
 */
export const describeMenuError = (err: ErrLike): SupportErrorView | null =>
  err.code === "USE_REOPEN" ? describeSupportError(err) : null;
