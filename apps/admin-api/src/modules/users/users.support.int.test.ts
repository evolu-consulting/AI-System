// CR-199 phần B · Q14 (đổi một phần Q12): đội Evolu mở lại / cấp lại mật khẩu cho nhân viên nội bộ của công ty khách.
// B3: API cũ `/unlock` + `active=false` ⇒ 409 USE_REOPEN, không ghi gì. B1: `/reopen` có lý do. B4: `/reset-password` bắt lý do.
// Qua HTTP + DB thật. Người thao tác (Evolu hoặc quản trị công ty) KHÁC người tạo dữ liệu. Không in mật khẩu.
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { createDb, hashPassword, verifyPassword } from "@ai/db";
import { cloneMigratedTestDb, migrateFullTest } from "@ai/db/test-db";
import postgres from "postgres";
import { isAppError } from "../../lib/errors";
import type { LoginLimiter } from "../auth/limit/limit.redis";
import { type Client, makeClient, seedRoles, U } from "../company/roles.int-fixture";
import { usersRoutes } from "./users.routes";
import { unlockUser } from "./users.service";

const OWNER = process.env.TEST_DATABASE_URL;
const API = process.env.TEST_ADMIN_API_DATABASE_URL;
if (!OWNER || !API) throw new Error("TEST_DATABASE_URL/TEST_ADMIN_API_DATABASE_URL chưa đặt");

const { A, B, EXT, FOREIGN, GONE, M1, S1, PU } = U; // M1: người chứa nhóm Hợp đồng của quản lý
const id = (n: number) => `01900000-0000-7000-8000-00000000c9${String(10 + n)}`;
const OPA = id(0); // quản trị công ty: Phân quyền + Nhân viên: Quản trị (đi được cửa /admin/users)
const PU2 = id(1); // nhân viên Evolu thứ hai (tenant platform)
const WAS = id(2); // từng là quản trị, đã nghỉ
const OLD = "mat-khau-cu-9";
const REASON = "Khách nhờ mở lại tài khoản vì nghỉ nhầm";

const owner = postgres(OWNER, { max: 1, onnotice: () => {} });
const db = createDb(API, { max: 4 });
let client: Client;
let pt = "";
let oldHash = "";
let mark = 0;
const g: Record<string, string> = {};

beforeAll(async () => {
  await cloneMigratedTestDb(OWNER, { key: "full", migrate: migrateFullTest });
  pt = (await seedRoles(owner, db)).pt;
  client = await makeClient(db, pt, (app, deps) => app.route("/admin/users", usersRoutes(deps)));
  oldHash = await hashPassword(OLD);
  const mk = async (key: string, s: string, p: string) =>
    (
      await owner`insert into admin.company_roles (tenant_id, key, name, contracts_level, staff_level, perm_level, task_level)
        values (${A}, ${key}, jsonb_build_object('vi', ${key}::text), 'read', ${s}, ${p}, 'own') returning id`
    )[0]?.id as string;
  g.padmx = await mk("padmx9", "admin", "admin");
  g.padm = await mk("padm9", "view", "admin");
  g.lower = await mk("lower9", "view", "none");
  g.staff = (
    await owner`select id from admin.company_roles where tenant_id = ${A} and key = 'staff'`
  )[0]?.id as string;
  const mkUser = (u: string, name: string, role: string, active: boolean) =>
    owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, company_role_id, active)
      values (${u}, ${A}, ${name}, ${oldHash}, ${name}, 'member', ${role}, ${active})`;
  await mkUser(OPA, "opa9", g.padmx as string, true);
  await mkUser(WAS, "was9", g.padm as string, true);
  await owner`update admin.users set company_role_id = ${g.lower}, active = false where id = ${WAS}`;
  await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role)
    values (${PU2}, ${pt}, 'evolu2', ${oldHash}, 'E2', 'platform_admin')`;
});
beforeEach(async () => {
  mark = Number((await owner`select coalesce(max(seq), 0) as m from admin.audit_log`)[0]?.m);
  await owner`update admin.users set password_hash = ${oldHash}, must_change_password = false, failed_logins = 0, locked_until = null where id in (${S1}, ${GONE}, ${WAS}, ${EXT}, ${PU2}, ${FOREIGN})`;
  await owner`update admin.users set active = false where id in (${GONE}, ${WAS})`;
  await owner`update admin.users set active = true where id in (${S1}, ${EXT}, ${PU2}, ${FOREIGN})`;
});
afterAll(async () => {
  await db.close();
  await owner.end();
});

/** Toàn bộ hàng người (kể cả hash mật khẩu, so bằng nhau, không in), phiên, nhóm, audit, config_version. */
async function snap(u: string) {
  const r = (
    await owner`select to_jsonb(u)::text as row,
      (select count(*)::int from admin.refresh_tokens r where r.user_id = u.id and r.revoked_at is null) as tokens,
      (select coalesce(string_agg(group_id::text, ',' order by group_id), '') from admin.group_members m where m.user_id = u.id) as groups,
      (select count(*)::int from admin.audit_log a where a.seq > ${mark}) as audits,
      (select config_version from admin.config_meta limit 1) as cv
      from admin.users u where u.id = ${u}`
  )[0];
  return { ...r };
}
const arm = async (u: string) => {
  await owner`delete from admin.refresh_tokens where user_id = ${u}`;
  await owner`insert into admin.refresh_tokens (user_id, tenant_id, family_id, token_hash, client, expires_at)
    select id, tenant_id, gen_random_uuid(), decode(md5(id::text) || md5('x'), 'hex'), 'web', now() + interval '1 day'
    from admin.users where id = ${u}`;
};
const errCode = (j: { error?: { code?: string } } | null) => j?.error?.code;
const raw = (path: string, rawReason: string) =>
  client.asEvolu({ method: "POST", path, rawReason });
const evolu = (path: string, reason?: string) => client.asEvolu({ method: "POST", path, reason });
const auditsOf = (u: string) =>
  owner`select to_jsonb(a)::text as j, a.summary from admin.audit_log a where a.entity_id = ${u} and a.seq > ${mark}`;

/** Limiter giả đếm số lần xoá khoá tạm ở Redis. */
function spyLimiter() {
  const s = { cleared: 0 };
  const limiter = {
    clear: async () => {
      s.cleared += 1;
      return true;
    },
  } as unknown as LoginLimiter;
  return { s, limiter };
}

describe("CR-199 B3 · Evolu /unlock người nội bộ công ty khách đã active=false ⇒ 409 USE_REOPEN", () => {
  test.each([
    ["đã nghỉ", GONE],
    ["bị khoá (đang làm bị khoá)", S1],
  ])(
    "người %s: 409, hàng người, phiên, nhóm, nhật ký, config_version và khoá tạm Redis không đổi",
    async (_n, u) => {
      await owner`update admin.users set active = false where id = ${u}`;
      await arm(u);
      const before = await snap(u);
      const spy = spyLimiter();
      const call = {
        ctx: { db, limiter: spy.limiter },
        actor: { userId: PU, tenantId: pt, role: "platform_admin" as const },
        scope: { kind: "platform" as const },
      };
      const e = await unlockUser(call, u).then(
        () => "ok",
        (x) => (isAppError(x) ? x.code : String(x)),
      );
      expect(e).toBe("USE_REOPEN");
      expect(spy.s.cleared).toBe(0);
      expect(await snap(u)).toEqual(before);
      const r = await evolu(`/admin/users/${u}/unlock`, REASON);
      expect([r.status, errCode(r.json)]).toEqual([409, "USE_REOPEN"]);
      expect(await snap(u)).toEqual(before);
    },
  );
  test("Evolu gỡ khoá tạm (active=true, sai mật khẩu) ⇒ 200 như cũ, khoá Redis được xoá", async () => {
    await owner`update admin.users set failed_logins = 5, locked_until = now() + interval '10 minutes' where id = ${S1}`;
    const spy = spyLimiter();
    const call = {
      ctx: { db, limiter: spy.limiter },
      actor: { userId: PU, tenantId: pt, role: "platform_admin" as const },
      scope: { kind: "platform" as const },
    };
    await unlockUser(call, S1);
    expect(spy.s.cleared).toBe(1);
    const u = (
      await owner`select active, failed_logins f, locked_until l from admin.users where id = ${S1}`
    )[0];
    expect(u).toMatchObject({ active: true, f: 0, l: null });
  });
  test("đối tác active=false và nhân viên Evolu active=false: Evolu /unlock vẫn bật lại như cũ", async () => {
    await owner`update admin.users set active = false where id in (${EXT}, ${PU2})`;
    expect((await evolu(`/admin/users/${EXT}/unlock`)).status).toBe(200);
    expect((await evolu(`/admin/users/${PU2}/unlock`)).status).toBe(200);
    const rows = await owner`select active from admin.users where id in (${EXT}, ${PU2})`;
    expect(rows.map((x) => x.active)).toEqual([true, true]);
  });
  test("quản trị công ty (không phải Evolu) /unlock người đã nghỉ: giữ luật Q12, vẫn 200", async () => {
    const r = await client.call(OPA, "POST", `/admin/users/${GONE}/unlock`);
    expect(r.status).toBe(200);
  });
});

describe("CR-199 B1 · Evolu /staff/:id/reopen (API công ty có sẵn) bắt lý do và ghi vào nhật ký", () => {
  const path = (u: string) => `/staff/${u}/reopen?tenant_id=${A}`;
  test("không lý do ⇒ 422 REASON_REQUIRED, không ghi gì", async () => {
    const before = await snap(GONE);
    const r = await evolu(path(GONE));
    expect([r.status, errCode(r.json)]).toEqual([422, "REASON_REQUIRED"]);
    expect(await snap(GONE)).toEqual(before);
  });
  test.each([
    ["người đã nghỉ", GONE],
    ["người từng là quản trị", WAS],
  ])(
    "có lý do, %s: về nhóm Nhân viên, mật khẩu tạm bắt đổi, đúng một dòng audit có lý do",
    async (_n, u) => {
      if (u === WAS) {
        const gm = (
          await owner`select group_id from admin.group_members where user_id = ${M1} limit 1`
        )[0];
        await owner`insert into admin.group_members (tenant_id, group_id, user_id) values (${A}, ${gm?.group_id}, ${u}) on conflict do nothing`;
      }
      const r = await evolu(path(u), REASON);
      expect(r.status).toBe(200);
      const temp = String(r.json.temp_password);
      const row = (
        await owner`select active, company_role_id grp, must_change_password m, password_hash h, was_company_admin w from admin.users where id = ${u}`
      )[0];
      expect([row?.active, row?.grp, row?.m]).toEqual([true, g.staff, true]);
      expect(await verifyPassword(OLD, row?.h)).toBe(false);
      expect(await verifyPassword(temp, row?.h)).toBe(true);
      if (u === WAS) {
        expect(row?.w).toBe(true);
        const mine = await snap(u);
        const ref =
          await owner`select coalesce(string_agg(group_id::text, ',' order by group_id), '') as g from admin.group_members where user_id = ${S1}`;
        expect(mine.groups).toBe(ref[0]?.g);
      }
      const audits = await auditsOf(u);
      expect(audits.length).toBe(1);
      expect(audits[0]?.summary).toMatchObject({ support: true, support_reason: REASON });
      expect(audits[0]?.j).not.toContain(temp);
      expect(audits[0]?.j).not.toContain(row?.h);
    },
  );
});

describe("CR-199 B1 · sai cặp tenant_id / người, và quản trị công ty gửi tenant_id công ty khác", () => {
  test("Evolu /reopen với tenant_id của công ty B cho người công ty A ⇒ 404, không ghi gì", async () => {
    const before = await snap(GONE);
    const r = await evolu(`/staff/${GONE}/reopen?tenant_id=${B}`, REASON);
    expect([r.status, errCode(r.json)]).toEqual([404, "NOT_FOUND"]);
    expect(await snap(GONE)).toEqual(before);
  });
  test("quản trị công ty A gửi tenant_id của công ty B ⇒ không thao tác được vào người của B (reopen và cấp lại)", async () => {
    await owner`update admin.users set active = false where id = ${FOREIGN}`;
    const before = await snap(FOREIGN);
    for (const p of [
      `/staff/${FOREIGN}/reopen?tenant_id=${B}`,
      `/staff/${FOREIGN}/reset-password?tenant_id=${B}`,
    ]) {
      const r = await client.call(OPA, "POST", p);
      // tenant_id của người công ty bị bỏ qua (luôn là công ty mình) ⇒ người của B không tồn tại trong A ⇒ 404 NOT_FOUND.
      expect([p, r.status, errCode(r.json)]).toEqual([p, 404, "NOT_FOUND"]);
    }
    expect(await snap(FOREIGN)).toEqual(before);
  });
});

describe("CR-199 B4 · /admin/users/:id/reset-password bắt lý do khi Evolu cấp cho nhân viên công ty khách", () => {
  const path = (u: string) => `/admin/users/${u}/reset-password`;
  test.each([
    ["thiếu header", undefined],
    ["rỗng (header gửi thật, giá trị rỗng)", "RAW:"],
    ["mã hoá hỏng (% không hợp lệ)", "RAW:%E0%A4%A"],
    ["toàn khoảng trắng", "   "],
    ["quá 500 ký tự", "x".repeat(501)],
  ])("%s ⇒ 422 REASON_REQUIRED, mật khẩu, phiên, nhật ký không đổi", async (_n, reason) => {
    await arm(S1);
    const before = await snap(S1);
    const r = reason?.startsWith("RAW:")
      ? await raw(path(S1), reason.slice(4))
      : await evolu(path(S1), reason);
    expect([r.status, errCode(r.json)]).toEqual([422, "REASON_REQUIRED"]);
    expect(await snap(S1)).toEqual(before);
  });
  test("lý do hợp lệ (có dấu tiếng Việt) ⇒ 200, lý do vào nhật ký, nhật ký không chứa mật khẩu", async () => {
    const r = await evolu(path(S1), "  Khách quên mật khẩu, đã xác minh qua điện thoại  ");
    expect(r.status).toBe(200);
    const temp = String(r.json.temp_password);
    const h = (await owner`select password_hash h from admin.users where id = ${S1}`)[0]?.h;
    expect(await verifyPassword(temp, h)).toBe(true);
    const a = await auditsOf(S1);
    expect(a.length).toBe(1);
    expect(a[0]?.summary).toMatchObject({
      support: true,
      support_reason: "Khách quên mật khẩu, đã xác minh qua điện thoại",
    });
    expect(a[0]?.j).not.toContain(temp);
  });
  test("không đòi lý do: Evolu cấp cho đối tác, Evolu cấp cho nhân viên Evolu, quản trị công ty cấp cho nhân viên", async () => {
    expect((await evolu(path(EXT))).status).toBe(200);
    expect((await evolu(path(PU2))).status).toBe(200);
    expect((await client.call(OPA, "POST", path(S1))).status).toBe(200);
  });
  test("tự thao tác: quản trị công ty tự cấp lại cho chính mình ⇒ SELF_ACTION_FORBIDDEN, không đổi gì", async () => {
    const before = await snap(OPA);
    const r = await client.call(OPA, "POST", path(OPA));
    expect([r.status, errCode(r.json)]).toEqual([403, "SELF_ACTION_FORBIDDEN"]);
    expect(await snap(OPA)).toEqual(before);
  });
  test("người công ty gửi X-Support-Reason giả ⇒ vẫn 200 nhưng nhật ký KHÔNG có support / support_reason", async () => {
    const r = await client.call(OPA, "POST", path(S1), undefined, "Lý do giả của người công ty");
    expect(r.status).toBe(200);
    const a = await auditsOf(S1);
    expect(a.length).toBe(1);
    expect(a[0]?.summary).not.toHaveProperty("support");
    expect(a[0]?.summary).not.toHaveProperty("support_reason");
    expect(a[0]?.j).not.toContain("Lý do giả");
  });
  test("id không tồn tại ⇒ 404 dù thiếu lý do; tự thao tác mình giữ lỗi cũ; quản trị công ty A với người công ty B ⇒ 404", async () => {
    const none = await evolu(path("01900000-0000-7000-8000-00000000ffff"));
    expect([none.status, errCode(none.json)]).toEqual([404, "NOT_FOUND"]);
    const self = await evolu(path(PU));
    expect(errCode(self.json)).toBe("SELF_ACTION_FORBIDDEN");
    const other = await client.call(OPA, "POST", path(FOREIGN));
    expect([other.status, errCode(other.json)]).toEqual([404, "NOT_FOUND"]);
  });
});
