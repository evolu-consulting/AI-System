// ADM-FR-04 · kết quả reset mật khẩu: khối mật khẩu tạm trong Dialog; đóng khi chưa sao chép thì hỏi lại.

import { Button } from "@ai/web-kit/ui/kit/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ai/web-kit/ui/kit/dialog";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { TempPasswordPanel } from "@/components/shared/TempPasswordPanel";
import { UncopiedConfirm } from "../drawer/UncopiedConfirm";

export type ResetResult = { tenantKey: string; username: string; password: string };

/** `title`: tiêu đề khác mặc định (vd "Tài khoản … đã được tạo"). */
/** `hidden`: ẩn tạm (giữ state) khi có hộp cảnh báo rời trang. */
type Props = { result: ResetResult; title?: string; hidden?: boolean; onClose: () => void };

export function ResetPasswordDialog({ result, title, hidden, onClose }: Props) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [asking, setAsking] = useState(false);
  // Cảnh báo rời trang hiện lên thì hộp xác nhận «chưa sao chép» cũng phải ẩn (không để hai hộp chồng nhau).
  useEffect(() => {
    if (hidden) setAsking(false);
  }, [hidden]);
  const requestClose = () => (copied ? onClose() : setAsking(true));
  return (
    <>
      <Dialog open={!hidden} onOpenChange={(open) => !open && requestClose()}>
        <DialogContent showCloseButton={false} onInteractOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>
              {title ?? t("users.reset.done", { username: result.username })}
            </DialogTitle>
            <DialogDescription>{t("tempPassword.body")}</DialogDescription>
          </DialogHeader>
          <TempPasswordPanel
            tenantKey={result.tenantKey}
            username={result.username}
            password={result.password}
            onCopied={() => setCopied(true)}
          />
          <p className="text-caption text-muted-foreground">{t("tempPassword.closeWarning")}</p>
          <DialogFooter>
            <Button onClick={requestClose}>{t("common.close")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <UncopiedConfirm open={asking} onOpenChange={setAsking} onClose={onClose} />
    </>
  );
}
