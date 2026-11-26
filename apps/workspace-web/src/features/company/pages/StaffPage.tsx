// CR-196 A13 · /company/staff — «Nhân viên & sơ đồ»: ba tab (Sơ đồ tổ chức · Nhân viên · Chức danh), trạng thái ở `?tab=`.
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { OrgChartPage } from "~/features/org-chart/pages/OrgChartPage";
import { COMPANY_TABS, type CompanyTab } from "../lib/tabs";
import { StaffTab } from "../staff/StaffTab";
import { TitlesTab } from "../titles/TitlesTab";

const tabCls =
  "-mb-px border-b-2 px-3 py-2.5 text-body max-sm:min-h-11 border-transparent text-dim aria-[current=page]:border-act aria-[current=page]:font-semibold aria-[current=page]:text-ink";

export function StaffPage({ tab }: { tab: CompanyTab }) {
  const { t } = useTranslation();
  return (
    <div data-testid="company-staff">
      <nav
        aria-label={t("company.nav.staff")}
        data-testid="company-tabs"
        className="mb-4 flex gap-1 border-b border-rule"
      >
        {COMPANY_TABS.map((k) => (
          <Link
            key={k}
            to="/company/staff"
            search={{ tab: k }}
            className={tabCls}
            aria-current={tab === k ? "page" : undefined}
            data-testid={`company-tab-${k}`}
          >
            {t(`company.tabs.${k}`)}
          </Link>
        ))}
      </nav>
      {tab === "chart" ? <OrgChartPage embedded /> : null}
      {tab === "members" ? <StaffTab /> : null}
      {tab === "titles" ? <TitlesTab /> : null}
    </div>
  );
}
