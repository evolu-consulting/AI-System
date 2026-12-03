// CR-196 · lát (11) · logic thuần của giao diện «Việc» (không React, không gọi API): nhãn hạn, hạn mặc định, kiểm tệp, kiểm hộp «Giao việc», chọn nhiều để Nhắc.
import {
  WORK_DESCRIPTION_MAX,
  WORK_DUE_DEFAULT_DAYS,
  WORK_FILE_MAX_BYTES,
  WORK_FILES_MAX,
  WORK_TITLE_MAX,
  type Work,
} from "@ai/contracts/pack-contracts";

const DAY_MS = 86_400_000;
const utc = (iso: string): number => Date.parse(`${iso}T00:00:00Z`);

/** Số ngày trễ so với `today` (cùng giờ Việt Nam máy chủ trả về): > 0 trễ, 0 hôm nay, < 0 còn. */
export const daysLate = (due: string, today: string): number =>
  Math.round((utc(today) - utc(due)) / DAY_MS);

export type DueView =
  | { kind: "done" }
  | { kind: "late"; n: number }
  | { kind: "today" }
  | { kind: "left"; n: number };

/** Việc Xong: chỉ ngày. Còn lại: trễ N ngày / hôm nay / còn N ngày (khớp `overdue` do máy chủ tính). */
export function dueView(w: Pick<Work, "status" | "due_date">, today: string): DueView {
  if (w.status === "done" || w.status === "cancelled") return { kind: "done" };
  const d = daysLate(w.due_date, today);
  return d > 0 ? { kind: "late", n: d } : d === 0 ? { kind: "today" } : { kind: "left", n: -d };
}

/** Hạn mặc định của hộp «Giao việc»: hôm nay (giờ VN) + 3 ngày. */
export const defaultDue = (today: string): string =>
  new Date(utc(today) + WORK_DUE_DEFAULT_DAYS * DAY_MS).toISOString().slice(0, 10);

/** Chỉ việc chưa Xong / chưa huỷ mới chọn được để Nhắc. */
export const selectable = (w: Pick<Work, "status">): boolean =>
  w.status === "todo" || w.status === "doing";

/** Giữ lại phần chọn còn nằm trong danh sách đang hiện (đổi bộ lọc/tab ⇒ bỏ chọn việc không còn thấy). */
export const pruneSelection = (sel: ReadonlySet<string>, rows: readonly Work[]): Set<string> => {
  const ok = new Set(rows.filter(selectable).map((r) => r.id));
  return new Set([...sel].filter((id) => ok.has(id)));
};

export type FileProblem = { key: "fileBig" | "fileCount"; name: string } | null;
/** Kiểm tệp mới chọn: tối đa 5 tệp (tính cả tệp đã chọn), mỗi tệp ≤ 20 MB. */
export function fileProblem(
  have: number,
  add: readonly { name: string; size: number }[],
): FileProblem {
  const big = add.find((f) => f.size > WORK_FILE_MAX_BYTES);
  if (big) return { key: "fileBig", name: big.name };
  return have + add.length > WORK_FILES_MAX ? { key: "fileCount", name: "" } : null;
}

export type AssignForm = {
  title: string;
  assignee: string;
  due: string;
  description: string;
};
export type AssignErrors = Partial<Record<keyof AssignForm, string>>;
/** Kiểm hộp «Giao việc» trước khi gửi (khớp `CreateWorkRequestSchema` + hạn ≥ hôm nay). Trả KHOÁ lỗi i18n (`err.*`). */
export function assignErrors(f: AssignForm, today: string): AssignErrors {
  const e: AssignErrors = {};
  const t = f.title.trim();
  if (!t) e.title = "name";
  else if (t.length > WORK_TITLE_MAX) e.title = "nameLong";
  if (!f.assignee) e.assignee = "assignee";
  if (!f.due) e.due = "due";
  else if (f.due < today) e.due = "duePast";
  if (f.description.length > WORK_DESCRIPTION_MAX) e.description = "descLong";
  return e;
}

/** Mã lỗi API → khoá `err.*`. */
export const assignApiError = (code: string | undefined): string =>
  code === "WORK_ASSIGNEE_INVALID"
    ? "assigneeInvalid"
    : code === "WORK_FILES_INVALID"
      ? "filesInvalid"
      : code === "WORK_DUE_IN_PAST"
        ? "duePast"
        : "generic";

/** Chọn nhiều để Nhắc: bật/tắt một việc. */
export const toggle = (sel: ReadonlySet<string>, id: string): Set<string> => {
  const n = new Set(sel);
  if (!n.delete(id)) n.add(id);
  return n;
};
