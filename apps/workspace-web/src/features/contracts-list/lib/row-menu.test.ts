import { describe, expect, test } from "bun:test";
import { rowMenuEntries } from "./row-menu";

describe("rowMenuEntries — menu «⋯» của dòng hợp đồng", () => {
  test("không quyền xoá, không kiểm tra tệp ⇒ chỉ có Xem", () => {
    expect(rowMenuEntries({ can_delete: false, versions_count: 1 }, false)).toEqual([
      { kind: "view" },
    ]);
  });
  test("đủ quyền ⇒ Xem, Kiểm tra tệp, đường ngăn, Xoá (cuối)", () => {
    expect(rowMenuEntries({ can_delete: true, versions_count: 1 }, true)).toEqual([
      { kind: "view" },
      { kind: "verify" },
      { kind: "separator" },
      { kind: "delete", blocked: false },
    ]);
  });
  test("nhiều phiên bản ⇒ Xoá vẫn có nhưng bị khoá kèm lý do", () => {
    const e = rowMenuEntries({ can_delete: true, versions_count: 3 }, false);
    expect(e.at(-1)).toEqual({ kind: "delete", blocked: true });
  });
  test("Xoá luôn ở cuối, ngay sau đường ngăn", () => {
    const e = rowMenuEntries({ can_delete: true }, true);
    expect(e.map((x) => x.kind)).toEqual(["view", "verify", "separator", "delete"]);
  });
});
