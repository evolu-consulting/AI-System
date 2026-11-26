// CR-196 A20: trigger admin.tenants ⇒ 3 nhóm mặc định cho mọi công ty thường.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import postgres from "postgres";
import { runMigrations } from "./migrate";
import { resetTestDb } from "./test-db";

const OWNER = process.env.TEST_DATABASE_URL;
if (!OWNER) throw new Error("TEST_DATABASE_URL chưa đặt");
const T1 = "01900000-0000-7000-8000-0000000e2001";
const T2 = "01900000-0000-7000-8000-0000000e2002";
const owner = postgres(OWNER, { max: 1, onnotice: () => {} });
const keys = async (t: string) =>
  (await owner`select key from admin.company_roles where tenant_id = ${t} order by key`).map(
    (r) => r.key,
  );

beforeAll(async () => {
  await resetTestDb(OWNER);
  await runMigrations({ url: OWNER, appEnv: "test" });
});
afterAll(async () => {
  await owner.end();
});

describe("CR-196 A20 · tenant mới tự có nhóm mặc định", () => {
  test("INSERT tenant thô ⇒ 3 nhóm mặc định", async () => {
    await owner`insert into admin.tenants (id, key, name) values (${T1}, 'a20-acme', 'Acme')`;
    expect(await keys(T1)).toEqual(["manager", "staff", "viewer"]);
  });
  test("tenant platform ⇒ không có nhóm", async () => {
    await owner`insert into admin.tenants (id, key, name) values (${T2}, 'platform', 'Platform') on conflict do nothing`;
    const id = (await owner`select id from admin.tenants where key = 'platform'`)[0]?.id as string;
    expect(await keys(id)).toEqual([]);
  });
  test("seed lại idempotent, không nhân đôi", async () => {
    const r = await owner`select admin.seed_company_roles(${T1}) as n`;
    expect(r[0]?.n).toBe(0);
    expect(await keys(T1)).toEqual(["manager", "staff", "viewer"]);
  });
});
