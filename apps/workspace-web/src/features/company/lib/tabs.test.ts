import { describe, expect, test } from "bun:test";
import { parseCompanyTab } from "./tabs";

describe("parseCompanyTab", () => {
  test("tab hợp lệ giữ nguyên, giá trị lạ hoặc vắng ⇒ chart", () => {
    expect(parseCompanyTab("members")).toBe("members");
    expect(parseCompanyTab("titles")).toBe("titles");
    expect(parseCompanyTab("x")).toBe("chart");
    expect(parseCompanyTab(undefined)).toBe("chart");
  });
});
