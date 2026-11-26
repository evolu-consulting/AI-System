// CR-196 A9 (M5) · migration 0044: INSERT người nội bộ không kèm nhóm quyền ⇒ trigger gán «Quản lý»/«Nhân viên».
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import postgres from "postgres";
import { runMigrations } from "./migrate";
import { resetTestDb } from "./test-db";

const OWNER = process.env.TEST_DATABASE_URL;
if (!OWNER) throw new Error("TEST_DATABASE_URL chưa đặt");

const T = "01900000-0000-7000-8000-0000000d4401";
const ORG = "01900000-0000-7000-8000-0000000d4402";
const owner = postgres(OWNER, { max: 1, onnotice: () => {} });

beforeAll(async () => {
  await resetTestDb(OWNER);
  await runMigrations({ url: OWNER, appEnv: "test" });
  await owner`insert into admin.tenants (id, key, name) values (${T}, 'd44', 'D44')`;
  await owner`insert into admin.external_orgs (id, tenant_id, name) values (${ORG}, ${T}, 'NCC')`;
});
afterAll(async () => {
  await owner.end();
});

const keyOf = async (name: string) =>
  (
    await owner`select cr.key, u.role from admin.users u left join admin.company_roles cr
      on cr.tenant_id = u.tenant_id and cr.id = u.company_role_id where u.username = ${name}`
  )[0];

describe("CR-196 A9 · users_derive_role mặc định (0044)", () => {
  test("INSERT tenant_admin không nhóm ⇒ «manager»; member ⇒ «staff»; người ngoài và platform giữ nguyên", async () => {
    await owner`insert into admin.users (tenant_id, username, password_hash, display_name, role)
      values (${T}, 'adm', 'h', 'A', 'tenant_admin'), (${T}, 'mem', 'h', 'M', 'member')`;
    await owner`insert into admin.users (tenant_id, username, password_hash, display_name, role, kind, external_org_id)
      values (${T}, 'ext', 'h', 'E', 'member', 'external', ${ORG})`;
    const pt = (await owner`select id from admin.tenants where key = 'platform'`)[0]?.id;
    const platformId =
      pt ??
      (await owner`insert into admin.tenants (key, name) values ('platform', 'P') returning id`)[0]
        ?.id;
    await owner`insert into admin.users (tenant_id, username, password_hash, display_name, role)
      values (${platformId}, 'evolu', 'h', 'P', 'platform_admin')`;
    expect(await keyOf("adm")).toEqual({ key: "manager", role: "tenant_admin" });
    expect(await keyOf("mem")).toEqual({ key: "staff", role: "member" });
    expect(await keyOf("ext")).toEqual({ key: null, role: "member" });
    expect(await keyOf("evolu")).toEqual({ key: null, role: "platform_admin" });
  });
});
