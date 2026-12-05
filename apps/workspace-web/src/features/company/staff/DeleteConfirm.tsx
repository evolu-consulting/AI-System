// CR-201 · hộp xác nhận «Xoá (tạo nhầm)»: ghi tên + tên đăng nhập. Người Evolu thêm lý do hỗ trợ. Huỷ ⇒ không gọi API.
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
import { Field } from "@ai/web-kit/ui/kit/field";
import { Input } from "@ai/web-kit/ui/kit/input";
import { useState } from "react";
import { useTranslation } from "react-i18next";

const NS = "company.staff.delete";

export function DeleteConfirm(p: {
  target: StaffRow | null;
  pending: boolean;
  needReason: boolean;
  onCancel: () => void;
  onConfirm: (row: StaffRow, reason: string) => void;
}) {
  const { t } = useTranslation();
  const [reason, setReason] = useState("");
  const name = p.target?.display_name ?? "";
  const username = p.target?.username ?? "";
  const blocked = p.pending || (p.needReason && reason.trim() === "");
  return (
    <AlertDialog open={p.target !== null} onOpenChange={(o) => !o && !p.pending && p.onCancel()}>
      <AlertDialogContent data-testid="staff-delete-dialog">
        <AlertDialogHeader>
          <AlertDialogTitle>{t(`${NS}.confirmTitle`, { name })}</AlertDialogTitle>
          <AlertDialogDescription>
            {t(`${NS}.confirmBody`, { name, username })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {p.needReason && (
          <Field id="del-reason" label={t("company.offboard.reason")} required>
            <Input value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
        )}
        <AlertDialogFooter>
          <Button variant="quiet" disabled={p.pending} onClick={p.onCancel}>
            {t("company.common.cancel")}
          </Button>
          <Button
            variant="danger"
            disabled={blocked}
            data-testid="staff-delete-confirm"
            onClick={() => p.target && p.onConfirm(p.target, reason.trim())}
          >
            {t(`${NS}.confirmAction`)}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
