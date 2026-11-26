// CR-196 A10 · int (DB thật): «Cho nghỉ việc» một giao dịch — HĐ + bước duyệt chuyển, người nghỉ bị khoá + thu hồi phiên, một chuông gộp,
// audit; chặn giữa chừng ⇒ không đổi gì; người nhận sai; admin cuối; người làm không có Nhân viên: Quản trị; N2 (HĐ do người khác tạo);
// platform_admin; perf 300 HĐ (số câu cố định ⇒ thời gian không theo số hàng).
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { tenants, users } from "@ai/test-kit/builders";
import { cloneDb, openOwner, type Sql } from "@ai/test-kit/db";
import { urls } from "@ai/test-kit/env";
import type { AuthUser } from "../../lib/auth.middleware";
import { connectDb, type Db } from "../../lib/db";
import { type ClaimWorld, claimWorld, groupTask } from "../processes/testing/claim-seed";
import { OFFBOARD_CONTRIBUTORS } from "./offboard.contributors";
import { StaffOffboardService } from "./offboard.service";

let o: Sql;
let db: Db;
let w: ClaimWorld;
let svc: StaffOffboardService;
let P: string; // platform admin (công ty khác)
let Z: string; // đã nghỉ
let L: string; // người nghỉ của ca perf
let taskId: string;
const role: Record<string, string> = {};
const N = 1961;

const who = (userId: string, r = "member", tenantId = ""): AuthUser =>
  ({ userId, tenantId: tenantId || w.T, role: r }) as AuthUser;
const tg = (leaverId: string) => ({ tenantId: w.T, leaverId });
const err = async (p: Promise<unknown>) => {
  try {
    await p;
    return null;
  } catch (e) {
    const x = e as { code?: string; status?: number; details?: unknown };
    return { code: x.code, status: x.status, details: x.details };
  }
};
const setRole = (uid: string, key: string) =>
  o`update admin.users set company_role_id = ${role[key] as string} where id = ${uid}`;
const active = async (uid: string) =>
  (await o<{ a: boolean }[]>`select active as a from admin.users where id = ${uid}`)[0]?.a;
const owned = async (uid: string) =>
  Number(
    (await o`select count(*)::int as n from contracts.contracts where owner_user_id = ${uid}`)[0]
      ?.n,
  );
const contracts = (owner: string, n: number) =>
  o`insert into contracts.contracts (id, tenant_id, title, created_by, status, owner_user_id)
    select gen_random_uuid(), ${w.T}, 'HĐ ' || i, ${w.S}, 'draft', ${owner} from generate_series(1, ${n}::int) i`;

beforeAll(async () => {
  await cloneDb("full");
  o = openOwner(2);
  w = await claimWorld(o, N);
  await o`select admin.seed_company_roles(${w.T})`;
  await o`insert into admin.company_roles (tenant_id, key, name, is_default, contracts_level, staff_level, perm_level, task_level)
    values (${w.T}, 'permonly', '{"vi":"P"}', false, 'write', 'view', 'admin', 'own'),
           (${w.T}, 'staffonly', '{"vi":"S"}', false, 'write', 'admin', 'none', 'own')`;
  for (const r of await o<
    { id: string; key: string }[]
  >`select id::text, key from admin.company_roles where tenant_id = ${w.T}`)
    role[r.key] = r.id;
  [Z, L] = (await users(o, w.T, 2, { from: N * 100 + 60 })) as [string, string];
  for (const u of [w.S, w.A, w.B, w.H, w.X, Z, L]) await setRole(u, "staff");
  await setRole(w.TA, "manager");
  await o`update admin.users set active = false where id = ${Z}`;
  const [PT] = (await tenants(o, 1, N + 1)) as [string];
  [P] = (await users(o, PT, 1, { from: (N + 1) * 100 })) as [string];
  await o`update admin.users set role = 'platform_admin' where id = ${P}`;
  await o`insert into admin.user_managers (tenant_id, user_id, manager_id) values (${w.T}, ${w.A}, ${w.H})`;
  await o`insert into admin.refresh_tokens (user_id, tenant_id, family_id, token_hash, client, expires_at)
    values (${w.A}, ${w.T}, gen_random_uuid(), sha256(gen_random_uuid()::text::bytea), 'web', now() + interval '1 day')`;
  await contracts(w.A, 3);
  taskId = (await groupTask(o, w, w.G)).taskId;
  await o`update hub.review_tasks set claimed_by = ${w.A}, claimed_at = now() where id = ${taskId}`;
  db = connectDb(urls().hubApi, 4);
  svc = new StaffOffboardService(db, OFFBOARD_CONTRIBUTORS);
}, 300_000);
afterAll(async () => {
  await db?.close();
  await o?.end({ timeout: 2 });
});

describe("CR-196 A10 · Cho nghỉ việc", () => {
  it("người làm không có Nhân viên: Quản trị ⇒ 403; chính mình ⇒ SELF_OFFBOARD", async () => {
    expect(await err(svc.execute(who(w.B), tg(w.A), { receiver_id: w.H }))).toMatchObject({
      code: "FORBIDDEN",
      status: 403,
    });
    expect(
      await err(svc.execute(who(w.TA, "tenant_admin"), tg(w.TA), { receiver_id: w.B })),
    ).toMatchObject({
      code: "SELF_OFFBOARD",
      status: 403,
    });
  });

  it("người nhận đã nghỉ / công ty khác / chính người nghỉ ⇒ RECEIVER_INVALID", async () => {
    for (const r of [Z, P, w.A])
      expect(
        await err(svc.execute(who(w.TA, "tenant_admin"), tg(w.A), { receiver_id: r })),
      ).toMatchObject({
        code: "RECEIVER_INVALID",
        status: 422,
      });
  });

  it("xem trước: đếm HĐ + bước duyệt, người nhận mặc định = quản lý trực tiếp", async () => {
    const p = await svc.preview(who(w.TA, "tenant_admin"), tg(w.A));
    expect(p.default_receiver_id).toBe(w.H);
    expect(p.items.map((i) => [i.kind, i.count])).toEqual([
      ["review_step", 1],
      ["contract", 3],
    ]);
  });

  it("chặn giữa chừng (người nhận ngoài nhóm của bước duyệt) ⇒ OFFBOARD_BLOCKED, không đổi gì", async () => {
    const e = await err(svc.execute(who(w.TA, "tenant_admin"), tg(w.A), { receiver_id: w.X }));
    expect(e).toMatchObject({ code: "OFFBOARD_BLOCKED", status: 422 });
    expect(e?.details).toEqual({
      blockers: [{ kind: "review_step", ref_id: taskId, reason: "TARGET_NOT_IN_GROUP" }],
    });
    expect(await active(w.A)).toBe(true);
    expect(await owned(w.A)).toBe(3);
    const [t] = await o`select claimed_by::text as c from hub.review_tasks where id = ${taskId}`;
    expect(t?.c).toBe(w.A);
    const [rt] =
      await o`select count(*)::int as n from admin.refresh_tokens where user_id = ${w.A} and revoked_at is null`;
    expect(rt?.n).toBe(1);
  });

  it("đường chính (N2: HĐ do người khác tạo): chuyển HĐ + bước duyệt, khoá, thu hồi phiên, một chuông gộp, audit", async () => {
    const res = await svc.execute(who(w.TA, "tenant_admin"), tg(w.A), { receiver_id: w.B });
    expect(res.moved).toEqual([
      { kind: "review_step", count: 1 },
      { kind: "contract", count: 3 },
    ]);
    expect(await active(w.A)).toBe(false);
    expect(await owned(w.B)).toBe(3);
    const [ev] = await o`select count(*)::int as n from contracts.contract_events
      where tenant_id = ${w.T} and type = 'owner_assigned' and data->>'reason' = 'offboard'`;
    expect(ev?.n).toBe(3);
    const [t] = await o`select claimed_by::text as c from hub.review_tasks where id = ${taskId}`;
    expect(t?.c).toBe(w.B);
    const [rt] = await o`select count(*)::int as n from admin.refresh_tokens
      where user_id = ${w.A} and revoked_at is not null and revoked_reason = 'user_locked'`;
    expect(rt?.n).toBe(1);
    const bells = await o<
      { user_id: string; title: string }[]
    >`select user_id::text, title from hub.notifications
      where tenant_id = ${w.T} and kind = 'company.offboard_received'`;
    expect(bells).toHaveLength(1);
    expect(bells[0]?.user_id).toBe(w.B);
    expect(bells[0]?.title).toContain("1 việc và 3 hợp đồng");
    const [a] =
      await o`select count(*)::int as n from admin.audit_log where entity = 'user' and entity_id = ${w.A}
      and action = 'lock' and actor_id = ${w.TA} and summary->>'offboard' = 'true'`;
    expect(a?.n).toBe(1);
  });

  it("platform_admin được làm (chọn công ty đích)", async () => {
    const res = await svc.execute(who(P, "platform_admin", "x"), tg(w.S), { receiver_id: w.B });
    expect(res.moved.every((m) => m.count === 0)).toBe(true);
    expect(await active(w.S)).toBe(false);
  });

  it("người cuối có Phân quyền / Nhân viên: Quản trị ⇒ 409, không đổi gì", async () => {
    await setRole(w.X, "staffonly");
    expect(
      await err(svc.execute(who(P, "platform_admin"), tg(w.TA), { receiver_id: w.B })),
    ).toMatchObject({
      code: "LAST_PERM_ADMIN",
      status: 409,
    });
    await setRole(w.X, "staff");
    await setRole(w.H, "permonly");
    expect(
      await err(svc.execute(who(P, "platform_admin"), tg(w.TA), { receiver_id: w.B })),
    ).toMatchObject({
      code: "LAST_STAFF_ADMIN",
      status: 409,
    });
    expect(await active(w.TA)).toBe(true);
    await setRole(w.H, "staff");
  });

  it("perf: 300 HĐ chuyển theo tập (số câu cố định) < 3 s", async () => {
    await contracts(L, 300);
    const t0 = performance.now();
    const res = await svc.execute(who(w.TA, "tenant_admin"), tg(L), { receiver_id: w.B });
    const ms = performance.now() - t0;
    expect(res.moved.find((m) => m.kind === "contract")?.count).toBe(300);
    console.log(`[perf] offboard 300 HĐ: ${ms.toFixed(0)} ms`);
    expect(ms).toBeLessThan(3000);
  });
});
