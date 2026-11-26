// CR-125 · S1 · C1 · bật app cho công ty (đường wizard onboard) ⇒ quản trị công ty vào vai Chủ gói ngay, người thường thì không,
// công ty khác không bị đụng, lặp lại không nhân đôi. DB thật (role admin_api, DB mẫu "full" có gói `pkdemo`).
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { createDb, withScope } from "@ai/db";
import { cloneMigratedTestDb, migrateFullTest } from "@ai/db/test-db";
import postgres from "postgres";
import { insertTenant } from "../tenant-onboard/adapters/onboard.repo";
import { createFirstAdmin } from "../users/users.service";
import { enablePack, type PacksCall } from "./packs.service";

const OWNER = process.env.TEST_DATABASE_URL;
const API = process.env.TEST_ADMIN_API_DATABASE_URL;
if (!OWNER || !API) throw new Error("TEST_DATABASE_URL/TEST_ADMIN_API_DATABASE_URL chưa đặt");

const id = (n: number) => `01900000-0000-7000-8000-000000c125${String(n).padStart(2, "0")}`;
const [PT, PA, TA, TB, ADMIN_A, MEMBER_A, ADMIN_B, OFF_A, LOCK_A] = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(
  id,
) as string[];
const PK = "pkdemo";
let owner: postgres.Sql;
let db: ReturnType<typeof createDb>;

const platform = (): PacksCall => ({
  ctx: { db },
  actor: { userId: PA as string },
  scope: { kind: "platform" },
});

/** Người (username) đang ở Group `<PK>-<vai>` của tenant. */
const membersOf = async (tenantId: string, role: string) =>
  (
    await owner<{ u: string }[]>`select u.username as u from admin.group_members m
      join admin.groups g on g.id = m.group_id join admin.users u on u.id = m.user_id
      where m.tenant_id = ${tenantId} and g.key = ${`${PK}-${role}`} order by 1`
  ).map((r) => r.u);

beforeAll(async () => {
  await cloneMigratedTestDb(OWNER, { key: "full", migrate: migrateFullTest });
  owner = postgres(OWNER as string, { max: 2, onnotice: () => {} });
  db = createDb(API as string, { max: 4 });
  await owner`insert into admin.tenants (id, key, name) values
    (${PT as string}, 'plat', 'P'), (${TA as string}, 'acme', 'A'), (${TB as string}, 'beta', 'B')`;
  await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, email, kind, external_org_id)
    values (${PA as string}, ${PT as string}, 'root', 'h', 'Root', 'platform_admin', 'r@x.test', 'internal', null),
      (${ADMIN_A as string}, ${TA as string}, 'admin-a', 'h', 'Admin A', 'tenant_admin', 'aa@x.test', 'internal', null),
      (${MEMBER_A as string}, ${TA as string}, 'lan', 'h', 'Lan', 'member', 'lan@x.test', 'internal', null),
      (${ADMIN_B as string}, ${TB as string}, 'admin-b', 'h', 'Admin B', 'tenant_admin', 'ab@x.test', 'internal', null)`;
  // quản trị đã vô hiệu hoá / bị công ty khoá: KHÔNG được làm Chủ gói
  await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, email, kind, active, deactivated_at)
    values (${OFF_A as string}, ${TA as string}, 'admin-off', 'h', 'Off', 'tenant_admin', 'off@x.test', 'internal', false, now())`;
  await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, email, kind, locked_by_tenant)
    values (${LOCK_A as string}, ${TA as string}, 'admin-lock', 'h', 'Lock', 'tenant_admin', 'lock@x.test', 'internal', true)`;
});

/** Dòng nhật ký "thành viên Group" của Group Chủ gói: danh sách `added` theo thứ tự ghi. */
const addedAudit = async (tenantId: string) =>
  (
    await owner<{ added: string[] }[]>`select a.summary->'added' as added from admin.audit_log a
      join admin.groups g on g.id = a.entity_id
      where a.tenant_id = ${tenantId} and g.key = ${`${PK}-owner`} and a.summary ? 'added' order by a.seq`
  ).map((r) => r.added);
afterAll(async () => {
  await db?.close();
  await owner?.end();
});

describe("CR-125 · S1 · quản trị công ty đầu tiên dùng được app đã gán", () => {
  test("C1 · bật app bằng đường wizard ⇒ quản trị công ty vào vai Chủ gói (đủ quyền gói); người thường và công ty khác thì không; lặp lại không nhân đôi", async () => {
    await enablePack(platform(), TA as string, PK, "read", { grantTenantAdmins: true });
    expect(await membersOf(TA as string, "owner")).toEqual(["admin-a"]);
    expect(await membersOf(TA as string, "editor")).toEqual([]);
    expect(await membersOf(TA as string, "viewer")).toEqual([]);
    // người thường không có vai nào của gói
    const [lan] = await owner<{ n: number }[]>`select count(*)::int as n from admin.group_members
      where user_id = ${MEMBER_A as string}`;
    expect(lan?.n).toBe(0);
    // quyền thật: Group Chủ gói giữ đủ 3 mã gói (trần công ty mới quyết định mức dùng được)
    const feats = await owner<{ k: string }[]>`select f.key as k from admin.group_members m
      join admin.feature_grants fg on fg.group_id = m.group_id
      join admin.features f on f.id = fg.feature_id
      where m.user_id = ${ADMIN_A as string} order by 1`;
    expect(feats.map((f) => f.k)).toEqual(["pkdemo-admin", "pkdemo-read", "pkdemo-write"]);
    // công ty khác chưa bật gói ⇒ không có gì
    expect(await membersOf(TB as string, "owner")).toEqual([]);
    // lặp lại ⇒ không nhân đôi
    await enablePack(platform(), TA as string, PK, "write", { grantTenantAdmins: true });
    expect(await membersOf(TA as string, "owner")).toEqual(["admin-a"]); // admin-off/admin-lock không vào
    expect(await addedAudit(TA as string)).toEqual([["admin-a"]]); // vết ai được làm Chủ gói (chỉ lần đầu)
  });

  test("C1 · gói đã bật từ trước, quản trị bị gỡ khỏi Chủ gói ⇒ bật lại vẫn thêm VÀ ghi nhật ký", async () => {
    await owner`delete from admin.group_members where tenant_id = ${TA as string}`;
    await enablePack(platform(), TA as string, PK, undefined, { grantTenantAdmins: true });
    expect(await membersOf(TA as string, "owner")).toEqual(["admin-a"]);
    expect(await addedAudit(TA as string)).toEqual([["admin-a"], ["admin-a"]]);
  });

  test("C1 · công ty B bật app ⇒ chỉ quản trị của B vào vai, không đụng quản trị của A", async () => {
    await enablePack(platform(), TB as string, PK, undefined, { grantTenantAdmins: true });
    expect(await membersOf(TB as string, "owner")).toEqual(["admin-b"]);
    expect(await membersOf(TA as string, "owner")).toEqual(["admin-a"]);
  });

  test("không bật tuỳ chọn (importer/CLI) ⇒ hành vi cũ, không tự thêm ai", async () => {
    await owner`delete from admin.group_members where tenant_id = ${TB as string}`;
    await enablePack(platform(), TB as string, PK);
    expect(await membersOf(TB as string, "owner")).toEqual([]);
  });
});

// CR-196 A5 · công ty mới + bật contracts giữ nhóm quyền nhất quán.
const CT = id(20);
const T_NEW = id(21);
const T_ON = id(22);
const CA = id(31);
const CB = id(32);
const CC = id(33);
const CD = id(34);
const crKey = async (username: string) => {
  const [r] = await owner<
    { key: string | null; role: string }[]
  >`select cr.key, u.role from admin.users u
    left join admin.company_roles cr on cr.id = u.company_role_id where u.username = ${username}`;
  return r;
};
const contractsGroups = async (tenantId: string, username: string) =>
  (
    await owner<{ k: string }[]>`select g.key as k from admin.group_members m
      join admin.groups g on g.id = m.group_id join admin.users u on u.id = m.user_id
      where m.tenant_id = ${tenantId} and u.username = ${username} order by 1`
  ).map((r) => r.k);

describe("CR-196 A5 · công ty mới và bật contracts", () => {
  test("A5 · công ty mới ⇒ 3 nhóm quyền mặc định, người đầu tiên là Quản lý và tenant_admin", async () => {
    await owner`insert into admin.tenants (id, key, name) values (${T_NEW}, 'newco', 'N')`;
    await withScope(db, { kind: "platform" }, (tx) =>
      createFirstAdmin(
        tx,
        { tenantId: T_NEW, username: "boss", displayName: "Boss", email: "b@x.test", locale: "vi" },
        "h",
        PA as string,
      ),
    );
    const keys = await owner<{ key: string }[]>`select key from admin.company_roles
      where tenant_id = ${T_NEW} order by key`;
    expect(keys.map((k) => k.key)).toEqual(["manager", "staff", "viewer"]);
    expect(await crKey("boss")).toEqual({ key: "manager", role: "tenant_admin" });
  });

  test("A5 · onboarding insertTenant ⇒ công ty có 3 nhóm quyền mặc định", async () => {
    const ok = await withScope(db, { kind: "platform" }, (tx) =>
      insertTenant(
        tx,
        { id: T_ON, key: "onb", name: "O", timezone: "UTC", profile: {}, settings: {} } as never,
        PA as string,
      ),
    );
    expect(ok).toBe(true);
    const [n] = await owner<
      { n: number }[]
    >`select count(*)::int as n from admin.company_roles where tenant_id = ${T_ON}`;
    expect(n?.n).toBe(3);
  });

  test("A5 · bật contracts ⇒ mọi người nội bộ vào group đúng nhóm quyền; nhóm Không ⇒ không group; bật lại không nhân đôi", async () => {
    await owner`insert into admin.tenants (id, key, name) values (${CT}, 'ctco', 'C')`;
    await owner`insert into admin.features (key, name) values ('contracts-read', '{"vi":"r"}'::jsonb),
      ('contracts-write', '{"vi":"w"}'::jsonb), ('contracts-admin', '{"vi":"a"}'::jsonb) on conflict do nothing`;
    await owner`select admin.seed_company_roles(${CT}::uuid)`;
    await owner`insert into admin.company_roles (tenant_id, key, name, contracts_level)
      values (${CT}, 'khong-hd', '{"vi":"Không HĐ"}'::jsonb, 'none')`;
    await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, email, kind, role, company_role_id)
      select v.id::uuid, ${CT}, v.u, 'h', v.u, v.u || '@x.test', 'internal', 'member', cr.id
      from (values (${CA}, 'ca', 'manager'), (${CB}, 'cb', 'staff'), (${CC}, 'cc', 'viewer'), (${CD}, 'cd', 'khong-hd')) v(id, u, k)
      join admin.company_roles cr on cr.tenant_id = ${CT} and cr.key = v.k`;
    await enablePack(platform(), CT, "contracts", undefined, { grantTenantAdmins: true });
    expect(await contractsGroups(CT, "ca")).toEqual(["contracts-owner"]);
    expect(await contractsGroups(CT, "cb")).toEqual(["contracts-editor"]);
    expect(await contractsGroups(CT, "cc")).toEqual(["contracts-viewer"]);
    expect(await contractsGroups(CT, "cd")).toEqual([]);
    const [link] = await owner<{ n: number }[]>`select count(*)::int as n from admin.company_roles
      where tenant_id = ${CT} and contracts_role_id is not null`;
    expect(link?.n).toBe(3);
    await owner`update admin.feature_entitlements set revoked_at = now() where tenant_id = ${CT}`;
    await enablePack(platform(), CT, "contracts", undefined, { grantTenantAdmins: true });
    const [m] = await owner<
      { n: number }[]
    >`select count(*)::int as n from admin.group_members where tenant_id = ${CT}`;
    expect(m?.n).toBe(3);
  });
});
