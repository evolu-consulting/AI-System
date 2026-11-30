// CR-196 A14a · hộp «Chuyển phòng ban»: phòng mới + cấp quản lý (tuỳ chọn). Chuyển phòng không đổi việc dở (BR-NV-6).
import type { StaffRow } from "@ai/contracts/company";
import { Button } from "@ai/web-kit/ui/kit/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ai/web-kit/ui/kit/dialog";
import { Field } from "@ai/web-kit/ui/kit/field";
import { toast } from "@ai/web-kit/ui/toast";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { fetchOrgPeoplePage } from "~/features/org/api";
import { OptionSelect } from "~/shared/ui/OptionSelect";
import { PersonPick } from "~/shared/ui/PersonPick";
import { updateStaff } from "./api";
import { staffErrorKey } from "./staff.lib";
import { useDepartments } from "./use-staff";

export function MoveDialog(p: {
  row: StaffRow | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { t } = useTranslation();
  const depts = useDepartments();
  const { row } = p;
  const [dept, setDept] = useState("");
  const [mgr, setMgr] = useState<{ id: string; name: string }>({ id: "", name: "" });
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    setDept(row?.department?.group_id ?? "");
    setMgr({ id: row?.manager?.user_id ?? "", name: row?.manager?.display_name ?? "" });
    setErr(null);
  }, [row]);
  const save = useMutation({
    meta: { ownConflict: true },
    mutationFn: () =>
      updateStaff((row as StaffRow).user_id, {
        department_id: dept || null,
        manager_id: mgr.id || null,
      }),
    onSuccess: () => {
      const d =
        depts.find((x) => x.group_id === dept)?.name ?? t("company.staff.create.departmentNone");
      toast.success(t("company.staff.toast.moved", { name: row?.display_name, department: d }));
      p.onChanged();
      p.onClose();
    },
    onError: (e) => setErr(t(staffErrorKey(e).key)),
  });
  return (
    <Dialog open={row !== null} onOpenChange={(o) => !o && p.onClose()}>
      <DialogContent closeLabel={t("company.common.close")}>
        <DialogHeader>
          <DialogTitle>{t("company.staff.move.title")}</DialogTitle>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-4">
          <p className="m-0 text-body font-medium">{row?.display_name}</p>
          <Field id="move-dept" label={t("company.staff.move.department")}>
            <OptionSelect
              value={dept}
              onValueChange={setDept}
              aria-label={t("company.staff.move.department")}
            >
              <option value="">{t("company.staff.create.departmentNone")}</option>
              {depts.map((d) => (
                <option key={d.group_id} value={d.group_id}>
                  {d.name}
                </option>
              ))}
            </OptionSelect>
          </Field>
          <Field id="move-manager" label={t("company.staff.move.manager")} error={err}>
            <PersonPick
              source="company-staff-manager"
              fetchPage={(q, off, s) => fetchOrgPeoplePage(q, off, s)}
              value={mgr.id}
              valueName={mgr.name}
              onChange={(id, name) => setMgr({ id, name })}
              placeholder={t("company.staff.create.managerNone")}
              clearable
              excludeId={row?.user_id}
              ariaLabel={t("company.staff.move.manager")}
              fill
            />
          </Field>
        </DialogBody>
        <DialogFooter>
          <Button variant="quiet" onClick={p.onClose}>
            {t("company.common.cancel")}
          </Button>
          <Button busy={save.isPending} onClick={() => save.mutate()}>
            {t("company.staff.move.submit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
