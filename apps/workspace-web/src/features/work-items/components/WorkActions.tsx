// CR-196 · lát (12) · nút ở chân chi tiết việc. Nút nào hiện = `actions` máy chủ trả (một nguồn sự thật, không tự tính quyền ở client).
// Bắt đầu làm / Báo xong / Mở lại ⇒ đổi trạng thái; Nhắc; Huỷ việc (hỏi lại, không mở lại được); Sửa ⇒ mở hộp Sửa.
import type { WorkAction, WorkDetail } from "@ai/contracts/pack-contracts";
import { Button } from "@ai/web-kit/ui/kit/button";
import { toast } from "@ai/web-kit/ui/toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { cancelWork, changeWorkStatus, remindWork, workKeys } from "../api";
import { detailApiError } from "../lib/work-detail";

const ORDER: WorkAction[] = ["start", "finish", "reopen", "edit", "remind", "cancel"];

export function WorkActions({ d, onEdit }: { d: WorkDetail; onEdit: () => void }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [asking, setAsking] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // Trả promise tải lại: mutation còn «đang chạy» (nút khoá) tới khi có `version` mới — bấm tiếp ngay không gửi phiên bản cũ.
  const done = (msg: string) => {
    setErr(null);
    setAsking(false);
    toast.success(msg);
    return qc.invalidateQueries({ queryKey: workKeys.all });
  };
  const fail = (x: unknown) => {
    const k = detailApiError((x as { code?: string }).code);
    setErr(k);
    if (k === "stale") qc.invalidateQueries({ queryKey: workKeys.all });
  };
  const status = useMutation({
    mutationFn: (to: "doing" | "done") => changeWorkStatus(d.id, d.version, to),
    onSuccess: (_r, to) => done(t(`contracts.workItems.detail.ok.${to}`)),
    onError: fail,
  });
  const remind = useMutation({
    mutationFn: () => remindWork(d.id),
    onSuccess: () => done(t("contracts.workItems.detail.ok.remind", { name: d.assignee.name })),
    onError: fail,
  });
  const cancel = useMutation({
    mutationFn: () => cancelWork(d.id, d.version),
    onSuccess: () => done(t("contracts.workItems.detail.ok.cancel")),
    onError: fail,
  });
  const has = (a: WorkAction) => d.actions.includes(a);
  const busy = status.isPending || remind.isPending || cancel.isPending;
  if (d.actions.length === 0)
    return <p className="m-0 text-sm text-dim">{t("contracts.workItems.detail.viewOnly")}</p>;
  if (asking)
    return (
      <div className="flex w-full flex-col gap-2">
        <p className="m-0 text-sm">{t("contracts.workItems.detail.cancelAsk")}</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="danger" busy={cancel.isPending} onClick={() => cancel.mutate()}>
            {t("contracts.workItems.detail.cancelYes")}
          </Button>
          <Button variant="quiet" onClick={() => setAsking(false)}>
            {t("contracts.workItems.detail.cancelNo")}
          </Button>
        </div>
        {err && (
          <p role="alert" className="m-0 text-sm text-late">
            {t(`contracts.workItems.detail.err.${err}`)}
          </p>
        )}
      </div>
    );
  const click: Record<WorkAction, () => void> = {
    start: () => status.mutate("doing"),
    finish: () => status.mutate("done"),
    reopen: () => status.mutate("doing"),
    edit: onEdit,
    remind: () => remind.mutate(),
    cancel: () => setAsking(true),
  };
  return (
    <div className="flex w-full flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {ORDER.filter(has).map((a) => (
          <Button
            key={a}
            disabled={busy}
            variant={
              a === "start" || a === "finish" ? "primary" : a === "cancel" ? "danger" : "quiet"
            }
            onClick={click[a]}
          >
            {t(`contracts.workItems.detail.action.${a}`)}
          </Button>
        ))}
      </div>
      {err && (
        <p role="alert" className="m-0 text-sm text-late">
          {t(`contracts.workItems.detail.err.${err}`)}
        </p>
      )}
    </div>
  );
}
