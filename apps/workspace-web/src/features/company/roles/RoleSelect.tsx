// CR-196 A16 · ô chọn nhóm quyền trên dòng nhân viên (A14a dùng). Gọi PUT members/:id/role.
// Không có Phân quyền: Quản trị ⇒ chỉ chữ; dòng của chính mình ⇒ chỉ chữ (SELF_ROLE_CHANGE, BR-NQ-3).
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@ai/web-kit/ui/kit/alert-dialog";
import { Button } from "@ai/web-kit/ui/kit/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ai/web-kit/ui/kit/select";
import { toast } from "@ai/web-kit/ui/toast";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { localName } from "../titles/titles-logic";
import { assignRole } from "./api";
import { needsAdminConfirm, roleErrorKey } from "./roles-logic";
import { useRoles } from "./use-roles";

export function RoleSelect(p: {
  userId: string;
  personName: string;
  roleId: string | null;
  roleName: string | null;
  canEdit: boolean;
  isSelf: boolean;
  onChanged: () => void;
}) {
  const { t, i18n } = useTranslation();
  const roles = useRoles();
  const items = roles.data?.items ?? [];
  const [ask, setAsk] = useState<string | null>(null);
  const set = useMutation({
    meta: { ownConflict: true },
    mutationFn: (id: string) => assignRole(p.userId, id),
    onSuccess: (_r, id) => {
      const r = items.find((x) => x.id === id);
      toast.success(
        t("company.roles.select.saved", {
          name: p.personName,
          role: r ? localName(r.name, i18n.language) : "",
        }),
      );
      p.onChanged();
    },
    onError: (e) => {
      const m = roleErrorKey(e);
      toast.error(t(m.key, m.values));
      p.onChanged();
    },
  });
  const label = p.roleName ?? t("company.common.none");
  if (!p.canEdit || p.isSelf || roles.isError)
    return (
      <span className="text-sm" title={p.isSelf ? t("company.roles.select.self") : undefined}>
        {label}
      </span>
    );
  return (
    <>
      <Select
        value={p.roleId ?? ""}
        onValueChange={(v) => (needsAdminConfirm(items, p.roleId, v) ? setAsk(v) : set.mutate(v))}
        disabled={set.isPending}
      >
        <SelectTrigger aria-label={t("company.roles.select.label", { name: p.personName })}>
          <SelectValue placeholder={label} />
        </SelectTrigger>
        <SelectContent>
          {items.map((r) => (
            <SelectItem key={r.id} value={r.id}>
              {localName(r.name, i18n.language)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <AlertDialog open={ask !== null} onOpenChange={(o) => !o && setAsk(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("company.roles.select.adminConfirmTitle", { name: p.personName })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("company.roles.select.adminConfirmBody")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="quiet" onClick={() => setAsk(null)}>
              {t("company.common.cancel")}
            </Button>
            <Button
              data-testid="role-admin-confirm"
              onClick={() => {
                if (ask) set.mutate(ask);
                setAsk(null);
              }}
            >
              {t("company.roles.select.adminConfirmAction")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
