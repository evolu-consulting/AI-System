// CR-196 · lát (12) · chi tiết việc (khung trượt phải; điện thoại: gần full màn): trạng thái · người giao/làm · hạn · mô tả · tệp · lịch sử · nút.
// Mở từ dòng ở danh sách hoặc từ link chuông `/contracts/approvals?task=<id>` (mọi nhân viên mở được; không có quyền sửa ⇒ chỉ xem, BR-GV-8).
import type { WorkDetail } from "@ai/contracts/pack-contracts";
import { todayVn } from "@ai/web-kit/date-math";
import { Button } from "@ai/web-kit/ui/kit/button";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@ai/web-kit/ui/kit/sheet";
import { Paperclip } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { Skeleton } from "~/components/ui/skeleton";
import { fetchWorkFileBlob } from "../api";
import { fmtDate } from "../lib/work-detail";
import { dueView } from "../lib/work-view";
import { useWorkDetail } from "../use-work";
import { WorkActions } from "./WorkActions";
import { WorkEditDialog } from "./WorkEditDialog";
import { WorkHistory } from "./WorkHistory";

function Person({ p }: { p: WorkDetail["assigner"] }) {
  const { t } = useTranslation();
  return <>{p.left ? t("contracts.workItems.row.left", { name: p.name }) : p.name}</>;
}

// Hộp «Xem» dùng chung (như tệp HĐ) nạp lười: chỉ tải khi bấm tệp lần đầu.
const FileViewerDialog = lazy(() =>
  import("~/components/shared/file-viewer/FileViewerDialog").then((m) => ({
    default: m.FileViewerDialog,
  })),
);

function Files({ d }: { d: WorkDetail }) {
  const { t } = useTranslation();
  const [viewing, setViewing] = useState<WorkDetail["files"][number] | null>(null);
  if (d.files.length === 0) return null;
  return (
    <section aria-labelledby="wk-files">
      <h3 id="wk-files" className="m-0 text-sm font-semibold">
        {t("contracts.workItems.dialog.files")}
      </h3>
      <ul className="m-0 mt-2 flex list-none flex-col gap-1 p-0">
        {d.files.map((f) => (
          <li key={f.id}>
            <Button
              variant="link"
              className="h-auto max-w-full justify-start gap-2 px-0 max-sm:min-h-11"
              onClick={() => setViewing(f)}
            >
              <Paperclip className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{f.name}</span>
            </Button>
          </li>
        ))}
      </ul>
      {viewing && (
        <Suspense fallback={null}>
          <FileViewerDialog
            open
            onClose={() => setViewing(null)}
            name={viewing.name}
            mime={viewing.mime}
            cacheKey={["work-file", d.id, viewing.id]}
            load={(signal) => fetchWorkFileBlob(d.id, viewing.id, viewing.mime, signal)}
          />
        </Suspense>
      )}
    </section>
  );
}

function Body({ d }: { d: WorkDetail }) {
  const { t } = useTranslation();
  const due = dueView(d, todayVn());
  return (
    <>
      <dl className="m-0 grid grid-cols-[6rem_1fr] gap-x-3 gap-y-2 text-sm">
        <dt className="text-dim">{t("contracts.workItems.row.assigner")}</dt>
        <dd className="m-0">
          <Person p={d.assigner} />
        </dd>
        <dt className="text-dim">{t("contracts.workItems.row.assignee")}</dt>
        <dd className="m-0">
          <Person p={d.assignee} />
        </dd>
        <dt className="text-dim">{t("contracts.workItems.dialog.due")}</dt>
        <dd className="tnum m-0">
          {fmtDate(d.due_date)}
          {due.kind === "late" && (
            <span className="font-semibold text-late">
              {" "}
              · {t("contracts.workItems.row.dueLate", { n: due.n })}
            </span>
          )}
        </dd>
        {d.status === "cancelled" && d.cancelled_by && (
          <>
            <dt className="text-dim">{t("contracts.workItems.detail.cancelledBy")}</dt>
            <dd className="m-0">
              <Person p={d.cancelled_by} />
            </dd>
          </>
        )}
      </dl>
      {d.description && (
        <section>
          <h3 className="m-0 text-sm font-semibold">{t("contracts.workItems.dialog.desc")}</h3>
          <p className="m-0 mt-1 whitespace-pre-wrap break-words text-sm">{d.description}</p>
        </section>
      )}
      <Files d={d} />
      <WorkHistory events={d.events} />
    </>
  );
}

export function WorkDetailSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const { t } = useTranslation();
  const q = useWorkDetail(id);
  const [editing, setEditing] = useState(false);
  const d = q.data;
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        closeLabel={t("contracts.common.close")}
        aria-describedby={undefined}
        className="w-full max-w-none sm:max-w-md"
        data-testid="work-detail"
      >
        <SheetHeader>
          {d && (
            <span className="tag self-start">{t(`contracts.workItems.status.${d.status}`)}</span>
          )}
          <SheetTitle className="break-words pr-8">
            {d ? d.title : t("contracts.workItems.detail.title")}
          </SheetTitle>
        </SheetHeader>
        <SheetBody className="flex flex-col gap-4 overflow-auto">
          {q.isPending && <Skeleton className="h-24 w-full" />}
          {q.isError && (
            <p role="alert" className="m-0 text-sm text-late">
              {t(
                (q.error as { code?: string }).code === "WORK_NOT_FOUND"
                  ? "contracts.workItems.detail.err.notFound"
                  : "contracts.workItems.detail.loadError",
              )}
            </p>
          )}
          {d && <Body d={d} />}
        </SheetBody>
        {d && (
          <SheetFooter>
            <WorkActions d={d} onEdit={() => setEditing(true)} />
          </SheetFooter>
        )}
        {d && editing && <WorkEditDialog d={d} onClose={() => setEditing(false)} />}
      </SheetContent>
    </Sheet>
  );
}
