// CR-196 · lát (11) · «Việc» giao nhau: gọi `/pack/contracts/work-items…` (Bearer + refresh do web-kit lo). Gọi API CHỈ ở file này.
import type {
  RemindWorkResponse,
  WorkAssignees,
  WorkDetail,
  WorkFile,
  WorkList,
  WorkTab,
  WorkViewer,
} from "@ai/contracts/pack-contracts";
import { api } from "@ai/web-kit/http";

const BASE = "/pack/contracts/work-items";
export type WorkFilter = { status?: string; overdue?: boolean; assignee_id?: string };
export const workKeys = {
  viewer: ["work-items", "viewer"] as const,
  assignees: ["work-items", "assignees"] as const,
  detail: (id: string) => ["work-items", "detail", id] as const,
  list: (tab: WorkTab, f: WorkFilter) => ["work-items", "list", tab, f] as const,
  all: ["work-items"] as const,
};

export const fetchViewer = (signal?: AbortSignal) => api<WorkViewer>(`${BASE}/viewer`, { signal });
export const fetchAssignees = (signal?: AbortSignal) =>
  api<WorkAssignees>(`${BASE}/assignees`, { signal });

/** Một trang 20 việc (con trỏ). Trang đầu kèm `counts` (ô số) — trang sau không. */
export function fetchWorkPage(
  tab: WorkTab,
  f: WorkFilter,
  cursor: string | undefined,
  signal?: AbortSignal,
) {
  const query: Record<string, string> = { tab };
  if (cursor) query.cursor = cursor;
  if (f.status) query.status = f.status;
  if (f.overdue) query.overdue = "true";
  if (f.assignee_id) query.assignee_id = f.assignee_id;
  return api<WorkList>(BASE, { query, signal });
}

export type NewWork = {
  title: string;
  description: string;
  assignee_id: string;
  due_date: string;
  file_ids: string[];
};
export const createWork = (body: NewWork) => api<{ id: string }>(BASE, { method: "POST", body });
export const remindWorks = (task_ids: string[]) =>
  api<RemindWorkResponse>(`${BASE}/remind`, { method: "POST", body: { task_ids } });

/** `POST …/files` (multipart `file`) ⇒ 201: tệp lưu với người tải = mình, dùng làm `file_ids`. */
export function uploadWorkFile(file: File): Promise<WorkFile> {
  const form = new FormData();
  form.append("file", file);
  return api<WorkFile>(`${BASE}/files`, { method: "POST", rawBody: form as unknown as Blob });
}

// ── Chi tiết việc (lát 12) ──
export const fetchWorkDetail = (id: string, signal?: AbortSignal) =>
  api<WorkDetail>(`${BASE}/${id}`, { signal });
export const updateWork = (id: string, body: Record<string, unknown>) =>
  api<WorkDetail>(`${BASE}/${id}`, { method: "PATCH", body });
export const changeWorkStatus = (id: string, version: number, to: "doing" | "done") =>
  api<WorkDetail>(`${BASE}/${id}/status`, { method: "POST", body: { version, to } });
export const cancelWork = (id: string, version: number) =>
  api<WorkDetail>(`${BASE}/${id}/cancel`, { method: "POST", body: { version } });
export const remindWork = (id: string) =>
  api<RemindWorkResponse>(`${BASE}/${id}/remind`, { method: "POST" });
/** Byte tệp đính kèm cho hộp «Xem» chung: xin link ngắn hạn (server kiểm quyền) rồi tải về Blob — không mở tab (FileBox trả `attachment`). */
export async function fetchWorkFileBlob(
  id: string,
  fileId: string,
  mime: string,
  signal?: AbortSignal,
): Promise<Blob> {
  const { url } = await api<{ url: string }>(`${BASE}/${id}/files/${fileId}/link`, { signal });
  if (!/^https?:\/\//.test(url) && !/^\/(?!\/)/.test(url)) throw new Error("bad link");
  const res = await fetch(url, { signal, credentials: "omit" });
  if (!res.ok) throw new Error(`file ${res.status}`);
  return new Blob([await res.arrayBuffer()], { type: mime });
}
