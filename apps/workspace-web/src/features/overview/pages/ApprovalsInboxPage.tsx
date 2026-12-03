// CR-126 · «Việc của tôi» (/contracts/approvals): MỘT hộp việc — duyệt HĐ + ký (`GET /my-work`) và bước yêu cầu/quy trình/phiếu
// (`GET /me/review-tasks`, gồm run con). Mỗi dòng: việc nào · bước nào · mở. Rỗng ⇒ nói vì sao + bước kế.

import { Button } from "@ai/web-kit/ui/kit/button";
import { PageHeader } from "@ai/web-kit/ui/kit/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@ai/web-kit/ui/kit/tabs";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Panel } from "~/components/shared/layout";
import { Skeleton } from "~/components/ui/skeleton";
import { AssignDialog } from "~/features/work-items/components/AssignDialog";
import { WorkDetailSheet } from "~/features/work-items/components/WorkDetailSheet";
import { WorkTabPanel } from "~/features/work-items/components/WorkTabPanel";
import { useWorkViewer } from "~/features/work-items/use-work";
import { InboxChips, InboxRowList } from "../components/InboxRowList";
import { useInbox } from "../hooks/use-inbox";
import { filterInbox, type InboxFilter, inboxRows } from "../lib/inbox";

/** Tab «Chờ tôi duyệt / ký»: hộp duyệt như cũ (CR-126). */
function ApprovalsBody() {
  const { t } = useTranslation();
  const { work, requests, itemByTask, count } = useInbox();
  const [filter, setFilter] = useState<InboxFilter>("all");
  const all = inboxRows({
    approvals: work.data?.approvals ?? [],
    signing: work.data?.signing ?? [],
    inbox: work.data?.inbox ?? [],
    requests: requests.kind === "list" ? requests.items : [],
    itemByTask,
    signTag: t("contracts.waiting.signTag"),
    now: Date.now(),
  });
  const shown = filterInbox(all, filter);
  const loading = work.isPending || requests.kind === "loading";
  return (
    <>
      {loading ? (
        <Skeleton className="h-24 w-full" />
      ) : work.isError || requests.kind === "error" ? (
        <p role="alert" className="text-sm text-late" data-testid="requests-waiting-error">
          {t("contracts.approvalsPage.loadError")}
        </p>
      ) : count === 0 ? (
        <Panel className="px-6 py-10 text-center">
          <div data-testid="approvals-empty">
            <p className="text-body font-semibold">{t("contracts.approvalsPage.emptyTitle")}</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-dim">
              {t("contracts.approvalsPage.emptyBody")}
            </p>
            <Link
              to="/contracts/list"
              className="tap-target mt-4 text-sm font-medium text-act hover:underline"
            >
              {t("contracts.approvalsPage.emptyNext")}
            </Link>
          </div>
        </Panel>
      ) : (
        <Panel>
          <InboxChips value={filter} onChange={setFilter} />
          <InboxRowList rows={shown} />
        </Panel>
      )}
    </>
  );
}

const WORK_TABS = ["assigned", "given", "department", "company"] as const;
type Tab = "approve" | (typeof WORK_TABS)[number];

export function ApprovalsInboxPage() {
  const { t } = useTranslation();
  const viewer = useWorkViewer();
  const [tab, setTab] = useState<Tab>("approve");
  const [assigning, setAssigning] = useState(false);
  // Chi tiết việc theo URL `?task=<id>`: link chuông mở thẳng được, tải lại trang vẫn giữ.
  const { task } = useSearch({ from: "/_authed/contracts/approvals" });
  const navigate = useNavigate();
  const openTask = (id: string | undefined) =>
    void navigate({ to: "/contracts/approvals", search: id ? { task: id } : {} });
  // Tab hiện theo người xem (máy chủ quyết); chưa biết ⇒ chỉ tab duyệt (đã có sẵn).
  const tabs: Tab[] = ["approve", ...WORK_TABS.filter((k) => viewer.data?.tabs.includes(k))];
  return (
    <div data-testid="approvals-inbox">
      <PageHeader
        className="mb-5"
        title={t("contracts.approvalsPage.title")}
        description={t("contracts.approvalsPage.subtitle")}
        primary={
          <Button onClick={() => setAssigning(true)}>{t("contracts.workItems.assign")}</Button>
        }
      />
      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
        <TabsList
          aria-label={t("contracts.workItems.tabs.label")}
          className="mb-3 self-start max-sm:w-full max-sm:flex-wrap"
        >
          {tabs.map((k) => (
            <TabsTrigger key={k} value={k}>
              {t(`contracts.workItems.tabs.${k}`)}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="approve">
          <ApprovalsBody />
        </TabsContent>
        {WORK_TABS.map((k) => (
          <TabsContent key={k} value={k}>
            <WorkTabPanel tab={k} onOpen={openTask} />
          </TabsContent>
        ))}
      </Tabs>
      {assigning && <AssignDialog open onClose={() => setAssigning(false)} />}
      {task && <WorkDetailSheet id={task} onClose={() => openTask(undefined)} />}
    </div>
  );
}
