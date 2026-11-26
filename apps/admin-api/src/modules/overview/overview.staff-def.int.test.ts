// CR-196 #8 · G1: Tổng quan đếm «nhân viên» và «chưa đăng nhập» cùng định nghĩa với workspace (company/staff.repo STATUS_SQL).
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { createDb, withScope } from "@ai/db";
import { cloneMigratedTestDb, migrateFullTest } from "@ai/db/test-db";
import postgres from "postgres";
import { neverLoggedIn, tenantCounts } from "./overview.repo";

const OWNER = process.env.TEST_DATABASE_URL;
if (!OWNER) throw new Error("TEST_DATABASE_URL chưa đặt");
const owner = postgres(OWNER, { max: 1, onnotice: () => {} });
const db = createDb(OWNER, { max: 2 });
const T = "01900000-0000-7000-8000-00000000c196";
const org = "01900000-0000-7000-8000-00000000c19f";

beforeAll(async () => {
  await cloneMigratedTestDb(OWNER, { key: "full", migrate: migrateFullTest });
  await owner`insert into admin.tenants (id, key, name) values (${T}, 'cr196ov', 'CR196 OV')`;
  await owner`insert into admin.external_orgs (id, tenant_id, name) values (${org}, ${T}, 'Đối tác')`;
  const u = (n: string, extra: string) =>
    owner.unsafe(`insert into admin.users
    (tenant_id, username, password_hash, display_name, role, ${extra.split("|")[0]}) values
    ('${T}', '${n}', 'h', '${n}', 'member', ${extra.split("|")[1]})`);
  await u("new1", "must_change_password|true"); // chưa đăng nhập thật
  await u("fresh", "must_change_password|false"); // chưa đăng nhập nhưng đã đổi mật khẩu = «Đang làm»
  await u("logged", "last_login_at|now()");
  await owner.unsafe(`insert into admin.users (tenant_id, username, password_hash, display_name, role, active)
    values ('${T}', 'left1', 'h', 'left1', 'member', false)`);
  await owner.unsafe(`insert into admin.users (tenant_id, username, password_hash, display_name, role, kind, external_org_id)
    values ('${T}', 'ext1', 'h', 'ext1', 'member', 'external', '${org}')`);
});
afterAll(async () => {
  await owner.end();
});

describe("Tổng quan · định nghĩa nhân viên", () => {
  test("đếm chỉ nhân viên nội bộ đang làm; chưa đăng nhập = phải đổi mật khẩu + chưa từng đăng nhập", async () => {
    const c = await withScope(db, { kind: "tenant", tenantId: T }, (tx) => tenantCounts(tx, T));
    expect(c.active_users).toBe(3); // new1, fresh, logged — không tính left1, ext1
    expect(c.never_total).toBe(1);
    const rows = await withScope(db, { kind: "tenant", tenantId: T }, (tx) =>
      neverLoggedIn(tx, T, 5),
    );
    expect(rows.map((r) => r.username)).toEqual(["new1"]);
  });
});
