// CR-196 A1 · BR-NQ-1..7 · Q4: admin.company_roles + users.company_role_id, trigger suy ra role (tenant_admin ⇔ perm_level=admin),
// user_area_levels, seed_company_roles, RLS, FK RESTRICT với app_roles.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import postgres from "postgres";
import { runMigrations } from "./migrate";
import { resetTestDb } from "./test-db";

const OWNER = process.env.TEST_DATABASE_URL;
const API = process.env.TEST_ADMIN_API_DATABASE_URL;
if (!OWNER || !API) throw new Error("TEST_DATABASE_URL/TEST_ADMIN_API_DATABASE_URL chưa đặt");

const ACME = "01900000-0000-7000-8000-0000000d1001";
const GLOBEX = "01900000-0000-7000-8000-0000000d1002";
const uid = (n: number) => `01900000-0000-7000-8000-0000000d11${String(n).padStart(2, "0")}`;
const [U_MEM, U_STAFF_ADM, U_PLAT, U_EXT, U_GLX] = [uid(1), uid(2), uid(3), uid(4), uid(5)];
const GRP = "01900000-0000-7000-8000-0000000d1201";
const APP_ROLE = "01900000-0000-7000-8000-0000000d1301";
const ORG = "01900000-0000-7000-8000-0000000d1401";

const owner = postgres(OWNER, { max: 1, onnotice: () => {} });
const api = postgres(API, { max: 1, onnotice: () => {} });
type Tx = postgres.TransactionSql;
class Rollback extends Error {}

async function run<T>(
  sql: postgres.Sql,
  setup: { scope?: string; tenant?: string; role?: string },
  fn: (tx: Tx) => Promise<T>,
): Promise<{ ok: T } | { code: string }> {
  let out: T | undefined;
  try {
    await sql.begin(async (tx) => {
      if (setup.role) await tx.unsafe(`set local role ${setup.role}`);
      if (setup.scope)
        await tx`select set_config('app.scope', ${setup.scope}, true), set_config('app.tenant_id', ${setup.tenant ?? ""}, true)`;
      out = await fn(tx);
      throw new Rollback();
    });
  } catch (e) {
    if (!(e instanceof Rollback)) return { code: (e as { code?: string }).code ?? "unknown" };
  }
  return { ok: out as T };
}
const own = <T>(fn: (tx: Tx) => Promise<T>) => run(owner, {}, fn);
const roleOf = async (tx: Tx, id: string) =>
  (await tx`select role from admin.users where id = ${id}`)[0]?.role as string;
const mkRole = async (tx: Tx, t: string, key: string, perm: string, staff = "view") =>
  (
    await tx`insert into admin.company_roles (tenant_id, key, name, contracts_level, staff_level, perm_level, task_level)
      values (${t}, ${key}, ${tx.json({ vi: key })}, 'write', ${staff}, ${perm}, 'assign') returning id`
  )[0]?.id as string;

beforeAll(async () => {
  await resetTestDb(OWNER);
  await runMigrations({ url: OWNER, appEnv: "test" });
  await owner.unsafe("alter table admin.tenants disable trigger tenants_seed_roles"); // trạng thái «trước» A20: chưa có nhóm
  await owner`insert into admin.tenants (id, key, name) values (${ACME}, 'acme', 'Acme'), (${GLOBEX}, 'globex', 'Globex')`;
  await owner`insert into admin.external_orgs (id, tenant_id, name) values (${ORG}, ${ACME}, 'NCC')`;
  await owner.unsafe("alter table admin.users disable trigger users_derive_role"); // người chưa có nhóm (trước mặc định 0044)
  await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role) values
    (${U_MEM}, ${ACME}, 'mem', 'x', 'Mem', 'member'), (${U_STAFF_ADM}, ${ACME}, 'sadm', 'x', 'SAdm', 'tenant_admin'),
    (${U_PLAT}, ${ACME}, 'plat', 'x', 'Plat', 'platform_admin'), (${U_GLX}, ${GLOBEX}, 'glx', 'x', 'Glx', 'member')`;
  await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, kind, external_org_id)
    values (${U_EXT}, ${ACME}, 'ext', 'x', 'Ext', 'member', 'external', ${ORG})`;
  await owner.unsafe("alter table admin.users enable trigger users_derive_role");
  await owner`insert into admin.groups (id, tenant_id, key, name) values (${GRP}, ${ACME}, 'c-owner', '{"vi":"G"}')`;
  await owner`insert into admin.app_roles (id, tenant_id, pack, key, name, level, group_id)
    values (${APP_ROLE}, ${ACME}, 'contracts', 'custom', '{"vi":"R"}', 'write', ${GRP})`;
});
afterAll(async () => {
  await api.end();
  await owner.end();
});

describe("CR-196 A1 · schema + RLS", () => {
  test("BR-NQ-1 · RLS: tenant này không thấy/không ghi nhóm tenant khác; hub_ro chỉ đọc", async () => {
    const r = await own(async (tx) => {
      await mkRole(tx, ACME, "a-one", "none");
      await mkRole(tx, GLOBEX, "g-one", "none");
      return true;
    });
    expect(r).toEqual({ ok: true });
    // dữ liệu thật cho các ca sau (ngoài rollback)
    await owner`insert into admin.company_roles (tenant_id, key, name) values (${ACME}, 'rls-a', '{"vi":"RLS A"}'), (${GLOBEX}, 'rls-g', '{"vi":"RLS G"}')`;
    const acme = { scope: "tenant", tenant: ACME };
    const seen = await run(api, acme, async (tx) =>
      (await tx`select tenant_id from admin.company_roles`).map((x) => x.tenant_id),
    );
    expect(seen).toEqual({ ok: [ACME] });
    const cross = await run(
      api,
      acme,
      (tx) =>
        tx`insert into admin.company_roles (tenant_id, key, name) values (${GLOBEX}, 'x', '{"vi":"X"}')`,
    );
    expect(cross).toEqual({ code: "42501" });
    const plat = await run(
      api,
      { scope: "platform" },
      async (tx) => (await tx`select 1 from admin.company_roles`).length,
    );
    expect(plat).toEqual({ ok: 2 });
    const hubIns = await own(async (tx) => {
      await tx.unsafe("set local role hub_ro");
      return tx`insert into admin.company_roles (tenant_id, key, name) values (${ACME}, 'h', '{"vi":"H"}')`;
    });
    expect(hubIns).toEqual({ code: "42501" });
    const hubSel = await own(async (tx) => {
      await tx.unsafe("set local role hub_ro");
      return (await tx`select 1 from admin.company_roles`).length;
    });
    expect(hubSel).toEqual({ ok: 2 });
  });

  test("BR-NQ-2 · CHECK: mức hợp lệ; is_default chỉ với manager|staff|viewer; tên không trùng hoa/thường", async () => {
    const bad = (cols: string, vals: unknown[]) =>
      own((tx) =>
        tx.unsafe(
          `insert into admin.company_roles (tenant_id, key, name, ${cols}) values ('${ACME}', 'k1', '{"vi":"K1"}', ${vals.map((v) => `'${v}'`).join(",")})`,
        ),
      );
    expect(await bad("contracts_level", ["owner"])).toEqual({ code: "23514" });
    expect(await bad("staff_level", ["none"])).toEqual({ code: "23514" });
    expect(await bad("perm_level", ["write"])).toEqual({ code: "23514" });
    expect(await bad("task_level", ["x"])).toEqual({ code: "23514" });
    expect(await bad("is_default", [true])).toEqual({ code: "23514" });
    const dup = await own(async (tx) => {
      await tx`insert into admin.company_roles (tenant_id, key, name) values (${ACME}, 'ten1', '{"vi":"Kế Toán"}')`;
      return tx`insert into admin.company_roles (tenant_id, key, name) values (${ACME}, 'ten2', '{"vi":"kế toán"}')`;
    });
    expect(dup).toEqual({ code: "23505" });
  });

  test("BR-NQ-6 · FK RESTRICT: xoá app_role đang được nhóm trỏ → 23503; nhóm tenant khác không trỏ được", async () => {
    const del = await own(async (tx) => {
      await tx`insert into admin.company_roles (tenant_id, key, name, contracts_role_id) values (${ACME}, 'fk1', '{"vi":"FK"}', ${APP_ROLE})`;
      return tx`delete from admin.app_roles where id = ${APP_ROLE}`;
    });
    expect(del).toEqual({ code: "23503" });
    const cross = await own(
      (tx) =>
        tx`insert into admin.company_roles (tenant_id, key, name, contracts_role_id) values (${GLOBEX}, 'fk2', '{"vi":"FK2"}', ${APP_ROLE})`,
    );
    expect(cross).toEqual({ code: "23503" });
  });
});

describe("CR-196 A1 · trigger suy ra role (Q4)", () => {
  test("gán nhóm có perm admin ⇒ tenant_admin; chỉ staff admin ⇒ member", async () => {
    const r = await own(async (tx) => {
      const pa = await mkRole(tx, ACME, "perm-adm", "admin");
      const sa = await mkRole(tx, ACME, "staff-adm", "none", "admin");
      await tx`update admin.users set company_role_id = ${pa} where id = ${U_MEM}`;
      const a = await roleOf(tx, U_MEM);
      await tx`update admin.users set company_role_id = ${sa} where id = ${U_STAFF_ADM}`;
      return [a, await roleOf(tx, U_STAFF_ADM)];
    });
    expect(r).toEqual({ ok: ["tenant_admin", "member"] });
  });

  test("đổi perm_level của nhóm ⇒ thành viên theo; platform_admin và người ngoài không đổi", async () => {
    const r = await own(async (tx) => {
      const g = await mkRole(tx, ACME, "follow", "none");
      await tx`update admin.users set company_role_id = ${g} where id in ${tx([U_MEM, U_PLAT])}`;
      const before = [await roleOf(tx, U_MEM), await roleOf(tx, U_PLAT)];
      await tx`update admin.company_roles set perm_level = 'admin' where id = ${g}`;
      const up = [await roleOf(tx, U_MEM), await roleOf(tx, U_PLAT)];
      await tx`update admin.company_roles set perm_level = 'none' where id = ${g}`;
      const down = await roleOf(tx, U_MEM);
      await tx`update admin.users set company_role_id = ${g} where id = ${U_EXT}`;
      const ext = await roleOf(tx, U_EXT);
      return { before, up, down, ext };
    });
    expect(r).toEqual({
      ok: {
        before: ["member", "platform_admin"],
        up: ["tenant_admin", "platform_admin"],
        down: "member",
        ext: "member",
      },
    });
  });

  test("INSERT user có company_role_id perm admin ⇒ role tenant_admin dù khai member", async () => {
    const r = await own(async (tx) => {
      const g = await mkRole(tx, ACME, "ins-adm", "admin");
      await tx`insert into admin.users (tenant_id, username, password_hash, display_name, role, company_role_id)
        values (${ACME}, 'newadm', 'x', 'New', 'member', ${g})`;
      return (await tx`select role from admin.users where username = 'newadm'`)[0]?.role;
    });
    expect(r).toEqual({ ok: "tenant_admin" });
  });

  test("FK kép: gán nhóm của tenant khác → 23503", async () => {
    const r = await own(async (tx) => {
      const g = await mkRole(tx, GLOBEX, "glx-role", "none");
      return tx`update admin.users set company_role_id = ${g} where id = ${U_MEM}`;
    });
    expect(r).toEqual({ code: "23503" });
  });
});

describe("CR-196 A1 · hàm", () => {
  test("seed_company_roles idempotent: lần 1 tạo 3, lần 2 tạo 0; mức đúng", async () => {
    const r = await own(async (tx) => {
      const a = (await tx`select admin.seed_company_roles(${GLOBEX}) as n`)[0]?.n;
      const b = (await tx`select admin.seed_company_roles(${GLOBEX}) as n`)[0]?.n;
      const rows =
        await tx`select key, contracts_level c, staff_level s, perm_level p, task_level t, name->>'vi' vi, name->>'en' en, is_default d, contracts_role_id cr
        from admin.company_roles where tenant_id = ${GLOBEX} and is_default order by key`;
      return { a, b, rows: rows.map((x) => ({ ...x })) };
    });
    expect(r).toEqual({
      ok: {
        a: 3,
        b: 0,
        rows: [
          {
            key: "manager",
            c: "admin",
            s: "admin",
            p: "admin",
            t: "all",
            vi: "Quản lý",
            en: "Manager",
            d: true,
            cr: null,
          },
          {
            key: "staff",
            c: "write",
            s: "view",
            p: "none",
            t: "assign",
            vi: "Nhân viên",
            en: "Staff",
            d: true,
            cr: null,
          },
          {
            key: "viewer",
            c: "read",
            s: "view",
            p: "none",
            t: "own",
            vi: "Chỉ xem",
            en: "Viewer",
            d: true,
            cr: null,
          },
        ],
      },
    });
  });

  test("user_area_levels trả mức của người; không nhóm / sai tenant ⇒ 0 hàng; hub_ro gọi được", async () => {
    const r = await own(async (tx) => {
      const g =
        await tx`insert into admin.company_roles (tenant_id, key, name, contracts_level, staff_level, perm_level, task_level)
        values (${ACME}, 'lv', '{"vi":"LV"}', 'read', 'admin', 'none', 'all') returning id`;
      await tx`update admin.users set company_role_id = ${g[0]?.id} where id = ${U_MEM}`;
      const ok = await tx`select * from admin.user_area_levels(${ACME}, ${U_MEM})`;
      const none = await tx`select * from admin.user_area_levels(${ACME}, ${U_STAFF_ADM})`;
      const wrong = await tx`select * from admin.user_area_levels(${GLOBEX}, ${U_MEM})`;
      await tx.unsafe("set local role hub_ro");
      const viaHub = await tx`select * from admin.user_area_levels(${ACME}, ${U_MEM})`;
      return {
        ok: ok.map((x) => ({ ...x })),
        none: none.length,
        wrong: wrong.length,
        hub: viaHub.length,
      };
    });
    expect(r).toEqual({
      ok: {
        ok: [{ contracts: "read", staff: "admin", perm: "none", task: "all" }],
        none: 0,
        wrong: 0,
        hub: 1,
      },
    });
  });
});

describe("CR-196 A1 fix · khoá, NULL, ghi thẳng role, seed", () => {
  test("đồng thời: tx A gán người vào nhóm R rồi giữ; tx B đổi R.perm_level ⇒ sau khi cả hai commit role = giá trị suy ra", async () => {
    const U_CC = uid(9);
    await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role)
      values (${U_CC}, ${ACME}, 'concur', 'x', 'Concur', 'member')`;
    const R = (
      await owner`insert into admin.company_roles (tenant_id, key, name, perm_level) values (${ACME}, 'concur', '{"vi":"Concur"}', 'none') returning id`
    )[0]?.id as string;
    const a = postgres(OWNER, { max: 1, onnotice: () => {} });
    const b = postgres(OWNER, { max: 1, onnotice: () => {} });
    let release: () => void = () => {};
    const gate = new Promise<void>((r) => {
      release = r;
    });
    let aLocked: () => void = () => {};
    const aReady = new Promise<void>((r) => {
      aLocked = r;
    });
    try {
      const txA = a.begin(async (tx) => {
        await tx`update admin.users set company_role_id = ${R} where id = ${U_CC}`;
        aLocked();
        await gate;
      });
      await aReady;
      const txB = b.begin(async (tx) => {
        await tx`update admin.company_roles set perm_level = 'admin' where id = ${R}`;
      });
      release();
      await Promise.all([txA, txB]);
      const [row] = await owner`select role from admin.users where id = ${U_CC}`;
      expect(row?.role).toBe("tenant_admin");
    } finally {
      await a.end();
      await b.end();
    }
  });

  test("company_role_id = NULL ⇒ role giữ nguyên (quyết định A1)", async () => {
    const r = await own(async (tx) => {
      const g = await mkRole(tx, ACME, "nullcase", "admin");
      await tx`update admin.users set company_role_id = ${g} where id = ${U_MEM}`;
      await tx`update admin.users set company_role_id = null where id = ${U_MEM}`;
      return roleOf(tx, U_MEM);
    });
    expect(r).toEqual({ ok: "tenant_admin" });
  });

  test("ghi thẳng role trên người có nhóm không perm admin ⇒ vẫn member", async () => {
    const r = await own(async (tx) => {
      const g = await mkRole(tx, ACME, "direct", "none");
      await tx`update admin.users set company_role_id = ${g} where id = ${U_MEM}`;
      await tx`update admin.users set role = 'tenant_admin' where id = ${U_MEM}`;
      return roleOf(tx, U_MEM);
    });
    expect(r).toEqual({ ok: "member" });
  });

  test("seed_company_roles: tên «Quản lý» đã bị nhóm khác chiếm ⇒ 23505 (không bỏ qua im lặng)", async () => {
    const r = await own(async (tx) => {
      await tx`insert into admin.company_roles (tenant_id, key, name) values (${GLOBEX}, 'custom-ql', '{"vi":"Quản lý"}')`;
      return tx`select admin.seed_company_roles(${GLOBEX})`;
    });
    expect(r).toEqual({ code: "23505" });
  });
});
