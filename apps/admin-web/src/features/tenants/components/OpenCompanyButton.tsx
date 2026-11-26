// CR-196 #7 · nút «Mở CÔNG TY» ở banner trang công ty: sang workspace-web `/company/staff`, chuyển phiên bằng mã một lần
// như bộ chuyển app (app catalog key `contracts` = web gộp workspace-web).
import { Button } from "@ai/web-kit/ui/kit/button";
import { useTranslation } from "react-i18next";
import { fetchMyApps, openApp } from "@/features/shell/hooks/use-apps";

export const COMPANY_STAFF_PATH = "/company/staff";

export function OpenCompanyButton() {
  const { t } = useTranslation();
  const open = async () => {
    const app = (await fetchMyApps()).find((a) => a.key === "contracts");
    if (app) await openApp(app, COMPANY_STAFF_PATH, true);
  };
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className="shrink-0"
      data-testid="tenant-admin-open-company"
      onClick={() => void open()}
    >
      {t("tenants.openCompany")}
    </Button>
  );
}
