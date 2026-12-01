// CR-199 B · hộp «Mở lại tài khoản» / «Cấp lại mật khẩu» của đội Evolu: nêu việc sẽ xảy ra + ô «Lý do hỗ trợ» bắt buộc.
import type { User } from "@ai/contracts/users";
import { Button } from "@ai/web-kit/ui/kit/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ai/web-kit/ui/kit/dialog";
import { Label } from "@ai/web-kit/ui/kit/label";
import { Textarea } from "@ai/web-kit/ui/kit/textarea";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { checkReason, REASON_MAX } from "../../lib/support-action";

export type SupportAsk = { kind: "reopen" | "reset"; user: User; returnFocus?: HTMLElement | null };

/** `field` = lỗi gắn vào ô lý do; còn lại là lời báo chung trong hộp. `text` đã dịch. */
export type SubmitError = { text: string; field: boolean };

type Props = {
  ask: SupportAsk;
  /** `null` = thành công (nơi gọi đóng hộp); có giá trị = lỗi, hộp giữ nguyên chữ đã nhập. */
  onSubmit: (reason: string) => Promise<SubmitError | null>;
  onClose: () => void;
};

export function SupportReasonDialog({ ask, onSubmit, onClose }: Props) {
  const { t } = useTranslation();
  const [reason, setReason] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [alert, setAlert] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const { kind, user } = ask;

  const submit = async () => {
    if (sending.current) return;
    const check = checkReason(reason);
    if (!check.ok) {
      setFieldError(
        t(`users.support.err.${check.error === "required" ? "reasonRequired" : "reasonTooLong"}`, {
          max: REASON_MAX,
        }),
      );
      area.current?.focus();
      return;
    }
    sending.current = true;
    setBusy(true);
    setFieldError(null);
    setAlert(null);
    const err = await onSubmit(check.value);
    sending.current = false;
    setBusy(false);
    if (!err) return;
    if (err.field) {
      setFieldError(err.text);
      area.current?.focus();
    } else setAlert(err.text);
  };

  const params = { username: user.username, name: user.display_name, tenant: user.tenant_key };
  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent
        showCloseButton={false}
        onInteractOutside={(e) => e.preventDefault()}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          area.current?.focus();
        }}
        onCloseAutoFocus={(e) => {
          if (ask.returnFocus?.isConnected) {
            e.preventDefault();
            ask.returnFocus.focus();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>{t(`users.support.${kind}.title`, params)}</DialogTitle>
          <DialogDescription>{t("users.support.who", params)}</DialogDescription>
        </DialogHeader>
        <ul className="m-0 list-disc space-y-1 pl-5 text-body text-muted-foreground">
          {(kind === "reopen" ? (["a", "b", "c"] as const) : (["a"] as const)).map((k) => (
            <li key={k}>{t(`users.support.${kind}.point.${k}`)}</li>
          ))}
        </ul>
        <div className="space-y-1.5">
          <Label htmlFor="support-reason">{t("users.support.reasonLabel")}</Label>
          <Textarea
            id="support-reason"
            ref={area}
            value={reason}
            disabled={busy}
            aria-invalid={fieldError ? true : undefined}
            aria-describedby={
              fieldError ? "support-reason-err support-reason-hint" : "support-reason-hint"
            }
            onChange={(e) => {
              setReason(e.target.value);
              setFieldError(null);
            }}
          />
          <p id="support-reason-hint" className="m-0 text-caption text-muted-foreground">
            {t("users.support.reasonHint", { max: REASON_MAX })}
          </p>
          {fieldError ? (
            <p id="support-reason-err" role="alert" className="m-0 text-caption text-danger">
              {fieldError}
            </p>
          ) : null}
        </div>
        {alert ? (
          <p role="alert" className="m-0 text-body text-danger">
            {alert}
          </p>
        ) : null}
        <DialogFooter>
          <Button variant="quiet" className="max-sm:min-h-11" disabled={busy} onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button className="max-sm:min-h-11" busy={busy} onClick={() => void submit()}>
            {t(`users.support.${kind}.submit`)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
