// CR-196 A13 · tầng parse/ánh xạ: payload `/auth/me` có khối `company` ⇒ mức quản trị; phiên thiếu khối ⇒ lấy từ `/auth/me`.
import { describe, expect, test } from "bun:test";
import { MeSchema } from "@ai/contracts/auth";
import { companyLevelsOf } from "./company-levels";
import { resolveCompany } from "./me-api";

const company = {
  role_id: "11111111-1111-4111-8111-111111111111",
  role_name: "Quản lý",
  levels: { contracts: "admin", staff: "admin", perm: "admin", task: "all" },
};
const me = {
  id: "22222222-2222-4222-8222-222222222222",
  tenant: { id: "33333333-3333-4333-8333-333333333333", key: "acme", name: "Acme" },
  username: "an",
  display_name: "An",
  email: null,
  role: "member",
  locale: "vi",
  theme: "light",
  must_change_password: false,
  totp_enabled: false,
  totp_enabled_at: null,
  backup_codes_left: 0,
  company,
};

describe("me.company → useCompanyLevels", () => {
  test("payload /auth/me có company ⇒ MeSchema giữ khối và mức là quản trị", () => {
    const parsed = MeSchema.parse(me);
    const lv = companyLevelsOf(resolveCompany(parsed.company, undefined));
    expect(lv.canStaffAdmin).toBe(true);
    expect(lv.canPermAdmin).toBe(true);
    expect(lv.roleName).toBe("Quản lý");
  });
  test("phiên đăng nhập/refresh không có company ⇒ dùng khối đọc từ /auth/me, chưa đọc ⇒ fail-closed", () => {
    const { company: _drop, ...grantUser } = me;
    const parsed = MeSchema.parse(grantUser);
    expect(companyLevelsOf(resolveCompany(parsed.company, undefined)).canStaffAdmin).toBe(false);
    expect(companyLevelsOf(resolveCompany(parsed.company, company as never)).canStaffAdmin).toBe(
      true,
    );
  });
});
