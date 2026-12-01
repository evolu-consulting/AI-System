// CR-196 A15 · hộp Thêm/Sửa chức danh (tên + «Nhóm quyền gợi ý» tuỳ chọn). Đổi tên ⇒ người giữ đổi theo (BR-CD-3).
import type { CompanyRole, JobTitle } from "@ai/contracts/company";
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
import { createTitle, updateTitle } from "./api";
import { checkTitleName, isConflict, localName, titleErrorKey } from "./titles-logic";

const NONE = "__none";

export function TitleDialog(p: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: JobTitle | null;
  roles: CompanyRole[] | null;
  onChanged: () => void;
  /** Gọi sau khi thêm xong (để chọn ngay chức danh mới trong bảng nhân viên). */
  onCreated?: (t: JobTitle) => void;
}) {
  const { t, i18n } = useTranslation();
  const { editing, onChanged, onOpenChange } = p;
  const [name, setName] = useState("");
  const [roleId, setRoleId] = useState(NONE);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (!p.open) return;
    setName(editing?.name ?? "");
    setRoleId(editing?.suggested_role_id ?? NONE);
    setErr(null);
  }, [p.open, editing]);

  const save = useMutation({
    meta: { ownConflict: true },
    mutationFn: async () => {
      const c = checkTitleName(name);
      if (!c.ok) throw c;
      const suggested = roleId === NONE ? null : roleId;
      return editing
        ? updateTitle(editing.id, {
            version: editing.version,
            name: c.name,
            suggested_role_id: suggested,
          })
        : createTitle({ name: c.name, suggested_role_id: suggested });
    },
    onSuccess: (row) => {
      toast.success(
        t(editing ? "company.titles.toast.updated" : "company.titles.toast.created", {
          name: row.name,
        }),
      );
      onChanged();
      if (!editing) p.onCreated?.(row);
      onOpenChange(false);
    },
    onError: (e) => {
      const bad = e as { ok?: false; key?: string; max?: number };
      if (bad.ok === false && bad.key) return setErr(t(bad.key, { max: bad.max }));
      const m = titleErrorKey(e);
      if (isConflict(e)) {
        toast.error(t(m.key));
        onChanged();
        onOpenChange(false);
      } else if (m.key.endsWith("NAME_TAKEN")) setErr(t(m.key));
      else toast.error(t(m.key, m.values));
    },
  });

  return (
    <Dialog open={p.open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={t("company.common.close")}>
        <form
          className="flex min-h-0 flex-1 flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {t(editing ? "company.titles.form.editTitle" : "company.titles.form.addTitle")}
            </DialogTitle>
            <DialogDescription>{t("company.titles.form.hint")}</DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-4">
            <Field id="title-name" label={t("company.titles.form.name")} error={err} required>
              <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
            </Field>
            {p.roles && (
              <Field id="title-role" label={t("company.titles.form.suggestedRole")}>
                <Select value={roleId} onValueChange={setRoleId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>{t("company.titles.noSuggestion")}</SelectItem>
                    {p.roles.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {localName(r.name, i18n.language)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="quiet" onClick={() => onOpenChange(false)}>
              {t("company.common.cancel")}
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {t("company.common.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
