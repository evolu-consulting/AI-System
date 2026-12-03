// CR-196 · lát (12) · logic thuần của chi tiết «Việc»: diff khi Sửa (chỉ gửi trường đổi), kiểm form Sửa, câu «cũ → mới» của Lịch sử, mã lỗi → khoá chữ.
// KHÔNG tự tính quyền: nút nào hiện do `detail.actions` (máy chủ) quyết.
import {
  WORK_DESCRIPTION_MAX,
  WORK_TITLE_MAX,
  type WorkChange,
  type WorkDetail,
  type WorkEvent,
} from "@ai/contracts/pack-contracts";

export type EditForm = { title: string; assignee: string; due: string; description: string };
export type EditErrors = Partial<Record<keyof EditForm, string>>;
export type Tr = (key: string, opts?: Record<string, unknown>) => string;

export const editFormOf = (
  d: Pick<WorkDetail, "title" | "description" | "due_date" | "assignee">,
): EditForm => ({
  title: d.title,
  assignee: d.assignee.id,
  due: d.due_date,
  description: d.description,
});

const sameIds = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((x, i) => x === b[i]);

/** Chỉ trường đã đổi (BR-QV-1); `null` = không đổi gì ⇒ không gửi. `file_ids` = danh sách SAU khi sửa, chỉ gửi khi khác. */
export function editPatch(
  d: Pick<WorkDetail, "title" | "description" | "due_date" | "assignee" | "files" | "version">,
  f: EditForm,
  fileIds: readonly string[],
) {
  const p: Record<string, unknown> = { version: d.version };
  const title = f.title.trim();
  if (title !== d.title) p.title = title;
  if (f.description !== d.description) p.description = f.description;
  if (f.assignee !== d.assignee.id) p.assignee_id = f.assignee;
  if (f.due !== d.due_date) p.due_date = f.due;
  if (
    !sameIds(
      fileIds,
      d.files.map((x) => x.id),
    )
  )
    p.file_ids = [...fileIds];
  return Object.keys(p).length > 1 ? p : null;
}

/** Kiểm form Sửa. Hạn chỉ bị chặn «trước hôm nay» khi người dùng ĐỔI hạn (việc Xong/trễ vẫn sửa tên, mô tả được). */
export function editErrors(
  f: EditForm,
  was: Pick<WorkDetail, "due_date">,
  today: string,
): EditErrors {
  const e: EditErrors = {};
  const t = f.title.trim();
  if (!t) e.title = "name";
  else if (t.length > WORK_TITLE_MAX) e.title = "nameLong";
  if (!f.assignee) e.assignee = "assignee";
  if (!f.due) e.due = "due";
  else if (f.due !== was.due_date && f.due < today) e.due = "duePast";
  if (f.description.length > WORK_DESCRIPTION_MAX) e.description = "descLong";
  return e;
}

/** Mã lỗi API khi thao tác ở chi tiết → khoá `contracts.workItems.detail.err.*`. */
const API_ERR: Record<string, string> = {
  WORK_STALE: "stale",
  WORK_FORBIDDEN: "forbidden",
  WORK_NOT_FOUND: "notFound",
  WORK_CANCELLED: "cancelled",
  WORK_REMIND_REJECTED: "remindRejected",
  WORK_ASSIGNEE_INVALID: "assigneeInvalid",
  WORK_DUE_IN_PAST: "duePast",
  WORK_FILES_INVALID: "filesInvalid",
  WORK_NO_CHANGE: "noChange",
  WORK_TRANSITION_INVALID: "transition",
  WORK_CANCEL_INVALID: "transition",
};
export const detailApiError = (code: string | undefined): string =>
  (code && API_ERR[code]) || "generic";

export const fmtDate = (iso: string): string => iso.split("-").reverse().join("/");
const clip = (s: string, n = 80) => (s.length > n ? `${s.slice(0, n)}…` : s);

/** «dd/MM HH:mm» giờ Việt Nam. */
export function fmtAt(iso: string): string {
  const p = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(iso));
  const g = (k: string) => p.find((x) => x.type === k)?.value ?? "";
  return `${g("day")}/${g("month")} ${g("hour")}:${g("minute")}`;
}

/** Một thay đổi thành câu «Trường: cũ → mới». */
export function changeLine(
  c: WorkChange & { from_name?: string | null; to_name?: string | null },
  t: Tr,
): string {
  const label = t(`contracts.workItems.history.field.${c.field}`);
  if (c.field === "files")
    return c.to !== null
      ? t("contracts.workItems.history.fileAdd", { name: c.to })
      : t("contracts.workItems.history.fileDrop", { name: c.from ?? "" });
  const show = (v: string | null, name?: string | null) =>
    v === null
      ? "—"
      : c.field === "due_date"
        ? fmtDate(v)
        : c.field === "assignee"
          ? (name ?? v)
          : c.field === "status"
            ? t(`contracts.workItems.status.${v}`)
            : `«${clip(v)}»`;
  return t("contracts.workItems.history.change", {
    field: label,
    from: show(c.from, c.from_name),
    to: show(c.to, c.to_name),
  });
}

export type EventView = { id: string; at: string; head: string; lines: string[] };
/** Lịch sử cũ → mới, đúng thứ tự máy chủ trả (không xoá, không sắp lại). */
export function eventViews(events: readonly WorkEvent[], t: Tr): EventView[] {
  return events.map((e) => {
    const move = e.kind === "offboard" ? offboardMove(e.changes, t) : null;
    return {
      id: e.id,
      at: fmtAt(e.at),
      head:
        move ??
        t(`contracts.workItems.history.kind.${e.kind}`, {
          name: e.actor.left
            ? t("contracts.workItems.row.left", { name: e.actor.name })
            : e.actor.name,
        }),
      lines: move ? [] : e.changes.map((c) => changeLine(c, t)),
    };
  });
}

/** BR-NG-2: «Chuyển từ A sang B (nghỉ việc)» từ dòng đổi người làm; thiếu dòng đó ⇒ null (dùng câu chung). */
function offboardMove(changes: readonly WorkChange[], t: Tr): string | null {
  const c = changes.find((x) => x.field === "assignee") as
    | (WorkChange & { from_name?: string | null; to_name?: string | null })
    | undefined;
  if (!c) return null;
  return t("contracts.workItems.history.offboardMove", {
    from: c.from_name ?? c.from ?? "—",
    to: c.to_name ?? c.to ?? "—",
  });
}
