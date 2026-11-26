// CR-139 · Q13 · «Sơ đồ tổ chức» (/contracts/org): CR-142 sơ đồ cây (organization chart) Công ty → phòng → phòng con; bấm thẻ ⇒ thành viên, tìm ⇒ nhảy tới phòng; ai trong công ty cũng xem, chỉ xem.

import { Button } from "@ai/web-kit/ui/kit/button";
import { PageHeader } from "@ai/web-kit/ui/kit/page-header";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Panel } from "~/components/shared/layout";
import { Skeleton } from "~/components/ui/skeleton";
import { OrgTabs } from "~/features/org/components/OrgTabs";
import { fetchOrgChart, orgChartKey } from "../api";
import { EditChartButton } from "../components/EditChartButton";
import { OrgChartBody } from "../components/OrgChartBody";

/** `embedded` (CR-196): nằm trong tab «Sơ đồ tổ chức» của CÔNG TY ⇒ không vẽ thanh tab cũ. */
export function OrgChartPage({ embedded = false }: { embedded?: boolean } = {}) {
  const { t } = useTranslation();
  const q = useQuery({
    queryKey: orgChartKey,
    queryFn: ({ signal }) => fetchOrgChart(signal),
    retry: false,
    staleTime: 60_000,
  });
  return (
    <div data-testid="org-chart">
      {embedded ? null : <OrgTabs active="chart" />}
      <PageHeader
        className="mb-5"
        title={t("contracts.orgChart.title")}
        description={t("contracts.orgChart.lead")}
        primary={<EditChartButton />}
      />
      {q.isPending ? (
        <Skeleton className="h-24 w-full" />
      ) : q.isError ? (
        <Panel className="px-6 py-8 text-center">
          <p role="alert" className="text-sm text-late" data-testid="org-error">
            {t("contracts.orgChart.loadError")}
          </p>
          <Button variant="outline" className="mt-3" onClick={() => void q.refetch()}>
            {t("contracts.orgChart.retry")}
          </Button>
        </Panel>
      ) : (q.data?.departments.length ?? 0) === 0 ? (
        <Panel className="px-6 py-10 text-center">
          <div data-testid="org-empty">
            <p className="text-body font-semibold">{t("contracts.orgChart.emptyTitle")}</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-dim">
              {t("contracts.orgChart.emptyBody")}
            </p>
          </div>
        </Panel>
      ) : (
        <OrgChartBody departments={q.data?.departments ?? []} />
      )}
    </div>
  );
}
