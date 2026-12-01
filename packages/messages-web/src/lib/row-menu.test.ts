import { describe, expect, test } from "bun:test";
import { isInsideTrigger } from "./row-menu";

const node = (): { nodeType: number } => ({ nodeType: 1 });
const trig = (inside: object[]) => ({ contains: (n: Node) => inside.includes(n as object) });

describe("isInsideTrigger (CR-198)", () => {
  test("target là chính nút ⋯ ⇒ trong", () => {
    const t = node();
    expect(isInsideTrigger(trig([t]), t)).toBe(true);
  });
  test("target là con của nút (biểu tượng) ⇒ trong", () => {
    const icon = node();
    expect(isInsideTrigger(trig([icon]), icon)).toBe(true);
  });
  test("target ngoài nút (kể cả «⋯» của dòng khác) ⇒ ngoài", () => {
    expect(isInsideTrigger(trig([node()]), node())).toBe(false);
  });
  test("target null, không phải Node, hoặc chưa có nút ⇒ ngoài", () => {
    const t = node();
    expect(isInsideTrigger(trig([t]), null)).toBe(false);
    expect(isInsideTrigger(trig([t]), {})).toBe(false);
    expect(isInsideTrigger(trig([t]), "x")).toBe(false);
    expect(isInsideTrigger(null, t)).toBe(false);
  });
});
