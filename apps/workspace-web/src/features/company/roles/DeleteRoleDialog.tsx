// CR-196 A16 · xoá nhóm quyền công ty tạo (BR-NQ-5). Còn người (kể cả đã nghỉ) ⇒ máy chủ trả ROLE_IN_USE.
import type { CompanyRole } from "@ai/contracts/company";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@ai/web-kit/ui/kit/alert-dialog";
import { Button } from "@ai/web-kit/ui/kit/button";
import { toast } from "@ai/web-kit/ui/toast";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { localName } from "../titles/titles-logic";
import { deleteRole } from "./api";
import { roleErrorKey } from "./roles-logic";

export function DeleteRoleDialog(p: {
  target: CompanyRole | null;
  onClose: () => void;
  onDeleted: () => void;
  onChanged: () => void;
}) {
  const { t, i18n } = useTranslation();
  const name = p.target ? localName(p.target.name, i18n.language) : "";
  const del = useMutation({
    meta: { ownConflict: true },
    mutationFn: () => deleteRole(p.target?.id ?? ""),
    onSuccess: () => {
      toast.success(t("company.roles.toast.deleted", { name }));
      p.onChanged();
      p.onDeleted();
    },
    onError: (e) => {
      const m = roleErrorKey(e);
      toast.error(t(m.key, m.values));
      p.onChanged();
      p.onClose();
    },
  });
  return (
    <AlertDialog open={p.target !== null} onOpenChange={(o) => !o && p.onClose()}>
      <AlertDialogContent variant="danger">
        <AlertDialogHeader>
          <AlertDialogTitle>{t("company.roles.delete.title")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("company.roles.delete.body", { name })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="quiet" onClick={p.onClose}>
            {t("company.common.cancel")}
          </Button>
          <Button variant="danger" disabled={del.isPending} onClick={() => del.mutate()}>
            {t("company.roles.delete.action")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
