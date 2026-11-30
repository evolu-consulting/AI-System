// CR-196 A17 · hộp «Cho nghỉ việc»: xem trước số việc sẽ chuyển, người nhận (mặc định = cấp quản lý trực tiếp), nút đỏ làm một lần.
// Bị chặn (OFFBOARD_BLOCKED) ⇒ hiện từng nhóm chặn + cách xử lý; chưa có gì thay đổi.
import type { OffboardBlockedDetails, StaffRow } from "@ai/contracts/company";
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
import { Skeleton } from "@ai/web-kit/ui/kit/skeleton";
import { toast } from "@ai/web-kit/ui/toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { fetchOrgPeoplePage } from "~/features/org/api";
import { PersonPick } from "~/shared/ui/PersonPick";
import { fetchOffboardPreview, offboardStaff } from "./api";
import { OffboardBlocked } from "./OffboardBlocked";
import { blockedDetails, kindKey, movedParts, receiverRule, staffErrorKey } from "./staff.lib";

type Props = {
  row: StaffRow | null;
  needReason: boolean;
  /** Người đang thao tác: người nhận dự phòng khi không có gì để chuyển (server luôn ghi một người nhận). */
  selfId?: string;
  onClose: () => void;
  onChanged: () => void;
};

export function OffboardDialog(p: Props) {
  const { t } = useTranslation();
  const { row } = p;
  const [receiver, setReceiver] = useState({ id: "", name: "" });
  const [reason, setReason] = useState("");
  const [blocked, setBlocked] = useState<OffboardBlockedDetails["blockers"] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const preview = useQuery({
    queryKey: ["company", "staff", "offboard-preview", row?.user_id],
    queryFn: ({ signal }) => fetchOffboardPreview((row as StaffRow).user_id, signal),
    enabled: row !== null,
    retry: false,
    gcTime: 0,
  });
  const def = preview.data?.default_receiver_id ?? "";
  // biome-ignore lint/correctness/useExhaustiveDependencies: đặt lại hộp mỗi khi mở cho người khác
  useEffect(() => {
    setBlocked(null);
    setErr(null);
    setReason("");
    setReceiver({ id: "", name: "" });
  }, [row]);
  useEffect(() => {
    if (def)
      setReceiver((r) =>
        r.id ? r : { id: def, name: row?.manager?.user_id === def ? row.manager.display_name : "" },
      );
  }, [def, row]);

  const items = (preview.data?.items ?? []).filter((i) => i.count > 0);
  // Không có việc để chuyển ⇒ không bắt chọn người nhận (người thao tác đứng tên khi không chọn).
  const { nothing, fallback, needPick } = receiverRule({
    loaded: preview.data !== undefined,
    movable: items.length,
    selfId: p.selfId,
    leaverId: row?.user_id,
    platform: p.needReason,
  });
  const go = useMutation({
    meta: { ownConflict: true },
    mutationFn: () => {
      const rid = receiver.id || (nothing ? fallback : "");
      if (!rid) throw new Error("no_receiver");
      return offboardStaff((row as StaffRow).user_id, { receiver_id: rid }, reason);
    },
    onSuccess: (r) => {
      const moved = movedParts(r.moved)
        .map((m) => t(`company.offboard.moved.${m.kind}`, { count: m.count }))
        .join(", ");
      toast.success(
        moved
          ? t("company.staff.toast.offboarded", {
              name: row?.display_name,
              receiver: receiver.name || t("company.offboard.receiver"),
              moved,
            })
          : t("company.staff.toast.offboardedNone", { name: row?.display_name }),
      );
      p.onChanged();
      p.onClose();
    },
    onError: (e) => {
      const b = blockedDetails(e);
      if (b) return setBlocked(b);
      setBlocked(null);
      setErr(
        t(
          e instanceof Error && e.message === "no_receiver"
            ? "company.offboard.noReceiver"
            : staffErrorKey(e).key,
        ),
      );
    },
  });
  const pending = preview.isPending && row !== null;

  return (
    <Dialog open={row !== null} onOpenChange={(o) => !o && p.onClose()}>
      <DialogContent closeLabel={t("company.common.close")}>
        <DialogHeader>
          <DialogTitle>{t("company.offboard.title")}</DialogTitle>
          <DialogDescription>
            {t("company.offboard.body", { name: row?.display_name })}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-3">
          {pending && <Skeleton className="h-16" aria-label={t("company.common.loading")} />}
          {preview.isError && <p role="alert">{t("company.common.loadError")}</p>}
          {preview.data && (
            <div data-testid="offboard-preview" className="text-sm">
              <p className="m-0 font-semibold">{t("company.offboard.toMove")}</p>
              {items.length === 0 ? (
                <p className="m-0 text-dim">{t("company.offboard.nothing")}</p>
              ) : (
                <ul className="m-0 list-none p-0">
                  {items.map((i) => (
                    <li key={i.kind}>
                      {t("company.offboard.count", { kind: t(kindKey(i.kind)), count: i.count })}
                      {i.blockers > 0 && (
                        <span className="text-danger">
                          {" · "}
                          {t("company.offboard.blockers", { count: i.blockers })}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {preview.data.delegations > 0 && (
                <p className="m-0 mt-1 text-dim">
                  {t("company.offboard.delegations", { count: preview.data.delegations })}
                </p>
              )}
            </div>
          )}
          {needPick && (
            <Field
              id="ob-receiver"
              label={t("company.offboard.receiver")}
              description={t("company.offboard.receiverHint")}
              error={err}
              required
            >
              <PersonPick
                source="company-offboard-receiver"
                fetchPage={(q, off, s) => fetchOrgPeoplePage(q, off, s)}
                value={receiver.id}
                valueName={receiver.name}
                onChange={(id, name) => setReceiver({ id, name })}
                placeholder={t("company.offboard.receiverPlaceholder")}
                excludeId={row?.user_id}
                ariaLabel={t("company.offboard.receiver")}
                fill
              />
            </Field>
          )}
          {err && !needPick && (
            <p role="alert" className="m-0 text-danger">
              {err}
            </p>
          )}
          {p.needReason && (
            <Field id="ob-reason" label={t("company.offboard.reason")} required>
              <Input value={reason} onChange={(e) => setReason(e.target.value)} />
            </Field>
          )}
          {blocked && <OffboardBlocked blockers={blocked} />}
        </DialogBody>
        <DialogFooter>
          <Button variant="quiet" onClick={p.onClose}>
            {t("company.common.cancel")}
          </Button>
          <Button
            variant="danger"
            busy={go.isPending}
            disabled={!preview.data}
            onClick={() => go.mutate()}
          >
            {t("company.offboard.submit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
