// CR-196 #19 · phông treo (tải không bao giờ xong) KHÔNG được làm đứng nút «Lưu»: quá hạn ⇒ dùng phông dự phòng.
import { afterEach, beforeEach, expect, test } from "bun:test";
import { FONT_WAIT_MS, loadSignatureFont } from "./signature-fonts";

const g = globalThis as Record<string, unknown>;
const saved = { FontFace: g.FontFace, document: g.document };

beforeEach(() => {
  g.FontFace = class {
    load() {
      return new Promise(() => {}); // không bao giờ xong
    }
  };
  g.document = { fonts: { add: () => {} } };
});
afterEach(() => {
  g.FontFace = saved.FontFace;
  g.document = saved.document;
});

test("phông treo ⇒ loadSignatureFont vẫn xong sau hạn chờ", async () => {
  const t0 = Date.now();
  const r = await Promise.race([
    loadSignatureFont("allura").then(() => "done"),
    new Promise((ok) => setTimeout(() => ok("hang"), FONT_WAIT_MS + 1500)),
  ]);
  expect(r).toBe("done");
  expect(Date.now() - t0).toBeLessThan(FONT_WAIT_MS + 1000);
});
