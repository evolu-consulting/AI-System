// CR-197 · logic ô chọn người: phím, dòng đang chọn, trạng thái.
import { describe, expect, test } from "bun:test";
import {
  buildEntries,
  initialActiveKey,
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
  test("có «bỏ chọn» thì nó đứng đầu, id rỗng", () => {
    expect(withClear.length).toBe(4);
    expect(withClear[0]?.kind).toBe("clear");
    expect(plain.length).toBe(3);
  });
  test("chưa có dòng sáng thì sáng người đầu tiên, không phải «bỏ chọn»", () => {
    expect(resolveActive(withClear, null)).toBe(1);
    expect(resolveActive(plain, null)).toBe(0);
    expect(resolveActive([], null)).toBe(-1);
  });
  test("kết quả mới về: dòng sáng theo mã người, mã không còn thì về người đầu", () => {
    const moreRows = buildEntries([...people, { id: "d", name: "Dũng" }], false);
    expect(resolveActive(moreRows, "b")).toBe(1);
    expect(resolveActive(buildEntries([{ id: "x", name: "X" }], false), "b")).toBe(0);
  });
  test("lúc mở: sáng người đang chọn nếu có trong danh sách", () => {
    expect(initialActiveKey(plain, "c")).toBe("c");
    expect(initialActiveKey(plain, "zzz")).toBeNull();
    expect(initialActiveKey(plain, "")).toBeNull();
  });
});

describe("PersonSelect · phím", () => {
  const act = (key: string, activeKey: string | null, stale = false, e = plain) =>
    keyAction({ key, entries: e, activeKey, stale });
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
    expect(keyAction({ key: "ArrowDown", entries: [], activeKey: null, stale: false })).toEqual({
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
