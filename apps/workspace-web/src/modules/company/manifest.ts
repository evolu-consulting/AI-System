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
  // Điện thoại không có thanh bên: hai màn CÔNG TY vào qua menu tài khoản (nhãn trùng thanh bên).
  accountMenu: [
    {
      to: `${B}/staff`,
      labelKey: "company.nav.staff",
      icon: Network,
      testId: "acct-company-staff",
      mobileOnly: true,
    },
    {
      to: `${B}/roles`,
      labelKey: "company.nav.roles",
      icon: ShieldCheck,
      testId: "acct-company-roles",
      mobileOnly: true,
    },
  ],
};
