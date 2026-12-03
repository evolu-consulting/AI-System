// CR-196 · lát (10) · API «Việc» — DB thật: tab nào hiện cho ai, danh sách theo con trỏ (không trùng, không sót), ô số khớp danh sách, lọc,
// nhắc một / nhiều việc (4 giờ, ≤ 50, gộp theo người, số câu cố định), route (đối tác bị chặn, 400/404). N2: người xem KHÔNG phải người tạo.
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { WorkDetailSchema, WorkListSchema, WorkViewerSchema } from "@ai/contracts/pack-contracts";
import { packFeatureKey } from "@ai/contracts/packs";
import { createDb, type Db } from "@ai/db";
import { cloneDb, openOwner, type Sql } from "@ai/test-kit/db";
import { urls } from "@ai/test-kit/env";
import { Hono } from "hono";
import { AppError } from "../../../lib/errors";
import { externalPathAllowed } from "../kit/domain/external-access.rules";
import { workRoutes } from "./adapters/work.routes";
import { compareWorkList } from "./domain/work-access.rules";
import { bellsOf, snap, type WorkWorld, who, workApi, workWorld } from "./testing/work-world";

let o: Sql;
let db: Db;
let w: WorkWorld;
let api: ReturnType<typeof workApi>;
const clock = { now: new Date("2026-12-02T03:00:00Z") }; // thứ Tư 02/12/2026 10:00 VN; tuần bắt đầu thứ Hai 30/11 00:00 VN
const as = (u: string) => who(w.T1, u);
const code = (p: Promise<unknown>) =>
  p.then(
    () => "ok",
    (e: { code?: string }) => e.code,
  );
const list = (u: string, q: Record<string, unknown> = {}) =>
  api.uc.list(as(u), { tab: "assigned", overdue: false, include_cancelled: false, ...q } as never);
const ids = (l: { items: { id: string }[] }) => l.items.map((x) => x.id);
const sqlIds = async (where: string) =>
  (
    await o.unsafe(
      `select id::text from contracts.tasks t where tenant_id = '${w.T1}' and ${where} order by (status = 'done'), due_date, id`,
    )
  ).map((r) => r.id as string);

beforeAll(async () => {
  await cloneDb("full");
  o = openOwner(2);
  w = await workWorld(o, 9711);
  db = createDb(urls().hubApi, { max: 4 });
  api = workApi(db, clock);
  // 45 việc Q → K (mỗi 7 việc có 1 việc Xong hôm 01/12; hạn 01/12 … 09/12), 3 việc Q → L, 2 việc O → O, 2 việc Q → Q, 1 việc Q → O.
  await o`insert into contracts.tasks (tenant_id, title, assigner_id, assignee_id, due_date, status, done_at)
    select ${w.T1}, 'Việc ' || i, ${w.Q}, ${w.K}, date '2026-12-01' + (i % 9), case when i % 7 = 0 then 'done' else 'todo' end,
      case when i % 7 = 0 then timestamptz '2026-12-01 05:00+00' end from generate_series(1, 45) i`;
  await o`insert into contracts.tasks (tenant_id, title, assigner_id, assignee_id, due_date)
    select ${w.T1}, 'Của Lan ' || i, ${w.Q}, ${w.L}, date '2026-12-03' from generate_series(1, 3) i`;
  await o`insert into contracts.tasks (tenant_id, title, assigner_id, assignee_id, due_date) values
    (${w.T1}, 'Tự làm 1', ${w.O}, ${w.O}, '2026-12-04'), (${w.T1}, 'Tự làm 2', ${w.O}, ${w.O}, '2026-12-04'),
    (${w.T1}, 'Tự giao 1', ${w.Q}, ${w.Q}, '2026-12-04'), (${w.T1}, 'Tự giao 2', ${w.Q}, ${w.Q}, '2026-12-04'),
    (${w.T1}, 'Báo giá Logistics', ${w.Q}, ${w.O}, '2026-12-06')`;
}, 120_000);
afterAll(async () => {
  await db?.close();
  await o?.end({ timeout: 2 });
});

describe("CR-196 · việc · tab hiện cho ai (Màn 3, BR-GV-8)", () => {
  it("Việc được giao: mọi người; Tôi đã giao: ai từng giao CHO NGƯỜI KHÁC; Việc của phòng: trưởng phòng; Việc cả công ty: Quản lý mọi việc", async () => {
    const tabs = async (u: string) => {
      const v = WorkViewerSchema.parse(await api.uc.viewer(as(u)));
      return v.tabs;
    };
    expect(await tabs(w.K)).toEqual(["assigned"]);
    expect(await tabs(w.O)).toEqual(["assigned"]); // chỉ tự làm + được giao, chưa từng giao ai
    expect(await tabs(w.Q)).toEqual(["assigned", "given"]);
    expect(await tabs(w.H)).toEqual(["assigned", "department"]);
    expect(await tabs(w.M)).toEqual(["assigned", "company"]);
    expect((await api.uc.viewer(as(w.O))).can_assign_others).toBe(false);
    expect((await api.uc.viewer(as(w.K))).level).toBe("assign");
  });

  it("mở tab không được phép bị từ chối ở máy chủ, không chỉ ẩn nút; người đã nghỉ bị từ chối", async () => {
    expect(await code(list(w.K, { tab: "company" }))).toBe("WORK_FORBIDDEN");
    expect(await code(list(w.K, { tab: "department" }))).toBe("WORK_FORBIDDEN");
    expect(await code(list(w.O, { tab: "given" }))).toBe("WORK_FORBIDDEN");
    expect(await code(list(w.Q, { tab: "department" }))).toBe("WORK_FORBIDDEN");
    expect(await code(list(w.Z))).toBe("WORK_FORBIDDEN");
  });
});

describe("CR-196 · việc · danh sách theo con trỏ và ô số (BR-QV-6, CR-151)", () => {
  it("45 việc: 3 trang 20/20/5, không trùng, không sót, đúng thứ tự (Xong cuối, hạn, id); người làm (không phải người giao) thấy đúng việc của mình", async () => {
    const seen: string[] = [];
    let cursor: string | undefined;
    const sizes: number[] = [];
    do {
      const l = WorkListSchema.parse(await list(w.K, { cursor }));
      sizes.push(l.items.length);
      seen.push(...ids(l));
      cursor = l.next_cursor ?? undefined;
    } while (cursor);
    expect(sizes).toEqual([20, 20, 5]);
    expect(new Set(seen).size).toBe(45);
    expect(seen).toEqual(await sqlIds(`assignee_id = '${w.K}'`));
    const items = (await list(w.K)).items;
    expect(
      [...items].sort((a, b) =>
        compareWorkList(
          { status: a.status, due: a.due_date, id: a.id },
          { status: b.status, due: b.due_date, id: b.id },
        ),
      ),
    ).toEqual(items);
  });

  it("ô số trang đầu khớp SQL độc lập; trang sau không có ô số; today theo giờ Việt Nam", async () => {
    const first = await list(w.K);
    const [e] = await o`select
      (count(*) filter (where status in ('todo', 'doing')))::int as waiting,
      (count(*) filter (where status in ('todo', 'doing') and due_date < date '2026-12-02'))::int as overdue,
      (count(*) filter (where status = 'done' and done_at >= timestamptz '2026-11-29 17:00+00' and done_at < timestamptz '2026-12-06 17:00+00'))::int as done_this_week
      from contracts.tasks where tenant_id = ${w.T1} and assignee_id = ${w.K}`;
    expect(first.counts).toEqual(e as never);
    expect(first.counts?.done_this_week).toBe(6);
    expect(first.today).toBe("2026-12-02");
    expect((await list(w.K, { cursor: first.next_cursor })).counts).toBeNull();
    expect(
      first.items
        .filter((x) => x.overdue)
        .every((x) => x.due_date < "2026-12-02" && x.status !== "done"),
    ).toBe(true);
  });

  it("số câu SQL cố định: trang đầu 4 (quyền, danh sách, ô số, tên), trang sau 3", async () => {
    api.calls.n = 0;
    const first = await list(w.K);
    expect(api.calls.n).toBe(4);
    api.calls.n = 0;
    await list(w.K, { cursor: first.next_cursor });
    expect(api.calls.n).toBe(3);
  });

  it("con trỏ hỏng ⇒ VALIDATION", async () => {
    expect(await code(list(w.K, { cursor: "khong-phai-con-tro" }))).toBe("VALIDATION");
  });
});

describe("CR-196 · việc · các tab và bộ lọc", () => {
  it("Tôi đã giao KHÔNG gồm việc tự giao cho mình; ô số khớp danh sách; lọc theo người làm", async () => {
    const all = await sqlIds(`assigner_id = '${w.Q}' and assignee_id <> assigner_id`);
    const seen: string[] = [];
    let cursor: string | undefined;
    do {
      const l = await list(w.Q, { tab: "given", cursor });
      seen.push(...ids(l));
      cursor = l.next_cursor ?? undefined;
    } while (cursor);
    expect(seen).toEqual(all);
    expect(all.length).toBe(45 + 3 + 1);
    const g = await list(w.Q, { tab: "given", assignee_id: w.L });
    expect(g.items.map((x) => x.assignee.id)).toEqual([w.L, w.L, w.L]);
    expect(g.counts?.waiting).toBe(3);
  });

  it("Việc của phòng: việc của thành viên các phòng mình làm trưởng (K, L), không có việc của người ngoài phòng", async () => {
    const l = await list(w.H, { tab: "department" });
    expect(l.counts?.waiting).toBe(39 + 3);
    expect(
      new Set(
        (await list(w.H, { tab: "department", assignee_id: w.L })).items.map((x) => x.assignee.id),
      ),
    ).toEqual(new Set([w.L]));
    const none = await list(w.H, { tab: "department", assignee_id: w.O });
    expect(none.items).toEqual([]);
  });

  it("Việc cả công ty (Quản lý mọi việc): mọi việc; lọc theo phòng; lọc trạng thái, Trễ hạn, tìm theo tiêu đề không phân biệt dấu", async () => {
    const co = await list(w.M, { tab: "company" });
    expect(co.counts?.waiting).toBe(39 + 3 + 2 + 2 + 1);
    const dept = await list(w.M, { tab: "company", department_id: w.D1 });
    expect(dept.counts?.waiting).toBe(39 + 3);
    const done = await list(w.M, { tab: "company", status: "done" });
    expect(done.items.every((x) => x.status === "done")).toBe(true);
    const late = await list(w.M, { tab: "company", overdue: true });
    expect(late.items.length).toBeGreaterThan(0);
    expect(late.items.every((x) => x.overdue)).toBe(true);
    expect(ids(await list(w.M, { tab: "company", q: "BAO GIA" })).length).toBe(1);
    expect((await list(w.M, { tab: "company", q: "%" })).items).toEqual([]);
  });

  it("việc đã huỷ ẩn mặc định, hiện khi chọn; chi tiết có người huỷ, không còn nút nào", async () => {
    const [victim] =
      await o`select id::text from contracts.tasks where tenant_id = ${w.T1} and title = 'Của Lan 1'`;
    await o`update contracts.tasks set status = 'cancelled', cancelled_at = now(), cancelled_by = ${w.Q} where id = ${victim?.id}`;
    expect(ids(await list(w.L)).includes(victim?.id)).toBe(false);
    expect(ids(await list(w.L, { include_cancelled: true })).includes(victim?.id)).toBe(true);
    const d = WorkDetailSchema.parse(await api.uc.detail(as(w.L), victim?.id));
    expect([d.status, d.cancelled_by?.name, d.actions]).toEqual(["cancelled", "Quân", []]);
  });
});

describe("CR-196 · việc · nhắc (BR-QV-3, QV-4)", () => {
  const mk = async (assignee: string, n: number, due = "2026-12-05") =>
    (
      await o`insert into contracts.tasks (tenant_id, title, assigner_id, assignee_id, due_date)
        select ${w.T1}, 'Nhắc ' || i, ${w.Q}, ${assignee}, ${due}::date from generate_series(1, ${n}::int) i returning id::text as id`
    ).map((r) => r.id as string);

  it("một việc: người giao nhắc được; nhắc lại trong 4 giờ ⇒ WORK_REMIND_REJECTED; người làm không tự nhắc; không có ⇒ 404", async () => {
    const [t] = await mk(w.K, 1);
    const t0 = new Date(clock.now);
    expect((await api.uc.remind(as(w.Q), [t as string], true)).reminded).toBe(1);
    expect(await code(api.uc.remind(as(w.Q), [t as string], true))).toBe("WORK_REMIND_REJECTED");
    expect(await code(api.uc.remind(as(w.K), [t as string], true))).toBe("WORK_FORBIDDEN");
    expect(await code(api.uc.remind(as(w.Q), ["00000000-0000-4000-8000-000000000000"], true))).toBe(
      "WORK_NOT_FOUND",
    );
    clock.now = new Date(t0.getTime() + (4 * 60 - 1) * 60_000);
    expect(await code(api.uc.remind(as(w.Q), [t as string], true))).toBe("WORK_REMIND_REJECTED"); // 3 giờ 59 phút
    clock.now = new Date(t0.getTime() + 4 * 3_600_000);
    expect(await code(api.uc.remind(as(w.Q), [t as string], true))).toBe("ok"); // đúng 4 giờ
    const ev =
      await o`select count(*)::int as n from contracts.task_events where task_id = ${t as string} and kind = 'remind'`;
    expect(ev[0]?.n).toBe(2);
    clock.now = t0;
  });

  it("nhiều việc: trưởng phòng nhắc việc của K và L (cùng phòng), việc người ngoài phòng bị bỏ; mỗi người một chuông gộp, đếm việc trễ hạn", async () => {
    const kIds = await mk(w.K, 3);
    const lIds = await mk(w.L, 2);
    const oIds = await mk(w.O, 1);
    const [late] = await mk(w.K, 1, "2026-12-01");
    const before = (await bellsOf(o, w.T1)).length;
    const r = await api.uc.remind(as(w.H), [...kIds, ...lIds, ...oIds, late as string], false);
    expect([r.reminded, r.recipients]).toEqual([6, 2]);
    expect(r.skipped).toEqual([{ task_id: oIds[0] as string, reason: "forbidden" }]);
    const b = (await bellsOf(o, w.T1)).slice(before);
    expect(b.map((x) => [x.u, x.title]).sort()).toEqual(
      [
        [w.K, "Bạn được nhắc 4 việc, 1 việc đã trễ hạn"],
        [w.L, "Bạn được nhắc 2 việc"],
      ].sort(),
    );
    const again = await api.uc.remind(as(w.H), [...kIds, ...lIds], false); // vừa nhắc ⇒ bỏ qua hết
    expect([again.reminded, again.skipped.map((s) => s.reason)]).toEqual([
      0,
      Array(5).fill("recent"),
    ]);
    expect((await bellsOf(o, w.T1)).length).toBe(before + 2);
  });

  it("bỏ qua việc Xong và đã huỷ; người giao tự nhắc việc tự giao: tính đã nhắc nhưng không có chuông", async () => {
    const [d] = await mk(w.K, 1);
    await o`update contracts.tasks set status = 'done', done_at = now() where id = ${d as string}`;
    const self = (
      await o`insert into contracts.tasks (tenant_id, title, assigner_id, assignee_id, due_date)
      values (${w.T1}, 'Tự nhắc', ${w.Q}, ${w.Q}, '2026-12-05') returning id::text as id`
    )[0]?.id as string;
    const before = await snap(o, w.T1);
    const r = await api.uc.remind(as(w.Q), [d as string, self], false);
    expect([r.reminded, r.recipients, r.skipped.map((s) => s.reason)]).toEqual([1, 0, ["done"]]);
    expect((await snap(o, w.T1))?.bells).toBe(before?.bells);
  });

  it("quá 50 việc một lần bị từ chối; số câu SQL cố định dù nhắc 3 hay 30 việc", async () => {
    const ten = await mk(w.K, 10);
    expect(
      await code(
        api.uc.remind(
          as(w.M),
          [...ten, ...ten, ...ten, ...ten, ...ten, ten[0] as string].map((x, i) =>
            i < 50 ? `${i.toString(16).padStart(8, "0")}-0000-4000-8000-000000000000` : x,
          ),
          false,
        ),
      ),
    ).toBe("WORK_REMIND_LIMIT");
    const few = await mk(w.K, 3);
    const many = [...(await mk(w.K, 10)), ...(await mk(w.L, 10)), ...(await mk(w.O, 10))];
    api.calls.n = 0;
    await api.uc.remind(as(w.M), few, false);
    const small = api.calls.n;
    api.calls.n = 0;
    await api.uc.remind(as(w.M), many, false);
    expect(api.calls.n).toBe(small);
    expect(small).toBe(5); // quyền, khoá + đọc, đánh dấu, lịch sử, chuông
  });
});

describe("CR-196 · việc · route: đối tác bị chặn, kiểu dữ liệu, 400/404", () => {
  const view = {
    catalog: async () => ({
      features: [{ id: "f1", key: packFeatureKey("contracts", "read"), status: "on" }],
      entitled: new Set([`${"T"}:f1`]),
      grantGroups: new Map(),
    }),
    user: async () => undefined,
  };
  const app = (userId: string, userKind: "internal" | "external" = "internal") => {
    const a = new Hono();
    a.use("*", async (c, next) => {
      c.set("user" as never, { tenantId: w.T1, userId, userKind } as never);
      await next();
    });
    const v = {
      ...view,
      catalog: async () => ({ ...(await view.catalog()), entitled: new Set([`${w.T1}:f1`]) }),
    };
    a.route("/pack/contracts", workRoutes(v as never, api.uc));
    a.onError((e, c) =>
      e instanceof AppError
        ? c.json({ code: e.code }, e.status)
        : c.json({ code: "INTERNAL", m: String(e) }, 500),
    );
    return a;
  };
  const req = (a: Hono, method: string, path: string, body?: unknown) =>
    a.request(`/pack/contracts${path}`, {
      method,
      ...(body
        ? { body: JSON.stringify(body), headers: { "content-type": "application/json" } }
        : {}),
    });

  it("đối tác (user ngoài) bị chặn ở route, ở tường lửa mặt API; nhân viên đi qua", async () => {
    expect(externalPathAllowed("/pack/contracts/work-items")).toBe(false);
    const a = app(w.X, "external");
    for (const [m, p] of [
      ["GET", "/work-items?tab=assigned"],
      ["GET", "/work-items/viewer"],
      ["POST", "/work-items/remind"],
    ] as const) {
      const r = await req(a, m, p, m === "POST" ? { task_ids: [w.F1] } : undefined);
      expect([r.status, ((await r.json()) as { code: string }).code]).toEqual([
        403,
        "PACK_FORBIDDEN",
      ]);
    }
    const ok = await req(app(w.K), "GET", "/work-items?tab=assigned");
    expect(ok.status).toBe(200);
    expect(WorkListSchema.parse(await ok.json()).items.length).toBe(20);
  });

  it("tạo qua route: 201 đúng kiểu; khoá lạ ⇒ 400; id sai dạng ⇒ 400; không có ⇒ 404 WORK_NOT_FOUND; mức Việc của mình giao người khác ⇒ 403", async () => {
    const a = app(w.Q);
    const body = { title: "Qua route", assignee_id: w.K, due_date: "2026-12-10" };
    const c = await req(a, "POST", "/work-items", body);
    expect(c.status).toBe(201);
    const t = WorkDetailSchema.parse(await c.json());
    expect((await req(a, "POST", "/work-items", { ...body, tenant_id: w.T2 })).status).toBe(400);
    expect((await req(a, "GET", "/work-items/khong-phai-uuid")).status).toBe(400);
    const miss = await req(a, "GET", "/work-items/00000000-0000-4000-8000-000000000000");
    expect([miss.status, ((await miss.json()) as { code: string }).code]).toEqual([
      404,
      "WORK_NOT_FOUND",
    ]);
    expect((await req(app(w.O), "POST", "/work-items", body)).status).toBe(403);
    const st = await req(app(w.K), "POST", `/work-items/${t.id}/status`, {
      version: t.version,
      to: "doing",
    });
    expect(st.status).toBe(200);
    expect((await req(a, "GET", "/work-items?tab=assigned&cursor=xxx")).status).toBe(400);
  });
});
