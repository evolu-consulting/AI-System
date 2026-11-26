// CR-196 A9 · hiệu năng danh sách nhân viên: 500 người ⇒ MỘT câu SQL cố định (không phụ thuộc số hàng), p95 < 150 ms.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { createDb, withScope } from "@ai/db";
import { cloneMigratedTestDb, migrateFullTest } from "@ai/db/test-db";
import postgres from "postgres";
import { listStaff } from "./staff.repo";

const OWNER = process.env.TEST_DATABASE_URL;
const API = process.env.TEST_ADMIN_API_DATABASE_URL;
if (!OWNER || !API) throw new Error("TEST_DATABASE_URL/TEST_ADMIN_API_DATABASE_URL chưa đặt");

const T = "01900000-0000-7000-8000-0000000a9001";
const N = 500;
const owner = postgres(OWNER, { max: 1, onnotice: () => {} });
const db = createDb(API, { max: 4 });

beforeAll(async () => {
  await cloneMigratedTestDb(OWNER, { key: "full", migrate: migrateFullTest });
  await owner`insert into admin.tenants (id, key, name) values (${T}, 'a9perf', 'P')`;
  await owner`select admin.seed_company_roles(${T}::uuid)`;
  await owner`insert into admin.users (tenant_id, username, password_hash, display_name, role, email, company_role_id)
    select ${T}, 'u' || g, 'h', 'Người ' || g, 'member', 'u' || g || '@p.test',
      (select id from admin.company_roles where tenant_id = ${T} and key = 'staff') from generate_series(1, ${N}) g`;
  await owner`insert into hub.job_titles (tenant_id, name) values (${T}, 'Chuyên viên')`;
  await owner`insert into hub.person_titles (tenant_id, user_id, title_id, is_primary)
    select ${T}, u.id, (select id from hub.job_titles where tenant_id = ${T}), true from admin.users u where u.tenant_id = ${T}`;
  await owner`analyze admin.users`;
});
afterAll(async () => {
  await db.close();
  await owner.end();
});

/** Đếm số lần `tx.execute` — danh sách phải đúng MỘT câu dù 10 hay 500 hàng. */
async function run(limit: number, q?: string) {
  let n = 0;
  const t0 = performance.now();
  const r = await withScope(db, { kind: "tenant", tenantId: T }, (tx) => {
    const spy = new Proxy(tx, {
      get: (o, k) =>
        k === "execute"
          ? (...a: Parameters<typeof o.execute>) => {
              n++;
              return o.execute(...a);
            }
          : Reflect.get(o, k),
    });
    return listStaff(spy, T, { limit, offset: 0, q }, true);
  });
  return { r, n, ms: performance.now() - t0 };
}

describe("CR-196 A9 · staff.perf", () => {
  test("500 người: một câu SQL cho trang 10 và trang 200; tìm q; p95 < 150 ms", async () => {
    const small = await run(10);
    const big = await run(200);
    expect([small.n, big.n]).toEqual([1, 1]);
    expect(small.r.total).toBe(N);
    expect(big.r.items.length).toBe(200);
    expect(big.r.items[0]?.title_primary?.name).toBe("Chuyên viên");
    expect((await run(50, "Người 42")).n).toBe(1);
    const ms: number[] = [];
    for (let i = 0; i < 20; i++) ms.push((await run(50, i % 2 ? "Người 4" : undefined)).ms);
    ms.sort((a, b) => a - b);
    expect(ms[Math.ceil(ms.length * 0.95) - 1] ?? 0).toBeLessThan(150);
  });
});
