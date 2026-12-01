// CR-196 · BR-NV-8, Q13: người ĐANG hoặc TỪNG là quản trị công ty chỉ Evolu cấp lại mật khẩu, kể cả khi nay ở nhóm thường.
// Qua HTTP + DB thật, cả API công ty (`/staff/:id/reset-password`) lẫn API cũ (`/admin/users/:id/reset-password`).
// Mỗi ca từ chối: mật khẩu, phiên, active, nhóm quyền, vai trò, cờ, version và nhật ký KHÔNG đổi. Không in mật khẩu.
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { createDb, hashPassword } from "@ai/db";
import { cloneMigratedTestDb, migrateFullTest } from "@ai/db/test-db";
import postgres from "postgres";
import { usersRoutes } from "../users/users.routes";
import { type Client, makeClient, type Res, seedRoles, U } from "./roles.int-fixture";

const OWNER = process.env.TEST_DATABASE_URL;
const API = process.env.TEST_ADMIN_API_DATABASE_URL;
if (!OWNER || !API) throw new Error("TEST_DATABASE_URL/TEST_ADMIN_API_DATABASE_URL chưa đặt");

const { A, EXT } = U;
const id = (n: number) => `01900000-0000-7000-8000-00000000c3${String(10 + n)}`;
const OPA = id(0); // quản trị công ty + Nhân viên: Quản trị (đi được cả hai API)
const OPB = id(1); // quản trị công ty thứ hai: bị hạ quyền trong ca
const WORKER = id(2); // chưa từng là quản trị
const MEMBER = id(3); // thành viên của nhóm sẽ bị hạ perm_level
const LEFT_ADMIN = id(4); // đã hạ xuống nhóm thường (cờ bật), đang làm

const owner = postgres(OWNER, { max: 1, onnotice: () => {} });
const db = createDb(API, { max: 4 });
let client: Client;
let oldHash = "";
let mark = 0;
const g: Record<string, string> = {};

beforeAll(async () => {
  await cloneMigratedTestDb(OWNER, { key: "full", migrate: migrateFullTest });
  const { pt } = await seedRoles(owner, db);
  client = await makeClient(db, pt, (app, deps) => app.route("/admin/users", usersRoutes(deps)));
  oldHash = await hashPassword("mat-khau-cu-3");
  const mk = async (key: string, s: string, p: string) =>
    (
      await owner`insert into admin.company_roles (tenant_id, key, name, contracts_level, staff_level, perm_level, task_level)
        values (${A}, ${key}, jsonb_build_object('vi', ${key}::text), 'read', ${s}, ${p}, 'own') returning id`
    )[0]?.id as string;
  g.padmx = await mk("padmx3", "admin", "admin");
  g.padm = await mk("padm3", "view", "admin");
  g.lower = await mk("lower3", "view", "none");
  g.tmp = await mk("tmp3", "view", "admin");
  const mkUser = (u: string, name: string, role: string) =>
    owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, email, role, company_role_id)
      values (${u}, ${A}, ${name}, ${oldHash}, ${name}, ${`${name}@x.vn`}, 'member', ${role})`;
  await mkUser(OPA, "opa3", g.padmx as string);
  await mkUser(OPB, "opb3", g.padm as string);
  await mkUser(WORKER, "worker3", g.lower as string);
  await mkUser(MEMBER, "member3", g.tmp as string);
  await mkUser(LEFT_ADMIN, "former3", g.padm as string);
  await owner`update admin.users set company_role_id = ${g.lower as string} where id = ${LEFT_ADMIN}`;
});
beforeEach(async () => {
  mark = Number((await owner`select coalesce(max(seq), 0) as m from admin.audit_log`)[0]?.m);
});
afterAll(async () => {
  await db.close();
  await owner.end();
});

/** Một phiên thật cho `u` (để biết phiên còn nguyên sau ca từ chối). */
async function session(u: string) {
  await owner`delete from admin.refresh_tokens where user_id = ${u}`;
  await owner`insert into admin.refresh_tokens (user_id, tenant_id, family_id, token_hash, client, expires_at)
    values (${u}, ${A}, gen_random_uuid(), decode(md5(${u}) || md5('x'), 'hex'), 'web', now() + interval '1 day')`;
}
async function snap(u: string) {
  const r = (
    await owner`select u.password_hash as h, u.active, u.company_role_id as grp, u.role, u.was_company_admin as flag, u.version,
      (select count(*)::int from admin.refresh_tokens r where r.user_id = u.id and r.revoked_at is null) as tokens,
      (select count(*)::int from admin.audit_log a where a.entity_id = u.id and a.seq > ${mark}) as audits
      from admin.users u where u.id = ${u}`
  )[0];
  return { ...r };
}
const viaCompany = (who: string, t: string) =>
  client.call(who, "POST", `/staff/${t}/reset-password`);
const viaOld = (who: string, t: string) =>
  client.call(who, "POST", `/admin/users/${t}/reset-password`);
const code = (r: Res) => r.json?.error?.code;

/** Cả hai API từ chối đối tượng `u` với `reason`; dữ liệu của `u` không đổi (kể cả phiên còn nguyên). */
async function bothDenied(u: string, reason: string) {
  await session(u);
  const before = await snap(u);
  expect(before.tokens).toBe(1);
  for (const call of [viaCompany, viaOld]) {
    const r = await call(OPA, u);
    expect([r.status, code(r), r.json?.error?.details?.reason]).toEqual([
      403,
      "ACCOUNT_ACTION_DENIED",
      reason,
    ]);
    expect(JSON.stringify(r.json)).not.toContain("temp_password");
  }
  expect(await snap(u)).toEqual(before);
}

describe("CR-196 Q13 · hạ quyền rồi cấp lại mật khẩu (lỗ hổng)", () => {
  test("quản trị A hạ quyền B qua API đổi nhóm rồi cấp lại mật khẩu cho B bằng cả hai API: 403 was_admin", async () => {
    const down = await client.call(OPA, "PUT", `/members/${OPB}/role`, { role_id: g.lower });
    expect(down.status).toBe(200);
    const row = await snap(OPB);
    expect([row.role, row.flag]).toEqual(["member", true]);
    await bothDenied(OPB, "was_admin");
  });
  test("nhóm bị hạ perm_level qua API: thành viên cũ vẫn bị từ chối (was_admin)", async () => {
    const v = (
      await owner`select version from admin.company_roles where id = ${g.tmp as string}`
    )[0]?.version;
    const levels = { contracts: "read", staff: "view", perm: "none", task: "own" };
    const r = await client.call(OPA, "PATCH", `/roles/${g.tmp}`, { version: v, levels });
    expect(r.status).toBe(200);
    expect((await snap(MEMBER)).role).toBe("member");
    await bothDenied(MEMBER, "was_admin");
  });
  test("người từng là quản trị đang ở nhóm thường (cờ bật sẵn): 403 was_admin", async () => {
    await bothDenied(LEFT_ADMIN, "was_admin");
  });
  test("nhật ký đổi nhóm và đổi mức của nhóm có dạng mà migration 0047 đọc (before.levels.perm, company_role.id)", async () => {
    const a =
      await owner`select summary #>> '{before,levels,perm}' as p, summary ->> 'kind' as k from admin.audit_log
        where entity = 'config' and entity_id = ${g.tmp as string} and action = 'update' order by seq desc limit 1`;
    expect(a[0]).toEqual({ p: "admin", k: "company_role" });
    const b =
      await owner`select summary -> 'before' -> 'company_role' ->> 'id' as id from admin.audit_log
        where entity = 'user' and entity_id = ${OPB} and jsonb_exists(summary -> 'before', 'company_role') order by seq desc limit 1`;
    expect(b[0]?.id).toBe(g.padm);
  });
});

describe("CR-196 Q13 · người đang là quản trị, Evolu, người thường, đối tác, cờ", () => {
  test("người ĐANG là quản trị giữ lý do protected (câu cũ)", async () => {
    await owner`update admin.users set company_role_id = ${g.padm as string}, was_company_admin = true where id = ${OPB}`;
    await bothDenied(OPB, "protected");
    await owner`update admin.users set company_role_id = ${g.lower as string} where id = ${OPB}`;
  });
  test("người chưa từng là quản trị được cấp lại bằng cả hai API", async () => {
    for (const call of [viaCompany, viaOld]) {
      const r = await call(OPA, WORKER);
      expect(r.status).toBe(200);
      expect(String(r.json.temp_password).length).toBeGreaterThanOrEqual(8);
    }
  });
  test("Evolu vẫn cấp lại được cho người từng là quản trị (cả hai API cần lý do, CR-199 Q14)", async () => {
    const path = `/staff/${LEFT_ADMIN}/reset-password?tenant_id=${A}`;
    expect((await client.asEvolu({ method: "POST", path })).status).toBeGreaterThanOrEqual(400);
    expect((await client.asEvolu({ method: "POST", path, reason: "Hỗ trợ khách" })).status).toBe(
      200,
    );
    const oldPath = `/admin/users/${LEFT_ADMIN}/reset-password`;
    // CR-199 Q14 (đổi Q13 «API cũ giữ nguyên»): API cũ cũng bắt lý do khi Evolu cấp cho nhân viên công ty khách.
    const noReason = await client.asEvolu({ method: "POST", path: oldPath });
    expect([noReason.status, noReason.json?.error?.code]).toEqual([422, "REASON_REQUIRED"]);
    const old = await client.asEvolu({ method: "POST", path: oldPath, reason: "Hỗ trợ khách" });
    expect(old.status).toBe(200);
  });
  test("đối tác qua API cũ giữ như cũ (200); qua API công ty 404", async () => {
    expect((await viaOld(OPA, EXT)).status).toBe(200);
    expect((await viaCompany(OPA, EXT)).status).toBe(404);
  });
  test("cờ can_reset_password khớp POST: false cho người từng là quản trị, true cho người thường", async () => {
    const r = await client.call(OPA, "GET", "/staff?limit=100");
    expect(r.status).toBe(200);
    const flag = (u: string) =>
      (r.json.items as { user_id: string; can_reset_password: boolean }[]).find(
        (i) => i.user_id === u,
      )?.can_reset_password;
    expect([flag(OPB), flag(MEMBER), flag(LEFT_ADMIN), flag(WORKER)]).toEqual([
      false,
      false,
      false,
      true,
    ]);
    expect((await viaCompany(OPA, WORKER)).status).toBe(200);
    expect((await viaCompany(OPA, OPB)).status).toBe(403);
  });
});
