// PK-FR-05 · PK-FR-10 · TF4 · lỗi chung của mọi lời gọi gói (gắn vào QueryCache/MutationCache ở `app/query-client.ts`):
// 403 `PACK_FORBIDDEN`/`PACK_DISABLED` ⇒ nạp lại `/me` để khung chuyển sang trang trạng thái; 409 ⇒ toast "vừa được cập nhật".
import type { QueryClient } from "@tanstack/react-query";
import { errorKind, ME_QUERY_KEY } from "./pack-state";

export type ErrorEffects = {
  /** Toast lỗi ngắn (key i18n đã dịch ở nơi gắn). */
  conflict: () => void;
};

export function handlePackError(err: unknown, qc: QueryClient, fx: ErrorEffects): void {
  const kind = errorKind(err);
  if (kind === "forbidden" || kind === "disabled") {
    void qc.invalidateQueries({ queryKey: ME_QUERY_KEY });
  } else if (kind === "conflict") {
    fx.conflict();
  }
}

/** CR-196 N11 · cờ khai báo ở từng mutation (`meta`). `ownConflict`: màn hình đã tự báo lỗi 409 bằng câu dễ hiểu ⇒ bỏ toast 409 chung. */
export type AppMutationMeta = { ownConflict?: boolean };
declare module "@tanstack/react-query" {
  interface Register {
    mutationMeta: AppMutationMeta;
  }
}

export type AppErrorEffects = ErrorEffects & {
  /** 403 ở bất kỳ API ⇒ nạp lại cờ gói (`reportForbidden`). */
  forbidden: () => void;
};

/** Quyết định xử lý lỗi chung. 403 luôn chạy; 409 chỉ toast khi nơi gọi không tự báo (`meta.ownConflict`). */
export function handleAppError(
  err: unknown,
  qc: QueryClient,
  fx: AppErrorEffects,
  meta?: AppMutationMeta,
): void {
  if ((err as { status?: unknown } | null)?.status === 403) fx.forbidden();
  handlePackError(err, qc, meta?.ownConflict ? { conflict: () => {} } : fx);
}
