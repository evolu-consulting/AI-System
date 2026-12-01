// CR-196 · BR-NV-8, Q5, Q7, Q9, Q11: «Cấp lại mật khẩu tạm» (cả người đã đăng nhập) ở CÔNG TY, qua HTTP + DB thật.
// Người thao tác OP = quản trị công ty (Phân quyền: Quản trị), Nhân viên: Xem, KHÔNG tạo ra các đối tượng. Chỉ so quản trị, không so mức.
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { createDb, hashPassword, verifyPassword, withScope } from "@ai/db";
import { cloneMigratedTestDb, migrateFullTest } from "@ai/db/test-db";
import postgres from "postgres";
import { isAppError } from "../../lib/errors";
import { type Client, makeClient, seedRoles, U } from "./roles.int-fixture";
import { resetStaffPassword } from "./staff.account";
import { accountFacts } from "./staff.repo";

const OWNER = process.env.TEST_DATABASE_URL;
const API = process.env.TEST_ADMIN_API_DATABASE_URL;
if (!OWNER || !API) throw new Error("TEST_DATABASE_URL/TEST_ADMIN_API_DATABASE_URL chưa đặt");

const { A, M1, S1, GONE, EXT, FOREIGN } = U;
const id = (n: number) => `01900000-0000-7000-8000-00000000c1${String(10 + n)}`;
const OP = id(0); // Phân quyền: Quản trị + Nhân viên: Xem (không Nhân viên: Quản trị)
const HR = id(1); // Nhân viên: Quản trị, KHÔNG Phân quyền
const LOGGED = id(2); // người thường đã đăng nhập
const NEVER = id(3); // chưa từng đăng nhập (phải đổi mật khẩu)
const CM = id(4); // Hợp đồng Quản trị qua nhóm quyền
const GRP = id(5); // grant contracts-admin trực tiếp + qua group (quyền mà OP không có)
const PERM2 = id(6); // quản trị công ty khác
const NOROLE = id(7); // chưa có nhóm quyền, role member
const VIEWER = id(8); // Nhân viên: Xem, không Phân quyền
const STALE = id(9); // DB: Nhân viên: Quản trị, không Phân quyền (JWT cũ còn ghi tenant_admin)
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
  const padm = await mk("padm", "none", "view", "admin", "own"); // trigger 0041 đặt role = tenant_admin
  const hr = await mk("hr", "write", "admin", "none", "assign");
  const lower = await mk("lower", "read", "view", "none", "own");
  const cm = await mk("cm", "admin", "admin", "none", "all");
  const mkUser = (u: string, name: string, role: string | null) =>
    owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, company_role_id)
      values (${u}, ${A}, ${name}, ${oldHash}, ${name}, 'member', ${role})`;
  await mkUser(OP, "op", padm);
  await mkUser(HR, "hr1", hr);
  await mkUser(LOGGED, "logged", lower);
  await mkUser(NEVER, "never", lower);
  await mkUser(CM, "cm1", cm);
  await mkUser(GRP, "grp1", lower);
  await mkUser(PERM2, "perm2", padm);
  await mkUser(NOROLE, "norole1", null);
  await mkUser(VIEWER, "viewer1", lower);
  await mkUser(STALE, "stale1", hr);
  await owner`update admin.users set company_role_id = null where id = ${NOROLE}`;
  // GRP: quyền Hợp đồng Quản trị cấp TRỰC TIẾP và qua group, nằm ngoài nhóm quyền; OP không có quyền này.
  const g = (
    await owner`insert into admin.groups (tenant_id, key, name) values (${A}, 'ngoai', '{"vi":"Ngoài"}') returning id`
  )[0]?.id as string;
  const f = (await owner`select id from admin.features where key = 'contracts-admin'`)[0]?.id;
  await owner`insert into admin.feature_entitlements (feature_id, tenant_id) values (${f}, ${A}) on conflict do nothing`;
  await owner`insert into admin.feature_grants (tenant_id, feature_id, group_id) values (${A}, ${f}, ${g})`;
  await owner`insert into admin.feature_grants (tenant_id, feature_id, user_id) values (${A}, ${f}, ${GRP})`;
  await owner`insert into admin.group_members (tenant_id, group_id, user_id) values (${A}, ${g}, ${GRP})`;
});
/** Mỗi test đếm audit từ mốc riêng. */
beforeEach(async () => {
  nextSeq = Number((await owner`select coalesce(max(seq), 0) as m from admin.audit_log`)[0]?.m);
});
afterAll(async () => {
  await db.close();
  await owner.end();
});

/** Đưa đối tượng về trạng thái đã đăng nhập, mật khẩu cũ, có một phiên. */
async function arm(u: string) {
  await owner`update admin.users set password_hash = ${oldHash}, must_change_password = false, last_login_at = now() where id = ${u}`;
  await owner`delete from admin.refresh_tokens where user_id = ${u}`;
  await owner`insert into admin.refresh_tokens (user_id, tenant_id, family_id, token_hash, client, expires_at)
    values (${u}, ${A}, gen_random_uuid(), decode(md5(${u}) || md5('x'), 'hex'), 'web', now() + interval '1 day')`;
}
async function snap(u: string) {
  const r = (
    await owner`select u.password_hash as h, u.must_change_password as m,
      (select count(*)::int from admin.refresh_tokens r where r.user_id = u.id and r.revoked_at is null) as tokens,
      (select count(*)::int from admin.audit_log a where a.entity_id = u.id and a.seq > ${nextSeq}) as audits
      from admin.users u where u.id = ${u}`
  )[0];
  return { ...r } as { h: string; m: boolean; tokens: number; audits: number };
}
const post = (
  who: string,
  target: string,
  action: "reset-password" | "disable-2fa" = "reset-password",
) => client.call(who, "POST", `/staff/${target}/${action}`);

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
  ["quản trị công ty khác", OP, PERM2, 403, "ACCOUNT_ACTION_DENIED", "protected"],
  ["đã nghỉ", OP, GONE, 400, "VALIDATION_ERROR"],
  ["đối tác", OP, EXT, 404, "NOT_FOUND"],
  ["công ty khác", OP, FOREIGN, 404, "NOT_FOUND"],
  ["Nhân viên: Quản trị không có Phân quyền (HR)", HR, LOGGED, 403, "FORBIDDEN"],
  ["người gọi chỉ Nhân viên: Xem, không Phân quyền", VIEWER, LOGGED, 403, "FORBIDDEN"],
];

describe("CR-196 · cấp lại mật khẩu tạm (Q5, Q11)", () => {
  test("thành công cho người đã đăng nhập: mật khẩu cũ hỏng, tạm dùng được + bắt đổi, mọi phiên bị thu hồi, đúng một audit không bí mật", async () => {
    await arm(LOGGED);
    const before = await snap(LOGGED);
    expect(before.tokens).toBe(1);
    const r = await post(OP, LOGGED, "reset-password");
    expect(r.status).toBe(200);
    const temp = r.json.temp_password as string;
    const after = await snap(LOGGED);
    expect(await verifyPassword(OLD, after.h)).toBe(false);
    expect(await verifyPassword(temp, after.h)).toBe(true);
    expect(after.m).toBe(true);
    expect(after.tokens).toBe(0);
    expect(after.audits).toBe(1);
    const rows =
      await owner`select actor_id, entity_id, action, summary, before, after from admin.audit_log
      where entity_id = ${LOGGED} and seq > ${nextSeq}`;
    expect(rows[0]?.actor_id).toBe(OP);
    expect(rows[0]?.summary.password_reset).toBe(true);
    const dump = JSON.stringify(rows);
    expect(dump).not.toContain(temp);
    expect(dump).not.toContain(after.h);
    expect(dump).not.toContain(before.h);
  });
  for (const [name, target] of [
    ["người chưa từng đăng nhập", NEVER],
    ["người có quyền mà quản trị không có (grant contracts-admin trực tiếp và qua group)", GRP],
    ["người có Hợp đồng Quản trị qua nhóm quyền", CM],
    ["người chưa có nhóm quyền (role member)", NOROLE],
    ["người có Nhân viên: Quản trị", HR],
  ] as const)
    test(`quản trị công ty không tạo ra dữ liệu (chỉ Nhân viên: Xem) cấp lại được cho ${name}`, async () => {
      await arm(target);
      if (target === NEVER)
        await owner`update admin.users set must_change_password = true, last_login_at = null where id = ${NEVER}`;
      const r = await post(OP, target);
      expect(r.status).toBe(200);
      const after = await snap(target);
      expect(await verifyPassword(r.json.temp_password as string, after.h)).toBe(true);
      expect([after.m, after.tokens, after.audits]).toEqual([true, 0, 1]);
    });
  test("Evolu hộ cần lý do, audit mang support_reason; cấp được cả cho quản trị công ty", async () => {
    await arm(PERM2);
    const path = `/staff/${PERM2}/reset-password?tenant_id=${A}`;
    const noReason = await client.asEvolu({ method: "POST", path });
    expect(noReason.status).toBeGreaterThanOrEqual(400);
    expect((await snap(PERM2)).audits).toBe(0);
    const ok = await client.asEvolu({ method: "POST", path, reason: "Khách mất mật khẩu" });
    expect(ok.status).toBe(200);
    const row = (
      await owner`select summary from admin.audit_log where entity_id = ${PERM2} order by seq desc limit 1`
    )[0];
    expect(row?.summary.support_reason).toBe("Khách mất mật khẩu");
  });
});

describe("CR-196 · không có «Tắt 2FA» ở CÔNG TY (Q6 bỏ)", () => {
  test("POST /staff/:id/disable-2fa ⇒ 404, dữ liệu không đổi", async () => {
    await arm(LOGGED);
    const before = await snap(LOGGED);
    // Không có route ⇒ Hono trả «404 Not Found» dạng chữ thường (không JSON); 404 nghiệp vụ là JSON ⇒ json null phân biệt được.
    const r = await post(OP, LOGGED, "disable-2fa");
    expect(r.status).toBe(404);
    expect(r.json).toBeNull();
    expect(await snap(LOGGED)).toEqual(before);
  });
});

describe("CR-196 · từ chối từng ca, dữ liệu không đổi (Q7, Q11)", () => {
  for (const [name, who, target, status, code, reason] of DENIED) {
    test(`reset-password: ${name} ⇒ ${status} ${code}`, async () => {
      for (const u of [LOGGED, PERM2, M1, HR, OP, GONE, EXT, FOREIGN]) await arm(u);
      const before = await snap(target);
      const r = await post(who, target);
      expect([r.status, r.json.error.code]).toEqual([status, code]);
      if (reason) expect(r.json.error.details.reason).toBe(reason);
      expect(await snap(target)).toEqual(before);
      const n =
        await owner`select count(*)::int as n from admin.audit_log where seq > ${nextSeq} and entity_id = ${target}`;
      expect(n[0]?.n).toBe(0);
    });
  }
  test("người gọi bị khoá/cho nghỉ (active=false) nhưng DB còn Phân quyền: Quản trị, gọi thẳng service ⇒ FORBIDDEN, dữ liệu không đổi", async () => {
    await arm(LOGGED);
    const before = await snap(LOGGED);
    await owner`update admin.users set active = false where id = ${OP}`;
    try {
      const scope = { kind: "tenant", tenantId: A } as const;
      const actor = {
        userId: OP,
        tenantId: A,
        tenantKey: "ta",
        role: "tenant_admin",
        sid: null,
      } as const;
      const e = await resetStaffPassword(
        { ctx: { db, limiter: undefined, now: () => new Date() }, actor, scope },
        undefined,
        LOGGED,
      ).catch((x) => x);
      expect(isAppError(e) && e.code).toBe("FORBIDDEN");
    } finally {
      await owner`update admin.users set active = true where id = ${OP}`;
    }
    expect(await snap(LOGGED)).toEqual(before);
  });
  test("JWT còn ghi tenant_admin nhưng DB đã hạ quyền (Nhân viên: Quản trị, không Phân quyền) ⇒ FORBIDDEN, dữ liệu không đổi", async () => {
    await arm(LOGGED);
    const before = await snap(LOGGED);
    const scope = { kind: "tenant", tenantId: A } as const;
    const actor = {
      userId: STALE,
      tenantId: A,
      tenantKey: "ta",
      role: "tenant_admin",
      sid: null,
    } as const;
    const e = await resetStaffPassword(
      { ctx: { db, limiter: undefined, now: () => new Date() }, actor, scope },
      undefined,
      LOGGED,
    ).catch((x) => x);
    expect(isAppError(e) && e.code).toBe("FORBIDDEN");
    expect(await snap(LOGGED)).toEqual(before);
  });
});

describe("CR-196 · cờ trong danh sách khớp POST (BR-NV-8, Q11)", () => {
  type Item = { user_id: string; can_reset_password: boolean };
  const flagsOf = async (who: string) =>
    ((await client.call(who, "GET", "/staff?limit=100")).json.items as Item[]) ?? [];

  test("cùng ma trận: can_reset_password của OP khớp kết quả POST; Quản trị: Xem vẫn thấy cờ", async () => {
    const targets = [OP, HR, LOGGED, NEVER, CM, GRP, PERM2, NOROLE, M1, S1, GONE, EXT];
    for (const u of targets) if (u !== GONE && u !== EXT) await arm(u);
    const items = await flagsOf(OP);
    for (const u of targets) {
      const f = items.find((x) => x.user_id === u);
      if (!f) continue; // đối tác không nằm trong danh sách nhân viên
      const reset = await post(OP, u);
      expect([u, f.can_reset_password]).toEqual([u, reset.status === 200]);
    }
    const flag = (u: string) => items.find((x) => x.user_id === u)?.can_reset_password;
    expect([flag(LOGGED), flag(NEVER), flag(GRP), flag(NOROLE), flag(HR)]).toEqual([
      true,
      true,
      true,
      true,
      true,
    ]);
    expect([flag(OP), flag(PERM2), flag(M1), flag(GONE)]).toEqual([false, false, false, false]);
  });
  test("HR (Nhân viên: Quản trị, không Phân quyền) và Nhân viên: Xem: mọi cờ false, POST 403", async () => {
    for (const who of [HR, VIEWER]) {
      const items = await flagsOf(who);
      expect(items.length).toBeGreaterThan(0);
      expect(items.every((x) => !x.can_reset_password)).toBe(true);
    }
    expect((await post(HR, LOGGED)).status).toBe(403);
  });
  test("số câu SQL của cờ không phụ thuộc số hàng: đúng 1 câu accountFacts cho trang 5 và trang 100", async () => {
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
