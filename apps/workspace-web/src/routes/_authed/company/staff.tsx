// CR-196 A13 · route /company/staff — «Nhân viên & sơ đồ», tab ở `?tab=chart|members|titles`.
import { createFileRoute } from "@tanstack/react-router";
import { type CompanyTab, parseCompanyTab } from "~/features/company/lib/tabs";
import { StaffPage } from "~/features/company/pages/StaffPage";

export const Route = createFileRoute("/_authed/company/staff")({
  validateSearch: (search: Record<string, unknown>): { tab: CompanyTab } => ({
    tab: parseCompanyTab(search.tab),
  }),
  component: function CompanyStaffRoute() {
    const { tab } = Route.useSearch();
    return <StaffPage tab={tab} />;
  },
});
