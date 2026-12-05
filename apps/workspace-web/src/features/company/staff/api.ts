// CR-196 A14 · gọi `/admin/company/staff*` (admin-api) và `/company/staff/:id/offboard*` (hub-api). Chỉ file này gọi API của tab Nhân viên.
// Người Evolu (hỗ trợ) gửi lý do ở header `X-Support-Reason` đã mã hoá URL (plan §3b).
import type {
  OffboardPreview,
  OffboardRequest,
  OffboardResult,
  StaffCreate,
  StaffCreateResponse,
  StaffListQuery,
  StaffListResponse,
  StaffResetResponse,
  StaffUpdate,
  UsernameSuggestResponse,
} from "@ai/contracts/company";
import { api } from "@ai/web-kit/http";

export const staffKeys = {
  all: ["company", "staff"] as const,
  list: (q: object) => ["company", "staff", "list", q] as const,
};

const enc = encodeURIComponent;
export const reasonHeaders = (reason?: string): Record<string, string> | undefined =>
  reason?.trim() ? { "X-Support-Reason": enc(reason.trim()) } : undefined;

type Q = Pick<StaffListQuery, "q" | "status" | "role_id" | "department_id" | "limit" | "offset">;
export const fetchStaff = (q: Q, signal?: AbortSignal) =>
  api<StaffListResponse>("/admin/company/staff", {
    signal,
    query: {
      q: q.q || undefined,
      status: q.status,
      role_id: q.role_id,
      department_id: q.department_id,
      limit: q.limit,
      offset: q.offset,
    },
  });
export const suggestUsername = (name: string, signal?: AbortSignal) =>
  api<UsernameSuggestResponse>("/admin/company/staff/suggest-username", {
    signal,
    query: { name },
  });
export const createStaff = (body: StaffCreate, reason?: string) =>
  api<StaffCreateResponse>("/admin/company/staff", {
    method: "POST",
    body,
    headers: reasonHeaders(reason),
  });
export const reopenStaff = (id: string) =>
  api<StaffCreateResponse>(`/admin/company/staff/${enc(id)}/reopen`, { method: "POST" });
export const resetStaffPassword = (id: string) =>
  api<StaffResetResponse>(`/admin/company/staff/${enc(id)}/reset-password`, { method: "POST" });
export const deleteStaff = (id: string, reason?: string) =>
  api<{ user_id: string }>(`/admin/company/staff/${enc(id)}`, {
    method: "DELETE",
    headers: reasonHeaders(reason),
  });
export const updateStaff = (id: string, body: StaffUpdate) =>
  api<{ user_id: string }>(`/admin/company/staff/${enc(id)}`, { method: "PATCH", body });

export const fetchOffboardPreview = (id: string, signal?: AbortSignal) =>
  api<OffboardPreview>(`/company/staff/${enc(id)}/offboard-preview`, { signal });
export const offboardStaff = (id: string, body: OffboardRequest, reason?: string) =>
  api<OffboardResult>(`/company/staff/${enc(id)}/offboard`, {
    method: "POST",
    body,
    headers: reasonHeaders(reason),
  });
