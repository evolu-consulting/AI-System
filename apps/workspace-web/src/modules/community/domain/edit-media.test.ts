// CR-197 · danh sách tệp khi sửa bài: so với bản chụp lúc mở form; ghép kết quả tải lên vào danh sách mới nhất.
import { describe, expect, test } from "bun:test";
import type { MediaItem } from "@ai/contracts/community";
import { mediaChanged, mergeUpload } from "./edit-media";

const m = (id: string, o: Partial<MediaItem> = {}): MediaItem =>
  ({ id, kind: "image", label: id, fileId: `f-${id}`, ...o }) as MediaItem;

describe("mediaChanged", () => {
  test("giống hệt ⇒ không đổi", () => {
    expect(mediaChanged([m("a"), m("b")], [m("a"), m("b")])).toBe(false);
  });
  test("thêm rồi gỡ (về như cũ) ⇒ không đổi", () => {
    const snap = [m("a")];
    expect(
      mediaChanged(
        snap,
        [...snap, m("n")].filter((x) => x.id !== "n"),
      ),
    ).toBe(false);
  });
  test("gỡ, thêm, đổi thứ tự, đổi tệp ⇒ đổi", () => {
    expect(mediaChanged([m("a"), m("b")], [m("a")])).toBe(true);
    expect(mediaChanged([m("a")], [m("a"), m("b")])).toBe(true);
    expect(mediaChanged([m("a"), m("b")], [m("b"), m("a")])).toBe(true);
    expect(mediaChanged([m("a")], [m("a", { fileId: "khac" })])).toBe(true);
    expect(
      mediaChanged(
        [m("a", { fileId: undefined, url: "u1" })],
        [m("a", { fileId: undefined, url: "u2" })],
      ),
    ).toBe(true);
  });
});

describe("mergeUpload", () => {
  test("tệp vừa gỡ trong lúc tải lên không quay lại", () => {
    const before = [m("a"), m("b")];
    const after = [m("a"), m("b"), m("n")]; // kết quả tải lên tính trên danh sách cũ
    const latest = [m("a")]; // người dùng đã gỡ b
    expect(mergeUpload(latest, before, after).map((x) => x.id)).toEqual(["a", "n"]);
  });
  test("tải lên hỏng hết ⇒ giữ nguyên danh sách mới nhất", () => {
    const latest = [m("a")];
    expect(mergeUpload(latest, [m("a")], [m("a")])).toEqual(latest);
  });
  test("không thêm trùng", () => {
    expect(mergeUpload([m("a"), m("n")], [m("a")], [m("a"), m("n")]).map((x) => x.id)).toEqual([
      "a",
      "n",
    ]);
  });
});
