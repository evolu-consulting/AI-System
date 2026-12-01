// CR-118 · CSS Community không rò sang module khác: mọi quy tắc nằm dưới data-mod community, biến riêng --cm-*.
// CR-199: hộp thoại nằm trong portal mang `data-mod` NGAY TRÊN phần tử gốc (`.composedlg[data-mod="community"] …`) vẫn là có phạm vi.
import { describe, expect, it } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import postcss from "postcss";

const dir = import.meta.dir;
const files = readdirSync(dir).filter((f) => f.endsWith(".css") && f !== "community.css");

/** Có phạm vi = phần tử GỐC của selector (trước dấu cách/`>`/`+`/`~` đầu tiên) mang `[data-mod="community"]`; lớp/id cùng phần tử được phép. */
const SCOPED = /^(?:[.#][\w-]+)*\[data-mod="community"\](?![\w-])(?:[.#:[][^\s>+~]*)?(?:[\s>+~]|$)/;
const isScoped = (selector: string): boolean => SCOPED.test(selector.trim());

/** Mọi selector thiếu phạm vi và biến ngoài `--cm-*`/`--lg-*` trong một đoạn CSS (mỗi vế của danh sách dấu phẩy xét riêng). */
function findUnscoped(css: string, name: string): string[] {
  const bad: string[] = [];
  const root = postcss.parse(css);
  root.walkRules((r) => {
    if (r.parent?.type === "atrule" && /keyframes$/.test((r.parent as postcss.AtRule).name)) return;
    for (const s of r.selectors) if (!isScoped(s)) bad.push(`${name}: ${s}`);
  });
  root.walkDecls((d) => {
    if (d.prop.startsWith("--") && !/^--(cm|lg)-/.test(d.prop)) bad.push(`${name}: ${d.prop}`);
  });
  return bad;
}

describe("CSS Community scoped", () => {
  it("mọi selector có tiền tố data-mod community và biến chỉ --cm hoặc --lg", () => {
    const bad = files.flatMap((f) => findUnscoped(readFileSync(join(dir, f), "utf8"), f));
    expect(files.length).toBeGreaterThan(3);
    expect(bad).toEqual([]);
  });

  it("đối chứng: có phạm vi ở tiền tố hoặc ngay trên phần tử gốc ⇒ hợp lệ", () => {
    const ok = [
      '[data-mod="community"] .a { color: red }',
      '[data-mod="community"][data-accent="blue"] { --cm-x: 1 }',
      '.composedlg[data-mod="community"] .feedcomposer { margin: 0 }',
      '.composedlg[data-mod="community"] .audbox > :nth-child(n + 3) { margin: 0 }',
      '[data-mod="community"] .a, .composedlg[data-mod="community"] .b { color: red }',
      "@keyframes spin { from { opacity: 0 } to { opacity: 1 } }",
    ].join("\n");
    expect(findUnscoped(ok, "ok.css")).toEqual([]);
  });

  it("đối chứng: thiếu phạm vi ⇒ bị chặn, kể cả khi chỉ một vế của danh sách thiếu", () => {
    expect(findUnscoped(".companyrows { display: flex }", "x.css")).toEqual([
      "x.css: .companyrows",
    ]);
    expect(findUnscoped('[data-mod="community"] .a, .b { color: red }', "x.css")).toEqual([
      "x.css: .b",
    ]);
    // `data-mod` không ở phần tử gốc, hoặc của module khác, hoặc chỉ là tiền tố tên ⇒ không tính
    expect(findUnscoped('.a .b[data-mod="community"] { color: red }', "x.css")).toHaveLength(1);
    expect(findUnscoped('.a[data-mod="other"] { color: red }', "x.css")).toHaveLength(1);
    expect(findUnscoped('[data-mod="community-x"] .a { color: red }', "x.css")).toHaveLength(1);
    expect(findUnscoped(".a { --other: 1 }", "x.css")).toHaveLength(2);
  });
});
