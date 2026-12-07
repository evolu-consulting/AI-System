// CR-202 · stg-seed Stitch (thuần): chọn URL từ env. Phần DB: stg-seed-stitch.int.test.ts.
import { describe, expect, it } from "bun:test";
import { stitchSeedUrl } from "./stg-seed-stitch";

describe("stitchSeedUrl", () => {
  it("lấy S2_PUBLIC_STITCH_URL, bỏ / cuối; ưu tiên hơn APP_URL_STITCH", () => {
    expect(stitchSeedUrl({ S2_PUBLIC_STITCH_URL: "https://app-test.example.com/stitch/" })).toBe(
      "https://app-test.example.com/stitch",
    );
    expect(
      stitchSeedUrl({
        S2_PUBLIC_STITCH_URL: "https://a.example.com/stitch",
        APP_URL_STITCH: "https://b.example.com/stitch",
      }),
    ).toBe("https://a.example.com/stitch");
  });
  it("dùng APP_URL_STITCH khi chỉ có biến này (trong container tool)", () => {
    expect(stitchSeedUrl({ APP_URL_STITCH: "https://app-test.example.com/stitch" })).toBe(
      "https://app-test.example.com/stitch",
    );
  });
  it("vắng / rỗng / không phải https / sai path / hỏng ⇒ null (bỏ qua, không seed)", () => {
    for (const v of [
      undefined,
      "",
      "  ",
      "http://app-test.example.com/stitch",
      "https://app-test.example.com",
      "https://app-test.example.com/other",
      "https://app-test.example.com/stitch?x=1",
      "không phải url",
    ])
      expect(stitchSeedUrl({ S2_PUBLIC_STITCH_URL: v })).toBeNull();
  });
});
