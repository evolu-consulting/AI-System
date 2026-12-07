// CR-196 · lát (11) · hộp «Giao việc»: việc cần làm · người làm (máy chủ trả danh sách ĐƯỢC PHÉP) · hạn (mặc định +3 ngày, giờ VN) · mô tả · ≤ 5 tệp ≤ 40 MB.
// Tệp tải lên NGAY khi chọn (POST /work-items/files) rồi gửi `file_ids` cùng việc. Lỗi nói bằng tiếng nghiệp vụ, hộp giữ nguyên dữ liệu đã nhập.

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
import { createWork, workKeys } from "../api";
import { type AssignErrors, assignApiError, assignErrors, defaultDue } from "../lib/work-view";
import { useAssignees, useWorkViewer } from "../use-work";
import { AssignFiles, type Picked } from "./AssignFiles";

export function AssignDialog(p: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const today = todayVn();
  const people = useAssignees(p.open);
  const viewer = useWorkViewer();
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [to, setTo] = useState("");
  const [due, setDue] = useState(defaultDue(today));
  const [desc, setDesc] = useState("");
  const [files, setFiles] = useState<Picked[]>([]);
  const [errs, setErrs] = useState<AssignErrors>({});
  const [apiErr, setApiErr] = useState<string | null>(null);
  const items = people.data?.items ?? [];
  // Chỉ có một người được phép (mức «Việc của mình») ⇒ chọn sẵn; còn lại bắt chọn rõ người làm.
  const assignee = to || (items.length === 1 ? (items[0]?.id ?? "") : "");
  const e = (k: keyof AssignErrors) =>
    errs[k] ? t(`contracts.workItems.err.${errs[k]}`) : undefined;
  const save = useMutation({
    mutationFn: () =>
      createWork({
        title: title.trim(),
        description: desc,
        assignee_id: assignee,
        due_date: due,
        file_ids: files.flatMap((f) => (f.id ? [f.id] : [])),
      }),
    onSuccess: () => {
      const name = items.find((x) => x.id === assignee)?.name ?? "";
      toast.success(
        viewer.data?.can_assign_others
          ? t("contracts.workItems.dialog.ok", { name })
          : t("contracts.workItems.dialog.okSelf"),
      );
      qc.invalidateQueries({ queryKey: workKeys.all });
      p.onClose();
    },
    onError: (x) => setApiErr(assignApiError((x as { code?: string }).code)),
  });
  const submit = () => {
    const v = assignErrors({ title, assignee, due, description: desc }, today);
    setErrs(v);
    setApiErr(null);
    if (Object.keys(v).length === 0 && !files.some((f) => f.busy || f.failed)) save.mutate();
  };
  return (
    <Dialog open={p.open} onOpenChange={(o) => !o && p.onClose()}>
      <DialogContent closeLabel={t("contracts.common.close")}>
        <DialogHeader>
          <DialogTitle>{t("contracts.workItems.dialog.title")}</DialogTitle>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-4">
          <Field id="wk-title" label={t("contracts.workItems.dialog.name")} error={e("title")}>
            <Input
              id="wk-title"
              value={title}
              maxLength={200}
              placeholder={t("contracts.workItems.dialog.namePh")}
              onChange={(x) => setTitle(x.target.value)}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
            <Field
              id="wk-to"
              label={t("contracts.workItems.dialog.assignee")}
              error={e("assignee")}
              description={t(
                viewer.data?.can_assign_others
                  ? "contracts.workItems.dialog.hintAny"
                  : "contracts.workItems.dialog.hintOwn",
              )}
            >
              <OptionSelect
                id="wk-to"
                value={assignee}
                onValueChange={setTo}
                placeholder={t(
                  people.isPending
                    ? "contracts.workItems.dialog.assigneeLoading"
                    : "contracts.workItems.dialog.assigneePh",
                )}
              >
                {items.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </OptionSelect>
            </Field>
            <Field id="wk-due" label={t("contracts.workItems.dialog.due")} error={e("due")}>
              <DateInput
                id="wk-due"
                value={due}
                min={today}
                onChange={(x) => setDue(x.target.value)}
              />
            </Field>
          </div>
          <Field id="wk-desc" label={t("contracts.workItems.dialog.desc")} error={e("description")}>
            <Textarea
              id="wk-desc"
              rows={3}
              value={desc}
              onChange={(x) => setDesc(x.target.value)}
            />
          </Field>
          <AssignFiles files={files} onChange={setFiles} />
          {apiErr && (
            <p role="alert" className="m-0 text-sm text-late">
              {t(`contracts.workItems.err.${apiErr}`)}
            </p>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="quiet" onClick={p.onClose}>
            {t("contracts.workItems.dialog.cancel")}
          </Button>
          <Button busy={save.isPending} onClick={submit}>
            {t("contracts.workItems.dialog.submit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
