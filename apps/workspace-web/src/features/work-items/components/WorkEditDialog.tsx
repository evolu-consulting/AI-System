// CR-196 · lát (12) · hộp «Sửa việc» (mọi trường, kể cả việc đã Xong): tên · người làm · hạn · mô tả · tệp. Chỉ gửi trường đổi + `version`.
// Đổi người làm ⇒ máy chủ đưa việc về «Cần làm» (nói rõ trong ô). Quyền do `detail.actions` quyết ở nơi mở hộp; máy chủ vẫn kiểm lại.
import type { WorkDetail } from "@ai/contracts/pack-contracts";
import { todayVn } from "@ai/web-kit/date-math";
import { DateInput } from "@ai/web-kit/ui/DateInput";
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
import { Input } from "@ai/web-kit/ui/kit/input";
import { Textarea } from "@ai/web-kit/ui/kit/textarea";
import { toast } from "@ai/web-kit/ui/toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { OptionSelect } from "~/shared/ui/OptionSelect";
import { updateWork, workKeys } from "../api";
import {
  detailApiError,
  type EditErrors,
  editErrors,
  editFormOf,
  editPatch,
} from "../lib/work-detail";
import { useAssignees } from "../use-work";
import { AssignFiles, type Picked } from "./AssignFiles";

export function WorkEditDialog({ d, onClose }: { d: WorkDetail; onClose: () => void }) {
  const { t } = useTranslation();
  const today = todayVn();
  const qc = useQueryClient();
  const people = useAssignees(true);
  const [f, setF] = useState(editFormOf(d));
  const [files, setFiles] = useState<Picked[]>(
    d.files.map((x) => ({ key: x.id, name: x.name, id: x.id })),
  );
  const [errs, setErrs] = useState<EditErrors>({});
  const [apiErr, setApiErr] = useState<string | null>(null);
  // Người làm hiện tại luôn có trong ô (kể cả đã nghỉ) để không tự đổi người khi chỉ sửa chỗ khác.
  const opts = [...(people.data?.items ?? [])];
  if (!opts.some((x) => x.id === d.assignee.id))
    opts.unshift({ id: d.assignee.id, name: d.assignee.name });
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));
  const e = (k: keyof EditErrors) =>
    errs[k] ? t(`contracts.workItems.err.${errs[k]}`) : undefined;
  const save = useMutation({
    mutationFn: (patch: Record<string, unknown>) => updateWork(d.id, patch),
    onSuccess: () => {
      toast.success(t("contracts.workItems.edit.ok"));
      qc.invalidateQueries({ queryKey: workKeys.all });
      onClose();
    },
    onError: (x) => setApiErr(detailApiError((x as { code?: string }).code)),
  });
  const submit = () => {
    const v = editErrors(f, d, today);
    setErrs(v);
    setApiErr(null);
    if (Object.keys(v).length > 0 || files.some((x) => x.busy || x.failed)) return;
    const patch = editPatch(
      d,
      f,
      files.flatMap((x) => (x.id ? [x.id] : [])),
    );
    if (!patch) return setApiErr("noChange");
    save.mutate(patch);
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent closeLabel={t("contracts.common.close")}>
        <DialogHeader>
          <DialogTitle>{t("contracts.workItems.edit.title")}</DialogTitle>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-4">
          <Field id="wk-e-title" label={t("contracts.workItems.dialog.name")} error={e("title")}>
            <Input
              id="wk-e-title"
              value={f.title}
              maxLength={200}
              onChange={(x) => set("title", x.target.value)}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
            <Field
              id="wk-e-to"
              label={t("contracts.workItems.dialog.assignee")}
              error={e("assignee")}
              description={
                f.assignee !== d.assignee.id
                  ? t("contracts.workItems.edit.reassignHint")
                  : undefined
              }
            >
              <OptionSelect
                id="wk-e-to"
                value={f.assignee}
                onValueChange={(v) => set("assignee", v)}
              >
                {opts.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </OptionSelect>
            </Field>
            <Field id="wk-e-due" label={t("contracts.workItems.dialog.due")} error={e("due")}>
              <DateInput id="wk-e-due" value={f.due} onChange={(x) => set("due", x.target.value)} />
            </Field>
          </div>
          <Field
            id="wk-e-desc"
            label={t("contracts.workItems.dialog.desc")}
            error={e("description")}
          >
            <Textarea
              id="wk-e-desc"
              rows={3}
              value={f.description}
              onChange={(x) => set("description", x.target.value)}
            />
          </Field>
          <AssignFiles files={files} onChange={setFiles} />
          <p className="m-0 text-xs text-dim">{t("contracts.workItems.edit.logHint")}</p>
          {apiErr && (
            <p role="alert" className="m-0 text-sm text-late">
              {t(`contracts.workItems.detail.err.${apiErr}`)}
            </p>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="quiet" onClick={onClose}>
            {t("contracts.workItems.dialog.cancel")}
          </Button>
          <Button busy={save.isPending} onClick={submit}>
            {t("contracts.workItems.edit.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
