// CR-196 · BR-NV-8, Q5–Q9: «Cấp lại mật khẩu tạm» (cả người đã đăng nhập) và «Tắt 2FA» ở CÔNG TY, qua HTTP + DB thật.
// Người thao tác OP = Nhân viên: Quản trị (Hợp đồng Ghi, Việc Giao việc), KHÔNG có Phân quyền: Quản trị, không tạo ra các đối tượng.
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { createDb, hashPassword, verifyPassword } from "@ai/db";
import { cloneMigratedTestDb, migrateFullTest } from "@ai/db/test-db";
import postgres from "postgres";
import { type Client, makeClient, seedRoles, U } from "./roles.int-fixture";

const OWNER = process.env.TEST_DATABASE_URL;
const API = process.env.TEST_ADMIN_API_DATABASE_URL;
if (!OWNER || !API) throw new Error("TEST_DATABASE_URL/TEST_ADMIN_API_DATABASE_URL chưa đặt");

const { A, M1, S1, GONE, EXT, FOREIGN } = U;
const id = (n: number) => `01900000-0000-7000-8000-00000000c1${String(10 + n)}`;
const OP = id(0); // Nhân viên: Quản trị, Hợp đồng Ghi
const PEER = id(1); // cùng nhóm với OP
const LOWER = id(2); // thấp hơn ở mọi khu vực
const CM = id(3); // Hợp đồng Quản trị qua nhóm quyền
const GRP = id(4); // nhóm quyền thấp + Hợp đồng Quản trị qua group NGOÀI nhóm quyền
const PERM = id(5); // nhóm có Phân quyền: Quản trị (trigger 0041 đặt role = tenant_admin)
const NOROLE = id(6); // chưa có nhóm quyền
const VIEWER_OP = id(7); // Nhân viên: Xem
const TASKUP = id(8); // chỉ cao hơn OP ở khu vực Việc (mọi việc)
const OPD = id(10); // như OP + grant contracts-admin TRỰC TIẾP (hub bỏ qua grant user lẻ)
const REALADM = id(11); // admin Hợp đồng thật qua group
const NOM = id(12); // Hợp đồng Quản trị danh nghĩa trên nhóm quyền, KHÔNG ở group nào
const DIRONLY = id(13); // chỉ grant contracts-admin trực tiếp (đối tượng: tính cao, thận trọng)
const WONLY = id(14); // quyền thật chỉ contracts-write
const RONLY = id(15); // quyền thật chỉ contracts-read (không lồng trong tập của WONLY)
const OLD = "mat-khau-cu-1";

const owner = postgres(OWNER, { max: 1, onnotice: () => {} });
const db = createDb(API, { max: 4 });
let client: Client;
let oldHash = "";
let nextSeq = 0;

beforeAll(async () => {
  await cloneMigratedTestDb(OWNER, { key: "full", migrate: migrateFullTest });
  const { pt } = await seedRoles(owner, db);
  client = await makeClient(db, pt);
  oldHash = await hashPassword(OLD);
  const mk = async (key: string, c: string, s: string, p: string, t: string) =>
    (
      await owner`insert into admin.company_roles (tenant_id, key, name, contracts_level, staff_level, perm_level, task_level)
        values (${A}, ${key}, jsonb_build_object('vi', ${key}::text), ${c}, ${s}, ${p}, ${t}) returning id`
    )[0]?.id as string;
  const ops = await mk("ops", "write", "admin", "none", "assign");
  const lower = await mk("lower", "read", "view", "none", "own");
  const cm = await mk("cm", "admin", "view", "none", "assign");
  const permAdm = await mk("permadm", "write", "view", "admin", "assign");
  const viewer = await mk("viewer-staff", "write", "view", "none", "all");
  const taskhi = await mk("taskhi", "write", "view", "none", "all");
  const mkUser = (u: string, name: string, role: string | null) =>
    owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, company_role_id)
      values (${u}, ${A}, ${name}, ${oldHash}, ${name}, 'member', ${role})`;
  await mkUser(OP, "op", ops);
  await mkUser(PEER, "peer", ops);
  await mkUser(LOWER, "lower1", lower);
  await mkUser(CM, "cm1", cm);
  await mkUser(GRP, "grp1", lower);
  await mkUser(PERM, "perm1", permAdm);
  await mkUser(NOROLE, "norole1", null);
  await mkUser(VIEWER_OP, "vop", viewer);
  await mkUser(TASKUP, "taskup", taskhi);
  await owner`update admin.users set company_role_id = null where id = ${NOROLE}`;
  // Group NGOÀI nhóm quyền cấp contracts-admin cho GRP (đúng cách nhóm quyền cũ/CR-112 để lại).
  const g = (
    await owner`insert into admin.groups (tenant_id, key, name) values (${A}, 'ngoai', '{"vi":"Ngoài"}') returning id`
  )[0]?.id as string;
  const f = (await owner`select id from admin.features where key = 'contracts-admin'`)[0]?.id;
  await owner`insert into admin.feature_entitlements (feature_id, tenant_id) values (${f}, ${A}) on conflict do nothing`;
  await owner`update admin.feature_entitlements set revoked_at = null where feature_id = ${f} and tenant_id = ${A}`;
  await owner`insert into admin.feature_grants (tenant_id, feature_id, group_id) values (${A}, ${f}, ${g})`;
  await owner`insert into admin.group_members (tenant_id, group_id, user_id) values (${A}, ${g}, ${GRP})`;
  // Quyền THẬT của hub = group được cấp từng feature contracts-<việc> (pack-guard.middleware.ts). Dựng bằng SQL của owner,
  // KHÔNG qua syncContractsMembership: đúng trạng thái còn lại khi nhóm quyền đổi/gỡ khỏi group sau backfill (nợ #312).
  const nom = await mk("nom", "admin", "admin", "none", "assign");
  for (const [u, n, r] of [
    [OPD, "opd", ops],
    [REALADM, "realadm", lower],
    [NOM, "nom1", nom],
    [DIRONLY, "dironly", lower],
    [WONLY, "wonly", ops],
    [RONLY, "ronly", lower],
  ] as const)
    await mkUser(u, n, r);
  const feat = async (a: string) =>
    (await owner`select id from admin.features where key = ${`contracts-${a}`}`)[0]?.id as string;
  for (const a of ["read", "write", "admin"]) {
    await owner`insert into admin.feature_entitlements (feature_id, tenant_id) values (${await feat(a)}, ${A}) on conflict do nothing`;
    await owner`update admin.feature_entitlements set revoked_at = null where feature_id = ${await feat(a)} and tenant_id = ${A}`;
  }
  const group = async (key: string, acts: string[], members: string[]) => {
    const gid = (
      await owner`insert into admin.groups (tenant_id, key, name) values (${A}, ${key}, jsonb_build_object('vi', ${key}::text)) returning id`
    )[0]?.id as string;
    for (const a of acts)
      await owner`insert into admin.feature_grants (tenant_id, feature_id, group_id) values (${A}, ${await feat(a)}, ${gid})`;
    for (const m of members)
      await owner`insert into admin.group_members (tenant_id, group_id, user_id) values (${A}, ${gid}, ${m})`;
  };
  await group("opg", ["read", "write"], [OP, PEER, OPD]);
  await group("adm", ["read", "write", "admin"], [REALADM]);
  await group("gw", ["write"], [WONLY]);
  await group("gr", ["read"], [RONLY]);
  for (const u of [OPD, DIRONLY])
    await owner`insert into admin.feature_grants (tenant_id, feature_id, user_id) values (${A}, ${await feat("admin")}, ${u})`;
});
/** Mỗi test đếm audit từ mốc riêng. */
beforeEach(async () => {
  nextSeq = Number((await owner`select coalesce(max(seq), 0) as m from admin.audit_log`)[0]?.m);
});
afterAll(async () => {
  await db.close();
  await owner.end();
});

/** Đưa đối tượng về trạng thái đã đăng nhập, mật khẩu cũ, có một phiên, đã bật 2FA. */
async function arm(u: string, totp = true) {
  await owner`update admin.users set password_hash = ${oldHash}, must_change_password = false, last_login_at = now() where id = ${u}`;
  await owner`delete from admin.refresh_tokens where user_id = ${u}`;
  await owner`insert into admin.refresh_tokens (user_id, tenant_id, family_id, token_hash, client, expires_at)
    values (${u}, ${A}, gen_random_uuid(), decode(md5(${u}) || md5('x'), 'hex'), 'web', now() + interval '1 day')`;
  await owner`delete from admin.user_totp where user_id = ${u}`;
  if (totp)
    await owner`insert into admin.user_totp (user_id, tenant_id, secret_ct, secret_iv, enabled_at)
      values (${u}, ${A}, decode(repeat('00', 36), 'hex'), decode(repeat('00', 12), 'hex'), now())`;
}
async function snap(u: string) {
  const r = (
    await owner`select u.password_hash as h, u.must_change_password as m,
      (select count(*)::int from admin.user_totp t where t.user_id = u.id) as totp,
      (select count(*)::int from admin.refresh_tokens r where r.user_id = u.id and r.revoked_at is null) as tokens,
      (select count(*)::int from admin.audit_log a where a.entity_id = u.id and a.seq > ${nextSeq}) as audits
      from admin.users u where u.id = ${u}`
  )[0];
  return { ...r } as { h: string; m: boolean; totp: number; tokens: number; audits: number };
}
const post = (who: string, target: string, action: "reset-password" | "disable-2fa") =>
  client.call(who, "POST", `/staff/${target}/${action}`);

type Denied = [
  name: string,
  who: string,
  target: string,
  status: number,
  code: string,
  reason?: string,
];
const DENIED: Denied[] = [
  ["chính mình", OP, OP, 403, "SELF_ACTION_FORBIDDEN"],
  ["quản trị công ty (tenant_admin)", OP, M1, 403, "ACCOUNT_ACTION_DENIED", "protected"],
  ["Phân quyền: Quản trị", OP, PERM, 403, "ACCOUNT_ACTION_DENIED", "protected"],
  ["đã nghỉ", OP, GONE, 400, "VALIDATION_ERROR"],
  ["đối tác", OP, EXT, 404, "NOT_FOUND"],
  ["công ty khác", OP, FOREIGN, 404, "NOT_FOUND"],
  ["Hợp đồng cao hơn qua nhóm quyền", OP, CM, 403, "ACCOUNT_ACTION_DENIED", "higher_level"],
  [
    "Hợp đồng cao hơn qua group ngoài nhóm quyền",
    OP,
    GRP,
    403,
    "ACCOUNT_ACTION_DENIED",
    "higher_level",
  ],
  ["chưa có nhóm quyền (không rõ mức)", OP, NOROLE, 403, "ACCOUNT_ACTION_DENIED", "unknown_level"],
  ["người gọi chỉ Nhân viên: Xem", VIEWER_OP, LOWER, 403, "FORBIDDEN"],
  ["cao hơn chỉ ở khu vực Việc", OP, TASKUP, 403, "ACCOUNT_ACTION_DENIED", "higher_level"],
  ["người gọi chỉ có nhóm thấp (không Nhân viên: Quản trị)", LOWER, PEER, 403, "FORBIDDEN"],
];

describe("CR-196 · cấp lại mật khẩu tạm cho người đã đăng nhập (Q5)", () => {
  test("thành công: mật khẩu cũ hỏng, tạm dùng được + bắt đổi, mọi phiên bị thu hồi, đúng một audit không bí mật", async () => {
    await arm(LOWER);
    const before = await snap(LOWER);
    expect(before.tokens).toBe(1);
    const r = await post(OP, LOWER, "reset-password");
    expect(r.status).toBe(200);
    const temp = r.json.temp_password as string;
    const after = await snap(LOWER);
    expect(await verifyPassword(OLD, after.h)).toBe(false);
    expect(await verifyPassword(temp, after.h)).toBe(true);
    expect(after.m).toBe(true);
    expect(after.tokens).toBe(0);
    expect(after.audits).toBe(1);
    const rows =
      await owner`select actor_id, entity_id, action, summary, before, after from admin.audit_log
      where entity_id = ${LOWER} and seq > ${nextSeq}`;
    expect(rows[0]?.actor_id).toBe(OP);
    expect(rows[0]?.summary.password_reset).toBe(true);
    const dump = JSON.stringify(rows);
    expect(dump).not.toContain(temp);
    expect(dump).not.toContain(after.h);
    expect(dump).not.toContain(before.h);
  });
  test("ngang mức (PEER) cũng được; Evolu hộ cần lý do và audit mang support_reason", async () => {
    await arm(PEER);
    expect((await post(OP, PEER, "reset-password")).status).toBe(200);
    await arm(CM);
    const noReason = await client.asEvolu({
      method: "POST",
      path: `/staff/${CM}/reset-password?tenant_id=${A}`,
    });
    expect(noReason.status).toBeGreaterThanOrEqual(400);
    expect((await snap(CM)).audits).toBe(0);
    const ok = await client.asEvolu({
      method: "POST",
      path: `/staff/${CM}/reset-password?tenant_id=${A}`,
      reason: "Khách mất mật khẩu",
    });
    expect(ok.status).toBe(200);
    const row = (
      await owner`select summary from admin.audit_log where entity_id = ${CM} order by seq desc limit 1`
    )[0];
    expect(row?.summary.support_reason).toBe("Khách mất mật khẩu");
  });
});

describe("CR-196 · tắt 2FA (Q6)", () => {
  test("thành công: dữ liệu TOTP mất, phiên còn, audit đúng người; gọi lại ⇒ 409 TOTP_NOT_ENABLED", async () => {
    await arm(LOWER);
    const before = await snap(LOWER);
    const r = await post(OP, LOWER, "disable-2fa");
    expect(r.status).toBe(200);
    const after = await snap(LOWER);
    expect(after.totp).toBe(0);
    expect(after.tokens).toBe(1);
    expect(after.h).toBe(before.h);
    expect(after.audits).toBe(1);
    const row = (
      await owner`select actor_id, entity, action, before, after from admin.audit_log where entity_id = ${LOWER} and seq > ${nextSeq}`
    )[0];
    expect([row?.actor_id, row?.entity, row?.action]).toEqual([OP, "user_totp", "delete"]);
    expect(JSON.stringify(row)).not.toContain("secret");
    const again = await post(OP, LOWER, "disable-2fa");
    expect([again.status, again.json.error.code]).toEqual([409, "TOTP_NOT_ENABLED"]);
    expect((await snap(LOWER)).audits).toBe(1);
  });
  test("người không đủ quyền không biết 2FA đã bật hay chưa: bị từ chối quyền TRƯỚC khi kiểm 2FA", async () => {
    await arm(CM, false);
    const r = await post(OP, CM, "disable-2fa");
    expect([r.status, r.json.error.code]).toEqual([403, "ACCOUNT_ACTION_DENIED"]);
  });
});

describe("CR-196 · từ chối từng ca, dữ liệu không đổi (Q7, Q8)", () => {
  for (const action of ["reset-password", "disable-2fa"] as const)
    for (const [name, who, target, status, code, reason] of DENIED) {
      test(`${action}: ${name} ⇒ ${status} ${code}`, async () => {
        for (const u of [LOWER, CM, GRP, PERM, TASKUP, NOROLE, M1]) await arm(u);
        const before = await snap(target);
        const r = await post(who, target, action);
        expect([r.status, r.json.error.code]).toEqual([status, code]);
        if (reason) expect(r.json.error.details.reason).toBe(reason);
        if (target !== FOREIGN && target !== EXT && target !== GONE) {
          expect(await snap(target)).toEqual(before);
        }
        const ok =
          await owner`select count(*)::int as n from admin.audit_log where seq > ${nextSeq} and entity_id = ${target}`;
        expect(ok[0]?.n).toBe(0);
      });
    }
});

const REAL: [name: string, who: string, target: string][] = [
  ["grant admin TRỰC TIẾP không là quyền thật của người thao tác", OPD, REALADM],
  ["mức danh nghĩa trên nhóm quyền mà không ở group thật", NOM, LOWER],
  ["đối tượng chỉ có grant trực tiếp vẫn bị tính cao (thận trọng)", OP, DIRONLY],
  ["quyền theo từng việc không lồng nhau: chỉ write ⊉ chỉ read", WONLY, RONLY],
];

describe("CR-196 · mức Hợp đồng = quyền THẬT của hub (group + entitlement), không danh nghĩa (BR-NV-8, Q8)", () => {
  for (const action of ["reset-password", "disable-2fa"] as const)
    for (const [name, who, target] of REAL) {
      test(`${action}: ${name} ⇒ 403 higher_level, dữ liệu và cờ không đổi`, async () => {
        await arm(target);
        const before = await snap(target);
        const r = await post(who, target, action);
        expect([r.status, r.json.error.code]).toEqual([403, "ACCOUNT_ACTION_DENIED"]);
        expect(r.json.error.details.reason).toBe("higher_level");
        expect(await snap(target)).toEqual(before);
        const list = await client.call(who, "GET", "/staff?limit=100");
        const row = list.json.items.find((x: { user_id: string }) => x.user_id === target);
        expect([row.can_reset_password, row.can_disable_2fa]).toEqual([false, false]);
      });
    }
  test("người thao tác có quyền thật qua group ⇒ ngang mức thì được (OP→PEER), thấp hơn thì được (OP→LOWER)", async () => {
    await arm(PEER);
    await arm(LOWER);
    expect((await post(OP, PEER, "reset-password")).status).toBe(200);
    expect((await post(OP, LOWER, "disable-2fa")).status).toBe(200);
  });
  for (const mode of ["entitlement bị thu hồi", "feature off"] as const)
    test(`contracts-read ${mode} ⇒ công ty không dùng được gói: khu vực Hợp đồng không chặn ai`, async () => {
      const f = (await owner`select id from admin.features where key = 'contracts-read'`)[0]?.id;
      const off = mode === "feature off";
      if (off) await owner`update admin.features set status = 'off' where id = ${f}`;
      else
        await owner`update admin.feature_entitlements set revoked_at = now() where feature_id = ${f} and tenant_id = ${A}`;
      try {
        await arm(LOWER);
        await arm(CM);
        expect((await post(NOM, LOWER, "reset-password")).status).toBe(200);
        expect((await post(OP, CM, "disable-2fa")).status).toBe(200);
        const row = (await client.call(NOM, "GET", "/staff?limit=100")).json.items.find(
          (x: { user_id: string }) => x.user_id === CM,
        );
        expect(row.can_reset_password).toBe(true);
      } finally {
        if (off) await owner`update admin.features set status = 'on' where id = ${f}`;
        else
          await owner`update admin.feature_entitlements set revoked_at = null where feature_id = ${f} and tenant_id = ${A}`;
      }
    });
});

describe("CR-196 · cờ trong danh sách khớp POST (BR-NV-8)", () => {
  test("cùng ma trận: can_reset_password / can_disable_2fa của OP khớp kết quả POST; Nhân viên: Xem luôn false", async () => {
    const targets = [OP, PEER, LOWER, CM, GRP, PERM, NOROLE, M1, S1, GONE, EXT];
    for (const u of targets) if (u !== GONE && u !== EXT) await arm(u, u !== S1);
    const list = await client.call(OP, "GET", "/staff?limit=100");
    expect(list.status).toBe(200);
    const flag = (u: string) =>
      list.json.items.find((x: { user_id: string }) => x.user_id === u) as
        | { can_reset_password: boolean; can_disable_2fa: boolean }
        | undefined;
    for (const u of targets) {
      const f = flag(u);
      if (!f) continue; // đối tác không nằm trong danh sách nhân viên
      const reset = await post(OP, u, "reset-password");
      expect([u, f.can_reset_password]).toEqual([u, reset.status === 200]);
      await arm(u, u !== S1);
      const dis = await post(OP, u, "disable-2fa");
      expect([u, f.can_disable_2fa]).toEqual([u, dis.status === 200]);
    }
    expect(flag(LOWER)).toEqual(
      expect.objectContaining({ can_reset_password: true, can_disable_2fa: true }),
    );
    expect(flag(S1)).toEqual(
      expect.objectContaining({ can_reset_password: true, can_disable_2fa: false }),
    );
    expect(flag(OP)).toEqual(
      expect.objectContaining({ can_reset_password: false, can_disable_2fa: false }),
    );
    const low = await client.call(VIEWER_OP, "GET", "/staff?limit=100");
    expect(
      low.json.items.every(
        (x: { can_reset_password: boolean; can_disable_2fa: boolean }) =>
          !x.can_reset_password && !x.can_disable_2fa,
      ),
    ).toBe(true);
  });
  test("số câu SQL của cờ không phụ thuộc số hàng: đúng 1 câu accountFacts cho trang 5 và trang 100", async () => {
    const { withScope } = await import("@ai/db");
    const { accountFacts } = await import("./staff.repo");
    const ids = (await owner`select id from admin.users where tenant_id = ${A}`).map(
      (r) => r.id as string,
    );
    for (const n of [5, ids.length]) {
      let calls = 0;
      await withScope(db, { kind: "tenant", tenantId: A }, async (tx) => {
        const spy = new Proxy(tx, {
          get: (o, k) =>
            k === "execute"
              ? (...a: Parameters<typeof o.execute>) => {
                  calls++;
                  return o.execute(...a);
                }
              : Reflect.get(o, k),
        });
        await accountFacts(spy, A, ids.slice(0, n));
      });
      expect(calls).toBe(1);
    }
  });
});
