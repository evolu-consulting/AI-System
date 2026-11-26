// CR-196 A16 · gọi `/admin/company/roles*` và `PUT /admin/company/members/:id/role` (contracts/company.ts). Chỉ file này gọi API.
import type {
  CompanyRole,
  CompanyRoleCreate,
  CompanyRolesResponse,
  CompanyRoleUpdate,
  StaffListResponse,
} from "@ai/contracts/company";
import { api } from "@ai/web-kit/http";

export const roleKeys = {
  list: ["company", "roles"] as const,
  members: ["company", "role-members"] as const,
};

export const fetchRoles = (signal?: AbortSignal) =>
  api<CompanyRolesResponse>("/admin/company/roles", { signal });
export const createRole = (body: CompanyRoleCreate) =>
  api<CompanyRole>("/admin/company/roles", { method: "POST", body });
export const updateRole = (id: string, body: CompanyRoleUpdate) =>
  api<CompanyRole>(`/admin/company/roles/${encodeURIComponent(id)}`, { method: "PATCH", body });
export const deleteRole = (id: string) =>
  api<void>(`/admin/company/roles/${encodeURIComponent(id)}`, { method: "DELETE" });
export const assignRole = (userId: string, roleId: string) =>
  api<unknown>(`/admin/company/members/${encodeURIComponent(userId)}/role`, {
    method: "PUT",
    body: { role_id: roleId },
  });
/** Người trong các nhóm (đang làm + khoá + đã nghỉ) — một lần gọi, đếm theo nhóm ở máy khách. */
export const fetchRoleMembers = (signal?: AbortSignal) =>
  api<StaffListResponse>("/admin/company/staff", { signal, query: { limit: 200 } });
