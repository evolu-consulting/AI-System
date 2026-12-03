// CR-196 A10 · int (DB thật): «Cho nghỉ việc» một giao dịch — HĐ + bước duyệt chuyển, người nghỉ bị khoá + thu hồi phiên, một chuông gộp,
// audit; chặn giữa chừng ⇒ không đổi gì (không chuông, không audit, config_version giữ); người nhận sai; người nhận không dùng Hợp đồng;
// admin cuối; người làm không có Nhân viên: Quản trị; N2 (HĐ do người khác tạo); perf 300 HĐ (số câu cố định).
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { cloneDb, openOwner, type Sql } from "@ai/test-kit/db";
import { urls } from "@ai/test-kit/env";
import { connectDb, type Db } from "../../lib/db";
import { groupTask } from "../processes/testing/claim-seed";
import { OFFBOARD_CONTRIBUTORS } from "./offboard.contributors";
import { StaffOffboardService } from "./offboard.service";
import {
  asUser,
  errOf,
  type OffboardWorld,
  offboardWorld,
  ownedOpen,
  setRole,
} from "./testing/offboard-seed";

let o: Sql;
let db: Db;
let w: OffboardWorld;
let svc: StaffOffboardService;
let Z: string; // đã nghỉ
let L: string; // người nghỉ ca perf
let NL: string; // người nghỉ ca người nhận không dùng Hợp đồng
let NK: string; // người nhận nhóm «nocontracts»
let taskId: string;

const ta = () => asUser(w, w.TA, "tenant_admin");
const tg = (leaverId: string) => ({ tenantId: w.T, leaverId });
const active = async (uid: string) =>
  (await o<{ a: boolean }[]>`select active as a from admin.users where id = ${uid}`)[0]?.a;
const owned = async (uid: string) =>
  Number(
    (await o`select count(*)::int as n from contracts.contracts where owner_user_id = ${uid}`)[0]
      ?.n,
  );
const one = async (q: PromiseLike<readonly unknown[]>) =>
  (await q)[0] as Record<string, unknown> | undefined;

beforeAll(async () => {
  await cloneDb("full");
  o = openOwner(2);
  w = await offboardWorld(o, 1961, 4);
  [Z, L, NL, NK] = w.extra as [string, string, string, string];
  await o`update admin.users set active = false where id = ${Z}`;
  await setRole(o, w, NK, "nocontracts");
  await o`insert into admin.user_managers (tenant_id, user_id, manager_id) values (${w.T}, ${w.A}, ${w.H})`;
  await o`insert into admin.refresh_tokens (user_id, tenant_id, family_id, token_hash, client, expires_at)
    values (${w.A}, ${w.T}, gen_random_uuid(), sha256(gen_random_uuid()::text::bytea), 'web', now() + interval '1 day')`;
  await o`insert into hub.delegations (tenant_id, from_user_id, to_user_id, from_at, to_at, kinds, created_by, revoked_at)
    values (${w.T}, ${w.A}, ${w.B}, now() - interval '1 hour', now() + interval '1 day', '{approve}', ${w.A}, null),
           (${w.T}, ${w.H}, ${w.A}, now() - interval '1 hour', now() + interval '1 day', '{approve}', ${w.H}, now())`;
  await ownedOpen(o, w, { owner: w.A, n: 3 });
  await ownedOpen(o, w, { owner: w.A, n: 1, status: "reject" });
  await ownedOpen(o, w, { owner: NL, n: 2 });
  taskId = (await groupTask(o, w, w.G)).taskId;
  await o`update hub.review_tasks set claimed_by = ${w.A}, claimed_at = now() where id = ${taskId}`;
  db = connectDb(urls().hubApi, 4);
  svc = new StaffOffboardService(db, OFFBOARD_CONTRIBUTORS);
}, 300_000);
afterAll(async () => {
  await db?.close();
  await o?.end({ timeout: 2 });
});

describe("CR-196 A10 · kiểm người", () => {
  it("người làm không có Nhân viên: Quản trị ⇒ 403; chính mình ⇒ SELF_OFFBOARD", async () => {
    const forbidden = await errOf(svc.execute(asUser(w, w.B), tg(w.A), { receiver_id: w.H }));
    expect(forbidden).toMatchObject({ code: "FORBIDDEN", status: 403 });
    const self = await errOf(svc.execute(ta(), tg(w.TA), { receiver_id: w.B }));
    expect(self).toMatchObject({ code: "SELF_OFFBOARD", status: 403 });
  });

  it("người nhận đã nghỉ / công ty khác / chính người nghỉ ⇒ RECEIVER_INVALID", async () => {
    for (const r of [Z, w.P, w.A])
      expect(await errOf(svc.execute(ta(), tg(w.A), { receiver_id: r }))).toMatchObject({
        code: "RECEIVER_INVALID",
        status: 422,
      });
  });

  it("xem trước: đếm HĐ + bước duyệt + uỷ quyền đang hiệu lực, người nhận mặc định = quản lý trực tiếp", async () => {
    const p = await svc.preview(ta(), tg(w.A));
    expect(p.default_receiver_id).toBe(w.H);
    expect(p.delegations).toBe(1);
    expect(p.items.map((i) => [i.kind, i.count])).toEqual([
      ["review_step", 1],
      ["contract", 3],
      ["task", 0],
    ]);
  });
});

describe("CR-196 A10 · chặn ⇒ không đổi gì", () => {
  it("chặn giữa chừng (người nhận ngoài nhóm của bước duyệt) ⇒ OFFBOARD_BLOCKED, không đổi gì", async () => {
    const v0 = await one(o`select config_version as v from admin.config_meta where id = 1`);
    const e = await errOf(svc.execute(ta(), tg(w.A), { receiver_id: w.X }));
    expect(e).toMatchObject({ code: "OFFBOARD_BLOCKED", status: 422 });
    expect(e?.details).toEqual({
      blockers: [{ kind: "review_step", ref_id: taskId, reason: "TARGET_NOT_IN_GROUP" }],
    });
    expect(await active(w.A)).toBe(true);
    expect(await owned(w.A)).toBe(4);
    expect(
      (await one(o`select claimed_by::text as c from hub.review_tasks where id = ${taskId}`))?.c,
    ).toBe(w.A);
    const live = await one(o`select count(*)::int as n from admin.refresh_tokens
      where user_id = ${w.A} and revoked_at is null`);
    expect(live?.n).toBe(1);
    const bell = await one(
      o`select count(*)::int as n from hub.notifications where kind = 'company.offboard_received'`,
    );
    expect(bell?.n).toBe(0);
    const audit = await one(
      o`select count(*)::int as n from admin.audit_log where entity_id = ${w.A}`,
    );
    expect(audit?.n).toBe(0);
    expect(await one(o`select config_version as v from admin.config_meta where id = 1`)).toEqual(
      v0,
    );
  });

  it("người nhận không dùng Hợp đồng ⇒ OFFBOARD_BLOCKED RECEIVER_NO_CONTRACTS cho từng HĐ", async () => {
    const e = await errOf(svc.execute(ta(), tg(NL), { receiver_id: NK }));
    expect(e).toMatchObject({ code: "OFFBOARD_BLOCKED", status: 422 });
    const b = (e as { details: { blockers: { kind: string; reason: string }[] } }).details.blockers;
    expect(b.map((x) => [x.kind, x.reason])).toEqual([
      ["contract", "RECEIVER_NO_CONTRACTS"],
      ["contract", "RECEIVER_NO_CONTRACTS"],
    ]);
    expect(await active(NL)).toBe(true);
  });
});

describe("CR-196 A10 · đường chính", () => {
  it("đường chính (N2: HĐ do người khác tạo): chuyển HĐ + bước duyệt, khoá, thu hồi phiên, một chuông gộp, audit", async () => {
    const res = await svc.execute(ta(), tg(w.A), { receiver_id: w.B });
    expect(res.moved).toEqual([
      { kind: "review_step", count: 1 },
      { kind: "contract", count: 3 },
      { kind: "task", count: 0 },
    ]);
    expect(await active(w.A)).toBe(false);
    expect(await owned(w.B)).toBe(3);
    expect(await owned(w.A)).toBe(1); // HĐ bị từ chối là lịch sử, giữ nguyên
    const ev = await one(o`select count(*)::int as n from contracts.contract_events
      where tenant_id = ${w.T} and type = 'owner_assigned' and data->>'reason' = 'offboard'`);
    expect(ev?.n).toBe(3);
    expect(
      (await one(o`select claimed_by::text as c from hub.review_tasks where id = ${taskId}`))?.c,
    ).toBe(w.B);
    const rt = await one(o`select count(*)::int as n from admin.refresh_tokens
      where user_id = ${w.A} and revoked_at is not null and revoked_reason = 'user_locked'`);
    expect(rt?.n).toBe(1);
    const bells = await o<
      { user_id: string; title: string }[]
    >`select user_id::text, title from hub.notifications
      where tenant_id = ${w.T} and kind = 'company.offboard_received'`;
    expect(bells.map((b) => b.user_id)).toEqual([w.B]);
    expect(bells[0]?.title).toContain("1 việc và 3 hợp đồng");
    const a =
      await one(o`select summary from admin.audit_log where entity = 'user' and entity_id = ${w.A}
      and action = 'lock' and actor_id = ${w.TA}`);
    expect(a?.summary).toEqual({
      offboard: true,
      receiver_id: w.B,
      moved: [
        { kind: "review_step", count: 1 },
        { kind: "contract", count: 3 },
        { kind: "task", count: 0 },
      ],
    });
  });
});

describe("CR-196 A10 · admin cuối + perf", () => {
  it("người cuối có Phân quyền / Nhân viên: Quản trị ⇒ 409, không đổi gì", async () => {
    const asP = asUser(w, w.P, "platform_admin");
    await setRole(o, w, w.X, "staffonly");
    const perm = await errOf(svc.execute(asP, tg(w.TA), { receiver_id: w.B }, "hỗ trợ"));
    expect(perm).toMatchObject({ code: "LAST_PERM_ADMIN", status: 409 });
    await setRole(o, w, w.X, "staff");
    await setRole(o, w, w.H, "permonly");
    const staff = await errOf(svc.execute(asP, tg(w.TA), { receiver_id: w.B }, "hỗ trợ"));
    expect(staff).toMatchObject({ code: "LAST_STAFF_ADMIN", status: 409 });
    expect(await active(w.TA)).toBe(true);
    await setRole(o, w, w.H, "staff");
  });

  it("perf: 300 HĐ chuyển theo tập (số câu cố định) < 3 s", async () => {
    await ownedOpen(o, w, { owner: L, n: 300 });
    const t0 = performance.now();
    const res = await svc.execute(ta(), tg(L), { receiver_id: w.B });
    const ms = performance.now() - t0;
    expect(res.moved.find((m) => m.kind === "contract")?.count).toBe(300);
    console.log(`[perf] offboard 300 HĐ: ${ms.toFixed(0)} ms`);
    expect(ms).toBeLessThan(3000);
  });
});
