// ADM-FR-04, ADM-FR-05, ADM-FR-63 · gọi API /admin/users* (nơi duy nhất) dưới dạng hook TanStack Query.
import type {
  TempPasswordResponse,
  User,
  UserCreateRequest,
  UserCreateResponse,
  UserListResponse,
  UserUpdateRequest,
} from "@ai/contracts/users";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { api } from "@/lib/http";
import {
  type ActionVars,
  buildActionRequest,
  type SupportAction,
  takeTemp,
} from "./lib/support-action";
import { lookupStep } from "./lookup-user";

export const USERS_PAGE_SIZE = 50;

export type UserListParams = {
  tenantId?: string;
  q: string;
  status?: "active" | "locked";
  role?: "platform_admin" | "tenant_admin" | "member";
  login?: "never";
  /** Id group (từ `?group=<key>` đã ánh xạ). */
  group?: string;
  offset: number;
};

const KEYS = {
  all: ["users"] as const,
  list: (p: UserListParams) => ["users", "list", p] as const,
  detail: (id: string) => ["users", "detail", id] as const,
};

export function useUserList(params: UserListParams, enabled: boolean) {
  return useQuery({
    queryKey: KEYS.list(params),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () =>
      api<UserListResponse>("/admin/users", {
        query: {
          tenant_id: params.tenantId,
          q: params.q || undefined,
          status: params.status,
          role: params.role,
          login: params.login,
          group: params.group,
          limit: USERS_PAGE_SIZE,
          offset: params.offset || undefined,
        },
      }),
  });
}

/** Tìm đúng username (danh sách sort `username` tăng): nạp tiếp trang tới khi `lookupStep` dừng. */
export function useUserByUsername(
  tenantId: string | undefined,
  username: string | undefined,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ["users", "by-username", tenantId ?? "", username ?? ""],
    enabled: enabled && !!username,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<User | null> => {
      const name = username ?? "";
      for (let pages = 1, offset = 0; ; pages++, offset += USERS_PAGE_SIZE) {
        const r = await api<UserListResponse>("/admin/users", {
          query: {
            tenant_id: tenantId,
            q: name,
            limit: USERS_PAGE_SIZE,
            offset: offset || undefined,
          },
        });
        const step = lookupStep({ items: r.items, total: r.total, offset, pages }, name);
        if (step === "found") return r.items.find((u) => u.username === name) ?? null;
        if (step === "stop") return null;
      }
    },
  });
}

export function useUser(id: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: KEYS.detail(id ?? ""),
    enabled: enabled && !!id,
    queryFn: () => api<User>(`/admin/users/${id}`),
  });
}

export function useCreateUser(tenantId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    gcTime: 0,
    mutationFn: (body: UserCreateRequest) =>
      api<UserCreateResponse>("/admin/users", {
        method: "POST",
        body,
        query: { tenant_id: tenantId },
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEYS.all }),
  });
}

export function useUpdateUser(id: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: UserUpdateRequest) =>
      api<User>(`/admin/users/${id}`, { method: "PATCH", body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEYS.all }),
  });
}

/** `totp/disable` (ADM-FR-08): admin tắt 2FA hộ user → 200 User; phiên của user được giữ (Q10). */
export type UserAction = Exclude<SupportAction, "reopen">;

/**
 * Hành động trên một user. Mật khẩu tạm (reset / mở lại) đi qua `onTemp`, KHÔNG nằm trong `data` hay cache mutation (#322).
 * `support` ⇒ đường công ty kèm lý do (CR-199 B). Lỗi 404/409 tải lại danh sách.
 */
export function useUserAction() {
  const qc = useQueryClient();
  return useMutation({
    gcTime: 0,
    mutationFn: async (v: ActionVars) => {
      const req = buildActionRequest(v);
      const res = await api<User | TempPasswordResponse | undefined>(req.path, {
        method: "POST",
        query: req.query,
        headers: req.headers,
      });
      return takeTemp(res, v.onTemp);
    },
    // Không chờ tải lại danh sách: hộp lý do đóng ngay khi có kết quả (CR-199 B).
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEYS.all });
    },
  });
}

/** Tải lại mọi danh sách/chi tiết user (hàng trên màn hình đã cũ). */
export function useReloadUsers() {
  const qc = useQueryClient();
  return useCallback(() => void qc.invalidateQueries({ queryKey: KEYS.all }), [qc]);
}
