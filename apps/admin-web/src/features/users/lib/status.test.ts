import { describe, expect, test } from "bun:test";
import { rowActions, userStatusView } from "./status";

const now = new Date("2026-10-01T10:00:00.000Z");
const base = { active: true, locked_by_tenant: false, locked_until: null };

describe("ADM-FR-04 · trạng thái user", () => {
  test("hoạt động / khoá / khoá theo tenant / tạm khoá", () => {
    expect(userStatusView(base, now)).toEqual({ kind: "active" });
    expect(userStatusView({ ...base, active: false }, now)).toEqual({
      kind: "locked",
      byTenant: false,
    });
    expect(userStatusView({ ...base, locked_by_tenant: true }, now)).toEqual({
      kind: "locked",
      byTenant: true,
    });
    const future = "2026-10-01T10:15:00.000Z";
    expect(userStatusView({ ...base, locked_until: future }, now)).toEqual({
      kind: "tempLocked",
      until: future,
    });
  });

  test("khoá tạm đã hết hạn → hoạt động", () => {
    expect(userStatusView({ ...base, locked_until: "2026-10-01T09:00:00.000Z" }, now)).toEqual({
      kind: "active",
    });
  });

  test("hàng (bạn) không có hành động nào ngoài Sửa", () => {
    expect(rowActions(base, true, now)).toEqual({
      resetPassword: false,
      lock: false,
      unlock: false,
      unlockEnabled: false,
      logoutAll: false,
      disable2fa: false,
    });
    expect(rowActions({ ...base, totp_enabled: true }, true, now).disable2fa).toBe(false);
  });

  test("user hoạt động: Khoá; khoá riêng: Mở khoá; khoá theo tenant: Mở khoá bị vô hiệu", () => {
    expect(rowActions(base, false, now)).toMatchObject({ lock: true, unlock: false });
    expect(rowActions({ ...base, active: false }, false, now)).toMatchObject({
      lock: false,
      unlock: true,
      unlockEnabled: true,
    });
    expect(rowActions({ ...base, locked_by_tenant: true }, false, now)).toMatchObject({
      unlock: true,
      unlockEnabled: false,
    });
  });
});

describe("ADM-FR-08 · menu Tắt 2FA", () => {
  test("Tắt 2FA chỉ khi user đã bật 2FA", () => {
    expect(rowActions(base, false, now).disable2fa).toBe(false);
    expect(rowActions({ ...base, totp_enabled: false }, false, now).disable2fa).toBe(false);
    expect(rowActions({ ...base, totp_enabled: true }, false, now).disable2fa).toBe(true);
  });
});

describe("CR-102a · tài khoản đối tác đã vô hiệu", () => {
  test("không còn hành động nào trong menu", () => {
    const dead = { ...base, active: false, deactivated_at: "2026-09-30T00:00:00.000Z" };
    const a = rowActions(dead, false, now);
    expect(Object.values(a).some(Boolean)).toBe(false);
  });
});

describe("CR-199 B · rowActions cho đối tượng hỗ trợ", () => {
  const off = { ...base, active: false };
  test("đã nghỉ: chỉ Mở lại tài khoản, không Mở khoá, không Cấp lại mật khẩu", () => {
    const a = rowActions(off, false, now, true);
    expect(a).toMatchObject({ resetPassword: false, unlock: false, lock: false, logoutAll: true });
    expect(a.reopen).toEqual({ enabled: true });
  });
  test("đã nghỉ và công ty đang khoá: Mở lại bị vô hiệu", () => {
    expect(rowActions({ ...off, locked_by_tenant: true }, false, now, true).reopen).toEqual({
      enabled: false,
    });
  });
  test("chỉ khoá theo công ty (còn active): giữ như cũ, không Mở lại", () => {
    const u = { ...base, locked_by_tenant: true };
    expect(rowActions(u, false, now, true)).toEqual(rowActions(u, false, now));
    expect(rowActions(u, false, now, true).reopen).toBeUndefined();
  });
  test("tạm khoá sai mật khẩu (active): vẫn Mở khoá và Cấp lại mật khẩu", () => {
    const u = { ...base, locked_until: "2026-10-01T10:15:00.000Z" };
    expect(rowActions(u, false, now, true)).toMatchObject({ unlock: true, resetPassword: true });
    expect(rowActions(u, false, now, true).reopen).toBeUndefined();
  });
  test("không phải đối tượng: giữ nguyên Mở khoá cho người active=false", () => {
    const a = rowActions(off, false, now, false);
    expect(a).toMatchObject({ unlock: true, unlockEnabled: true, resetPassword: true });
    expect(a.reopen).toBeUndefined();
  });
  test("chính mình và đối tác đã vô hiệu: không hành động nào, kể cả khi target", () => {
    expect(rowActions(off, true, now, true).reopen).toBeUndefined();
    const p = rowActions({ ...off, deactivated_at: "2026-09-01T00:00:00.000Z" }, false, now, true);
    expect(p.reopen).toBeUndefined();
    expect(p.unlock).toBe(false);
  });
});
