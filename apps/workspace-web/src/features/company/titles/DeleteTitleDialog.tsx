// CR-196 A15 · xoá chức danh; đang có người giữ ⇒ bắt chọn chức danh thay thế (BR-CD-4).
import type { JobTitle } from "@ai/contracts/company";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ai/web-kit/ui/kit/select";
import { toast } from "@ai/web-kit/ui/toast";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { deleteTitle } from "./api";
import { titleErrorKey } from "./titles-logic";

export function DeleteTitleDialog(p: {
  target: JobTitle | null;
  all: readonly JobTitle[];
  onClose: () => void;
  onChanged: () => void;
}) {
  const { t } = useTranslation();
  const { target, onClose, onChanged } = p;
  const [replace, setReplace] = useState("");
  // biome-ignore lint/correctness/useExhaustiveDependencies: đặt lại ô thay thế mỗi lần mở hộp cho chức danh khác
  useEffect(() => setReplace(""), [target]);
  const inUse = (target?.holder_count ?? 0) > 0;
  const others = p.all.filter((x) => x.id !== target?.id);

  const del = useMutation({
    meta: { ownConflict: true },
    mutationFn: () => deleteTitle(target?.id ?? "", inUse ? replace : undefined),
    onSuccess: () => {
      toast.success(t("company.titles.toast.deleted", { name: target?.name }));
      onChanged();
      onClose();
    },
    onError: (e) => {
      const m = titleErrorKey(e);
      toast.error(t(m.key, m.values));
      onChanged();
    },
  });

  return (
    <AlertDialog open={target !== null} onOpenChange={(o) => !o && onClose()}>
      <AlertDialogContent variant="danger">
        <AlertDialogHeader>
          <AlertDialogTitle>{t("company.titles.delete.title")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("company.titles.delete.body", { name: target?.name })}
            {inUse && ` ${t("company.titles.delete.inUse", { count: target?.holder_count })}`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {inUse && (
          <Field id="title-replace" label={t("company.titles.delete.replaceWith")} required>
            <Select value={replace} onValueChange={setReplace}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {others.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
        <AlertDialogFooter>
          <Button variant="quiet" onClick={onClose}>
            {t("company.common.cancel")}
          </Button>
          <Button
            variant="danger"
            disabled={del.isPending || (inUse && !replace)}
            onClick={() => del.mutate()}
          >
            {t("company.titles.delete.submit")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
