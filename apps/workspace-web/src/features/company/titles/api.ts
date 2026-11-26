// CR-196 A15 · gọi `/admin/company/titles*` và `PUT /admin/company/members/:id/titles` (contracts/company.ts). Chỉ file này gọi API.
import type {
  CompanyRolesResponse,
  JobTitle,
  JobTitleCreate,
  JobTitlesResponse,
  JobTitleUpdate,
  PersonTitlesSet,
} from "@ai/contracts/company";
import { api } from "@ai/web-kit/http";

export const titleKeys = {
  list: ["company", "titles"] as const,
  roles: ["company", "roles"] as const,
};

export const fetchTitles = (signal?: AbortSignal) =>
  api<JobTitlesResponse>("/admin/company/titles", { signal });
export const createTitle = (body: JobTitleCreate) =>
  api<JobTitle>("/admin/company/titles", { method: "POST", body });
export const updateTitle = (id: string, body: JobTitleUpdate) =>
  api<JobTitle>(`/admin/company/titles/${encodeURIComponent(id)}`, { method: "PATCH", body });
export const deleteTitle = (id: string, replaceWith?: string) =>
  api<void>(`/admin/company/titles/${encodeURIComponent(id)}`, {
    method: "DELETE",
    query: { replace_with: replaceWith },
  });
export const setMemberTitles = (userId: string, body: PersonTitlesSet) =>
  api<unknown>(`/admin/company/members/${encodeURIComponent(userId)}/titles`, {
    method: "PUT",
    body,
  });
/** A7 có thể chưa có ⇒ gọi lỗi 404; nơi dùng phải ẩn ô chọn nhóm quyền. */
export const fetchRoles = (signal?: AbortSignal) =>
  api<CompanyRolesResponse>("/admin/company/roles", { signal });
