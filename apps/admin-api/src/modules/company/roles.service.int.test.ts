// CR-196 A7 · BR-NQ-2..7, BR-QT-2/4: API nhóm quyền qua HTTP (requireArea thật) + group Hợp đồng + users.role suy ra + khoá đồng thời.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { createDb } from "@ai/db";
import { cloneMigratedTestDb, migrateFullTest } from "@ai/db/test-db";
import postgres from "postgres";
import { createRole as createAppRole } from "../app-roles/app-roles.service";
import { type Client, makeClient, platformCall, type Req, seedRoles, U } from "./roles.int-fixture";

const OWNER = process.env.TEST_DATABASE_URL;
const API = process.env.TEST_ADMIN_API_DATABASE_URL;
if (!OWNER || !API) throw new Error("TEST_DATABASE_URL/TEST_ADMIN_API_DATABASE_URL chưa đặt");

const { A, C, M1, M2, M3, S1, S2, V1, GONE, EXT, FOREIGN, X1, X2 } = U;
const owner = postgres(OWNER, { max: 1, onnotice: () => {} });
const db = createDb(API, { max: 4 });
let rid: Record<string, string> = {};
let pt = "";
let client: Client;

beforeAll(async () => {
  // DB đủ schema (gồm packs.grant_agents mà bật gói gọi).
  await cloneMigratedTestDb(OWNER, { key: "full", migrate: migrateFullTest });
  ({ rid, pt } = await seedRoles(owner, db));
  client = await makeClient(db, pt);
});
afterAll(async () => {
  await db.close();
  await owner.end();
});

const call = (who: string, method: string, path: string, body?: unknown) =>
  client.call(who, method, path, body);
const asEvolu = (r: Req) => client.asEvolu(r);
const platform = () => platformCall(db, pt);
const list = async (who: string = M1) => (await call(who, "GET", "/roles")).json;
const roleOf = async (roleId: string) =>
  (await list()).items.find((r: { id: string }) => r.id === roleId);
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
    const staff = r.json.items.find((x: { key: string }) => x.key === "staff");
    // GONE đã nghỉ: tính vào member_count (chặn xoá), không vào active_count.
    expect([staff.member_count, staff.active_count]).toEqual([3, 2]);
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

  test("vai Hợp đồng tuỳ biến 1:1: về Không giữ nối + id group, người rời group; lên Sửa ⇒ cùng group, người quay lại", async () => {
    const [pc] =
      await owner`select cr.id, cr.version, cr.contracts_role_id as ar, ar.group_id from admin.company_roles cr
      join admin.app_roles ar on ar.id = cr.contracts_role_id where cr.tenant_id = ${A} and cr.key = 'phap-che'`;
    const inGroup = async () =>
      (
        await owner`select 1 from admin.group_members where user_id = ${S2} and group_id = ${pc?.group_id}`
      ).length;
    const off = await call(M1, "PATCH", `/roles/${pc?.id}`, {
      version: pc?.version,
      levels: L("none"),
    });
    expect(off.status).toBe(200);
    const [link] =
      await owner`select contracts_role_id from admin.company_roles where id = ${pc?.id}`;
    expect(link?.contracts_role_id).toBe(pc?.ar);
    expect(await inGroup()).toBe(0);
    const on = await call(M1, "PATCH", `/roles/${pc?.id}`, {
      version: off.json.version,
      levels: L("write"),
    });
    expect(on.status).toBe(200);
    const [back] = await owner`select level, group_id from admin.app_roles where id = ${pc?.ar}`;
    expect([back?.level, back?.group_id]).toEqual(["write", pc?.group_id]);
    expect(await inGroup()).toBe(1);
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
    await owner`update admin.users set email = 's1@a.test' where id = ${S1}`; // M1-R16: quản trị cần email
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
    const noReason = await asEvolu({
      method: "PATCH",
      path: `/roles/${rid.cr1}${q}`,
      body: body(r1?.version),
    });
    expect([noReason.status, noReason.json.error.code]).toEqual([422, "REASON_REQUIRED"]);
    const rs = await Promise.all([
      asEvolu({
        method: "PATCH",
        path: `/roles/${rid.cr1}${q}`,
        body: body(r1?.version),
        reason: "Hỗ trợ",
      }),
      asEvolu({
        method: "PATCH",
        path: `/roles/${rid.cr2}${q}`,
        body: body(r2?.version),
        reason: "Hỗ trợ",
      }),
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
    const o = await asEvolu({
      method: "PATCH",
      path: `/roles/${other?.id}${q}`,
      body: { version: other?.version, levels: L("none") },
      reason: "x",
    });
    expect(o.status).toBe(200);
    const s = await asEvolu({
      method: "PATCH",
      path: `/roles/${keep?.id}${q}`,
      body: { version: keep?.version, levels: L("none", "view", "admin") },
      reason: "x",
    });
    expect([s.status, s.json.error.code]).toEqual([409, "LAST_STAFF_ADMIN"]);
    const holder = keep?.id === rid.cr1 ? X1 : X2;
    const mv = await asEvolu({
      method: "PUT",
      path: `/members/${holder}/role${q}`,
      body: { role_id: other?.id },
      reason: "x",
    });
    expect([mv.status, mv.json.error.code]).toEqual([409, "LAST_PERM_ADMIN"]);
    expect(await userRole(holder as string)).toBe("tenant_admin");
  });

  test("đổi mức nhóm: rời group cũ và group dư mức cao hơn; giữ group dư mức ≤ mức mới; người đã nghỉ không được thêm lại", async () => {
    const signer = await createAppRole(platform(), A, {
      pack: "contracts",
      name: { vi: "Ký" },
      level: "read",
    });
    await owner`insert into admin.group_members (tenant_id, group_id, user_id)
      select ${A}, ar.group_id, ${V1} from admin.app_roles ar
      where ar.tenant_id = ${A} and ar.pack = 'contracts' and (ar.key = 'owner' and ar.is_default or ar.id = ${signer.id})`;
    const [sg] =
      await owner`select g.key from admin.app_roles ar join admin.groups g on g.id = ar.group_id where ar.id = ${signer.id}`;
    const v = await roleOf(rid.viewer as string);
    const up = await call(M2, "PATCH", `/roles/${rid.viewer}`, {
      version: v.version,
      levels: L("write"),
    });
    expect(up.status).toBe(200);
    expect(await cgroups(V1)).toEqual(["contracts-editor", sg?.key].sort());
    expect(await cgroups(GONE)).toEqual(["contracts-editor"]);
    const s = await roleOf(rid.staff as string);
    const down = await call(M2, "PATCH", `/roles/${rid.staff}`, {
      version: s.version,
      levels: L("read"),
    });
    expect(down.status).toBe(200);
    expect(await cgroups(GONE)).toEqual([]);
  });
});

describe("CR-196 A19 · chuông đổi nhóm quyền", () => {
  const bells = async (users: string[], like = "%") =>
    (
      await owner`select user_id, title, link from hub.notifications
        where kind = 'company.role_changed' and user_id = any(${users}::uuid[]) and title like ${like} order by user_id`
    ).map((r) => ({
      user_id: r.user_id as string,
      title: r.title as string,
      link: r.link as string,
    }));

  test("gán nhóm ⇒ đúng một chuông cho người được gán (không cho người làm); gán lại cùng nhóm ⇒ không thêm", async () => {
    const r = await call(M1, "POST", "/roles", { name: { vi: "Kế toán A19" }, levels: L("read") });
    expect((await call(M1, "PUT", `/members/${S2}/role`, { role_id: r.json.id })).status).toBe(200);
    expect(await bells([S2, M1], "%Kế toán A19")).toEqual([
      { user_id: S2, title: "Nhóm quyền của bạn đã đổi thành Kế toán A19", link: "/company/roles" },
    ]);
    expect((await call(M1, "PUT", `/members/${S2}/role`, { role_id: r.json.id })).status).toBe(200);
    expect((await bells([S2], "%Kế toán A19")).length).toBe(1);
  });

  test("đổi mức nhóm ⇒ chuông cho các thành viên trừ người làm; chỉ đổi tên thì không có chuông", async () => {
    const mgr = rid.manager ?? "";
    const members = (
      await owner`select id from admin.users where tenant_id = ${A} and company_role_id = ${mgr}
        and kind = 'internal' and active and id <> ${M1} order by id`
    ).map((r) => r.id as string);
    expect(members.length).toBeGreaterThan(0);
    const cur = await roleOf(mgr);
    const up = await call(M1, "PATCH", `/roles/${mgr}`, {
      version: cur.version,
      levels: L("write", cur.levels.staff, cur.levels.perm, cur.levels.task),
    });
    expect(up.status).toBe(200);
    const got = await bells([M1, ...members]);
    expect(got.map((b) => b.user_id).sort()).toEqual([...members].sort());
    expect(got[0]?.title).toStartWith("Quyền của nhóm ");
    const same = await call(M1, "PATCH", `/roles/${mgr}`, {
      version: up.json.version,
      levels: L("write", cur.levels.staff, cur.levels.perm, cur.levels.task),
    });
    expect(same.status).toBe(200);
    expect((await bells(members)).length).toBe(members.length);
  });
});
