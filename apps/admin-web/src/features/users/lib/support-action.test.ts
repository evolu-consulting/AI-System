import { describe, expect, test } from "bun:test";
import { MutationObserver, QueryClient } from "@tanstack/react-query";
import {
  buildActionRequest,
  checkReason,
  describeMenuError,
  describeNonApiFailure,
  describeSupportError,
  isEvoluTarget,
  takeTemp,
} from "./support-action";

const evolu = { role: "platform_admin", tenantId: "t-evolu" };
const staff = { kind: "internal" as const, tenant_id: "t-khach" };

describe("CR-199 B · đối tượng hỗ trợ", () => {
  test("nội bộ khác công ty + người đăng nhập platform_admin ⇒ đối tượng", () => {
    expect(isEvoluTarget(evolu, staff)).toBe(true);
    expect(isEvoluTarget(evolu, { tenant_id: "t-khach" })).toBe(true);
  });
  test("đối tác, nhân viên Evolu, người đăng nhập không phải Evolu ⇒ không", () => {
    expect(isEvoluTarget(evolu, { kind: "external", tenant_id: "t-khach" })).toBe(false);
    expect(isEvoluTarget(evolu, { kind: "internal", tenant_id: "t-evolu" })).toBe(false);
    expect(isEvoluTarget({ role: "tenant_admin", tenantId: "t-khach" }, staff)).toBe(false);
    expect(isEvoluTarget({ role: "member", tenantId: "t-evolu" }, staff)).toBe(false);
    expect(isEvoluTarget(null, staff)).toBe(false);
  });
});

describe("CR-199 B · lý do và yêu cầu", () => {
  test("rỗng, toàn khoảng trắng, quá 500 ký tự ⇒ không gửi", () => {
    expect(checkReason("")).toEqual({ ok: false, error: "required" });
    expect(checkReason("  \n ")).toEqual({ ok: false, error: "required" });
    expect(checkReason("a".repeat(501))).toEqual({ ok: false, error: "tooLong" });
    expect(checkReason(`  ${"a".repeat(500)}  `)).toEqual({ ok: true, value: "a".repeat(500) });
  });
  test("URL và header: đường công ty, tenant_id, lý do có dấu được mã hoá sau khi trim", () => {
    const r = buildActionRequest({
      id: "u1",
      action: "reopen",
      support: { tenantId: "t-khach", reason: "  Khách gọi: cần mở lại  " },
    });
    expect(r.path).toBe("/admin/company/staff/u1/reopen");
    expect(r.query).toEqual({ tenant_id: "t-khach" });
    expect(r.headers?.["X-Support-Reason"]).toBe(encodeURIComponent("Khách gọi: cần mở lại"));
    const reset = buildActionRequest({
      id: "u1",
      action: "reset-password",
      support: { tenantId: "t", reason: "x" },
    });
    expect(reset.path).toBe("/admin/company/staff/u1/reset-password");
  });
  test("không có support ⇒ API cũ, không header", () => {
    expect(buildActionRequest({ id: "u1", action: "unlock" })).toEqual({
      path: "/admin/users/u1/unlock",
    });
  });
});

describe("CR-199 B · ánh xạ lỗi", () => {
  test("mã nghiệp vụ thành khoá chữ, không lộ mã", () => {
    expect(describeSupportError({ code: "REASON_REQUIRED", status: 422 })).toEqual({
      key: "users.support.err.reasonRequired",
      field: true,
    });
    expect(describeSupportError({ code: "USE_REOPEN", status: 409 })?.reload).toBe(true);
    expect(describeSupportError({ code: "ACCOUNT_ACTION_DENIED", status: 403 })?.key).toBe(
      "users.support.err.denied.other",
    );
    const d = (reason: string) =>
      describeSupportError({ code: "ACCOUNT_ACTION_DENIED", status: 403, details: { reason } });
    expect(d("was_admin")?.key).toBe("users.support.err.denied.was_admin");
    expect(d("protected")?.key).toBe("users.support.err.denied.protected");
    expect(d("lạ")?.key).toBe("users.support.err.denied.other");
    expect(describeSupportError({ status: 404 })?.key).toBe("users.support.err.notFound");
    expect(describeSupportError({ code: "HTTP_ERROR", status: 409 })?.key).toBe(
      "users.support.err.conflict",
    );
    expect(describeSupportError({ code: "HTTP_ERROR", status: 400 })).toBeNull();
  });
  test("hàng cũ: VALIDATION_ERROR staff_not_left / staff_left, USE_REOPEN, mạng đứt ⇒ nêu việc kế tiếp, tải lại danh sách, không cho gửi lại", () => {
    const v = (reason: string) =>
      describeSupportError({ code: "VALIDATION_ERROR", status: 422, details: { reason } });
    expect(v("staff_not_left")).toEqual({
      key: "users.support.err.notLeft",
      reload: true,
      stale: true,
    });
    expect(v("staff_left")).toEqual({
      key: "users.support.err.useReopen",
      reload: true,
      stale: true,
    });
    expect(describeSupportError({ code: "USE_REOPEN", status: 409 })).toMatchObject({
      reload: true,
      stale: true,
    });
    expect(describeSupportError({ code: "NETWORK_ERROR", status: 0 })).toEqual({
      key: "users.support.err.unknown",
      reload: true,
      stale: true,
    });
    expect(describeSupportError({ code: "VALIDATION_ERROR", status: 422 })).toBeNull();
    expect(
      describeSupportError({ code: "VALIDATION_ERROR", details: { reason: "lạ" } }),
    ).toBeNull();
  });
});

describe("CR-199 B · mật khẩu tạm không nằm trong cache mutation (#322)", () => {
  const FAKE = "Tmp-Pa55word-GIA";
  const run = async (fn: (res: unknown) => unknown) => {
    const qc = new QueryClient();
    const obs = new MutationObserver(qc, { mutationFn: async () => fn({ temp_password: FAKE }) });
    await obs.mutate();
    const dump = JSON.stringify(
      qc
        .getMutationCache()
        .getAll()
        .map((m) => m.state),
    );
    return { dump, observer: JSON.stringify(obs.getCurrentResult().data ?? null) };
  };
  test("takeTemp: mật khẩu đến onTemp, cache và data không có", async () => {
    let got = "";
    const r = await run((res) => takeTemp(res, (p) => (got = p)));
    expect(got).toBe(FAKE);
    expect(r.dump).not.toContain(FAKE);
    expect(r.observer).not.toContain(FAKE);
  });
  test("đối chứng: cách cũ (trả nguyên response) thì cache có mật khẩu", async () => {
    const r = await run((res) => res);
    expect(r.dump).toContain(FAKE);
  });
});

describe("describeMenuError · menu thường chỉ đổi câu cho USE_REOPEN", () => {
  test("USE_REOPEN ⇒ câu dùng «Mở lại tài khoản» và tải lại danh sách", () => {
    expect(describeMenuError({ code: "USE_REOPEN", status: 409 })).toEqual(
      describeSupportError({ code: "USE_REOPEN", status: 409 }),
    );
    expect(describeMenuError({ code: "USE_REOPEN", status: 409 })?.reload).toBe(true);
  });
  test("mã khác (quản trị cuối cùng, 404, mạng đứt…) ⇒ null để giữ câu cụ thể", () => {
    for (const e of [
      { code: "LAST_ADMIN", status: 409 },
      { code: "USER_DEACTIVATED", status: 409 },
      { code: "VERSION_CONFLICT", status: 409 },
      { code: "NOT_FOUND", status: 404 },
      { code: "NETWORK_ERROR", status: 0 },
    ])
      expect(describeMenuError(e)).toBeNull();
  });
});

describe("CR-199 B · mất kết nối và lỗi 5xx: chưa rõ kết quả hay chưa làm", () => {
  const k = (e: Parameters<typeof describeSupportError>[0], kind?: "reopen" | "reset") =>
    describeSupportError(e, kind);
  test("mạng đứt, 502, 504, 503 từ proxy không có mã API ⇒ chưa rõ kết quả, tải lại, không gửi lại", () => {
    for (const e of [
      { code: "NETWORK_ERROR", status: 0 },
      { code: "HTTP_ERROR", status: 502 },
      { code: "HTTP_ERROR", status: 504 },
      { code: "HTTP_ERROR", status: 503 },
    ]) {
      expect(k(e)).toEqual({ key: "users.support.err.unknown", reload: true, stale: true });
    }
  });
  test("mở lại giữ ý kiểm lại trạng thái; cấp lại mật khẩu nói rõ không biết đã đổi chưa", () => {
    expect(k({ code: "NETWORK_ERROR", status: 0 }, "reset")?.key).toBe(
      "users.support.err.unknownReset",
    );
    expect(k({ code: "NETWORK_ERROR", status: 0 }, "reopen")?.key).toBe(
      "users.support.err.unknown",
    );
  });
  test("503 có mã của API (Redis lỗi, trả trước khi ghi) ⇒ chưa làm, GIỮ hộp cho gửi lại (không stale, không tải lại)", () => {
    const v = k({ code: "AUTH_UNAVAILABLE", status: 503 }, "reset");
    expect(v).toEqual({ key: "users.support.err.notDone" });
  });
  test("4xx khác không bị coi là chưa rõ kết quả", () => {
    expect(k({ code: "HTTP_ERROR", status: 400 })).toBeNull();
  });
});

describe("CR-199 B · lỗi không phải ApiError (200 bị đứt, JSON hỏng)", () => {
  test("TypeError và SyntaxError ⇒ chưa rõ kết quả theo đúng kiểu thao tác, tải lại, không gửi lại", () => {
    for (const err of [
      new TypeError("Failed to fetch"),
      new SyntaxError("Unexpected end of JSON"),
    ]) {
      expect(err).toBeInstanceOf(Error);
      expect(describeNonApiFailure("reopen")).toEqual({
        key: "users.support.err.unknown",
        reload: true,
        stale: true,
      });
      expect(describeNonApiFailure("reset")).toEqual({
        key: "users.support.err.unknownReset",
        reload: true,
        stale: true,
      });
    }
  });
});
