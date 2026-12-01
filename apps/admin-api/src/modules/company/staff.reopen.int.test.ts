// CR-196 · BR-NV-2, BR-NV-4, BR-NG-6, Q12: «Mở lại tài khoản» chỉ do quản trị công ty (Phân quyền: Quản trị); người từng là quản trị
// công ty thì chỉ đội Evolu. Qua HTTP + DB thật: POST /staff/:id/reopen, POST /admin/users/:id/lock|unlock, cờ can_reopen.
// Mỗi ca từ chối: mật khẩu, phiên, active, nhóm quyền, vai trò, cờ, version và nhật ký KHÔNG đổi. Không in mật khẩu.
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { createDb, hashPassword } from "@ai/db";
import { cloneMigratedTestDb, migrateFullTest } from "@ai/db/test-db";
import postgres from "postgres";
import { isAppError } from "../../lib/errors";
import { usersRoutes } from "../users/users.routes";
import { type Client, makeClient, type Res, seedRoles, U } from "./roles.int-fixture";
import { reopenStaff } from "./staff.service";

const OWNER = process.env.TEST_DATABASE_URL;
const API = process.env.TEST_ADMIN_API_DATABASE_URL;
if (!OWNER || !API) throw new Error("TEST_DATABASE_URL/TEST_ADMIN_API_DATABASE_URL chưa đặt");

const { A, EXT, FOREIGN, GONE } = U;
const id = (n: number) => `01900000-0000-7000-8000-00000000c2${String(10 + n)}`;
const OP = id(0); // quản trị công ty (Phân quyền: Quản trị), Nhân viên: Xem
const OPB = id(1); // quản trị công ty thứ hai
const HR = id(2); // Nhân viên: Quản trị, Phân quyền: Không
const VIEWER = id(3); // chỉ Nhân viên: Xem
const WORKER = id(4); // nhân viên thường, đang làm
const LEFT = id(5); // nhân viên thường đã nghỉ
const LEFT_ADMIN = id(6); // đang là quản trị, đã nghỉ
const LEFT_WAS = id(7); // từng là quản trị (đã hạ xuống nhóm thường), đã nghỉ
const OPA = id(9); // quản trị công ty + Nhân viên: Quản trị (đi được cửa /admin/users)
const OPD = id(8); // quản trị bị hạ trong DB còn Nhân viên: Quản trị, Phân quyền: Không (JWT cũ vẫn là quản trị)
const OLD = "mat-khau-cu-2";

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
  oldHash = await hashPassword(OLD);
  const mk = async (key: string, s: string, p: string) =>
    (
      await owner`insert into admin.company_roles (tenant_id, key, name, contracts_level, staff_level, perm_level, task_level)
        values (${A}, ${key}, jsonb_build_object('vi', ${key}::text), 'read', ${s}, ${p}, 'own') returning id`
    )[0]?.id as string;
  g.padm = await mk("padm", "view", "admin");
  g.padmx = await mk("padmx", "admin", "admin");
  g.hr = await mk("hr", "admin", "none");
  g.lower = await mk("lower", "view", "none");
  const mkUser = (u: string, name: string, role: string, active: boolean) =>
    owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, company_role_id, active)
      values (${u}, ${A}, ${name}, ${oldHash}, ${name}, 'member', ${role}, ${active})`;
  await mkUser(OP, "op2", g.padm as string, true);
  await mkUser(OPB, "opb2", g.padm as string, true);
  await mkUser(OPA, "opa2", g.padmx as string, true);
  await mkUser(HR, "hr2", g.hr as string, true);
  await mkUser(VIEWER, "viewer2", g.lower as string, true);
  await mkUser(WORKER, "worker2", g.lower as string, true);
  await mkUser(LEFT, "left2", g.lower as string, false);
  await mkUser(LEFT_ADMIN, "leftadm2", g.padm as string, false);
  await mkUser(LEFT_WAS, "leftwas2", g.padm as string, true);
  await mkUser(OPD, "opd2", g.padm as string, true);
  await owner`update admin.users set company_role_id = ${g.lower}, active = false where id = ${LEFT_WAS}`;
  await owner`update admin.users set company_role_id = ${g.hr} where id = ${OPD}`;
});
beforeEach(async () => {
  mark = Number((await owner`select coalesce(max(seq), 0) as m from admin.audit_log`)[0]?.m);
});
afterAll(async () => {
  await db.close();
  await owner.end();
});

async function snap(u: string) {
  const r = (
    await owner`select u.password_hash as h, u.active, u.company_role_id as grp, u.role, u.was_company_admin as flag, u.version,
      (select count(*)::int from admin.refresh_tokens r where r.user_id = u.id and r.revoked_at is null) as tokens,
      (select count(*)::int from admin.audit_log a where a.entity_id = u.id and a.seq > ${mark}) as audits
      from admin.users u where u.id = ${u}`
  )[0];
  return { ...r };
}
const setLeft = (u: string, grp: string) =>
  owner`update admin.users set active = false, company_role_id = ${grp}, password_hash = ${oldHash} where id = ${u}`;
const reopen = (who: string, t: string) => client.call(who, "POST", `/staff/${t}/reopen`);
const lock = (who: string, t: string) => client.call(who, "POST", `/admin/users/${t}/lock`);
const unlock = (who: string, t: string) => client.call(who, "POST", `/admin/users/${t}/unlock`);

/** Gọi `fn` rồi kiểm bị từ chối và đối tượng không đổi gì. */
async function denied(u: string, fn: () => Promise<Res>, code: string) {
  await owner`delete from admin.refresh_tokens where user_id = ${u}`;
  await owner`insert into admin.refresh_tokens (user_id, tenant_id, family_id, token_hash, client, expires_at)
    select id, tenant_id, gen_random_uuid(), decode(md5(id::text) || md5('x'), 'hex'), 'web', now() + interval '1 day'
    from admin.users where id = ${u}`;
  const before = await snap(u);
  expect(before.tokens).toBe(1); // phiên thật: sau ca từ chối phải còn nguyên
  const r = await fn();
  expect(r.status).toBeGreaterThanOrEqual(400);
  expect(r.json?.error?.code ?? r.json?.code).toBe(code);
  expect(await snap(u)).toEqual(before);
  return r;
}

describe("CR-196 Q12 · lỗ hổng HR (Nhân viên: Quản trị, không Phân quyền)", () => {
  test("HR khoá một người rồi mở lại bằng reopen ⇒ 403, không có mật khẩu tạm, người vẫn bị khoá", async () => {
    await owner`update admin.users set active = true, password_hash = ${oldHash} where id = ${WORKER}`;
    expect((await lock(HR, WORKER)).status).toBe(200);
    const r = await denied(WORKER, () => reopen(HR, WORKER), "FORBIDDEN");
    expect(JSON.stringify(r.json)).not.toContain("temp_password");
    expect((await snap(WORKER)).active).toBe(false);
  });
  test("HR khoá một người rồi mở lại bằng unlock ⇒ 403, người vẫn bị khoá", async () => {
    await owner`update admin.users set active = false where id = ${WORKER}`;
    await denied(WORKER, () => unlock(HR, WORKER), "FORBIDDEN");
    expect((await snap(WORKER)).active).toBe(false);
  });
  test("HR unlock người đã nghỉ việc ⇒ 403", async () => {
    await setLeft(LEFT, g.lower as string);
    await denied(LEFT, () => unlock(HR, LEFT), "FORBIDDEN");
    await denied(LEFT, () => reopen(HR, LEFT), "FORBIDDEN");
  });
  test("người chỉ Nhân viên: Xem và JWT cũ đã bị hạ quyền: reopen và unlock đều 403, không đổi gì", async () => {
    await denied(LEFT, () => reopen(VIEWER, LEFT), "FORBIDDEN");
    await denied(LEFT, () => reopen(OPD, LEFT), "FORBIDDEN");
    await denied(LEFT, () => unlock(OPD, LEFT), "FORBIDDEN");
  });
  test("người gọi bị khoá (gọi thẳng service) ⇒ FORBIDDEN, đối tượng không đổi", async () => {
    await owner`update admin.users set active = false where id = ${OPB}`;
    try {
      const before = await snap(LEFT);
      const actor = {
        userId: OPB,
        tenantId: A,
        tenantKey: "ta",
        role: "tenant_admin",
        sid: null,
      } as const;
      const scope = { kind: "tenant", tenantId: A } as const;
      const e = await reopenStaff(
        { ctx: { db, limiter: undefined, now: () => new Date() }, actor, scope },
        undefined,
        LEFT,
      ).catch((x) => x);
      expect(isAppError(e) && e.code).toBe("FORBIDDEN");
      expect(await snap(LEFT)).toEqual(before);
    } finally {
      await owner`update admin.users set active = true where id = ${OPB}`;
    }
  });
});

describe("CR-196 Q12 · quản trị công ty mở lại được người thường", () => {
  test("người có Phân quyền: Quản trị + Nhân viên: Xem mở lại người đã nghỉ: 200, mật khẩu tạm mới, đang làm, nhóm «Nhân viên»", async () => {
    await setLeft(LEFT, g.lower as string);
    const before = await snap(LEFT);
    const r = await reopen(OP, LEFT);
    expect(r.status).toBe(200);
    expect(r.json.reopened).toBe(true);
    const after = await snap(LEFT);
    expect(after.active).toBe(true);
    expect(after.h).not.toBe(before.h);
    expect(after.audits).toBeGreaterThanOrEqual(1);
  });
  test("quản trị công ty mở lại người vừa bị khoá (lock rồi reopen) và bằng unlock", async () => {
    await owner`update admin.users set active = true where id = ${WORKER}`;
    expect((await lock(OPA, WORKER)).status).toBe(200);
    expect((await reopen(OP, WORKER)).status).toBe(200);
    expect((await lock(OPA, WORKER)).status).toBe(200);
    const u = await unlock(OPA, WORKER);
    expect(u.status).toBe(200);
    expect((await snap(WORKER)).active).toBe(true);
  });
});

describe("CR-196 Q12 · người từng hoặc đang là quản trị chỉ Evolu mở lại", () => {
  test("quản trị A khoá quản trị B: A mở lại bằng reopen và unlock đều bị từ chối (was_admin)", async () => {
    expect((await lock(OPA, OPB)).status).toBe(200);
    const r = await denied(OPB, () => reopen(OPA, OPB), "ACCOUNT_ACTION_DENIED");
    expect(r.json.error.details.reason).toBe("was_admin");
    await denied(OPB, () => reopen(OP, OPB), "ACCOUNT_ACTION_DENIED");
    await denied(OPB, () => unlock(OPA, OPB), "ACCOUNT_ACTION_DENIED");
    await owner`update admin.users set active = true where id = ${OPB}`;
  });
  test("B bị hạ xuống nhóm thường TRƯỚC khi bị khoá hoặc cho nghỉ: vẫn bị từ chối (cờ từng là quản trị)", async () => {
    expect((await snap(LEFT_WAS)).flag).toBe(true);
    await denied(LEFT_WAS, () => reopen(OP, LEFT_WAS), "ACCOUNT_ACTION_DENIED");
    await denied(LEFT_WAS, () => unlock(OPA, LEFT_WAS), "ACCOUNT_ACTION_DENIED");
    await denied(LEFT_ADMIN, () => reopen(OP, LEFT_ADMIN), "ACCOUNT_ACTION_DENIED");
  });
  test("nhóm bị hạ perm_level: thành viên vẫn bị coi là từng là quản trị", async () => {
    const grp = (
      await owner`insert into admin.company_roles (tenant_id, key, name, contracts_level, staff_level, perm_level, task_level)
        values (${A}, 'tmp-q12', '{"vi":"t"}'::jsonb, 'read', 'view', 'admin', 'own') returning id`
    )[0]?.id as string;
    await owner`update admin.users set company_role_id = ${grp}, active = true where id = ${LEFT}`;
    await owner`update admin.company_roles set perm_level = 'none' where id = ${grp}`;
    await owner`update admin.users set active = false where id = ${LEFT}`;
    expect((await snap(LEFT)).role).toBe("member");
    await denied(LEFT, () => reopen(OP, LEFT), "ACCOUNT_ACTION_DENIED");
    await setLeft(LEFT, g.lower as string);
    await owner`update admin.users set was_company_admin = false where id = ${LEFT}`;
  });
  test("Evolu mở lại được người từng là quản trị: cần lý do, nhật ký có lý do, cờ vẫn bật sau đó", async () => {
    const path = `/staff/${LEFT_WAS}/reopen?tenant_id=${A}`;
    const no = await client.asEvolu({ method: "POST", path });
    expect(no.status).toBeGreaterThanOrEqual(400);
    expect((await snap(LEFT_WAS)).active).toBe(false);
    const ok = await client.asEvolu({ method: "POST", path, reason: "Hỗ trợ khách" });
    expect(ok.status).toBe(200);
    expect((await snap(LEFT_WAS)).active).toBe(true);
    const a =
      await owner`select summary from admin.audit_log where entity_id = ${LEFT_WAS} and seq > ${mark} order by seq desc limit 1`;
    expect(JSON.stringify(a[0]?.summary)).toContain("Hỗ trợ khách");
    expect((await snap(LEFT_WAS)).flag).toBe(true);
    await setLeft(LEFT_WAS, g.lower as string);
  });
});

describe("CR-196 Q12 · đối tác, công ty khác, gỡ khoá tạm", () => {
  test("đối tác và công ty khác qua reopen: 404; qua unlock đối tác vẫn bật lại như trước, công ty khác 404", async () => {
    await owner`update admin.users set active = false where id = ${EXT}`;
    await denied(EXT, () => reopen(OP, EXT), "NOT_FOUND");
    await denied(FOREIGN, () => reopen(OP, FOREIGN), "NOT_FOUND");
    await denied(FOREIGN, () => unlock(OPA, FOREIGN), "NOT_FOUND");
    expect((await unlock(HR, EXT)).status).toBe(200);
    expect((await snap(EXT)).active).toBe(true);
  });
  test("unlock gỡ khoá tạm của người đang làm: HR vẫn làm được, không đổi active", async () => {
    await owner`update admin.users set active = true, failed_logins = 5, locked_until = now() + interval '10 minutes' where id = ${WORKER}`;
    const r = await unlock(HR, WORKER);
    expect(r.status).toBe(200);
    const u = (
      await owner`select active, failed_logins f, locked_until l from admin.users where id = ${WORKER}`
    )[0];
    expect(u).toMatchObject({ active: true, f: 0, l: null });
  });
  test("CR-199 Q14: người Evolu qua API cũ unlock người nội bộ đã nghỉ ⇒ 409 USE_REOPEN, không ghi gì (đổi Q12)", async () => {
    await setLeft(LEFT_WAS, g.lower as string);
    const r = await client.asEvolu({
      method: "POST",
      path: `/admin/users/${LEFT_WAS}/unlock`,
      reason: "Hỗ trợ khách",
    });
    expect([r.status, r.json?.error?.code]).toEqual([409, "USE_REOPEN"]);
    expect((await snap(LEFT_WAS)).active).toBe(false);
    await setLeft(LEFT_WAS, g.lower as string);
  });
});

/** Dựng lại các đối tượng đã nghỉ sau mỗi POST của ma trận. */
const restore = async () => {
  for (const [u, grp] of [
    [LEFT, g.lower],
    [LEFT_ADMIN, g.padm],
    [LEFT_WAS, g.lower],
  ] as const)
    await setLeft(u, grp as string);
  await owner`update admin.users set active = false where id = ${GONE}`;
};

describe("CR-196 Q12 · cờ can_reopen khớp POST trên cùng ma trận", () => {
  const targets = [LEFT, LEFT_ADMIN, LEFT_WAS, GONE];
  type Item = { user_id: string; can_reopen: boolean };
  const flagsOf = (r: Res): Record<string, boolean> => {
    expect(r.status).toBe(200);
    return Object.fromEntries((r.json.items as Item[]).map((i) => [i.user_id, i.can_reopen]));
  };
  /** Danh sách đã nghỉ rồi POST từng đối tượng; mỗi POST phải khớp cờ, rồi dựng lại trạng thái. */
  async function matrix(
    list: Promise<Res>,
    post: (t: string) => Promise<Res>,
  ): Promise<Record<string, boolean>> {
    const flags = flagsOf(await list);
    for (const t of targets) {
      expect(typeof flags[t]).toBe("boolean");
      expect([t, (await post(t)).status === 200]).toEqual([t, flags[t] as boolean]);
      await restore();
    }
    return flags;
  }
  const listPath = "/staff?status=left&limit=100";
  test("quản trị công ty: được với người thường, không với người từng/đang là quản trị", async () => {
    await restore();
    const flags = await matrix(client.call(OP, "GET", listPath), (t) => reopen(OP, t));
    expect(flags).toEqual({ [LEFT]: true, [LEFT_ADMIN]: false, [LEFT_WAS]: false, [GONE]: true });
  });
  test("HR và người chỉ Xem: mọi cờ false, POST đều bị từ chối", async () => {
    await restore();
    for (const who of [HR, VIEWER]) {
      const flags = await matrix(client.call(who, "GET", listPath), (t) => reopen(who, t));
      expect(Object.values(flags).every((v) => v === false)).toBe(true);
    }
  });
  test("người Evolu: mọi cờ true, POST (có lý do) đều được", async () => {
    await restore();
    const evolu = (path: string, reason?: string) =>
      client.asEvolu({
        method: path === listPath ? "GET" : "POST",
        path: `${path}${path.includes("?") ? "&" : "?"}tenant_id=${A}`,
        ...(reason ? { reason } : {}),
      });
    const flags = await matrix(evolu(listPath), (t) => evolu(`/staff/${t}/reopen`, "Hỗ trợ"));
    expect(Object.values(flags).every((v) => v === true)).toBe(true);
  });
});
