// CR-196 · hộp xác nhận «Cấp lại mật khẩu tạm» (nội dung ngắn, có tên người). Huỷ ⇒ không gọi API.
import type { StaffRow } from "@ai/contracts/company";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@ai/web-kit/ui/kit/alert-dialog";
import { Button } from "@ai/web-kit/ui/kit/button";
import { useTranslation } from "react-i18next";

const NS = "company.staff.reset";

export function AccountConfirm(p: {
  target: StaffRow | null;
  pending: boolean;
  onCancel: () => void;
  onConfirm: (row: StaffRow) => void;
}) {
  const { t } = useTranslation();
  const name = p.target?.display_name ?? "";
  return (
    <AlertDialog open={p.target !== null} onOpenChange={(o) => !o && !p.pending && p.onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t(`${NS}.confirmTitle`, { name })}</AlertDialogTitle>
          <AlertDialogDescription>{t(`${NS}.confirmBody`, { name })}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="quiet" disabled={p.pending} onClick={p.onCancel}>
            {t("company.common.cancel")}
          </Button>
          <Button
            disabled={p.pending}
            data-testid="account-confirm"
            onClick={() => p.target && p.onConfirm(p.target)}
          >
            {t(`${NS}.confirmAction`)}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
