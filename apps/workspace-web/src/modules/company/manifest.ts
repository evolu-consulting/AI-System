// CR-196 A13 · manifest module CÔNG TY: nhóm menu ĐẦU TIÊN của thanh bên, dưới `/company`.
// Không có gói (không `requires`): hiện cho mọi người nội bộ của công ty, ẩn với người ngoài (`internalOnly`); quyền từng màn do server kiểm theo mức Nhóm quyền.
import { Network, ShieldCheck } from "lucide-react";
import { basePathOf } from "~/shared/kernel/app-path";
import type { ModuleManifest } from "~/shared/kernel/module-manifest";

const KEY = "company";
const B = basePathOf(KEY);

export const companyManifest: ModuleManifest = {
  key: KEY,
  basePath: B,
  home: `${B}/staff`,
  internalOnly: true,
  groupLabelKey: "company.nav.group",
  order: 5,
  nav: [
    {
      to: `${B}/staff`,
      labelKey: "company.nav.staff",
      icon: Network,
      testId: "nav-company-staff",
      bottom: false,
    },
    {
      to: `${B}/roles`,
      labelKey: "company.nav.roles",
      icon: ShieldCheck,
      testId: "nav-company-roles",
      bottom: false,
    },
  ],
  // CR-201: điện thoại vào hai màn này qua ô «Thêm» của thanh dưới (cùng nguồn `nav`), không còn ở menu tài khoản.
};
