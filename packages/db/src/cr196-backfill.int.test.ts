// CR-196 A4 · Q3/Q4: migration 0042 backfill nhóm quyền công ty + scripts/verify/cr196-perms.sql.
// Dựng dữ liệu "trước" (company_role_id NULL) rồi chạy lại đúng SQL của 0042 trên DB đã migrate.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";
import { runMigrations } from "./migrate";
import { resetTestDb } from "./test-db";

const OWNER = process.env.TEST_DATABASE_URL;
if (!OWNER) throw new Error("TEST_DATABASE_URL chưa đặt");

const A = "01900000-0000-7000-8000-0000000e1001"; // có Hợp đồng
const B = "01900000-0000-7000-8000-0000000e1002"; // không có Hợp đồng
const id = (k: number, n: number) =>
  `01900000-0000-7000-8000-0000000e${k}${String(n).padStart(3, "0")}`;
const G = {
  owner: id(2, 1),
  editor: id(2, 2),
  viewer: id(2, 3),
  cust: id(2, 4),
  know: id(2, 5),
  gb: id(2, 6),
  cm: id(2, 7),
};
const AR = {
  cm: id(3, 6),
  owner: id(3, 1),
  editor: id(3, 2),
  viewer: id(3, 3),
  cust: id(3, 4),
  know: id(3, 5),
};
const U = {
  ta: id(1, 1),
  ow: id(1, 2),
  ed: id(1, 3),
  vw: id(1, 4),
  cu: id(1, 5),
  tie: id(1, 6),
  multi: id(1, 7),
  ng: id(1, 8),
  plat: id(1, 9),
  ext: id(1, 10),
  btad: id(1, 11),
  bmem: id(1, 12),
  cmu: id(1, 13),
  itad: id(1, 14),
};
const ORG = id(4, 1);

const owner = postgres(OWNER, { max: 1, onnotice: () => {} });
const SQL0042 = readFileSync(
  join(import.meta.dir, "../migrations/0042_cr196_company_roles_backfill.sql"),
  "utf8",
);
const VERIFY = readFileSync(
  join(import.meta.dir, "../../../scripts/verify/cr196-perms.sql"),
  "utf8",
);

type Row = Record<string, unknown>;
/** Chạy các câu P1, V và R1 của scripts/verify (bỏ câu psql gexec) thành map chk → hàng đầu. */
async function verify(): Promise<Record<string, Row>> {
  await owner.unsafe("drop view if exists pg_temp.cr196_eff, pg_temp.cr196_ct");
  const out: Record<string, Row> = {};
  for (const raw of VERIFY.split(/;\s*\n|\\gexec\s*\n/)) {
    const q = raw
      .split("\n")
      .filter((l) => !l.trim().startsWith("--"))
      .join("\n")
      .trim();
    if (!q || q.includes("gexec")) continue;
    const r = (await owner.unsafe(q))[0];
    if (r?.chk) out[r.chk as string] = r;
  }
  return out;
}
const asRole = async (username: string) =>
  (
    await owner`select u.role, cr.key as ckey, cr.name->>'vi' as cname, cr.contracts_level as lvl, cr.perm_level as perm, cr.contracts_role_id as crid
      from admin.users u left join admin.company_roles cr on cr.tenant_id = u.tenant_id and cr.id = u.company_role_id
      where u.username = ${username}`
  )[0] as {
    role: string;
    ckey: string | null;
    cname: string | null;
    lvl: string | null;
    perm: string | null;
    crid: string | null;
  };

let before: Record<string, Row>;

beforeAll(async () => {
  await resetTestDb(OWNER);
  await runMigrations({ url: OWNER, appEnv: "test" });
  await owner.unsafe("alter table admin.tenants disable trigger tenants_seed_roles"); // trạng thái «trước» A20: chưa có nhóm
  await owner`insert into admin.tenants (id, key, name) values (${A}, 'acme', 'Acme'), (${B}, 'bravo', 'Bravo')`;
  await owner`insert into admin.external_orgs (id, tenant_id, name) values (${ORG}, ${A}, 'NCC')`;
  await owner`insert into admin.features (key, name) values
    ('contracts-read', '{"vi":"r"}'), ('contracts-write', '{"vi":"w"}'), ('contracts-admin', '{"vi":"a"}'), ('knowledge-read', '{"vi":"kr"}')
    on conflict (key) do nothing`;
  await owner`insert into admin.feature_entitlements (feature_id, tenant_id) select id, ${A} from admin.features where key like 'contracts-%'`;
  const grp = (gid: string, t: string, key: string, vi: string, en: string) =>
    owner`insert into admin.groups (id, tenant_id, key, name) values (${gid}, ${t}, ${key}, ${owner.json({ vi, en })})`;
  await grp(
    G.owner,
    A,
    "contracts-owner",
    "Sổ Hợp Tác – Toàn quyền",
    "Contract Book – Full access",
  );
  await grp(G.editor, A, "contracts-editor", "Đội biên tập của tôi", "Mine");
  await grp(G.viewer, A, "contracts-viewer", "Sổ Hợp Tác – Chỉ xem", "Contract Book – View only");
  await grp(G.cust, A, "ke-toan", "Kế toán", "Accounting");
  await grp(G.cm, A, "qlhd", "Quản lý hợp đồng", "Mine");
  await grp(
    G.know,
    A,
    "knowledge-owner",
    "Tài liệu nội bộ – Toàn quyền",
    "Internal Documents – Full access",
  );
  await grp(G.gb, B, "contracts-owner", "Sếp B", "Boss B");
  const ar = (
    aid: string,
    pack: string,
    key: string,
    vi: string,
    en: string,
    level: string,
    gid: string,
    def: boolean,
  ) =>
    owner`insert into admin.app_roles (id, tenant_id, pack, key, name, level, group_id, is_default)
      values (${aid}, ${A}, ${pack}, ${key}, ${owner.json({ vi, en })}, ${level}, ${gid}, ${def})`;
  await ar(
    AR.owner,
    "contracts",
    "owner",
    "Sổ Hợp Tác – Toàn quyền",
    "Contract Book – Full access",
    "admin",
    G.owner,
    true,
  );
  await ar(
    AR.editor,
    "contracts",
    "editor",
    "Đội biên tập của tôi",
    "Mine",
    "write",
    G.editor,
    true,
  );
  await ar(
    AR.viewer,
    "contracts",
    "viewer",
    "Sổ Hợp Tác – Chỉ xem",
    "Contract Book – View only",
    "read",
    G.viewer,
    true,
  );
  await ar(AR.cust, "contracts", "ke-toan", "Kế toán", "Accounting", "write", G.cust, false);
  await ar(AR.cm, "contracts", "qlhd", "Quản lý hợp đồng", "Mine", "read", G.cm, false);
  await ar(
    AR.know,
    "knowledge",
    "owner",
    "Tài liệu nội bộ – Toàn quyền",
    "Internal Documents – Full access",
    "admin",
    G.know,
    true,
  );
  // grants cộng dồn theo mức
  await owner`insert into admin.feature_grants (tenant_id, feature_id, group_id)
    select ${A}, f.id, x.g from admin.features f join (values
      ('contracts-read', ${G.owner}::uuid), ('contracts-write', ${G.owner}::uuid), ('contracts-admin', ${G.owner}::uuid),
      ('contracts-read', ${G.editor}::uuid), ('contracts-write', ${G.editor}::uuid),
      ('contracts-read', ${G.viewer}::uuid),
      ('contracts-read', ${G.cust}::uuid), ('contracts-write', ${G.cust}::uuid),
      ('contracts-read', ${G.cm}::uuid),
      ('knowledge-read', ${G.know}::uuid)) as x(k, g) on x.k = f.key`;
  // Trạng thái «trước backfill»: người chưa có nhóm quyền (trigger mặc định 0044 tạm tắt).
  await owner.unsafe("alter table admin.users disable trigger users_derive_role");
  const mem = (uid: string, t: string, name: string, role: string) =>
    owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role) values (${uid}, ${t}, ${name}, 'x', ${name}, ${role})`;
  await mem(U.ta, A, "ta", "tenant_admin");
  for (const k of ["ow", "ed", "vw", "cu", "tie", "multi", "ng"] as const)
    await mem(U[k], A, k, "member");
  await mem(U.plat, A, "plat", "platform_admin");
  await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, kind, external_org_id)
    values (${U.ext}, ${A}, 'ext', 'x', 'ext', 'member', 'external', ${ORG})`;
  await mem(U.btad, B, "btad", "tenant_admin");
  await mem(U.cmu, A, "cmu", "member");
  await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, active) values (${U.itad}, ${A}, 'itad', 'x', 'itad', 'tenant_admin', false)`;
  await mem(U.bmem, B, "bmem", "member");
  await owner.unsafe("alter table admin.users enable trigger users_derive_role");
  const gm = (gid: string, u: string) =>
    owner`insert into admin.group_members (tenant_id, group_id, user_id) values (${A}, ${gid}, ${u})`;
  await gm(G.owner, U.ta);
  await gm(G.owner, U.ow);
  await gm(G.editor, U.ed);
  await gm(G.viewer, U.vw);
  await gm(G.cust, U.cu);
  await gm(G.editor, U.tie);
  await gm(G.cust, U.tie);
  await gm(G.viewer, U.multi);
  await gm(G.cm, U.cmu);
  await gm(G.editor, U.multi);
  before = await verify();
});
afterAll(async () => {
  await owner.end();
});

describe("CR-196 A4 · backfill 0042", () => {
  test("P1 · tenant_admin không thuộc contracts-owner trong công ty có Hợp đồng ⇒ RAISE, không đổi gì", async () => {
    const extra = id(1, 50);
    let msg = "";
    try {
      await owner.begin(async (tx) => {
        await tx.unsafe("alter table admin.users disable trigger users_derive_role");
        await tx`insert into admin.users (id, tenant_id, username, password_hash, display_name, role) values (${extra}, ${A}, 'orphan', 'x', 'o', 'tenant_admin')`;
        await tx.unsafe("alter table admin.users enable trigger users_derive_role");
        await tx.unsafe(SQL0042);
      });
    } catch (e) {
      msg = (e as Error).message;
    }
    expect(msg).toContain("P1");
    expect(msg).not.toContain("orphan");
    expect((await owner`select count(*)::int n from admin.company_roles`)[0]?.n).toBe(0);
    expect(String(before.P1?.n)).toBe("0");
  });

  test("Q3 · chạy backfill: mỗi loại người vào đúng nhóm; role giữ nguyên; platform + người ngoài không nhóm", async () => {
    await owner.unsafe(SQL0042);
    const exp: Record<string, [string, string]> = {
      ta: ["manager", "tenant_admin"],
      ow: ["contract-manager", "member"],
      cmu: ["ct-qlhd", "member"],
      itad: ["manager", "tenant_admin"],
      ed: ["staff", "member"],
      vw: ["viewer", "member"],
      cu: ["ct-ke-toan", "member"],
      tie: ["ct-ke-toan", "member"],
      multi: ["staff", "member"],
      ng: ["no-contracts", "member"],
      btad: ["manager", "tenant_admin"],
      bmem: ["staff", "member"],
    };
    for (const [u, [ckey, role]] of Object.entries(exp)) {
      const r = await asRole(u);
      expect({ u, ckey: r.ckey, role: r.role }).toEqual({ u, ckey, role });
    }
    expect((await asRole("plat")).ckey).toBeNull();
    expect((await asRole("ext")).ckey).toBeNull();
    const ow = await asRole("ow");
    expect([ow.cname, ow.lvl, ow.perm, ow.crid]).toEqual([
      "Quản lý hợp đồng",
      "admin",
      "none",
      AR.owner,
    ]);
    expect((await asRole("cmu")).cname).toBe("Quản lý hợp đồng (qlhd)");
    expect(
      (
        await owner`select task_level from admin.company_roles where tenant_id = ${A} and key = 'contract-manager'`
      )[0]?.task_level,
    ).toBe("assign");
    const ng = await asRole("ng");
    expect([ng.cname, ng.lvl, ng.crid]).toEqual(["Không dùng Hợp đồng", "none", null]);
    const cu = await asRole("cu");
    expect([cu.cname, cu.lvl, cu.crid]).toEqual(["Kế toán", "write", AR.cust]);
    const mgr =
      await owner`select contracts_role_id from admin.company_roles where tenant_id = ${A} and key = 'manager'`;
    expect(mgr[0]?.contracts_role_id).toBe(AR.owner);
    const bnone =
      await owner`select count(*)::int n from admin.company_roles where tenant_id = ${B} and key in ('contract-manager', 'no-contracts')`;
    expect(bnone[0]?.n).toBe(0);
  });

  test("Q4 · V1 băm trước = sau; V2 = V3 = V4 = 0", async () => {
    const after = await verify();
    for (const k of ["V1_group_members", "V1_feature_grants", "V1_users_role_active"])
      expect({ k, h: after[k]?.h, n: after[k]?.n }).toEqual({
        k,
        h: before[k]?.h,
        n: before[k]?.n,
      });
    expect([after.V2?.n, after.V3?.n, after.V4?.n].map(String)).toEqual(["0", "0", "0"]);
    expect(String(after.V4_inactive?.n)).toBe("1");
    expect([after.R1_user_grants?.n, after.R1_group_no_app_role?.n].map(String)).toEqual([
      "0",
      "0",
    ]);
    expect(String(after.R1_multi_group?.n)).toBe("2");
  });

  test("idempotent · chạy lại không đổi nhóm, không tạo thêm hàng, hash giữ nguyên", async () => {
    const snap = async () =>
      (
        await owner`select (select count(*)::int from admin.company_roles) as roles,
        (select md5(string_agg(id::text || coalesce(company_role_id::text, ''), ',' order by id)) from admin.users) as h`
      )[0];
    const s1 = await snap();
    await owner.unsafe(SQL0042);
    expect(await snap()).toEqual(s1);
    expect((await verify()).V1_users_role_active?.h).toBe(before.V1_users_role_active?.h);
  });

  test("rename · «Toàn quyền» → «Quản lý» chỉ khi còn là tên mặc định", async () => {
    const g = async (gid: string) =>
      (
        await owner`select name->>'vi' as vi, name->>'en' as en from admin.groups where id = ${gid}`
      )[0];
    expect(await g(G.owner)).toEqual({ vi: "Sổ Hợp Tác – Quản lý", en: "Contract Book – Manager" });
    expect(await g(G.know)).toEqual({
      vi: "Tài liệu nội bộ – Quản lý",
      en: "Internal Documents – Manager",
    });
    expect(await g(G.editor)).toEqual({ vi: "Đội biên tập của tôi", en: "Mine" });
    expect(await g(G.gb)).toEqual({ vi: "Sếp B", en: "Boss B" });
    const ar = async (aid: string) =>
      (await owner`select name->>'vi' as vi from admin.app_roles where id = ${aid}`)[0]?.vi;
    expect(await ar(AR.owner)).toBe("Sổ Hợp Tác – Quản lý");
    expect(await ar(AR.know)).toBe("Tài liệu nội bộ – Quản lý");
    expect(await ar(AR.editor)).toBe("Đội biên tập của tôi");
  });
});
