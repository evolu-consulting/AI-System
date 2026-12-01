// CR-196 A11b · BR-QT-3: `requireSupportReason` — người Evolu phải có lý do (header X-Support-Reason).
import { describe, expect, it } from "bun:test";
import type { Context } from "hono";
import type { Actor, AppVars } from "./auth-middleware";
import { AppError } from "./errors";
import { readSupportReason, requireSupportReason } from "./support-reason";

const ctx = (role: Actor["role"], tenantKey: string, reason?: string) =>
  ({
    get: () => ({ userId: "u", tenantId: "t", tenantKey, role, sid: null }) satisfies Actor,
    req: { header: (n: string) => (n === "X-Support-Reason" ? reason : undefined) },
  }) as unknown as Context<AppVars>;
const run = (c: Context<AppVars>) => {
  try {
    return requireSupportReason(c);
  } catch (e) {
    return e instanceof AppError ? `${e.status} ${e.code}` : "?";
  }
};

describe("CR-196 A11b · requireSupportReason", () => {
  it("người Evolu thiếu lý do / rỗng / quá 500 ký tự ⇒ 422 REASON_REQUIRED", () => {
    expect(run(ctx("platform_admin", "platform"))).toBe("422 REASON_REQUIRED");
    expect(run(ctx("platform_admin", "platform", "   "))).toBe("422 REASON_REQUIRED");
    expect(run(ctx("platform_admin", "platform", "a".repeat(501)))).toBe("422 REASON_REQUIRED");
  });
  it("người Evolu có lý do ⇒ trả lý do đã trim (500 ký tự vẫn qua)", () => {
    expect(run(ctx("platform_admin", "platform", "  cứu hộ  "))).toBe("cứu hộ");
    expect(run(ctx("platform_admin", "platform", "a".repeat(500)))).toBe("a".repeat(500));
  });
  it("lý do mã hoá URL (header ASCII) được giải mã", () => {
    expect(run(ctx("platform_admin", "platform", encodeURIComponent("cứu hộ")))).toBe("cứu hộ");
  });
  it("CR-196 A12 · lý do có % hỏng (decode lỗi) ⇒ coi như thiếu ⇒ 422, không lưu nguyên văn", () => {
    expect(run(ctx("platform_admin", "platform", "100%"))).toBe("422 REASON_REQUIRED");
    expect(run(ctx("platform_admin", "platform", "%E0%A4%A"))).toBe("422 REASON_REQUIRED");
  });
  it("người công ty ⇒ không cần lý do (undefined)", () => {
    expect(run(ctx("tenant_admin", "cty"))).toBeUndefined();
  });
});

describe("CR-199 B4 · readSupportReason (đọc + chuẩn hoá, không phân biệt người gọi)", () => {
  it("trả lý do đã trim, thiếu hoặc rỗng hoặc quá dài hoặc % hỏng ⇒ null", () => {
    const h = (v?: string) => readSupportReason(ctx("platform_admin", "platform", v));
    expect(h("%20Kh%C3%A1ch%20")).toBe("Khách");
    expect(h()).toBeNull();
    expect(h("%20%20")).toBeNull();
    expect(h("a".repeat(501))).toBeNull();
    expect(h("%E0%A4%A")).toBeNull();
  });
});
