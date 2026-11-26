// CR-196 A13 · tab của «Nhân viên & sơ đồ»: `?tab=chart|members|titles`, mặc định `chart` (khớp CR-189: Sơ đồ đứng đầu).
export const COMPANY_TABS = ["chart", "members", "titles"] as const;
export type CompanyTab = (typeof COMPANY_TABS)[number];

export const parseCompanyTab = (v: unknown): CompanyTab =>
  COMPANY_TABS.find((t) => t === v) ?? "chart";
