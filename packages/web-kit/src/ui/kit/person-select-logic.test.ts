// CR-197 · logic ô chọn người: phím, dòng đang chọn, trạng thái.
import { describe, expect, test } from "bun:test";
import {
  buildEntries,
  keyAction,
  listState,
  type PersonEntry,
  type PersonSelectOption,
  resolveActive,
} from "./person-select-logic";

const people: PersonSelectOption[] = [
  { id: "a", name: "An" },
  { id: "b", name: "Bình" },
  { id: "c", name: "Chi" },
];
const withClear = buildEntries(people, true);
const plain = buildEntries(people, false);

describe("PersonSelect · dòng và dòng đang chọn", () => {
  const ctx = { value: "", query: "" };
  test("có «bỏ chọn» thì nó đứng đầu, id rỗng", () => {
    expect(withClear.length).toBe(4);
    expect(withClear[0]?.kind).toBe("clear");
    expect(plain.length).toBe(3);
  });
  test("chưa chọn ai, chưa di chuyển: sáng người đầu tiên, không phải «bỏ chọn»", () => {
    expect(resolveActive(withClear, null, ctx)).toBe(1);
    expect(resolveActive(plain, null, ctx)).toBe(0);
    expect(resolveActive([], null, ctx)).toBe(-1);
  });
  test("lỗi 1: danh sách không có người nào thì không có dòng sáng, dù còn dòng «bỏ chọn»", () => {
    const onlyClear = buildEntries([], true);
    expect(resolveActive(onlyClear, null, { value: "b", query: "" })).toBe(-1);
    expect(resolveActive(onlyClear, null, ctx)).toBe(-1);
    expect(
      keyAction({ key: "Enter", entries: onlyClear, activeKey: null, stale: false, ...ctx }),
    ).toEqual({
      type: "none",
    });
  });
  test("lỗi 1: người dùng chủ động tới «bỏ chọn» thì sáng nó và Enter bỏ chọn", () => {
    const onlyClear = buildEntries([], true);
    const d = keyAction({
      key: "ArrowDown",
      entries: onlyClear,
      activeKey: null,
      stale: false,
      ...ctx,
    });
    expect(d).toEqual({ type: "move", key: "" });
    expect(resolveActive(onlyClear, "", ctx)).toBe(0);
    expect(
      keyAction({ key: "Enter", entries: onlyClear, activeKey: "", stale: false, ...ctx }),
    ).toEqual({ type: "select", entry: onlyClear[0] as PersonEntry });
  });
  test("lỗi 2: chưa di chuyển, ô tìm trống: sáng người đang chọn, kể cả khi dữ liệu về sau", () => {
    expect(resolveActive(buildEntries([], true), null, { value: "b", query: "" })).toBe(-1);
    expect(resolveActive(withClear, null, { value: "c", query: "" })).toBe(3);
    expect(resolveActive(plain, null, { value: "b", query: "" })).toBe(1);
  });
  test("lỗi 2: người đang chọn không nằm trong trang đã tải, ô tìm trống: chưa có dòng sáng, Enter không làm gì", () => {
    const c = { value: "zzz", query: "" };
    expect(resolveActive(plain, null, c)).toBe(-1);
    expect(
      keyAction({ key: "Enter", entries: plain, activeKey: null, stale: false, ...c }),
    ).toEqual({
      type: "none",
    });
  });
  test("đã gõ chữ tìm: sáng người đầu tiên dù đang có người được chọn", () => {
    expect(resolveActive(plain, null, { value: "c", query: "b" })).toBe(0);
  });
  test("dữ liệu về muộn không ghi đè dòng sáng do phím hoặc chuột", () => {
    expect(resolveActive(plain, "c", { value: "a", query: "" })).toBe(2);
  });
  test("dòng đã chọn bằng phím biến mất khỏi kết quả mới thì quay về mặc định", () => {
    expect(resolveActive(buildEntries([{ id: "x", name: "X" }], false), "b", ctx)).toBe(0);
  });
});

describe("PersonSelect · phím", () => {
  const act = (key: string, activeKey: string | null, stale = false, e = plain) =>
    keyAction({ key, entries: e, activeKey, stale, value: "", query: "" });
  test("lỗi 1: ↑/↓ từ «chưa có dòng sáng» tính đúng vị trí, kể cả khi chỉ có một dòng", () => {
    const none = { value: "zzz", query: "" };
    const mv = (key: string, e: PersonEntry[]) =>
      keyAction({ key, entries: e, activeKey: null, stale: false, ...none });
    expect(mv("ArrowDown", plain)).toEqual({ type: "move", key: "a" });
    expect(mv("ArrowUp", plain)).toEqual({ type: "move", key: "c" });
    const one = buildEntries([{ id: "a", name: "An" }], false);
    expect(mv("ArrowDown", one)).toEqual({ type: "move", key: "a" });
    expect(mv("ArrowUp", one)).toEqual({ type: "move", key: "a" });
  });
  test("↓ ↑ đi vòng tròn", () => {
    expect(act("ArrowDown", "a")).toEqual({ type: "move", key: "b" });
    expect(act("ArrowDown", "c")).toEqual({ type: "move", key: "a" });
    expect(act("ArrowUp", "a")).toEqual({ type: "move", key: "c" });
  });
  test("Home / End", () => {
    expect(act("Home", "c")).toEqual({ type: "move", key: "a" });
    expect(act("End", "a")).toEqual({ type: "move", key: "c" });
  });
  test("Enter chọn dòng đang sáng; dòng «bỏ chọn» trả id rỗng", () => {
    expect(act("Enter", "b")).toEqual({ type: "select", entry: plain[1] as PersonEntry });
    expect(act("Enter", "", false, withClear)).toEqual({
      type: "select",
      entry: withClear[0] as PersonEntry,
    });
  });
  test("Enter khi chữ gõ chưa áp dụng (stale) thì không chọn", () => {
    expect(act("Enter", "b", true)).toEqual({ type: "none" });
  });
  test("danh sách trống hoặc phím khác: không làm gì", () => {
    expect(
      keyAction({
        key: "ArrowDown",
        entries: [],
        activeKey: null,
        stale: false,
        value: "",
        query: "",
      }),
    ).toEqual({
      type: "none",
    });
    expect(act("a", "a")).toEqual({ type: "none" });
  });
});

describe("PersonSelect · trạng thái danh sách", () => {
  test("tải, lỗi, trống, có dòng", () => {
    expect(listState({ loading: true, error: false, count: 0 })).toBe("loading");
    expect(listState({ loading: false, error: true, count: 0 })).toBe("error");
    expect(listState({ loading: false, error: false, count: 0 })).toBe("empty");
    expect(listState({ loading: false, error: false, count: 2 })).toBe("ready");
  });
  test("đã có dòng thì lỗi tải thêm không che danh sách", () => {
    expect(listState({ loading: false, error: true, count: 2 })).toBe("ready");
  });
});
