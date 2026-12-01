// ADM-FR-04, ADM-FR-05 · trạng thái hiển thị của một user trong bảng (hàm thuần).
import type { User } from "@ai/contracts/users";

export type UserActionKind = "lock" | "unlock" | "reset" | "logoutAll" | "disable2fa" | "reopen";

export type UserStatusView =
  | { kind: "locked"; byTenant: boolean }
  | { kind: "tempLocked"; until: string }
  | { kind: "active" };

type StatusFields = Pick<User, "active" | "locked_by_tenant" | "locked_until"> &
  Partial<Pick<User, "deactivated_at">>;

/** `Đã khoá` nếu `!active || locked_by_tenant`; `Tạm khoá đến …` nếu `locked_until` còn hiệu lực; còn lại hoạt động. */
export function userStatusView(u: StatusFields, now: Date): UserStatusView {
  if (!u.active || u.locked_by_tenant) return { kind: "locked", byTenant: u.locked_by_tenant };
  if (u.locked_until && new Date(u.locked_until).getTime() > now.getTime()) {
    return { kind: "tempLocked", until: u.locked_until };
  }
  return { kind: "active" };
}

export type RowActions = {
  resetPassword: boolean;
  lock: boolean;
  unlock: boolean;
  unlockEnabled: boolean;
  logoutAll: boolean;
  /** ADM-FR-08 · "Tắt 2FA" hộ user: chỉ khi user đã bật 2FA và không phải chính mình. */
  disable2fa: boolean;
  /** CR-199 B · chỉ có với đối tượng hỗ trợ đã nghỉ (`active=false`): «Mở lại tài khoản»; `enabled=false` khi công ty đang khoá người này. */
  reopen?: { enabled: boolean };
};

/** Menu `⋯` ngoài "Sửa": hàng "(bạn)" chỉ có Sửa (D12); Mở khoá bị vô hiệu khi user bị khoá theo tenant. */
export function rowActions(
  u: StatusFields & Partial<Pick<User, "totp_enabled">>,
  isSelf: boolean,
  now: Date,
  /** CR-199 B · `isEvoluTarget(...)`: nhân viên công ty khách do đội Evolu thao tác. */
  target = false,
): RowActions {
  // CR-102a: tài khoản đối tác đã vô hiệu không còn hành động nào (không mở khoá lại được).
  if (isSelf || u.deactivated_at) {
    return {
      resetPassword: false,
      lock: false,
      unlock: false,
      unlockEnabled: false,
      logoutAll: false,
      disable2fa: false,
    };
  }
  const view = userStatusView(u, now);
  if (target && !u.active) {
    return {
      resetPassword: false,
      lock: false,
      unlock: false,
      unlockEnabled: false,
      logoutAll: true,
      disable2fa: u.totp_enabled === true,
      reopen: { enabled: !u.locked_by_tenant },
    };
  }
  return {
    resetPassword: true,
    lock: view.kind === "active",
    unlock: view.kind !== "active",
    unlockEnabled: !u.locked_by_tenant,
    logoutAll: true,
    disable2fa: u.totp_enabled === true,
  };
}
