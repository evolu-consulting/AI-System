// CR-199 QC · hai lỗi giao diện chỉ lộ ở màu công ty khác và dữ liệu dồn: kiểm ở tầng rẻ (nguồn + phép tính tương phản).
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

describe("cột Cấp quản lý và Email co lại được", () => {
  test("tên quản lý bị cắt «…» có tooltip (TruncText) ở dòng có cảnh báo", async () => {
    expect(await read("./StaffCells.tsx")).toContain(
      '<TruncText text={name} className="block max-w-28" />',
    );
  });
  test("cột Email trên màn ≥ 1400px có trần 96px (dưới 1400px cột đã ẩn)", async () => {
    expect(await read("./StaffList.tsx")).toContain(
      '<TruncText text={r.email ?? dash} className="block max-w-24" />',
    );
  });
});
