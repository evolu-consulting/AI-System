// CR-196 A15 · thuần: kiểm tên chức danh, chọn kiêm nhiệm ≤5, đổi lỗi API → khoá chữ. Không React, không gọi mạng.
import { JOB_TITLE_NAME_MAX, TITLES_EXTRAS_MAX } from "@ai/contracts/company";
import { ApiError } from "@ai/web-kit/http";

export type NameCheck = { ok: true; name: string } | { ok: false; key: string; max?: number };

/** BR-CD-1: tên 1–80 ký tự sau khi cắt khoảng trắng (khớp `TitleNameSchema`). */
export function checkTitleName(raw: string): NameCheck {
  const name = raw.trim();
  if (!name) return { ok: false, key: "company.titles.form.nameRequired" };
  if (name.length > JOB_TITLE_NAME_MAX)
    return { ok: false, key: "company.titles.form.nameTooLong", max: JOB_TITLE_NAME_MAX };
  return { ok: true, name };
}

/** Bật/tắt một chức danh kiêm nhiệm; đủ `TITLES_EXTRAS_MAX` thì không thêm nữa (BR-CD-2). */
export function toggleExtra(extras: readonly string[], id: string): string[] {
  if (extras.includes(id)) return extras.filter((x) => x !== id);
  return extras.length >= TITLES_EXTRAS_MAX ? [...extras] : [...extras, id];
}

export const extrasFull = (extras: readonly string[]) => extras.length >= TITLES_EXTRAS_MAX;

/** Mã lỗi API → khoá chữ `company.errors.*` (không rõ ⇒ UNKNOWN). */
export function titleErrorKey(e: unknown): { key: string; values?: Record<string, unknown> } {
  if (!(e instanceof ApiError)) return { key: "company.errors.UNKNOWN" };
  const code = String(e.code);
  if (code === "NAME_TAKEN") return { key: "company.errors.NAME_TAKEN" };
  if (code === "TITLE_IN_USE") {
    const d = e.details as { holder_count?: number } | null | undefined;
    return { key: "company.errors.TITLE_IN_USE", values: { holder_count: d?.holder_count ?? 0 } };
  }
  if (code === "TITLES_INVALID") return { key: "company.errors.TITLES_INVALID" };
  if (code === "VERSION_CONFLICT" || e.status === 409)
    return { key: "company.errors.VERSION_CONFLICT" };
  if (e.status === 403 || code === "FORBIDDEN") return { key: "company.errors.FORBIDDEN" };
  return { key: "company.errors.UNKNOWN" };
}

/** Lỗi 409 đổi phiên bản ⇒ nên tải lại danh sách. */
export const isConflict = (e: unknown) =>
  e instanceof ApiError &&
  e.status === 409 &&
  !["NAME_TAKEN", "TITLE_IN_USE"].includes(String(e.code));

/** Chức danh có thể chọn kiêm nhiệm: mọi chức danh trừ chức danh chính. */
export const extraOptions = <T extends { id: string }>(all: readonly T[], primary: string | null) =>
  all.filter((x) => x.id !== primary);

/** Tên nhóm quyền là văn bản hai ngôn ngữ ({ vi, en? }) ⇒ chọn theo ngôn ngữ đang dùng, thiếu thì lấy tiếng Việt. */
export const localName = (n: string | { vi: string; en?: string }, lang: string): string =>
  typeof n === "string" ? n : lang.startsWith("en") && n.en ? n.en : n.vi;
