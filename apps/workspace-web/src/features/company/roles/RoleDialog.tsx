// CR-196 A16 · hộp Tạo/Sửa nhóm quyền: tên (nhóm mặc định khoá) · mức 4 khu vực · người trong nhóm · «Xoá nhóm» (chỉ nhóm công ty tạo, không còn ai).
import type { AreaLevels, CompanyRole, ContractsLevel } from "@ai/contracts/company";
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
import { Field } from "@ai/web-kit/ui/kit/field";
import { Input } from "@ai/web-kit/ui/kit/input";
import { toast } from "@ai/web-kit/ui/toast";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { localName } from "../titles/titles-logic";
import { createRole, updateRole } from "./api";
import { LevelPicker } from "./LevelPicker";
import { RoleMembers } from "./RoleMembers";
import {
  BLANK_LEVELS,
  canDeleteRole,
  checkRoleName,
  isNameError,
  isVersionConflict,
  roleErrorKey,
} from "./roles-logic";

type Props = {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: CompanyRole | null;
  ceiling: ContractsLevel;
  canEdit: boolean;
  members: readonly { user_id: string; display_name: string; status: string }[];
  onChanged: () => void;
  onDelete: (r: CompanyRole) => void;
};

export function RoleDialog(p: Props) {
  const { t, i18n } = useTranslation();
  const { editing, onChanged, onOpenChange } = p;
  const [name, setName] = useState("");
  const [levels, setLevels] = useState<AreaLevels>(BLANK_LEVELS);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (!p.open) return;
    setName(editing ? localName(editing.name, i18n.language) : "");
    setLevels(editing?.levels ?? BLANK_LEVELS);
    setErr(null);
  }, [p.open, editing, i18n.language]);

  const save = useMutation({
    meta: { ownConflict: true },
    mutationFn: async () => {
      if (editing?.is_default) return updateRole(editing.id, { version: editing.version, levels });
      const c = checkRoleName(name);
      if (!c.ok) throw c;
      const nm = { vi: c.name };
      return editing
        ? updateRole(editing.id, { version: editing.version, name: nm, levels })
        : createRole({ name: nm, levels });
    },
    onSuccess: (row) => {
      toast.success(
        t(editing ? "company.roles.toast.saved" : "company.roles.toast.created", {
          name: localName(row.name, i18n.language),
        }),
      );
      onChanged();
      onOpenChange(false);
    },
    onError: (e) => {
      const bad = e as { ok?: false; key?: string; max?: number };
      if (bad.ok === false && bad.key) return setErr(t(bad.key, { max: bad.max }));
      const m = roleErrorKey(e);
      if (isNameError(e)) return setErr(t(m.key));
      toast.error(t(m.key, m.values));
      if (isVersionConflict(e)) {
        onChanged();
        onOpenChange(false);
      }
    },
  });

  const locked = !p.canEdit;
  return (
    <Dialog open={p.open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={t("company.common.close")}>
        <form
          className="flex min-h-0 flex-1 flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!locked) save.mutate();
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {locked && editing
                ? t("company.roles.form.viewTitle", { name })
                : t(editing ? "company.roles.form.editTitle" : "company.roles.form.createTitle")}
            </DialogTitle>
            <DialogDescription>
              {t(locked ? "company.roles.viewOnly" : "company.roles.form.levels")}
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-4 pt-2 pb-4">
            <Field
              id="role-name"
              label={t("company.roles.form.name")}
              error={err}
              description={editing?.is_default ? t("company.roles.form.nameLocked") : undefined}
              required
            >
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={locked || editing?.is_default}
                autoComplete="off"
              />
            </Field>
            <LevelPicker
              value={levels}
              onChange={setLevels}
              ceiling={p.ceiling}
              disabled={locked}
            />
            {editing && <RoleMembers members={p.members} />}
          </DialogBody>
          <DialogFooter>
            {editing && p.canEdit && !editing.is_default && (
              <Button
                type="button"
                variant="danger"
                disabled={!canDeleteRole(editing)}
                title={canDeleteRole(editing) ? undefined : t("company.roles.delete.onlyEmpty")}
                onClick={() => p.onDelete(editing)}
                className="sm:mr-auto"
              >
                {t("company.roles.delete.action")}
              </Button>
            )}
            <Button type="button" variant="quiet" onClick={() => onOpenChange(false)}>
              {t(locked ? "company.common.close" : "company.common.cancel")}
            </Button>
            {!locked && (
              <Button type="submit" disabled={save.isPending}>
                {t("company.common.save")}
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
