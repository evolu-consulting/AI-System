// CR-196 Q12 · migration 0047: cờ «từng là quản trị công ty» — điền dữ liệu cũ (3 nguồn) + trigger users_derive_role.
// Dựng dữ liệu "trước" (cờ false) rồi chạy lại đúng SQL của 0047 trên DB đã migrate.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";
import { runMigrations } from "./migrate";
import { resetTestDb } from "./test-db";

const OWNER = process.env.TEST_DATABASE_URL;
if (!OWNER) throw new Error("TEST_DATABASE_URL chưa đặt");

const id = (k: number, n: number) =>
  `01900000-0000-7000-8000-0000000f${k}${String(n).padStart(3, "0")}`;
const T = id(1, 1);
const T2 = id(1, 2);
const ORG = id(1, 3);
const U = {
  cur: id(2, 1),
  audAfter: id(2, 2),
  audBefore: id(2, 3),
  grpBefore: id(2, 4),
  grpAfter: id(2, 5),
  weird: id(2, 6),
  never: id(2, 7),
  crossTenant: id(2, 8),
  other: id(2, 9),
  ext: id(2, 10),
};
const owner = postgres(OWNER, { max: 1, onnotice: () => {} });
const SQL0047 = readFileSync(
  join(import.meta.dir, "../migrations/0047_cr196_was_company_admin.sql"),
  "utf8",
);
let padm = "";
let lower = "";
let padm2 = "";

const flag = async (u: string) =>
  (await owner`select was_company_admin as f from admin.users where id = ${u}`)[0]?.f as boolean;
type Json = Parameters<typeof owner.json>[0];
const audit = (tenant: string, user: string, o: { before?: Json; after?: Json; summary?: Json }) =>
  owner`insert into admin.audit_log (tenant_id, action, entity, entity_id, entity_name, before, after, summary)
    values (${tenant}, 'update', 'user', ${user}, 'x', ${o.before === undefined ? null : owner.json(o.before)},
      ${o.after === undefined ? null : owner.json(o.after)}, ${owner.json(o.summary ?? {})})`;

/** Nhật ký cũ: nguồn 2 (before/after.role), nguồn 3 (đổi nhóm), JSON lạ, id không phải uuid, tenant khác, đối tác. */
async function seedAudit() {
  await audit(T, U.audAfter, { before: { role: "member" }, after: { role: "tenant_admin" } });
  await audit(T, U.audBefore, { before: { role: "tenant_admin" }, after: { role: "member" } });
  await audit(T, U.grpBefore, {
    summary: { company_role: { id: lower }, before: { company_role: { id: padm } } },
  });
  await audit(T, U.grpAfter, {
    summary: { company_role: { id: padm.toUpperCase() }, before: { company_role: null } },
  });
  await audit(T, U.weird, { before: "tenant_admin", after: [1, "tenant_admin"], summary: [] });
  await audit(T, U.weird, {
    before: 5,
    summary: { company_role: { id: "khong-phai-uuid" }, before: { company_role: "x" } },
  });
  await audit(T, U.weird, { summary: { company_role: { id: 12 }, before: 7 } });
  await audit(T, U.never, {
    before: { role: "member" },
    after: { role: "member" },
    summary: { company_role: { id: lower } },
  });
  // Dòng nhật ký mang tenant khác ⇒ không tính cho người của A (dù id nhóm là nhóm quản trị của A).
  await audit(T2, U.crossTenant, {
    after: { role: "tenant_admin" },
    summary: { company_role: { id: padm } },
  });
  await audit(T, U.ext, { after: { role: "tenant_admin" } });
}

beforeAll(async () => {
  await resetTestDb(OWNER);
  await runMigrations({ url: OWNER, appEnv: "test" });
  await owner`insert into admin.tenants (id, key, name) values (${T}, 'w47a', 'A'), (${T2}, 'w47b', 'B')`;
  await owner`insert into admin.external_orgs (id, tenant_id, name) values (${ORG}, ${T}, 'NCC')`;
  const mk = async (t: string, key: string, perm: string) =>
    (
      await owner`insert into admin.company_roles (tenant_id, key, name, contracts_level, staff_level, perm_level, task_level)
        values (${t}, ${key}, jsonb_build_object('vi', ${key}::text), 'read', 'view', ${perm}, 'own') returning id`
    )[0]?.id as string;
  padm = await mk(T, "padm", "admin");
  lower = await mk(T, "lower", "none");
  padm2 = await mk(T2, "padm2", "admin");
  const mkUser = (u: string, t: string, name: string, role: string) =>
    owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, company_role_id)
      values (${u}, ${t}, ${name}, 'h', ${name}, 'member', ${role})`;
  await mkUser(U.cur, T, "cur", padm);
  for (const [u, n] of [
    [U.audAfter, "aud_after"],
    [U.audBefore, "aud_before"],
    [U.grpBefore, "grp_before"],
    [U.grpAfter, "grp_after"],
    [U.weird, "weird"],
    [U.never, "never"],
    [U.crossTenant, "cross"],
  ] as const)
    await mkUser(u, T, n, lower);
  await mkUser(U.other, T2, "other", padm2);
  await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, kind, external_org_id)
    values (${U.ext}, ${T}, 'ext', 'h', 'e', 'member', 'external', ${ORG})`;
  await seedAudit();
  // «Trước migration»: cờ false cho mọi người (cột cờ không thuộc danh sách cột của trigger nên không kích hoạt gì).
  await owner`update admin.users set was_company_admin = false`;
});
afterAll(async () => {
  await owner.end();
});

describe("CR-196 Q12 · điền dữ liệu cũ (0047)", () => {
  test("3 nguồn bật cờ; JSON lạ, id không phải uuid, tenant khác, đối tác, người chưa từng là quản trị ⇒ không bật, không lỗi", async () => {
    const meta = (await owner`select config_version as v from admin.config_meta where id = 1`)[0]
      ?.v;
    const rows = async () =>
      (await owner`select id, version, updated_at from admin.users order by id`).map((r) => ({
        ...r,
      }));
    const ver = await rows();
    await owner.unsafe(SQL0047);
    expect(await flag(U.cur)).toBe(true); // nguồn 1: role hiện tại
    expect(await flag(U.audAfter)).toBe(true); // nguồn 2: after.role
    expect(await flag(U.audBefore)).toBe(true); // nguồn 2: before.role
    expect(await flag(U.grpBefore)).toBe(true); // nguồn 3: nhóm cũ có perm admin
    expect(await flag(U.grpAfter)).toBe(true); // nguồn 3: nhóm mới (id viết hoa) có perm admin
    expect(await flag(U.other)).toBe(true); // công ty khác, role hiện tại
    for (const u of [U.weird, U.never, U.crossTenant, U.ext]) expect(await flag(u)).toBe(false);
    // không đổi version, updated_at, config
    expect(await rows()).toEqual(ver);
    expect(
      (await owner`select config_version as v from admin.config_meta where id = 1`)[0]?.v,
    ).toBe(meta);
  });
  test("chạy lại an toàn: kết quả không đổi, cờ đã bật không bị tắt", async () => {
    const rows = async () =>
      (await owner`select id, was_company_admin from admin.users order by id`).map((r) => ({
        ...r,
      }));
    const before = await rows();
    await owner.unsafe(SQL0047);
    expect(await rows()).toEqual(before);
  });
  test("hub_ro không đọc được cột cờ", async () => {
    const r =
      await owner`select has_column_privilege('hub_ro', 'admin.users', 'was_company_admin', 'SELECT') as ok`;
    expect(r[0]?.ok).toBe(false);
  });
});

describe("CR-196 Q12 · trigger users_derive_role đặt cờ", () => {
  const ins = async (name: string, role: string, group: string | null) => {
    const r =
      await owner`insert into admin.users (tenant_id, username, password_hash, display_name, role, company_role_id)
      values (${T}, ${name}, 'h', ${name}, ${role}, ${group}) returning id`;
    return r[0]?.id as string;
  };
  test("INSERT: tenant_admin không nhóm hoặc nhóm quản trị ⇒ bật; member hoặc nhóm thường ⇒ không", async () => {
    expect(await flag(await ins("t_adm", "tenant_admin", null))).toBe(true);
    expect(await flag(await ins("t_grp", "member", padm))).toBe(true);
    expect(await flag(await ins("t_mem", "member", null))).toBe(false);
    expect(await flag(await ins("t_low", "member", lower))).toBe(false);
  });
  test("UPDATE đổi sang nhóm thường: role về member nhưng cờ vẫn bật, version không đổi; đổi tiếp vẫn không tắt", async () => {
    const u = await ins("t_demote", "member", padm);
    const v = (await owner`select version from admin.users where id = ${u}`)[0]?.version;
    await owner`update admin.users set company_role_id = ${lower} where id = ${u}`;
    const r = (
      await owner`select role, version, was_company_admin as f from admin.users where id = ${u}`
    )[0];
    expect({ role: r?.role, f: r?.f, version: r?.version }).toEqual({
      role: "member",
      f: true,
      version: v,
    });
    await owner`update admin.users set company_role_id = ${lower}, role = 'member' where id = ${u}`;
    expect(await flag(u)).toBe(true);
  });
  test("người Evolu (platform_admin) và người ngoài không bị bật cờ", async () => {
    const pt = (await owner`select id from admin.tenants where key = 'platform'`)[0]?.id;
    const platformId =
      pt ??
      (await owner`insert into admin.tenants (key, name) values ('platform', 'P') returning id`)[0]
        ?.id;
    const p = (
      await owner`insert into admin.users (tenant_id, username, password_hash, display_name, role)
        values (${platformId}, 'evolu47', 'h', 'P', 'platform_admin') returning id`
    )[0]?.id as string;
    expect(await flag(p)).toBe(false);
    expect(await flag(U.ext)).toBe(false);
  });
});

describe("CR-196 Q12 · đổi perm_level của nhóm (trigger company_roles_follow_perm)", () => {
  const mkRole = async (key: string, perm: string) =>
    (
      await owner`insert into admin.company_roles (tenant_id, key, name, contracts_level, staff_level, perm_level, task_level)
        values (${T}, ${key}, jsonb_build_object('vi', ${key}::text), 'read', 'view', ${perm}, 'own') returning id`
    )[0]?.id as string;
  const mem = async (name: string, group: string) =>
    (
      await owner`insert into admin.users (tenant_id, username, password_hash, display_name, role, company_role_id)
        values (${T}, ${name}, 'h', ${name}, 'member', ${group}) returning id`
    )[0]?.id as string;
  test("hạ ⇒ thành viên giữ cờ; người không thuộc nhóm không bị ảnh hưởng", async () => {
    const g = await mkRole("tmpg", "admin");
    const a = await mem("t_g1", g);
    const b = await mem("t_g2", lower);
    await owner`update admin.company_roles set perm_level = 'none' where id = ${g}`;
    expect((await owner`select role from admin.users where id = ${a}`)[0]?.role).toBe("member");
    expect(await flag(a)).toBe(true);
    expect(await flag(b)).toBe(false);
  });
  test("nâng ⇒ thành viên thành tenant_admin và được bật cờ", async () => {
    const g2 = await mkRole("tmpg2", "none");
    const c = await mem("t_g3", g2);
    expect(await flag(c)).toBe(false);
    await owner`update admin.company_roles set perm_level = 'admin' where id = ${g2}`;
    expect((await owner`select role from admin.users where id = ${c}`)[0]?.role).toBe(
      "tenant_admin",
    );
    expect(await flag(c)).toBe(true);
  });
});

const T3 = id(3, 1);
const T4 = id(3, 2);
const V = {
  early: id(4, 1),
  late: id(4, 2),
  elsewhere: id(4, 3),
  viaDeleted: id(4, 4),
  viaOtherTenant: id(4, 5),
  odd: id(4, 6),
  bystander: id(4, 7),
};
const gdel = id(5, 1); // nhóm đã xoá (chỉ còn nhật ký)
const gother = id(5, 2); // nhóm quản trị của công ty khác (chỉ còn nhật ký)
const cfg = (t: string, role: string, summary: Json) =>
  owner`insert into admin.audit_log (tenant_id, action, entity, entity_id, entity_name, summary)
    values (${t}, 'update', 'config', ${role}, 'r', ${owner.json(summary)})`;
const levels = (perm: string) => ({ contracts: "read", staff: "view", perm, task: "own" });
const mkRole = async (key: string, perm: string) =>
  (
    await owner`insert into admin.company_roles (tenant_id, key, name, contracts_level, staff_level, perm_level, task_level)
      values (${T3}, ${key}, jsonb_build_object('vi', ${key}::text), 'read', 'view', ${perm}, 'own') returning id`
  )[0]?.id as string;
const mkUser = (u: string, name: string, grp: string) =>
  owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, company_role_id)
    values (${u}, ${T3}, ${name}, 'h', ${name}, 'member', ${grp})`;
const userAudit = (u: string, summary: Json) =>
  owner`insert into admin.audit_log (tenant_id, action, entity, entity_id, entity_name, summary)
    values (${T3}, 'update', 'user', ${u}, 'x', ${owner.json(summary)})`;

async function seedSource4() {
  await owner`insert into admin.tenants (id, key, name) values (${T3}, 'w47c', 'C'), (${T4}, 'w47d', 'D')`;
  const gdown = await mkRole("gdown", "admin");
  const gplain = await mkRole("gplain", "none");
  await mkUser(V.early, "early", gdown);
  await mkUser(V.elsewhere, "elsewhere", gplain);
  await mkUser(V.bystander, "bystander", gplain);
  await owner`update admin.company_roles set perm_level = 'none' where id = ${gdown}`; // hạ (trigger đặt cờ cho người ĐANG ở nhóm)
  await owner`update admin.users set was_company_admin = false`;
  await cfg(T3, gdown, {
    kind: "company_role",
    before: { levels: levels("admin") },
    after: { levels: levels("none") },
  });
  await mkUser(V.late, "late", gdown); // vào nhóm sau khi nhóm bị hạ
  // nhóm đã xoá: create/delete ghi summary.levels; người cũ có nhật ký đổi nhóm trỏ tới nhóm đó
  await cfg(T3, gdel, { kind: "company_role", levels: levels("admin") });
  await mkUser(V.viaDeleted, "viadel", gplain);
  await userAudit(V.viaDeleted, {
    company_role: { id: gplain },
    before: { company_role: { id: gdel } },
  });
  // nhóm của công ty khác trùng id: nhật ký ở T4 không tính cho người của T3
  await owner`insert into admin.audit_log (tenant_id, action, entity, entity_id, entity_name, summary)
    values (${T4}, 'update', 'config', ${gother}, 'r', ${owner.json({ kind: "company_role", levels: levels("admin") })})`;
  await mkUser(V.viaOtherTenant, "viaother", gplain);
  await userAudit(V.viaOtherTenant, { company_role: { id: gother } });
  // JSON lạ, id không phải uuid, perm không phải chữ, kind khác
  await mkUser(V.odd, "odd", gplain);
  await userAudit(V.odd, { company_role: { id: "khong-phai-uuid" }, before: [1, 2] });
  await cfg(T3, gplain, { kind: "company_role", levels: { perm: 7 }, before: "x", after: [] });
  await cfg(T3, gplain, { kind: "khac", levels: levels("admin") });
  await owner.unsafe(SQL0047);
}

describe("CR-196 Q12 · nguồn 4: nhóm từng có Phân quyền: Quản trị (đã bị hạ hoặc đã xoá)", () => {
  beforeAll(seedSource4);

  test("người ở nhóm đã bị hạ (có mặt lúc bị hạ) và người có nhật ký đổi nhóm trỏ nhóm đã xoá ⇒ bật cờ", async () => {
    expect(await flag(V.early)).toBe(true);
    expect(await flag(V.viaDeleted)).toBe(true);
  });
  test("vào nhóm sau khi bị hạ, nhóm khác, công ty khác, JSON lạ, id lạ, người chung nhóm thường ⇒ không bật, không lỗi", async () => {
    for (const u of [V.late, V.elsewhere, V.viaOtherTenant, V.odd, V.bystander])
      expect(await flag(u)).toBe(false);
  });
  test("không đánh dấu cả công ty: chỉ đúng người có dấu, chạy lại không đổi", async () => {
    const q = async () =>
      (
        await owner`select id from admin.users where tenant_id = ${T3} and was_company_admin order by id`
      ).map((r) => r.id);
    const first = await q();
    expect(first).toEqual([V.early, V.viaDeleted].sort());
    await owner.unsafe(SQL0047);
    expect(await q()).toEqual(first);
  });
});
