// CR-196 · hộp xác nhận «Cấp lại mật khẩu tạm» / «Tắt 2FA» (nội dung ngắn, có tên người). Huỷ ⇒ không gọi API.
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
import type { AccountKind } from "./account-action";

const NS: Record<AccountKind, string> = {
  reset: "company.staff.reset",
  disable2fa: "company.staff.disable2fa",
};

export function AccountConfirm(p: {
  target: { kind: AccountKind; row: StaffRow } | null;
  pending: boolean;
  onCancel: () => void;
  onConfirm: (kind: AccountKind, row: StaffRow) => void;
}) {
  const { t } = useTranslation();
  const k = p.target?.kind ?? "reset";
  const name = p.target?.row.display_name ?? "";
  return (
    <AlertDialog open={p.target !== null} onOpenChange={(o) => !o && !p.pending && p.onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t(`${NS[k]}.confirmTitle`, { name })}</AlertDialogTitle>
          <AlertDialogDescription>{t(`${NS[k]}.confirmBody`, { name })}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="quiet" disabled={p.pending} onClick={p.onCancel}>
            {t("company.common.cancel")}
          </Button>
          <Button
            disabled={p.pending}
            data-testid="account-confirm"
            onClick={() => p.target && p.onConfirm(p.target.kind, p.target.row)}
          >
            {t(`${NS[k]}.confirmAction`)}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
