import { describe, expect, it } from "bun:test";
import { normalizeSupportReason, supportReasonOf } from "./support-reason";

describe("support-reason (Hub)", () => {
  it("người công ty: không cần lý do", () => {
    expect(supportReasonOf("tenant_admin", undefined)).toEqual({ reason: undefined });
  });
  it("platform: thiếu / rỗng / %-hỏng / quá 500 ⇒ REASON_REQUIRED; hợp lệ ⇒ đã giải mã + trim", () => {
    for (const h of [undefined, "", "%20%20", "%E0%A4%A", encodeURIComponent("x".repeat(501))])
      expect(supportReasonOf("platform_admin", h)).toEqual({ error: "REASON_REQUIRED" });
    expect(supportReasonOf("platform_admin", encodeURIComponent(" Khách nhờ "))).toEqual({
      reason: "Khách nhờ",
    });
    expect(normalizeSupportReason("x".repeat(500))).toHaveLength(500);
  });
});
