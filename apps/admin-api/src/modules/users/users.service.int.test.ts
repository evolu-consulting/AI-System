// ADM-BR-08, ADM-BR-09, ADM-FR-05 · users.service trên DB thật qua role admin_api (plan M1 §8).
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { createDb, runMigrations } from "@ai/db";
import { resetTestDb } from "@ai/db/test-db";
import postgres from "postgres";
import { isAppError } from "../../lib/errors";
import {
  type Call,
  createExternalUser,
  createUser,
  getUser,
  lockUser,
  unlockUser,
  updateUser,
} from "./users.service";

const OWNER = process.env.TEST_DATABASE_URL;
const API = process.env.TEST_ADMIN_API_DATABASE_URL;
if (!OWNER || !API) throw new Error("TEST_DATABASE_URL/TEST_ADMIN_API_DATABASE_URL chưa đặt");

const ACME = "01900000-0000-7000-8000-00000000f001";
const GLOBEX = "01900000-0000-7000-8000-00000000f002";
const A1 = "01900000-0000-7000-8000-00000000f011";
const A2 = "01900000-0000-7000-8000-00000000f012";
const M1 = "01900000-0000-7000-8000-00000000f013";
const G1 = "01900000-0000-7000-8000-00000000f021";
const owner = postgres(OWNER, { max: 1, onnotice: () => {} });
const ctx = { db: createDb(API, { max: 6 }) };
const as = (userId: string): Call => ({
  ctx,
  actor: { userId, tenantId: ACME, role: "tenant_admin" },
  scope: { kind: "tenant", tenantId: ACME },
});
const code = (p: Promise<unknown>) =>
  p.then(
    () => "ok",
    (e) => (isAppError(e) ? e.code : String(e)),
  );

beforeAll(async () => {
  await resetTestDb(OWNER);
  await runMigrations({ url: OWNER, appEnv: "test" });
});
beforeEach(async () => {
  await owner`truncate admin.refresh_tokens, admin.users, admin.tenants cascade`;
  await owner`insert into admin.tenants (id, key, name) values (${ACME}, 'acme', 'A'), (${GLOBEX}, 'globex', 'G')`;
  await owner`insert into admin.users (id, tenant_id, username, email, password_hash, display_name, role)
    values (${A1}, ${ACME}, 'a1', 'a1@x.test', 'h', 'A1', 'tenant_admin'),
           (${A2}, ${ACME}, 'a2', 'a2@x.test', 'h', 'A2', 'tenant_admin'),
           (${M1}, ${ACME}, 'm1', null, 'h', 'M1', 'member'),
           (${G1}, ${GLOBEX}, 'g1', 'g1@x.test', 'h', 'G1', 'tenant_admin')`;
});
afterAll(async () => {
  await ctx.db.close();
  await owner.end();
});

describe("ADM-BR-08 · song song", () => {
  test("ADM-BR-08 · a1 và a2 khoá nhau cùng lúc (5 vòng) → đúng 1 thành công, còn ≥ 1 admin active", async () => {
    for (let i = 0; i < 5; i++) {
      await owner`update admin.users set active = true, version = 1 where tenant_id = ${ACME}`;
      const r = await Promise.all([code(lockUser(as(A1), A2)), code(lockUser(as(A2), A1))]);
      expect(r.sort()).toEqual(["LAST_ADMIN", "ok"]);
      const [c] = await owner`select count(*)::int as n from admin.users
        where tenant_id = ${ACME} and role = 'tenant_admin' and active`;
      expect(c?.n).toBe(1);
    }
  });
});

describe("ADM-BR-09 · cách ly", () => {
  test("ADM-BR-09 · tenant_admin acme đọc/sửa/khoá user globex → NOT_FOUND", async () => {
    expect(await code(getUser(as(A1), G1))).toBe("NOT_FOUND");
    expect(await code(updateUser(as(A1), G1, { version: 1, display_name: "x" }))).toBe("NOT_FOUND");
    expect(await code(lockUser(as(A1), G1))).toBe("NOT_FOUND");
  });
});

describe("ADM-FR-05 · lock/unlock không đổi trạng thái → không tăng version", () => {
  test("ADM-FR-05 · lock 2 lần, unlock 2 lần: version 1 → 2 → 2 → 3 → 3; unlock xoá khoá tạm", async () => {
    await owner`update admin.users set failed_logins = 2, locked_until = now() + interval '5 minutes' where id = ${M1}`;
    const v = [];
    v.push((await lockUser(as(A1), M1)).version);
    v.push((await lockUser(as(A1), M1)).version);
    v.push((await unlockUser(as(A1), M1)).version);
    v.push((await unlockUser(as(A1), M1)).version);
    expect(v).toEqual([2, 2, 3, 3]);
    const [u] = await owner`select failed_logins, locked_until from admin.users where id = ${M1}`;
    expect(u).toEqual({ failed_logins: 0, locked_until: null });
  });
});

// CR-196 A5 · createUser: nhóm quyền công ty + group contracts theo mức Hợp đồng của nhóm.
type CreateIn = Parameters<typeof createUser>[2];
const create = (p: Partial<CreateIn> & { username: string }) =>
  createUser(as(A1), undefined, {
    role: "member",
    display_name: "Mới",
    locale: "vi",
    ...p,
  } as CreateIn);

/** Công ty acme đã bật contracts: 3 group + vai app mặc định + nhóm quyền nối vai. */
async function enableContractsRaw(): Promise<void> {
  await owner`select admin.seed_company_roles(${ACME}::uuid)`;
  await owner`insert into admin.features (key, name) values ('contracts-read', '{"vi":"r"}'::jsonb),
    ('contracts-write', '{"vi":"w"}'::jsonb), ('contracts-admin', '{"vi":"a"}'::jsonb) on conflict do nothing`;
  await owner`insert into admin.feature_entitlements (feature_id, tenant_id, granted_by)
    select id, ${ACME}::uuid, ${A1}::uuid from admin.features where key like 'contracts-%'`;
  for (const [k, lvl] of [
    ["owner", "admin"],
    ["editor", "write"],
    ["viewer", "read"],
  ] as const) {
    await owner`insert into admin.groups (tenant_id, key, name, updated_by)
      values (${ACME}, ${`contracts-${k}`}, '{"vi":"g"}'::jsonb, ${A1})`;
    await owner`insert into admin.app_roles (tenant_id, pack, key, name, level, group_id, is_default)
      select ${ACME}, 'contracts', ${k}, '{"vi":"r"}'::jsonb, ${lvl}, id, true from admin.groups
      where tenant_id = ${ACME} and key = ${`contracts-${k}`}`;
  }
  await owner`update admin.company_roles cr set contracts_role_id = ar.id from admin.app_roles ar
    where cr.tenant_id = ${ACME} and ar.tenant_id = ${ACME} and ar.pack = 'contracts'
      and ar.key = case cr.key when 'manager' then 'owner' when 'staff' then 'editor' else 'viewer' end`;
}
const groupsOf = async (username: string) =>
  (
    await owner<{ k: string }[]>`select g.key as k from admin.group_members m
      join admin.groups g on g.id = m.group_id join admin.users u on u.id = m.user_id
      where u.username = ${username} order by 1`
  ).map((r) => r.k);
const roleOf = async (username: string) => {
  const [r] = await owner<
    { role: string; key: string | null }[]
  >`select u.role, cr.key from admin.users u
    left join admin.company_roles cr on cr.id = u.company_role_id where u.username = ${username}`;
  return r;
};

describe("CR-196 A5 · createUser nhận nhóm quyền", () => {
  test("A5 · createUser mặc định ⇒ nhóm Nhân viên, role member, vào group editor khi contracts đã bật", async () => {
    await enableContractsRaw();
    await create({ username: "n1" });
    expect(await roleOf("n1")).toEqual({ role: "member", key: "staff" });
    expect(await groupsOf("n1")).toEqual(["contracts-editor"]);
  });

  test("A5 · createUser công ty chưa bật contracts ⇒ có nhóm Nhân viên, không group", async () => {
    await create({ username: "n2" });
    expect(await roleOf("n2")).toEqual({ role: "member", key: "staff" });
    expect(await groupsOf("n2")).toEqual([]);
  });

  test("A5 · createUser company_role_id Chỉ xem ⇒ group viewer; nhóm mức Không ⇒ không group", async () => {
    await enableContractsRaw();
    const [v] =
      await owner`select id from admin.company_roles where tenant_id = ${ACME} and key = 'viewer'`;
    await create({ username: "n3", company_role_id: v?.id });
    expect(await groupsOf("n3")).toEqual(["contracts-viewer"]);
    const [z] = await owner`insert into admin.company_roles (tenant_id, key, name, contracts_level)
      values (${ACME}, 'khong-hd', '{"vi":"Không HĐ"}'::jsonb, 'none') returning id`;
    await create({ username: "n4", company_role_id: z?.id });
    expect(await roleOf("n4")).toEqual({ role: "member", key: "khong-hd" });
    expect(await groupsOf("n4")).toEqual([]);
  });

  test("A5 · createUser company_role_id của công ty khác ⇒ INVALID_REFERENCE, không tạo user", async () => {
    await owner`select admin.seed_company_roles(${GLOBEX}::uuid)`;
    const [g] =
      await owner`select id from admin.company_roles where tenant_id = ${GLOBEX} and key = 'staff'`;
    expect(await code(create({ username: "n5", company_role_id: g?.id }))).toBe(
      "INVALID_REFERENCE",
    );
    expect(await roleOf("n5")).toBeUndefined();
  });

  test("A5 · createUser tham số role kiểu cũ: tenant_admin ⇒ Quản lý + group owner (cần email); member ⇒ Nhân viên", async () => {
    await enableContractsRaw();
    expect(await code(create({ username: "n6", role: "tenant_admin" }))).toBe("EMAIL_REQUIRED");
    await create({ username: "n7", role: "tenant_admin", email: "n7@x.test" });
    expect(await roleOf("n7")).toEqual({ role: "tenant_admin", key: "manager" });
    expect(await groupsOf("n7")).toEqual(["contracts-owner"]);
    await create({ username: "n8", role: "member" });
    expect(await roleOf("n8")).toEqual({ role: "member", key: "staff" });
  });

  test("A9 · PATCH role trên người nội bộ ⇒ 422 ROLE_DERIVED, không đổi gì", async () => {
    await create({ username: "n9", email: "n9@x.test" });
    const [u] = await owner`select id, version from admin.users where username = 'n9'`;
    expect(
      await code(updateUser(as(A1), u?.id, { version: u?.version, role: "tenant_admin" })),
    ).toBe("ROLE_DERIVED");
    expect(await roleOf("n9")).toEqual({ role: "member", key: "staff" });
  });
});

describe("CR-196 A5 · gác tương thích", () => {
  test("A5 · người ngoài kèm company_role_id ⇒ INVALID_REFERENCE", async () => {
    await owner`select admin.seed_company_roles(${ACME}::uuid)`;
    const [r] =
      await owner`select id from admin.company_roles where tenant_id = ${ACME} and key = 'staff'`;
    const ext = createExternalUser(
      as(A1),
      { id: "01900000-0000-7000-8000-00000000f0aa", tenantId: ACME },
      { username: "dt1", display_name: "ĐT", locale: "vi", company_role_id: r?.id },
      async () => {},
    );
    expect(await code(ext)).toBe("INVALID_REFERENCE");
  });

  test("A9 · PATCH role hạ người Quản lý duy nhất cũng ⇒ ROLE_DERIVED (đổi nhóm đi qua API nhóm quyền), không đổi gì", async () => {
    await owner`select admin.seed_company_roles(${ACME}::uuid)`;
    await owner`insert into admin.company_roles (tenant_id, key, name, perm_level, staff_level)
      values (${ACME}, 'perm-only', '{"vi":"Chỉ phân quyền"}'::jsonb, 'admin', 'view')`;
    await owner`update admin.users set company_role_id = (select id from admin.company_roles where tenant_id = ${ACME} and key = 'manager') where id = ${A1}`;
    await owner`update admin.users set company_role_id = (select id from admin.company_roles where tenant_id = ${ACME} and key = 'perm-only') where id = ${A2}`;
    const [u] = await owner`select version from admin.users where id = ${A1}`;
    const as2 = { ...as(A2), actor: { userId: A2, tenantId: ACME, role: "tenant_admin" as const } };
    expect(await code(updateUser(as2, A1, { version: u?.version, role: "member" }))).toBe(
      "ROLE_DERIVED",
    );
    expect(await roleOf("a1")).toEqual({ role: "tenant_admin", key: "manager" });
  });
});
