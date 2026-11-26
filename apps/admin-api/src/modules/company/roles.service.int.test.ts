// CR-196 A7 · BR-NQ-2..7, BR-QT-2/4: API nhóm quyền qua HTTP (requireArea thật) + group Hợp đồng + users.role suy ra + khoá đồng thời.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { generateKeyPairSync } from "node:crypto";
import { createDb, withScope } from "@ai/db";
import { cloneMigratedTestDb, migrateFullTest } from "@ai/db/test-db";
import { Hono } from "hono";
import postgres from "postgres";
import type { AppVars } from "../../lib/auth-middleware";
import { AppError, toErrorBody } from "../../lib/errors";
import { type JwtKeys, loadJwtKeys, signAccessToken } from "../../lib/jwt";
import { createRole as createAppRole } from "../app-roles/app-roles.service";
import { enablePack } from "../packs/packs.service";
import { companyRoutes } from "./company.routes";
import { addUsersToContractsGroups, linkContractsRoles } from "./public";

const OWNER = process.env.TEST_DATABASE_URL;
const API = process.env.TEST_ADMIN_API_DATABASE_URL;
if (!OWNER || !API) throw new Error("TEST_DATABASE_URL/TEST_ADMIN_API_DATABASE_URL chưa đặt");

const id = (n: number) => `01900000-0000-7000-8000-00000000a7${String(10 + n)}`;
const A = id(0);
const B = id(1);
const C = id(2);
let PT = id(3);
const M1 = id(4);
const M2 = id(5);
const M3 = id(6);
const S1 = id(7);
const S2 = id(8);
const V1 = id(9);
const GONE = id(10);
const EXT = id(11);
const FOREIGN = id(12);
const X1 = id(13);
const X2 = id(14);
const PU = id(15);
const ORG = id(40);
const owner = postgres(OWNER as string, { max: 1, onnotice: () => {} });
const db = createDb(API as string, { max: 4 });
let keys: JwtKeys;
let app: Hono<AppVars>;
const rid: Record<string, string> = {};
const platformActor = () => ({ userId: PU, tenantId: PT, role: "platform_admin" as const });
const platform = () => ({
  ctx: { db },
  actor: platformActor(),
  scope: { kind: "platform" as const },
});

beforeAll(async () => {
  // DB đủ schema (gồm packs.grant_agents mà bật gói gọi).
  await cloneMigratedTestDb(OWNER as string, { key: "full", migrate: migrateFullTest });
  await owner`insert into admin.tenants (id, key, name) values (${A}, 'ta', 'A'), (${B}, 'tb', 'B'), (${C}, 'tc', 'C')`;
  await owner`insert into admin.tenants (id, key, name) values (${PT}, 'platform', 'P') on conflict do nothing`;
  PT = (await owner`select id from admin.tenants where key = 'platform'`)[0]?.id;
  await owner`insert into admin.features (key, name) values ('contracts-read', '{"vi":"r"}'::jsonb),
    ('contracts-write', '{"vi":"w"}'::jsonb), ('contracts-admin', '{"vi":"a"}'::jsonb) on conflict do nothing`;
  for (const t of [A, B, C]) await owner`select admin.seed_company_roles(${t}::uuid)`;
  for (const r of await owner`select id, key from admin.company_roles where tenant_id = ${A}`)
    rid[r.key] = r.id;
  rid.foreign = (
    await owner`select id from admin.company_roles where tenant_id = ${B} limit 1`
  )[0]?.id;
  await owner`insert into admin.external_orgs (id, tenant_id, name) values (${ORG}, ${A}, 'NCC')`;
  const mk = (u: string, t: string, name: string, role: string | null, kind = "internal") =>
    owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, kind, external_org_id, company_role_id)
      values (${u}, ${t}, ${name}, 'h', ${name}, 'member', ${kind}, ${kind === "external" ? ORG : null}, ${role})`;
  for (const [u, n] of [
    [M1, "m1"],
    [M2, "m2"],
    [M3, "m3"],
  ] as const)
    await mk(u, A, n, rid.manager as string);
  await mk(S1, A, "s1", rid.staff as string);
  await mk(S2, A, "s2", rid.staff as string);
  await mk(V1, A, "v1", rid.viewer as string);
  await mk(GONE, A, "gone", rid.staff as string);
  await owner`update admin.users set active = false where id = ${GONE}`;
  await mk(EXT, A, "ext", null, "external");
  await mk(FOREIGN, B, "foreign", rid.foreign as string);
  await owner`insert into admin.company_roles (tenant_id, key, name, staff_level, perm_level)
    values (${C}, 'r1', '{"vi":"R1"}'::jsonb, 'admin', 'admin'), (${C}, 'r2', '{"vi":"R2"}'::jsonb, 'admin', 'admin')`;
  for (const r of await owner`select id, key from admin.company_roles where tenant_id = ${C} and key in ('r1','r2')`)
    rid[`c${r.key}`] = r.id;
  await mk(X1, C, "x1", rid.cr1 as string);
  await mk(X2, C, "x2", rid.cr2 as string);
  await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role)
    values (${PU}, ${PT}, 'evolu', 'h', 'E', 'platform_admin')`;
  await enablePack(platform(), A, "contracts");
  // grantTenantAdmins cần schema packs (hub); gọi thẳng bước đưa người vào group của A5.
  await withScope(db, { kind: "platform" }, async (tx) => {
    await linkContractsRoles(tx, [A]);
    await addUsersToContractsGroups(tx, { tenantId: A, actorId: PU });
  });
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  keys = await loadJwtKeys({
    JWT_PRIVATE_KEY: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
    JWT_PUBLIC_KEY: publicKey.export({ type: "spki", format: "pem" }).toString(),
    JWT_KID: "a7",
  });
  app = new Hono<AppVars>();
  app.onError((e, c) =>
    e instanceof AppError
      ? c.json(toErrorBody(e.code, e.message, e.details), e.status)
      : c.text(String(e), 500),
  );
  app.route("/admin/company", companyRoutes({ db, keys }));
});
afterAll(async () => {
  await db.close();
  await owner.end();
});

const send = async (tok: string, method: string, path: string, body?: unknown, reason?: string) => {
  const r = await app.request(`/admin/company${path}`, {
    method,
    headers: {
      authorization: `Bearer ${tok}`,
      "content-type": "application/json",
      ...(reason ? { "x-support-reason": encodeURIComponent(reason) } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  return { status: r.status, json: text ? JSON.parse(text) : null };
};
const call = async (who: string, method: string, path: string, body?: unknown, t = A) =>
  send(
    await signAccessToken(keys, { sub: who, tid: t, role: "member", sid: null }),
    method,
    path,
    body,
  );
const asEvolu = async (method: string, path: string, body?: unknown, reason?: string) => {
  const tok = await signAccessToken(keys, { sub: PU, tid: PT, role: "platform_admin", sid: null });
  return send(tok, method, path, body, reason);
};
const list = async (who = M1) => (await call(who, "GET", "/roles")).json;
const roleOf = async (roleId: string, who = M1) =>
  (await list(who)).items.find((r: { id: string }) => r.id === roleId);
const L = (contracts: string, staff = "view", perm = "none", task = "own") => ({
  contracts,
  staff,
  perm,
  task,
});
/** Group vai Hợp đồng (packGuard đọc) của người — key group, theo tập. */
const cgroups = async (u: string) =>
  (
    await owner`select g.key from admin.group_members gm join admin.groups g on g.id = gm.group_id
      join admin.app_roles ar on ar.tenant_id = g.tenant_id and ar.group_id = g.id and ar.pack = 'contracts'
      where gm.user_id = ${u} order by g.key`
  ).map((r) => r.key as string);
const userRole = async (u: string) =>
  (await owner`select role from admin.users where id = ${u}`)[0]?.role;

describe("CR-196 A7 · nhóm quyền", () => {
  test("danh sách: Nhân viên Xem đọc được (số người, trần Hợp đồng); ghi ⇒ 403 cho người không có Phân quyền: Quản trị", async () => {
    const r = await call(V1, "GET", "/roles");
    expect(r.status).toBe(200);
    expect(r.json.contracts_ceiling).toBe("admin");
    expect(r.json.items.slice(0, 3).map((x: { key: string }) => x.key)).toEqual([
      "manager",
      "staff",
      "viewer",
    ]);
    expect(r.json.items.find((x: { key: string }) => x.key === "staff").member_count).toBe(3);
    expect(
      (await call(V1, "POST", "/roles", { name: { vi: "X" }, levels: L("none") })).status,
    ).toBe(403);
    const v = await roleOf(rid.viewer as string);
    expect(
      (await call(S1, "PATCH", `/roles/${rid.viewer}`, { version: v.version, levels: L("read") }))
        .status,
    ).toBe(403);
    expect((await call(S1, "PUT", `/members/${V1}/role`, { role_id: rid.staff })).status).toBe(403);
  });

  test("BR-NQ-2 · nhóm mặc định không đổi tên, không xoá; mức sửa được; tên trùng không phân hoa/thường ⇒ 409", async () => {
    const v = await roleOf(rid.viewer as string);
    const ren = await call(M1, "PATCH", `/roles/${rid.viewer}`, {
      version: v.version,
      name: { vi: "Khác" },
    });
    expect([ren.status, ren.json.error.code]).toEqual([409, "DEFAULT_ROLE_PROTECTED"]);
    const del = await call(M1, "DELETE", `/roles/${rid.viewer}`);
    expect([del.status, del.json.error.code]).toEqual([409, "DEFAULT_ROLE_PROTECTED"]);
    const ok = await call(M1, "PATCH", `/roles/${rid.viewer}`, {
      version: v.version,
      name: v.name,
      levels: L("read", "view", "none", "assign"),
    });
    expect([ok.status, ok.json.levels.task, ok.json.version]).toEqual([
      200,
      "assign",
      v.version + 1,
    ]);
    const stale = await call(M1, "PATCH", `/roles/${rid.viewer}`, {
      version: v.version,
      levels: L("read"),
    });
    expect([stale.status, stale.json.error.code]).toEqual([409, "VERSION_CONFLICT"]);
    expect(
      (await call(M1, "POST", "/roles", { name: { vi: "Kho" }, levels: L("none") })).status,
    ).toBe(201);
    const dup = await call(M1, "POST", "/roles", { name: { vi: "KHO" }, levels: L("none") });
    expect([dup.status, dup.json.error.code]).toEqual([409, "NAME_TAKEN"]);
  });

  test("BR-NQ-6 · mức Hợp đồng vượt trần Evolu ⇒ 422 ABOVE_CEILING (tạo và sửa)", async () => {
    await owner`update admin.feature_entitlements e set revoked_at = now() from admin.features f
      where f.id = e.feature_id and e.tenant_id = ${A} and f.key = 'contracts-admin'`;
    try {
      expect((await list()).contracts_ceiling).toBe("write");
      const c = await call(M1, "POST", "/roles", { name: { vi: "Trần" }, levels: L("admin") });
      expect([c.status, c.json.error.code, c.json.error.details.area]).toEqual([
        422,
        "ABOVE_CEILING",
        "contracts",
      ]);
      const s = await roleOf(rid.staff as string);
      const u = await call(M1, "PATCH", `/roles/${rid.staff}`, {
        version: s.version,
        levels: L("admin", "view", "none", "assign"),
      });
      expect([u.status, u.json.error.code]).toEqual([422, "ABOVE_CEILING"]);
    } finally {
      await owner`update admin.feature_entitlements set revoked_at = null where tenant_id = ${A}`;
    }
  });

  test("N2 · M1 tạo nhóm, M2 gán người, M3 đổi mức Hợp đồng ⇒ chỉ người của nhóm đó chuyển group; người nhóm khác giữ nguyên", async () => {
    const kt = await call(M1, "POST", "/roles", { name: { vi: "Kế toán" }, levels: L("read") });
    expect(kt.status).toBe(201);
    rid.kt = kt.json.id;
    expect(await cgroups(S1)).toEqual(["contracts-editor"]);
    const a = await call(M2, "PUT", `/members/${S1}/role`, { role_id: rid.kt });
    expect(a.status).toBe(200);
    expect(await cgroups(S1)).toEqual(["contracts-viewer"]);
    expect(await cgroups(V1)).toEqual(["contracts-viewer"]);
    const up = await call(M3, "PATCH", `/roles/${rid.kt}`, {
      version: kt.json.version,
      levels: L("write"),
    });
    expect([up.status, up.json.member_count]).toEqual([200, 1]);
    expect(await cgroups(S1)).toEqual(["contracts-editor"]);
    expect(await cgroups(V1)).toEqual(["contracts-viewer"]);
    const none = await call(M3, "PATCH", `/roles/${rid.kt}`, {
      version: up.json.version,
      levels: L("none"),
    });
    expect(none.status).toBe(200);
    expect(await cgroups(S1)).toEqual([]);
    const [link] =
      await owner`select contracts_role_id from admin.company_roles where id = ${rid.kt as string}`;
    expect(link?.contracts_role_id).toBeNull();
    const audit =
      await owner`select summary from admin.audit_log where tenant_id = ${A} and entity_id = ${S1} order by seq desc limit 1`;
    expect(audit[0]?.summary.company_role.id).toBe(rid.kt);
    expect(audit[0]?.summary.before.company_role.id).toBe(rid.staff);
  });

  test("vai Hợp đồng tuỳ biến 1:1 (CR-112): đổi mức ⇒ vai đổi mức + grant biên dịch lại, giữ id group và thành viên", async () => {
    const ar = await createAppRole(platform(), A, {
      pack: "contracts",
      name: { vi: "Pháp chế" },
      level: "read",
    });
    await owner`insert into admin.company_roles (tenant_id, key, name, contracts_level, contracts_role_id)
      values (${A}, 'phap-che', '{"vi":"Pháp chế"}'::jsonb, 'read', ${ar.id})`;
    const [pc] =
      await owner`select id, version from admin.company_roles where tenant_id = ${A} and key = 'phap-che'`;
    expect((await call(M2, "PUT", `/members/${S2}/role`, { role_id: pc?.id })).status).toBe(200);
    const [g0] = await owner`select group_id from admin.app_roles where id = ${ar.id}`;
    const inGroup = async () =>
      (
        await owner`select 1 from admin.group_members where user_id = ${S2} and group_id = ${g0?.group_id}`
      ).length;
    expect(await inGroup()).toBe(1);
    const up = await call(M1, "PATCH", `/roles/${pc?.id}`, {
      version: pc?.version,
      levels: L("admin"),
    });
    expect(up.status).toBe(200);
    const [after] = await owner`select level, group_id from admin.app_roles where id = ${ar.id}`;
    expect([after?.level, after?.group_id]).toEqual(["admin", g0?.group_id]);
    const grants =
      await owner`select f.key from admin.feature_grants fg join admin.features f on f.id = fg.feature_id
      where fg.group_id = ${g0?.group_id} order by f.key`;
    expect(grants.map((r) => r.key)).toEqual([
      "contracts-admin",
      "contracts-read",
      "contracts-write",
    ]);
    expect(await inGroup()).toBe(1);
    expect(await cgroups(S2)).toHaveLength(1);
  });

  test("BR-NQ-5 · xoá nhóm còn người ⇒ 409 ROLE_IN_USE; hết người ⇒ 204", async () => {
    const d = await call(M1, "DELETE", `/roles/${rid.kt}`);
    expect([d.status, d.json.error.code, d.json.error.details.member_count]).toEqual([
      409,
      "ROLE_IN_USE",
      1,
    ]);
    expect((await call(M2, "PUT", `/members/${S1}/role`, { role_id: rid.staff })).status).toBe(200);
    expect(await cgroups(S1)).toEqual(["contracts-editor"]);
    expect((await call(M1, "DELETE", `/roles/${rid.kt}`)).status).toBe(204);
  });

  test("BR-NQ-3 · không đổi nhóm của mình; người khác công ty, người ngoài, người đã nghỉ, nhóm khác công ty ⇒ 404", async () => {
    const self = await call(M1, "PUT", `/members/${M1}/role`, { role_id: rid.staff });
    expect([self.status, self.json.error.code]).toEqual([403, "SELF_ROLE_CHANGE"]);
    for (const u of [FOREIGN, EXT, GONE])
      expect((await call(M1, "PUT", `/members/${u}/role`, { role_id: rid.staff })).status).toBe(
        404,
      );
    expect((await call(M1, "PUT", `/members/${S1}/role`, { role_id: rid.foreign })).status).toBe(
      404,
    );
    expect(
      (await call(M1, "PATCH", `/roles/${rid.foreign}`, { version: 1, levels: L("none") })).status,
    ).toBe(404);
    expect((await call(M1, "DELETE", `/roles/${rid.foreign}`)).status).toBe(404);
  });

  test("BR-NQ-7 · users.role theo Phân quyền của nhóm: đổi mức nhóm và đổi nhóm có hiệu lực ngay ở thao tác kế", async () => {
    const r = await call(M1, "POST", "/roles", {
      name: { vi: "Nhân sự" },
      levels: L("read", "admin"),
    });
    expect((await call(M1, "PUT", `/members/${S1}/role`, { role_id: r.json.id })).status).toBe(200);
    expect(await userRole(S1)).toBe("member");
    expect(
      (await call(S1, "POST", "/roles", { name: { vi: "Y" }, levels: L("none") })).status,
    ).toBe(403);
    const up = await call(M1, "PATCH", `/roles/${r.json.id}`, {
      version: r.json.version,
      levels: L("read", "admin", "admin"),
    });
    expect(up.status).toBe(200);
    expect(await userRole(S1)).toBe("tenant_admin");
    expect(
      (await call(S1, "POST", "/roles", { name: { vi: "Y" }, levels: L("none") })).status,
    ).toBe(201);
    expect((await call(M1, "PUT", `/members/${S1}/role`, { role_id: rid.viewer })).status).toBe(
      200,
    );
    expect(await userRole(S1)).toBe("member");
  });

  test("BR-NQ-4 · Evolu thiếu lý do ⇒ 422; hai lần hạ đồng thời 2 nhóm quản trị cuối ⇒ đúng một 409, không deadlock", async () => {
    const q = `?tenant_id=${C}`;
    const [r1] =
      await owner`select version from admin.company_roles where id = ${rid.cr1 as string}`;
    const [r2] =
      await owner`select version from admin.company_roles where id = ${rid.cr2 as string}`;
    const body = (v: number) => ({ version: v, levels: L("none", "admin", "none") });
    const noReason = await asEvolu("PATCH", `/roles/${rid.cr1}${q}`, body(r1?.version));
    expect([noReason.status, noReason.json.error.code]).toEqual([422, "REASON_REQUIRED"]);
    const rs = await Promise.all([
      asEvolu("PATCH", `/roles/${rid.cr1}${q}`, body(r1?.version), "Hỗ trợ"),
      asEvolu("PATCH", `/roles/${rid.cr2}${q}`, body(r2?.version), "Hỗ trợ"),
    ]);
    expect(rs.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(rs.find((r) => r.status === 409)?.json.error.code).toBe("LAST_PERM_ADMIN");
    const [n] =
      await owner`select count(*)::int as n from admin.users where tenant_id = ${C} and role = 'tenant_admin'`;
    expect(n?.n).toBe(1);
    const [audit] =
      await owner`select summary from admin.audit_log where tenant_id = ${C} order by seq desc limit 1`;
    expect([audit?.summary.support, audit?.summary.support_reason]).toEqual([true, "Hỗ trợ"]);
  });

  test("BR-NQ-4 · hạ Nhân viên: Quản trị cuối ⇒ 409 LAST_STAFF_ADMIN; chuyển quản trị cuối sang nhóm khác ⇒ 409", async () => {
    const q = `?tenant_id=${C}`;
    const rows =
      await owner`select id, version, perm_level from admin.company_roles where id in (${rid.cr1 as string}, ${rid.cr2 as string})`;
    const keep = rows.find((r) => r.perm_level === "admin");
    const other = rows.find((r) => r.perm_level !== "admin");
    const o = await asEvolu(
      "PATCH",
      `/roles/${other?.id}${q}`,
      { version: other?.version, levels: L("none") },
      "x",
    );
    expect(o.status).toBe(200);
    const s = await asEvolu(
      "PATCH",
      `/roles/${keep?.id}${q}`,
      { version: keep?.version, levels: L("none", "view", "admin") },
      "x",
    );
    expect([s.status, s.json.error.code]).toEqual([409, "LAST_STAFF_ADMIN"]);
    const holder = keep?.id === rid.cr1 ? X1 : X2;
    const mv = await asEvolu("PUT", `/members/${holder}/role${q}`, { role_id: other?.id }, "x");
    expect([mv.status, mv.json.error.code]).toEqual([409, "LAST_PERM_ADMIN"]);
    expect(await userRole(holder as string)).toBe("tenant_admin");
  });
});
