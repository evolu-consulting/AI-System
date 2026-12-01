// CR-196 A1 · DTO đợt A: giới hạn BR-CD-1/2, BR-NQ-2, mức 4 khu vực, /auth/me company.
import { describe, expect, test } from "bun:test";
import { MeSchema } from "./auth";
import {
  AreaLevelsSchema,
  COMPANY_AREA_ERRORS,
  CompanyRoleCreateSchema,
  CompanyRoleUpdateSchema,
  JobTitleCreateSchema,
  OffboardRequestSchema,
  PersonTitlesSchema,
  StaffCreateSchema,
} from "./company";

const U = (n: number) => `01900000-0000-7000-8000-0000000000${String(n).padStart(2, "0")}`;
const levels = { contracts: "write", staff: "view", perm: "none", task: "assign" } as const;

describe("CR-196 · company DTO", () => {
  test("AreaLevels: mức lạ bị từ chối, trường thừa bị từ chối", () => {
    expect(AreaLevelsSchema.safeParse(levels).success).toBe(true);
    expect(AreaLevelsSchema.safeParse({ ...levels, perm: "write" }).success).toBe(false);
    expect(AreaLevelsSchema.safeParse({ ...levels, extra: 1 }).success).toBe(false);
  });

  test("BR-CD-2 · PersonTitles: kiêm nhiệm ≤ 5, không trùng, không trùng chính, cần chính", () => {
    const ids = [1, 2, 3, 4, 5, 6, 7].map(U);
    expect(PersonTitlesSchema.safeParse({ primary: ids[0], extras: ids.slice(1, 6) }).success).toBe(
      true,
    );
    expect(PersonTitlesSchema.safeParse({ primary: ids[0], extras: ids.slice(1, 7) }).success).toBe(
      false,
    );
    expect(
      PersonTitlesSchema.safeParse({ primary: ids[0], extras: [ids[1], ids[1]] }).success,
    ).toBe(false);
    expect(PersonTitlesSchema.safeParse({ primary: ids[0], extras: [ids[0]] }).success).toBe(false);
    expect(PersonTitlesSchema.safeParse({ primary: null, extras: [ids[1]] }).success).toBe(false);
    expect(PersonTitlesSchema.safeParse({ primary: null, extras: [] }).success).toBe(true);
  });

  test("BR-CD-1 · tên chức danh ≤ 80, trim, không rỗng", () => {
    expect(JobTitleCreateSchema.parse({ name: "  Kế toán  " }).name).toBe("Kế toán");
    expect(JobTitleCreateSchema.safeParse({ name: "x".repeat(81) }).success).toBe(false);
    expect(JobTitleCreateSchema.safeParse({ name: "   " }).success).toBe(false);
  });

  test("Nhóm quyền: tạo cần tên + mức; sửa cần version và ít nhất một trường", () => {
    expect(CompanyRoleCreateSchema.safeParse({ name: { vi: "Kế toán" }, levels }).success).toBe(
      true,
    );
    expect(CompanyRoleCreateSchema.safeParse({ name: { vi: "" }, levels }).success).toBe(false);
    expect(CompanyRoleUpdateSchema.safeParse({ version: 1 }).success).toBe(false);
    expect(CompanyRoleUpdateSchema.safeParse({ version: 1, levels }).success).toBe(true);
    expect(CompanyRoleUpdateSchema.safeParse({ levels }).success).toBe(false);
  });

  test("Nhân viên: username không có '@', hạ chữ thường, email bắt buộc (CR-197 Q1)", () => {
    const base = { display_name: "Phạm Trang", role_id: U(1), email: "trang@a.vn" };
    expect(StaffCreateSchema.parse({ ...base, username: "Trang.Pham" }).username).toBe(
      "trang.pham",
    );
    expect(StaffCreateSchema.safeParse({ ...base, username: "a@b" }).success).toBe(false);
    expect(StaffCreateSchema.safeParse({ ...base, username: "trang", email: "x" }).success).toBe(
      false,
    );
    const { email: _e, ...noEmail } = base;
    expect(StaffCreateSchema.safeParse({ ...noEmail, username: "trang" }).success).toBe(false);
    expect(StaffCreateSchema.safeParse({ ...base, username: "trang", email: null }).success).toBe(
      false,
    );
  });

  test("Cho nghỉ: cần người nhận", () => {
    expect(OffboardRequestSchema.safeParse({}).success).toBe(false);
    expect(OffboardRequestSchema.safeParse({ receiver_id: U(2) }).success).toBe(true);
  });

  test("/auth/me: khối company tuỳ chọn và đúng dạng", () => {
    const me = {
      id: U(1),
      tenant: { id: U(2), key: "acme", name: "Acme" },
      username: "an",
      display_name: "An",
      email: null,
      role: "member",
      locale: "vi",
      must_change_password: false,
      totp_enabled: false,
      totp_enabled_at: null,
      backup_codes_left: 0,
    };
    expect(MeSchema.safeParse(me).success).toBe(true);
    expect(
      MeSchema.safeParse({ ...me, company: { role_id: U(3), role_name: "Quản lý", levels } })
        .success,
    ).toBe(true);
    expect(MeSchema.safeParse({ ...me, company: { role_id: U(3), levels } }).success).toBe(false);
  });

  test("mã lỗi: ROLE_DERIVED 422, LAST_* 409, ROLE_IN_USE 409, ABOVE_CEILING 422", () => {
    expect(COMPANY_AREA_ERRORS.ROLE_DERIVED).toBe(422);
    expect(COMPANY_AREA_ERRORS.LAST_PERM_ADMIN).toBe(409);
    expect(COMPANY_AREA_ERRORS.LAST_STAFF_ADMIN).toBe(409);
    expect(COMPANY_AREA_ERRORS.ROLE_IN_USE).toBe(409);
    expect(COMPANY_AREA_ERRORS.ABOVE_CEILING).toBe(422);
  });
});
