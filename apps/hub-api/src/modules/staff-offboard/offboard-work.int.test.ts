// CR-196 · lát (10) · BR-NG-1/2 · int (DB thật): «Cho nghỉ việc» chuyển việc dở (Cần làm / Đang làm) sang người nhận cùng giao dịch với các phần khác.
// Giữ trạng thái + hạn, lịch sử «Chuyển từ A sang B (nghỉ việc)», việc Xong / đã huỷ ở lại, việc người nghỉ đã giao vẫn chạy, MỘT chuông gộp,
// lỗi giữa chừng ⇒ không chuyển gì (đủ hoặc không gì cả). N2: việc do người khác (không phải người nghỉ) giao.
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { cloneDb, openOwner, type Sql } from "@ai/test-kit/db";
import { urls } from "@ai/test-kit/env";
import { connectDb, type Db } from "../../lib/db";
import { workDirectoryOf } from "../packs/kit/public";
import { OFFBOARD_CONTRIBUTORS } from "./offboard.contributors";
import type { OffboardContributor } from "./offboard.ports";
import { StaffOffboardService } from "./offboard.service";
import { asUser, type OffboardWorld, offboardWorld } from "./testing/offboard-seed";

let o: Sql;
let db: Db;
let w: OffboardWorld;
let E: string; // người nghỉ
const ids: Record<string, string> = {};
const ta = () => asUser(w, w.TA, "tenant_admin");
const tg = {
  get tenantId() {
    return w.T;
  },
  get leaverId() {
    return E;
  },
};

const row = async (id: string) =>
  (
    await o`select assignee_id::text as a, assigner_id::text as g, status, due_date::text as due, version from contracts.tasks where id = ${id}`
  )[0];
const bells = () =>
  o<
    { user_id: string; title: string }[]
  >`select user_id::text as user_id, title from hub.notifications
    where tenant_id = ${w.T} and kind = 'company.offboard_received'`;

beforeAll(async () => {
  await cloneDb("full");
  o = openOwner(2);
  w = await offboardWorld(o, 1971, 2);
  E = w.extra[0] as string;
  const ins = async (
    key: string,
    title: string,
    g: string,
    a: string,
    status: string,
    due: string,
  ) => {
    const [r] =
      await o`insert into contracts.tasks (tenant_id, title, assigner_id, assignee_id, due_date, status, done_at, cancelled_at, cancelled_by)
      values (${w.T}, ${title}, ${g}, ${a}, ${due}::date, ${status},
        ${status === "done" ? o`now()` : null}, ${status === "cancelled" ? o`now()` : null}, ${status === "cancelled" ? g : null}) returning id::text as id`;
    ids[key] = r?.id as string;
  };
  await ins("todo1", "Cần làm 1", w.S, E, "todo", "2026-12-05"); // người khác (S) giao cho người nghỉ
  await ins("todo2", "Cần làm 2", w.A, E, "todo", "2026-12-07");
  await ins("doing", "Đang làm", w.B, E, "doing", "2026-12-09");
  await ins("done", "Đã xong", w.S, E, "done", "2026-11-20");
  await ins("cancelled", "Đã huỷ", w.S, E, "cancelled", "2026-12-01");
  await ins("given", "Việc người nghỉ giao", E, w.H, "todo", "2026-12-06"); // người nghỉ là người GIAO
  await ins("other", "Việc người khác", w.S, w.X, "todo", "2026-12-06");
  db = connectDb(urls().hubApi, 4);
}, 300_000);
afterAll(async () => {
  await db?.close();
  await o?.end({ timeout: 2 });
});

describe("CR-196 · cho nghỉ việc · chuyển việc dở (BR-NG-1, BR-NG-2)", () => {
  it("xem trước đếm đúng việc dở (Cần làm + Đang làm) của người nghỉ, không đếm việc Xong / đã huỷ / người khác", async () => {
    const svc = new StaffOffboardService(db, OFFBOARD_CONTRIBUTORS);
    const p = await svc.preview(ta(), tg);
    expect(p.items.find((i) => i.kind === "task")?.count).toBe(3);
  });

  it("lỗi ở phần khác sau khi đã chuyển việc ⇒ KHÔNG chuyển gì: việc, lịch sử, chuông, trạng thái tài khoản đều giữ nguyên", async () => {
    const boom: OffboardContributor = {
      kind: "contract",
      scan: async () => ({ count: 0, blockers: [] }),
      move: async () => {
        throw new Error("boom");
      },
    };
    const svc = new StaffOffboardService(db, [...OFFBOARD_CONTRIBUTORS, boom]);
    await expect(svc.execute(ta(), tg, { receiver_id: w.B })).rejects.toThrow();
    for (const k of ["todo1", "todo2", "doing"]) expect((await row(ids[k] as string))?.a).toBe(E);
    expect((await row(ids.todo1 as string))?.version).toBe(1);
    expect(
      Number(
        (await o`select count(*)::int as n from contracts.task_events where kind = 'offboard'`)[0]
          ?.n,
      ),
    ).toBe(0);
    expect((await bells()).length).toBe(0);
    expect((await o`select active from admin.users where id = ${E}`)[0]?.active).toBe(true);
  });

  it("chuyển đủ: giữ trạng thái và hạn, lịch sử người nghỉ → người nhận, việc Xong / đã huỷ / người nghỉ đã giao ở nguyên, MỘT chuông gộp", async () => {
    const svc = new StaffOffboardService(db, OFFBOARD_CONTRIBUTORS);
    const res = await svc.execute(ta(), tg, { receiver_id: w.B });
    expect(res.moved.find((m) => m.kind === "task")?.count).toBe(3);
    const t1 = await row(ids.todo1 as string);
    expect([t1?.a, t1?.g, t1?.status, t1?.due, t1?.version]).toEqual([
      w.B,
      w.S,
      "todo",
      "2026-12-05",
      2,
    ]);
    const d = await row(ids.doing as string);
    expect([d?.a, d?.status, d?.due]).toEqual([w.B, "doing", "2026-12-09"]);
    for (const k of ["done", "cancelled"]) expect((await row(ids[k] as string))?.a).toBe(E);
    const given = await row(ids.given as string);
    expect([given?.g, given?.a]).toEqual([E, w.H]); // người nghỉ đã giao: vẫn chạy, người làm không đổi
    expect((await row(ids.other as string))?.a).toBe(w.X);
    const ev =
      await o`select task_id::text as t, actor_id::text as a, changes from contracts.task_events where kind = 'offboard' order by task_id`;
    expect(ev.length).toBe(3);
    expect(ev.every((e) => e.a === w.TA)).toBe(true);
    expect(ev[0]?.changes).toEqual([{ field: "assignee", from: E, to: w.B }]);
    const b = await bells();
    expect(b.map((x) => x.user_id)).toEqual([w.B]);
    expect(b[0]?.title).toContain("3 việc");
  });

  it("người nghỉ hiện cờ «đã nghỉ» với người trong công ty (việc họ đã giao hiện «A (đã nghỉ)»)", async () => {
    const f = await workDirectoryOf(db)({ tenantId: w.T, userId: w.H }, [E]);
    expect(f.people.get(E)?.left).toBe(true);
  });
});
