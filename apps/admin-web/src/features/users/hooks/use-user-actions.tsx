// ADM-FR-04, ADM-FR-05, ADM-FR-08 · hành động trên user từ menu `⋯`: khoá / reset / đăng xuất mọi thiết bị / tắt 2FA (có xác nhận), mở khoá (ngay).
// CR-199 B · với nhân viên công ty khách do đội Evolu thao tác: «Mở lại tài khoản» và «Cấp lại mật khẩu» bắt «Lý do hỗ trợ».
import type { User } from "@ai/contracts/users";
import { notifyError, notifySuccess } from "@ai/web-kit/ui/toast";
import { type ReactNode, useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSession } from "@/lib/auth/use-session";
import { describeError } from "@/lib/errors";
import { ApiError } from "@/lib/http";
import { useTr } from "@/lib/use-translate";
import { useUserAction } from "../api";
import { ResetPasswordDialog, type ResetResult } from "../components/dialogs/ResetPasswordDialog";
import {
  type SubmitError,
  type SupportAsk,
  SupportReasonDialog,
} from "../components/dialogs/SupportReasonDialog";
import { type PendingAction, UserActionDialog } from "../components/dialogs/UserActionDialog";
import type { UserActionKind } from "../lib/status";
import { describeSupportError, isEvoluTarget, type SupportAction } from "../lib/support-action";

const API_ACTION = {
  lock: "lock",
  unlock: "unlock",
  reset: "reset-password",
  logoutAll: "logout-all",
  disable2fa: "totp/disable",
  reopen: "reopen",
} as const satisfies Record<UserActionKind, SupportAction>;

const TOAST = {
  lock: "users.toast.locked",
  unlock: "users.toast.unlocked",
  logoutAll: "users.toast.loggedOut",
  disable2fa: "users.reset2fa.toast",
} as const;

type TempShown = ResetResult & { title?: string };

/** Gọi API cho một hành động; thành công → toast (mật khẩu tạm đi qua `onReset`, không qua kết quả mutation), lỗi → toast bền (401 để modal phiên hết hạn lo). */
function useRunUserAction(onReset: (r: TempShown) => void) {
  const { t } = useTranslation();
  const tr = useTr();
  const { mutateAsync } = useUserAction();
  return useCallback(
    async (kind: UserActionKind, user: User) => {
      try {
        await mutateAsync({
          id: user.id,
          action: API_ACTION[kind],
          onTemp: (password) =>
            onReset({ tenantKey: user.tenant_key, username: user.username, password }),
        });
        if (kind !== "reset" && kind !== "reopen") {
          notifySuccess(t(TOAST[kind], { username: user.username }));
        }
      } catch (err) {
        if (err instanceof ApiError && err.code === "UNAUTHORIZED") return;
        const spec = describeError(err);
        notifyError(tr(spec.key, spec.params));
      }
    },
    [mutateAsync, onReset, t, tr],
  );
}

/** Gửi «Mở lại tài khoản» / «Cấp lại mật khẩu» kèm lý do; trả lỗi đã dịch cho hộp, `null` khi thành công. */
function useRunSupport(onTemp: (r: TempShown) => void) {
  const { t } = useTranslation();
  const tr = useTr();
  const { mutateAsync } = useUserAction();
  return useCallback(
    async (ask: SupportAsk, reason: string): Promise<SubmitError | null> => {
      const { user, kind } = ask;
      try {
        await mutateAsync({
          id: user.id,
          action: API_ACTION[kind],
          support: { tenantId: user.tenant_id, reason },
          onTemp: (password) =>
            onTemp({
              tenantKey: user.tenant_key,
              username: user.username,
              password,
              title:
                kind === "reopen"
                  ? t("users.support.reopened", { username: user.username })
                  : undefined,
            }),
        });
        return null;
      } catch (err) {
        if (err instanceof ApiError && err.code === "UNAUTHORIZED")
          return { text: "", field: false };
        const view = err instanceof ApiError ? describeSupportError(err) : null;
        if (view) return { text: tr(view.key), field: view.field === true };
        const spec = describeError(err);
        return { text: tr(spec.key, spec.params), field: false };
      }
    },
    [mutateAsync, onTemp, t, tr],
  );
}

export function useUserActions(): {
  onAction: (kind: UserActionKind, user: User, returnFocus?: HTMLElement | null) => void;
  isTarget: (user: User) => boolean;
  dialogs: ReactNode;
} {
  const role = useSession((s) => s.me?.role);
  const tenantId = useSession((s) => s.me?.tenant.id);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [open, setOpen] = useState(false);
  const [ask, setAsk] = useState<SupportAsk | null>(null);
  const [reset, setReset] = useState<TempShown | null>(null);
  const focusBack = useRef<{ el: HTMLElement | null; id: string } | null>(null);
  /** Trả focus về nút ⋯ của hàng (tìm lại theo hàng nếu nút cũ đã bị gỡ khi danh sách tải lại). */
  const restoreFocus = useCallback(() => {
    const back = focusBack.current;
    focusBack.current = null;
    if (!back) return;
    requestAnimationFrame(() => {
      const el = back.el?.isConnected
        ? back.el
        : document.querySelector<HTMLElement>(`[data-row-menu="${back.id}"]`);
      el?.focus();
    });
  }, []);
  const run = useRunUserAction(setReset);
  const runSupport = useRunSupport(setReset);

  const isTarget = useCallback(
    (user: User) => isEvoluTarget(role && tenantId ? { role, tenantId } : null, user),
    [role, tenantId],
  );

  const onAction = useCallback(
    (kind: UserActionKind, user: User, returnFocus?: HTMLElement | null) => {
      focusBack.current = { el: returnFocus ?? null, id: user.id };
      if (kind === "unlock") {
        void run(kind, user);
        return;
      }
      if (kind === "reopen" || (kind === "reset" && isTarget(user))) {
        setAsk({ kind, user });
        return;
      }
      setPending({ kind, user });
      setOpen(true);
    },
    [run, isTarget],
  );

  const dialogs = (
    <>
      <UserActionDialog
        open={open}
        onOpenChange={setOpen}
        pending={pending}
        onConfirm={() => (pending ? run(pending.kind, pending.user) : undefined)}
      />
      {ask ? (
        <SupportReasonDialog
          ask={ask}
          onClose={() => {
            setAsk(null);
            restoreFocus();
          }}
          onSubmit={async (reason) => {
            const err = await runSupport(ask, reason);
            if (!err) setAsk(null);
            return err;
          }}
        />
      ) : null}
      {reset ? (
        <ResetPasswordDialog
          result={reset}
          title={reset.title}
          onClose={() => {
            setReset(null);
            restoreFocus();
          }}
        />
      ) : null}
    </>
  );
  return { onAction, isTarget, dialogs };
}
