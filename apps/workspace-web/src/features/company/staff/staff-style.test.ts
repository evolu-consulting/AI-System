// CR-199 QC · chữ «Gợi ý» không được phụ thuộc màu công ty (`text-act` = `--primary`). Bố cục bảng do e2e staff-table đo.
import { describe, expect, test } from "bun:test";
import { contrastRatio } from "@ai/contracts/pack-contracts";
import { ACCENTS } from "~/features/settings/lib/brand";

const read = (f: string) => Bun.file(new URL(f, import.meta.url)).text();

describe("nút «Gợi ý» không phụ thuộc màu công ty", () => {
  test("màu cam của công ty: chữ `text-act` (= --primary) chỉ 3,56:1 trên nền trắng, không đạt 4,5:1", () => {
    expect(contrastRatio(ACCENTS.orange.l[0] as string, "#ffffff")).toBeLessThan(4.5);
  });
  test("nút dùng chữ trung tính, không dùng text-act, giữ gạch chân và vòng focus", async () => {
    const src = await read("./HeadHints.tsx");
    expect(src).not.toMatch(/text-act\b/);
    expect(src).toMatch(/text-foreground[^"]*underline/);
    expect(src).toMatch(/focus-visible:ring-2/);
  });
});
