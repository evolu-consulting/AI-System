// CR-196 A14 · hiện mật khẩu tạm MỘT lần (BR-NV-3) kèm nút «Chép». Đóng rồi không xem lại được.
import { Button } from "@ai/web-kit/ui/kit/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ai/web-kit/ui/kit/dialog";
import { ICONS } from "@ai/web-kit/ui/kit/icons";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { TempPassword } from "./temp-password";

export type { TempPassword };

export function TempPasswordDialog(p: { value: TempPassword | null; onClose: () => void }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const Copy = ICONS.copy;
  const copy = async () => {
    if (!p.value) return;
    await navigator.clipboard?.writeText(p.value.password);
    setCopied(true);
  };
  return (
    <Dialog
      open={p.value !== null}
      onOpenChange={(o) => {
        if (!o) {
          setCopied(false);
          p.onClose();
        }
      }}
    >
      <DialogContent closeLabel={t("company.common.close")}>
        <DialogHeader>
          <DialogTitle>{p.value?.title}</DialogTitle>
          <DialogDescription>{t("company.staff.create.tempPasswordNote")}</DialogDescription>
        </DialogHeader>
        <DialogBody>
          {p.value?.username && (
            <p className="m-0 text-sm text-dim">
              {t("company.staff.create.username")}: <b>{p.value.username}</b>
            </p>
          )}
          <p className="m-0 mt-2 text-sm text-dim">{t("company.staff.create.tempPassword")}</p>
          <code
            data-testid="temp-password"
            className="mt-1 block select-all break-all rounded-md border border-rule bg-panel px-3 py-2 font-mono text-body"
          >
            {p.value?.password}
          </code>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={copy} aria-live="polite">
            <Copy aria-hidden="true" />
            {copied ? t("company.common.copied") : t("company.common.copy")}
          </Button>
          <Button onClick={p.onClose}>{t("company.common.close")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
