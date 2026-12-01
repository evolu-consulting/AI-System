// CR-197 · logic thuần của ô chọn người (PersonSelect): các dòng chọn được, dòng đang chọn, phím, trạng thái.

export type PersonSelectOption = {
  id: string;
  name: string;
  /** Chức danh (dòng nhỏ dưới tên). */
  subtitle?: string | undefined;
  avatar?: string | null | undefined;
};

/** Dòng chọn được: «bỏ chọn» (id rỗng) rồi tới từng người. */
export type PersonEntry = { kind: "clear" } | { kind: "person"; option: PersonSelectOption };

export const entryKey = (e: PersonEntry): string => (e.kind === "clear" ? "" : e.option.id);

export function buildEntries(options: PersonSelectOption[], clearable: boolean): PersonEntry[] {
  const people = options.map((option): PersonEntry => ({ kind: "person", option }));
  return clearable ? [{ kind: "clear" }, ...people] : people;
}

export type ListState = "loading" | "error" | "empty" | "ready";

/** Trạng thái danh sách: đang tải lần đầu / lỗi / không có ai / có dòng. */
export function listState(p: { loading: boolean; error: boolean; count: number }): ListState {
  if (p.error && p.count === 0) return "error";
  if (p.loading && p.count === 0) return "loading";
  return p.count === 0 ? "empty" : "ready";
}

/** Vị trí dòng đang chọn bằng phím. `activeKey` theo mã người (không theo số thứ tự) nên kết quả mới về không đổi người đang chọn. */
export function resolveActive(entries: PersonEntry[], activeKey: string | null): number {
  if (entries.length === 0) return -1;
  const i = activeKey === null ? -1 : entries.findIndex((e) => entryKey(e) === activeKey);
  return i >= 0 ? i : firstPerson(entries);
}

/** Dòng đầu nên sáng: người đầu tiên (không phải «bỏ chọn»), không có ai thì dòng đầu. */
function firstPerson(entries: PersonEntry[]): number {
  const i = entries.findIndex((e) => e.kind === "person");
  return i >= 0 ? i : 0;
}

/** Dòng sáng lúc mở danh sách: người đang chọn nếu có trong danh sách. */
export function initialActiveKey(entries: PersonEntry[], value: string): string | null {
  return value && entries.some((e) => entryKey(e) === value) ? value : null;
}

export type KeyAction =
  | { type: "move"; key: string }
  | { type: "select"; entry: PersonEntry }
  | { type: "none" };

/**
 * Phím trong ô tìm. `stale` = chữ gõ chưa được áp dụng cho danh sách (đang chờ kết quả): Enter không chọn,
 * để khỏi chọn nhầm người của kết quả cũ.
 */
export function keyAction(p: {
  key: string;
  entries: PersonEntry[];
  activeKey: string | null;
  stale: boolean;
}): KeyAction {
  const n = p.entries.length;
  if (n === 0) return { type: "none" };
  const i = resolveActive(p.entries, p.activeKey);
  const at = (j: number): KeyAction => ({
    type: "move",
    key: entryKey(p.entries[j] as PersonEntry),
  });
  if (p.key === "ArrowDown") return at((i + 1) % n);
  if (p.key === "ArrowUp") return at((i - 1 + n) % n);
  if (p.key === "Home") return at(0);
  if (p.key === "End") return at(n - 1);
  if (p.key === "Enter") {
    const e = p.entries[i];
    return e && !p.stale ? { type: "select", entry: e } : { type: "none" };
  }
  return { type: "none" };
}
