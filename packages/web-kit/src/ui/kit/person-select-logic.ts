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

export type ActiveCtx = { value: string; query: string };

/**
 * Vị trí dòng sáng, suy ra từ dữ liệu. `activeKey` (người dùng đã phím/rê chuột) theo mã người, không theo số thứ tự,
 * nên kết quả mới về không đổi dòng đó. Chưa di chuyển: ô tìm trống ⇒ người đang chọn (không có trong trang đã tải ⇒ -1);
 * đã gõ chữ hoặc chưa chọn ai ⇒ người đầu tiên. Không có người nào ⇒ -1 (dòng «bỏ chọn» không tự sáng).
 */
export function resolveActive(
  entries: PersonEntry[],
  activeKey: string | null,
  ctx: ActiveCtx,
): number {
  if (activeKey !== null) {
    const i = entries.findIndex((e) => entryKey(e) === activeKey);
    if (i >= 0) return i;
  }
  if (ctx.value && !ctx.query) return entries.findIndex((e) => entryKey(e) === ctx.value);
  return entries.findIndex((e) => e.kind === "person");
}

export type KeyAction =
  | { type: "move"; key: string }
  | { type: "select"; entry: PersonEntry }
  | { type: "none" };

/**
 * Phím trong ô tìm. `stale` = chữ gõ chưa được áp dụng cho danh sách (đang chờ kết quả): Enter không chọn,
 * để khỏi chọn nhầm người của kết quả cũ.
 */
export function keyAction(
  p: {
    key: string;
    entries: PersonEntry[];
    activeKey: string | null;
    stale: boolean;
  } & ActiveCtx,
): KeyAction {
  const n = p.entries.length;
  if (n === 0) return { type: "none" };
  const i = resolveActive(p.entries, p.activeKey, p);
  const at = (j: number): KeyAction => ({
    type: "move",
    key: entryKey(p.entries[j] as PersonEntry),
  });
  if (p.key === "ArrowDown") return at(i < 0 ? 0 : (i + 1) % n);
  if (p.key === "ArrowUp") return at(i < 0 ? n - 1 : (i - 1 + n) % n);
  if (p.key === "Home") return at(0);
  if (p.key === "End") return at(n - 1);
  if (p.key === "Enter") {
    const e = p.entries[i];
    return e && !p.stale ? { type: "select", entry: e } : { type: "none" };
  }
  return { type: "none" };
}
