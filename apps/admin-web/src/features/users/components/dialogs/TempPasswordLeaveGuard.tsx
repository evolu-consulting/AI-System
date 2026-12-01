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
import { shouldBlockLeave } from "../../lib/leave-guard";

export function useLeaveGuard(active: boolean) {
  return useBlocker({
    shouldBlockFn: ({ current, next }) => shouldBlockLeave(active, current, next),
    enableBeforeUnload: () => active,
    withResolver: true,
  });
}
export type LeaveBlocker = ReturnType<typeof useLeaveGuard>;

export function TempPasswordLeaveGuard({ blocker }: { blocker: LeaveBlocker }) {
  const { t } = useTranslation();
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
