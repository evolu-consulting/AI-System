// CR-196 · lát A2 · hub 0173: job_titles + person_titles — RLS cách ly công ty, ≤5 kiêm nhiệm, một chức danh chính,
// đổi tên ⇒ bản sao people_profiles.job_title đổi theo, xoá chính ⇒ NULL, backfill gộp hoa/thường (chạy lại an toàn), V5 = 0.
// DB Hub riêng (HUB_TEST_DATABASE_URL). Vai thử RLS: `set local role` trong transaction của owner.

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import postgres from "postgres";
import { runMigrations } from "./migrate";
import { runHubMigrations } from "./migrate-hub";
import { resetTestDb, withDatabase } from "./test-db";

const BASE = process.env.HUB_TEST_DATABASE_URL ?? process.env.TEST_DATABASE_URL;
if (!BASE)
  throw new Error("HUB_TEST_DATABASE_URL/TEST_DATABASE_URL chưa đặt — chạy `bun run keys:dev`");
const OWNER = process.env.HUB_TEST_DATABASE_URL ?? withDatabase(BASE, "ai_system_h1_test");
const owner = postgres(OWNER, { max: 1, onnotice: () => {} });

const id = (n: number) => `c196a200-0000-4000-8000-${String(n).padStart(12, "0")}`;
const T1 = id(1);
const T2 = id(2);
const u = (n: number) => id(100 + n);

const code = (p: PromiseLike<unknown>) =>
  p.then(
    () => "ok",
    (e: { code?: string }) => e.code ?? String(e),
  );

type Tx = postgres.TransactionSql;
/** Chạy `fn` dưới vai DB + scope/tenant (transaction-local). */
const as = <T>(role: string, scope: string, tenant: string, fn: (tx: Tx) => Promise<T>) =>
  owner.begin(async (tx) => {
    await tx.unsafe(`set local role ${role}`);
    await tx`select set_config('app.scope', ${scope}, true), set_config('app.tenant_id', ${tenant}, true), set_config('app.user_id', '', true)`;
    return fn(tx);
  }) as Promise<T>;

const newTitle = async (tenant: string, name: string) =>
  (
    await owner<
      { id: string }[]
    >`insert into hub.job_titles (tenant_id, name) values (${tenant}, ${name}) returning id`
  )[0]?.id as string;
const assign = (tenant: string, user: string, title: string, primary: boolean) =>
  owner`insert into hub.person_titles (tenant_id, user_id, title_id, is_primary) values (${tenant}, ${user}, ${title}, ${primary})`;
const jt = async (tenant: string, user: string) =>
  (
    await owner<
      { job_title: string | null }[]
    >`select job_title from hub.people_profiles where tenant_id = ${tenant} and user_id = ${user}`
  )[0]?.job_title;

beforeAll(async () => {
  await resetTestDb(OWNER);
  await runMigrations({ url: OWNER, appEnv: "test" });
  await runHubMigrations({ url: OWNER, appEnv: "test" });
}, 60_000);
afterAll(() => owner.end());

describe("RLS", () => {
  test("hub_rw / admin_rw chỉ thấy công ty của mình; admin_rw ghi đúng công ty", async () => {
    const a = await newTitle(T1, "RLS-A");
    const b = await newTitle(T2, "RLS-B");
    await assign(T1, u(1), a, true);
    await assign(T2, u(2), b, true);
    const names = (rows: { name: string }[]) => rows.map((r) => r.name).sort();
    const hub = await as(
      "hub_rw",
      "user",
      T1,
      (tx) => tx<{ name: string }[]>`select name from hub.job_titles where name like 'RLS-%'`,
    );
    expect(names(hub)).toEqual(["RLS-A"]);
    const hubP = await as("hub_rw", "user", T1, (tx) => tx`select 1 from hub.person_titles`);
    expect(hubP.length).toBe(1);
    const adm = await as(
      "admin_rw",
      "tenant",
      T2,
      (tx) => tx<{ name: string }[]>`select name from hub.job_titles where name like 'RLS-%'`,
    );
    expect(names(adm)).toEqual(["RLS-B"]);
    // admin_rw tenant T1 không chèn được hàng của T2; hub_rw không ghi được
    expect(
      await code(
        as(
          "admin_rw",
          "tenant",
          T1,
          (tx) => tx`insert into hub.job_titles (tenant_id, name) values (${T2}, 'RLS-X')`,
        ),
      ),
    ).toBe("42501");
    expect(
      await code(
        as(
          "hub_rw",
          "user",
          T1,
          (tx) => tx`insert into hub.job_titles (tenant_id, name) values (${T1}, 'RLS-Y')`,
        ),
      ),
    ).toBe("42501");
    expect(
      await code(
        as(
          "admin_rw",
          "tenant",
          T1,
          (tx) => tx`insert into hub.job_titles (tenant_id, name) values (${T1}, 'RLS-Z')`,
        ),
      ),
    ).toBe("ok");
  });
});

describe("luật chức danh", () => {
  test("tên: trim, 1..80, không trùng hoa/thường trong công ty (khác công ty được)", async () => {
    await newTitle(T1, "Giám đốc");
    expect(await code(newTitle(T1, "GIÁM ĐỐC"))).toBe("23505");
    expect(await code(newTitle(T2, "GIÁM ĐỐC"))).toBe("ok");
    expect(await code(newTitle(T1, " x"))).toBe("23514");
    expect(await code(newTitle(T1, "a".repeat(81)))).toBe("23514");
  });

  test("một chính mỗi người; kiêm nhiệm ≤ 5; xoá chức danh đang giữ bị chặn", async () => {
    const p1 = await newTitle(T1, "P-chinh-1");
    const p2 = await newTitle(T1, "P-chinh-2");
    await assign(T1, u(10), p1, true);
    expect(await code(assign(T1, u(10), p2, true))).toBe("23505");
    for (let i = 1; i <= 5; i++) await assign(T1, u(10), await newTitle(T1, `P-kn-${i}`), false);
    expect(await code(assign(T1, u(10), await newTitle(T1, "P-kn-6"), false))).toBe("23514");
    expect(await code(owner`delete from hub.job_titles where id = ${p1}`)).toBe("23503");
  });

  test("chức danh công ty khác ⇒ 23503; đổi title_id của một kiêm nhiệm khi đã đủ 5 vẫn được", async () => {
    const other = await newTitle(T2, "X-khac-cong-ty");
    expect(await code(assign(T1, u(11), other, true))).toBe("23503");
    const ids: string[] = [];
    for (let i = 1; i <= 5; i++) {
      const t = await newTitle(T1, `M-kn-${i}`);
      ids.push(t);
      await assign(T1, u(11), t, false);
    }
    const spare = await newTitle(T1, "M-spare");
    expect(
      await code(
        owner`update hub.person_titles set title_id = ${spare} where tenant_id = ${T1} and user_id = ${u(11)} and title_id = ${ids[0] as string}`,
      ),
    ).toBe("ok");
  });

  test("đổi tên ⇒ bản sao của người giữ chính đổi theo, người chỉ kiêm nhiệm không đổi", async () => {
    const t = await newTitle(T1, "KT cũ");
    const other = await newTitle(T1, "Khác");
    await assign(T1, u(20), t, true);
    await assign(T1, u(21), other, true);
    await assign(T1, u(21), t, false);
    expect(await jt(T1, u(20))).toBe("KT cũ");
    expect(await jt(T1, u(21))).toBe("Khác");
    await owner`update hub.job_titles set name = 'KT mới', updated_at = now() where id = ${t}`;
    expect(await jt(T1, u(20))).toBe("KT mới");
    expect(await jt(T1, u(21))).toBe("Khác");
  });

  test("xoá/đổi dòng chính ⇒ bản sao NULL / theo chức danh chính mới", async () => {
    const a = await newTitle(T1, "D-a");
    const b = await newTitle(T1, "D-b");
    await assign(T1, u(30), a, true);
    await assign(T1, u(30), b, false);
    expect(await jt(T1, u(30))).toBe("D-a");
    await owner`delete from hub.person_titles where tenant_id = ${T1} and user_id = ${u(30)} and title_id = ${a}`;
    expect(await jt(T1, u(30))).toBeNull();
    await owner`update hub.person_titles set is_primary = true where tenant_id = ${T1} and user_id = ${u(30)} and title_id = ${b}`;
    expect(await jt(T1, u(30))).toBe("D-b");
  });
});

describe("backfill + V5", () => {
  test("gộp «Kế toán»/«kế toán »; phổ biến nhất thắng, hoà ⇒ nhỏ nhất; chạy lại an toàn; V5 = 0", async () => {
    const T3 = id(3);
    const prof = (n: number, t: string | null) =>
      owner`insert into hub.people_profiles (tenant_id, user_id, job_title) values (${T3}, ${u(40 + n)}, ${t})`;
    await prof(0, "Kế toán");
    await prof(1, "kế toán ");
    await prof(2, "Kế toán");
    await prof(3, "Thủ quỹ");
    await prof(4, "thủ quỹ"); // hoà 1–1 ⇒ nhỏ nhất theo thứ tự chữ (chữ hoa trước): «Thủ quỹ»
    await prof(5, "   "); // chỉ khoảng trắng ⇒ không có chức danh, bản sao NULL
    await prof(6, null);
    const sql = readFileSync(
      new URL("../migrations-hub/0173_cr196_job_titles.sql", import.meta.url),
      "utf8",
    );
    const backfill = sql.split("--> statement-breakpoint").filter((s) => s.includes("-- BACKFILL"));
    expect(backfill.length).toBe(3);
    for (let run = 0; run < 2; run++) for (const s of backfill) await owner.unsafe(s);
    const titles = await owner<
      { name: string }[]
    >`select name from hub.job_titles where tenant_id = ${T3} order by name`;
    expect(titles.map((r) => r.name)).toEqual(["Kế toán", "Thủ quỹ"]);
    const prim =
      await owner`select 1 from hub.person_titles where tenant_id = ${T3} and is_primary`;
    expect(prim.length).toBe(5);
    expect(await jt(T3, u(41))).toBe("Kế toán");
    expect(await jt(T3, u(44))).toBe("Thủ quỹ");
    expect(await jt(T3, u(45))).toBeNull();
    // V5: bản sao = tên chức danh chính (kể cả người không có chức danh ⇒ NULL), toàn DB
    const [v5] = await owner<{ n: number }[]>`select count(*)::int as n from hub.people_profiles pp
      where pp.job_title is distinct from (select jt.name from hub.person_titles pt join hub.job_titles jt on jt.id = pt.title_id
        where pt.tenant_id = pp.tenant_id and pt.user_id = pp.user_id and pt.is_primary)
        `;
    expect(v5?.n).toBe(0);
  });
});
