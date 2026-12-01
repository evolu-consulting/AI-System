// CR-199 B · mật khẩu tạm chỉ nằm trong state của trang: đang gửi hoặc đang hiện thì chặn rời trang (Back, menu) và cảnh báo khi tải lại / đóng tab.
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@ai/web-kit/ui/kit/alert-dialog";
import { Button } from "@ai/web-kit/ui/kit/button";
import { useBlocker } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

export function TempPasswordLeaveGuard({ active }: { active: boolean }) {
  const { t } = useTranslation();
  const blocker = useBlocker({
    shouldBlockFn: ({ current, next }) => active && current.pathname !== next.pathname,
    enableBeforeUnload: () => active,
    withResolver: true,
  });
  return (
    <AlertDialog
      open={blocker.status === "blocked"}
      onOpenChange={(open) => !open && blocker.reset?.()}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("users.support.leave.title")}</AlertDialogTitle>
          <AlertDialogDescription>{t("users.support.leave.body")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("users.support.leave.stay")}</AlertDialogCancel>
          <Button variant="danger" onClick={() => blocker.proceed?.()}>
            {t("users.support.leave.go")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
