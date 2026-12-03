// CR-196 A10 · int (DB thật): «Cho nghỉ việc» — giao đích danh (`review_task_assignees.user_id`) + chuyển cấp (`escalate_user_id`)
// chuyển theo tập, luật cấm ⇒ chặn (không bỏ qua im lặng); đua hai giao dịch A→B và B→A ⇒ đúng một thành công; route: người Evolu thiếu
// lý do ⇒ 422 REASON_REQUIRED, có lý do ⇒ audit gắn support + support_reason.
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { cloneDb, openOwner, type Sql } from "@ai/test-kit/db";
import { urls } from "@ai/test-kit/env";
import { Hono } from "hono";
import type { AuthUser, AuthVars } from "../../lib/auth.middleware";
import { connectDb, type Db } from "../../lib/db";
import type { AppError } from "../../lib/errors";
import { groupTask } from "../processes/testing/claim-seed";
import { OFFBOARD_CONTRIBUTORS } from "./offboard.contributors";
import { staffOffboardRoutes } from "./offboard.routes";
import { StaffOffboardService } from "./offboard.service";
import { asUser, errOf, type OffboardWorld, offboardWorld, setRole } from "./testing/offboard-seed";

let o: Sql;
let db: Db;
let w: OffboardWorld;
let svc: StaffOffboardService;
let E: string; // người nghỉ có giao đích danh + chuyển cấp
let C1: string;
let C2: string;
let S2: string; // người nghỉ của ca route
let V: string; // người nghỉ đã bỏ phiếu + có hàng uỷ quyền
let SA: string; // chỉ Nhân viên: Quản trị
let PA: string; // người nghỉ có Phân quyền: Quản trị
let voted: string;
let deleg: string;
let named: string;
let esc: string;

const ta = () => asUser(w, w.TA, "tenant_admin");
const tg = (leaverId: string) => ({ tenantId: w.T, leaverId });
const active = async (uid: string) =>
  (await o<{ a: boolean }[]>`select active as a from admin.users where id = ${uid}`)[0]?.a;

function appAs(u: AuthUser) {
  const app = new Hono<AuthVars>();
  app.use("*", async (c, next) => {
    c.set("user", u);
    await next();
  });
  app.onError((e, c) => {
    const x = e as AppError;
    return c.json({ code: x.code }, x.status ?? 500);
  });
  app.route("/company", staffOffboardRoutes(svc));
  return app;
}

beforeAll(async () => {
  await cloneDb("full");
  o = openOwner(2);
  w = await offboardWorld(o, 1963, 7);
  [E, C1, C2, S2, V, SA, PA] = w.extra as string[] as [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ];
  await setRole(o, w, SA, "staffonly");
  await setRole(o, w, PA, "permonly");
  named = (await groupTask(o, w, w.G)).taskId;
  await o`insert into hub.review_task_assignees (tenant_id, task_id, user_id, via, depth)
    values (${w.T}, ${named}, ${E}, 'initial', 0)`;
  esc = (await groupTask(o, w, w.G0)).taskId;
  await o`update hub.review_tasks set escalate_user_id = ${E}, escalate_at = now() + interval '1 day' where id = ${esc}`;
  voted = (await groupTask(o, w, w.G)).taskId;
  await o`update hub.review_tasks set need = 'all' where id = ${voted}`;
  await o`insert into hub.review_task_assignees (tenant_id, task_id, user_id, via, depth)
    values (${w.T}, ${voted}, ${V}, 'initial', 0)`;
  await o`insert into hub.review_task_votes (task_id, tenant_id, user_id, result) values (${voted}, ${w.T}, ${V}, 'pass')`;
  deleg = (await groupTask(o, w, w.G)).taskId;
  await o`insert into hub.review_task_assignees (tenant_id, task_id, user_id, via, depth, on_behalf_of)
    values (${w.T}, ${deleg}, ${V}, 'delegated', 0, ${w.H})`;
  db = connectDb(urls().hubApi, 4);
  svc = new StaffOffboardService(db, OFFBOARD_CONTRIBUTORS);
}, 300_000);
afterAll(async () => {
  await db?.close();
  await o?.end({ timeout: 2 });
});

describe("CR-196 A10 · giao đích danh + chuyển cấp", () => {
  it("duyệt «mọi người» giao đích danh ⇒ chặn ALL_VOTE_TASK, không đổi gì", async () => {
    await o`update hub.review_tasks set need = 'all' where id = ${named}`;
    const e = await errOf(svc.execute(ta(), tg(E), { receiver_id: w.B }));
    expect(e).toMatchObject({ code: "OFFBOARD_BLOCKED", status: 422 });
    expect(e?.details).toEqual({
      blockers: [{ kind: "review_step", ref_id: named, reason: "ALL_VOTE_TASK" }],
    });
    expect(await active(E)).toBe(true);
    await o`update hub.review_tasks set need = 'one' where id = ${named}`;
  });

  it("giao đích danh + chuyển cấp chuyển sang người nhận theo tập", async () => {
    const res = await svc.execute(ta(), tg(E), { receiver_id: w.B });
    expect(res.moved).toEqual([
      { kind: "review_step", count: 2 },
      { kind: "contract", count: 0 },
      { kind: "task", count: 0 },
    ]);
    const [a] = await o`select user_id::text as u from hub.review_task_assignees
      where task_id = ${named} and user_id is not null`;
    expect(a?.u).toBe(w.B);
    const [t] = await o`select escalate_user_id::text as u from hub.review_tasks where id = ${esc}`;
    expect(t?.u).toBe(w.B);
  });
});

describe("CR-196 A10 · phiếu đã bỏ + hàng uỷ quyền", () => {
  it("đã bỏ phiếu ở task «mọi người» không chặn; hàng uỷ quyền không chuyển, không đếm", async () => {
    const res = await svc.execute(ta(), tg(V), { receiver_id: w.B });
    expect(res.moved).toEqual([
      { kind: "review_step", count: 0 },
      { kind: "contract", count: 0 },
      { kind: "task", count: 0 },
    ]);
    const rows = await o<{ t: string }[]>`select task_id::text as t from hub.review_task_assignees
      where user_id = ${V} order by task_id`;
    expect(rows.map((r) => r.t).sort()).toEqual([voted, deleg].sort());
  });
});

describe("CR-196 A10 · người nghỉ có Phân quyền: Quản trị", () => {
  it("người chỉ có Nhân viên: Quản trị ⇒ 403 (Hub và hàm DB); người có Phân quyền: Quản trị ⇒ được", async () => {
    const e = await errOf(svc.execute(asUser(w, SA), tg(PA), { receiver_id: w.B }));
    expect(e).toMatchObject({ code: "FORBIDDEN", status: 403 });
    const dbMsg =
      await o`select admin.offboard_lock(${w.T}, ${PA}, ${SA}, ${w.B}, null, '[]'::jsonb)`.then(
        () => "ok",
        (x: { message?: string }) => x.message,
      );
    expect(dbMsg).toBe("FORBIDDEN");
    expect(await active(PA)).toBe(true);
    await svc.execute(ta(), tg(PA), { receiver_id: w.B });
    expect(await active(PA)).toBe(false);
  });
});

describe("CR-196 A10 · đua hai giao dịch", () => {
  it("A cho B nghỉ và B cho A nghỉ cùng lúc ⇒ đúng một thành công, bên kia RECEIVER_INVALID", async () => {
    const res = await Promise.allSettled([
      svc.execute(ta(), tg(C1), { receiver_id: C2 }),
      svc.execute(ta(), tg(C2), { receiver_id: C1 }),
    ]);
    const ok = res.filter((r) => r.status === "fulfilled");
    const bad = res.filter((r) => r.status === "rejected") as PromiseRejectedResult[];
    expect([ok.length, bad.length]).toEqual([1, 1]);
    expect(((bad[0] as PromiseRejectedResult).reason as { code?: string }).code).toBe(
      "RECEIVER_INVALID",
    );
    expect([await active(C1), await active(C2)].filter(Boolean)).toHaveLength(1);
  });
});

describe("CR-196 A10 · người Evolu cần lý do", () => {
  it("platform_admin thiếu lý do ⇒ 422 REASON_REQUIRED; có lý do ⇒ audit gắn support + support_reason", async () => {
    const app = appAs(asUser(w, w.P, "platform_admin"));
    const url = `/company/staff/${S2}/offboard?tenant_id=${w.T}`;
    const body = JSON.stringify({ receiver_id: w.B });
    const headers = { "content-type": "application/json" };
    const miss = await app.request(url, { method: "POST", body, headers });
    expect(miss.status).toBe(422);
    expect(await miss.json()).toEqual({ code: "REASON_REQUIRED" });
    expect(await active(S2)).toBe(true);
    const reason = encodeURIComponent("Khách nhờ cho nghỉ");
    const ok = await app.request(url, {
      method: "POST",
      body,
      headers: { ...headers, "X-Support-Reason": reason },
    });
    expect(ok.status).toBe(200);
    expect(await active(S2)).toBe(false);
    const [a] =
      await o`select summary from admin.audit_log where entity_id = ${S2} and action = 'lock'`;
    expect(a?.summary).toMatchObject({
      offboard: true,
      support: true,
      support_reason: "Khách nhờ cho nghỉ",
    });
  });
});
