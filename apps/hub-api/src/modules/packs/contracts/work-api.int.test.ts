// CR-196 · lát (10) · API «Việc» — DB thật: tạo, đổi trạng thái, sửa, huỷ, tệp. Mỗi luật có ca «người được giao, KHÔNG phải người tạo dữ liệu» (N2);
// từ chối ⇒ không ghi việc / lịch sử / chuông; lịch sử cũ → mới; chuông đúng người, không tự báo mình; quyền đổi nhóm có hiệu lực ngay (BR-NQ-7).
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { WorkDetailSchema } from "@ai/contracts/pack-contracts";
import { createDb, type Db } from "@ai/db";
import { cloneDb, openOwner, type Sql } from "@ai/test-kit/db";
import { urls } from "@ai/test-kit/env";
import type { WorkUsecases } from "./application/work.usecase";
import { bellsOf, snap, type WorkWorld, who, workApi, workWorld } from "./testing/work-world";

let o: Sql;
let db: Db;
let w: WorkWorld;
let uc: WorkUsecases;
const clock = { now: new Date("2026-12-02T03:00:00Z") }; // 10:00 ngày 02/12/2026 giờ VN
const as = (u: string) => who(w.T1, u);
const make = (by: string, to: string, extra: Record<string, unknown> = {}) =>
  uc.create(as(by), {
    title: "Chuẩn bị báo giá",
    description: "",
    assignee_id: to,
    due_date: "2026-12-05",
    file_ids: [],
    ...extra,
  });
const code = (p: Promise<unknown>) =>
  p.then(
    () => "ok",
    (e: { code?: string }) => e.code,
  );
const events = async (id: string) =>
  o<
    {
      kind: string;
      actor: string;
      changes: { field: string; from: string | null; to: string | null }[];
    }[]
  >`
    select kind, actor_id::text as actor, changes from contracts.task_events where task_id = ${id} order by id`;

beforeAll(async () => {
  await cloneDb("full");
  o = openOwner(2);
  w = await workWorld(o, 9701);
  db = createDb(urls().hubApi, { max: 4 });
  uc = workApi(db, clock).uc;
}, 120_000);
afterAll(async () => {
  await db?.close();
  await o?.end({ timeout: 2 });
});

describe("CR-196 · việc · tạo (BR-GV-1…4)", () => {
  it("mức Giao việc giao người khác: lưu, lịch sử created, chuông tới người làm, người giao không có chuông", async () => {
    const before = await snap(o, w.T1);
    const t = await make(w.Q, w.K, { title: "  Chuẩn bị báo giá  " });
    expect(WorkDetailSchema.parse(t).title).toBe("Chuẩn bị báo giá");
    expect(t.assigner.id).toBe(w.Q);
    expect(t.assignee).toEqual({ id: w.K, name: "Khoa", left: false });
    expect((await events(t.id)).map((e) => [e.kind, e.actor])).toEqual([["created", w.Q]]);
    const bells = (await bellsOf(o, w.T1)).filter((b) => b.link.includes(t.id));
    expect(bells.map((b) => [b.u, b.kind])).toEqual([[w.K, "work.assigned"]]);
    expect(bells[0]?.title).toBe("Quân giao bạn: Chuẩn bị báo giá · hạn 05/12");
    const after = await snap(o, w.T1);
    expect([after?.tasks, after?.events, after?.bells]).toEqual([
      (before?.tasks ?? 0) + 1,
      (before?.events ?? 0) + 1,
      (before?.bells ?? 0) + 1,
    ]);
  });

  it("tự giao cho mình: không có chuông của chính mình", async () => {
    const b = (await snap(o, w.T1))?.bells;
    const t = await make(w.Q, w.Q);
    expect(t.actions).toContain("edit");
    expect((await snap(o, w.T1))?.bells).toBe(b);
  });

  it("mức Việc của mình chỉ giao cho chính mình; giao người khác bị từ chối và không ghi gì", async () => {
    const before = await snap(o, w.T1);
    expect(await code(make(w.L, w.K))).toBe("WORK_FORBIDDEN");
    expect(await snap(o, w.T1)).toEqual(before);
    expect((await make(w.L, w.L)).assignee.id).toBe(w.L);
  });

  it("người đã nghỉ, người công ty khác, hạn quá khứ, tệp công ty khác, quá 5 tệp: từ chối, không ghi gì", async () => {
    const before = await snap(o, w.T1);
    expect(await code(make(w.Q, w.Z))).toBe("WORK_ASSIGNEE_INVALID");
    expect(await code(make(w.Q, w.V))).toBe("WORK_ASSIGNEE_INVALID");
    expect(await code(make(w.Q, w.K, { due_date: "2026-12-01" }))).toBe("WORK_DUE_IN_PAST");
    expect(await code(make(w.Q, w.K, { file_ids: [w.FT2] }))).toBe("WORK_FILES_INVALID");
    expect(await code(make(w.Q, w.K, { due_date: "2026-12-02" }))).toBe("ok"); // hôm nay hợp lệ
    expect((await snap(o, w.T1))?.tasks).toBe((before?.tasks ?? 0) + 1);
  });
});

describe("CR-196 · việc · đổi trạng thái (BR-GV-5, GV-6)", () => {
  it("người làm (không phải người giao) Bắt đầu làm rồi Báo xong; lịch sử từng bước; chuông xong tới người giao", async () => {
    const t = await make(w.Q, w.K);
    const k = await uc.detail(as(w.K), t.id);
    expect(k.actions).toEqual(["start", "finish", "edit"]);
    const d1 = await uc.changeStatus(as(w.K), t.id, { version: t.version, to: "doing" });
    const d2 = await uc.changeStatus(as(w.K), t.id, { version: d1.version, to: "done" });
    expect([d1.status, d2.status, d2.done_at === null]).toEqual(["doing", "done", false]);
    expect(d2.actions).toEqual(["reopen", "edit"]);
    const ev = await events(t.id);
    expect(ev.map((e) => [e.kind, e.actor, e.changes[0]?.from, e.changes[0]?.to])).toEqual([
      ["created", w.Q, null, "Chuẩn bị báo giá"],
      ["status", w.K, "todo", "doing"],
      ["status", w.K, "doing", "done"],
    ]);
    const done = (await bellsOf(o, w.T1)).filter(
      (b) => b.kind === "work.done" && b.link.includes(t.id),
    );
    expect(done.map((b) => [b.u, b.title])).toEqual([[w.Q, "Khoa đã xong: Chuẩn bị báo giá"]]);
  });

  it("người không dính tới việc và trưởng phòng không đổi trạng thái; Quản lý mọi việc đổi được; Mở lại xoá mốc xong", async () => {
    const t = await make(w.Q, w.K);
    const before = await snap(o, w.T1);
    for (const u of [w.O, w.H, w.L])
      expect(await code(uc.changeStatus(as(u), t.id, { version: t.version, to: "doing" }))).toBe(
        "WORK_FORBIDDEN",
      );
    expect(await snap(o, w.T1)).toEqual(before);
    const d = await uc.changeStatus(as(w.M), t.id, { version: 1, to: "done" });
    expect(d.status).toBe("done");
    expect(await code(uc.changeStatus(as(w.M), t.id, { version: d.version, to: "done" }))).toBe(
      "WORK_TRANSITION_INVALID",
    );
    const r = await uc.changeStatus(as(w.Q), t.id, { version: d.version, to: "doing" });
    expect([r.status, r.done_at]).toEqual(["doing", null]);
  });

  it("version cũ ⇒ WORK_STALE, không ghi lịch sử", async () => {
    const t = await make(w.Q, w.K);
    await uc.changeStatus(as(w.K), t.id, { version: t.version, to: "doing" });
    const n = (await events(t.id)).length;
    expect(await code(uc.changeStatus(as(w.K), t.id, { version: t.version, to: "done" }))).toBe(
      "WORK_STALE",
    );
    expect((await events(t.id)).length).toBe(n);
  });
});

describe("CR-196 · việc · sửa kiểu Jira (BR-QV-1, QV-2)", () => {
  it("người giao sửa hạn việc đã Xong: lịch sử cũ → mới, việc vẫn Xong, chuông tới người làm", async () => {
    const t = await make(w.Q, w.K);
    const d = await uc.changeStatus(as(w.K), t.id, { version: 1, to: "done" });
    const e = await uc.update(as(w.Q), t.id, { version: d.version, due_date: "2026-12-09" });
    expect([e.status, e.due_date]).toEqual(["done", "2026-12-09"]);
    const last = (await events(t.id)).at(-1);
    expect([last?.kind, last?.changes]).toEqual([
      "edit",
      [{ field: "due_date", from: "2026-12-05", to: "2026-12-09" }],
    ]);
    const b = (await bellsOf(o, w.T1)).filter(
      (x) => x.kind === "work.edited" && x.link.includes(t.id),
    );
    expect(b.map((x) => [x.u, x.title])).toEqual([
      [w.K, "Quân đổi hạn việc Chuẩn bị báo giá sang 09/12"],
    ]);
  });

  it("đổi người làm ⇒ về Cần làm; chuông tới người mới và người cũ, người sửa không nhận", async () => {
    const t = await make(w.Q, w.K);
    const d = await uc.changeStatus(as(w.K), t.id, { version: 1, to: "doing" });
    const e = await uc.update(as(w.Q), t.id, { version: d.version, assignee_id: w.H });
    expect([e.status, e.assignee.id]).toEqual(["todo", w.H]);
    const last = (await events(t.id)).at(-1);
    expect(last?.kind).toBe("reassign");
    expect(last?.changes.map((c) => c.field).sort()).toEqual(["assignee", "status"]);
    const b = (await bellsOf(o, w.T1)).filter(
      (x) => x.link.includes(t.id) && x.kind !== "work.done",
    );
    const got = b.map((x) => `${x.u}:${x.kind}`).sort();
    expect(got).toEqual(
      [`${w.H}:work.assigned`, `${w.K}:work.assigned`, `${w.K}:work.reassigned`].sort(),
    );
  });

  it("trưởng phòng của người làm sửa được; người không dính tới việc thì không; mức Việc của mình chỉ chuyển cho chính mình", async () => {
    const t = await make(w.Q, w.K);
    expect((await uc.update(as(w.H), t.id, { version: 1, title: "Báo giá Logistics" })).title).toBe(
      "Báo giá Logistics",
    );
    expect(await code(uc.update(as(w.O), t.id, { version: 2, title: "X" }))).toBe("WORK_FORBIDDEN");
    const k = await uc.update(as(w.K), t.id, { version: 2, assignee_id: w.L }); // K mức Giao việc: chuyển người khác được
    expect(k.assignee.id).toBe(w.L);
    expect(await code(uc.update(as(w.L), t.id, { version: 3, assignee_id: w.K }))).toBe(
      "WORK_FORBIDDEN",
    ); // L mức Việc của mình
    expect(await code(uc.update(as(w.Q), t.id, { version: 3, assignee_id: w.Z }))).toBe(
      "WORK_ASSIGNEE_INVALID",
    );
  });

  it("không đổi gì ⇒ WORK_NO_CHANGE; version cũ ⇒ WORK_STALE; hạn về quá khứ bị chặn; không ghi gì", async () => {
    const t = await make(w.Q, w.K);
    const before = await snap(o, w.T1);
    expect(await code(uc.update(as(w.Q), t.id, { version: 1, title: t.title }))).toBe(
      "WORK_NO_CHANGE",
    );
    expect(await code(uc.update(as(w.Q), t.id, { version: 9, title: "Khác" }))).toBe("WORK_STALE");
    expect(await code(uc.update(as(w.Q), t.id, { version: 1, due_date: "2026-12-01" }))).toBe(
      "WORK_DUE_IN_PAST",
    );
    expect(await snap(o, w.T1)).toEqual(before);
  });

  it("tệp: gắn lấy ô trống nhỏ nhất, gỡ ghi tên, tệp công ty khác bị từ chối, không ghi gì khi từ chối", async () => {
    const t = await make(w.Q, w.K, { file_ids: [w.F1] });
    expect(t.files.map((f) => f.name)).toEqual(["bao-gia.pdf"]);
    const e = await uc.update(as(w.K), t.id, { version: 1, file_ids: [w.F1, w.F2] });
    expect(e.files_count).toBe(2);
    const before = await snap(o, w.T1);
    expect(await code(uc.update(as(w.K), t.id, { version: 2, file_ids: [w.F1, w.FT2] }))).toBe(
      "WORK_FILES_INVALID",
    );
    expect(await snap(o, w.T1)).toEqual(before);
    const g = await uc.update(as(w.K), t.id, { version: 2, file_ids: [w.F2] });
    expect(g.files.map((f) => f.name)).toEqual(["hop-dong.pdf"]);
    const slots =
      await o`select file_id::text as f, slot from contracts.task_files where task_id = ${t.id}`;
    expect(slots.map((s) => [s.f, s.slot])).toEqual([[w.F2, 2]]);
    const h = await uc.update(as(w.Q), t.id, { version: 3, file_ids: [w.F2, w.F1] });
    expect(h.files_count).toBe(2);
    expect((await events(t.id)).at(-1)?.changes).toEqual([
      { field: "files", from: null, to: "bao-gia.pdf" },
    ]);
  });
});

describe("CR-196 · việc · tệp đính kèm chỉ của chính người gắn", () => {
  it("tệp hợp đồng mình không xem được ⇒ bị từ chối: người khác không gắn tệp của Q khi tạo hay sửa, Q gắn được tệp của mình, tệp đã gắn giữ nguyên", async () => {
    const before = await snap(o, w.T1);
    expect(await code(make(w.K, w.K, { file_ids: [w.F3] }))).toBe("WORK_FILES_INVALID");
    const t = await make(w.Q, w.K);
    expect(await code(uc.update(as(w.K), t.id, { version: 1, file_ids: [w.F3] }))).toBe(
      "WORK_FILES_INVALID",
    );
    expect(await code(uc.update(as(w.H), t.id, { version: 1, file_ids: [w.F3] }))).toBe(
      "WORK_FILES_INVALID",
    );
    expect((await snap(o, w.T1))?.files).toBe(before?.files);
    const q = await uc.update(as(w.Q), t.id, { version: 1, file_ids: [w.F3] });
    expect(q.files.map((f) => f.name)).toEqual(["hop-dong-mat.pdf"]);
    const k = await uc.update(as(w.K), t.id, { version: 2, title: "Đổi tên" }); // người khác vẫn sửa được việc, tệp đã gắn giữ nguyên
    expect(k.files_count).toBe(1);
    expect(
      (await uc.update(as(w.K), t.id, { version: 3, file_ids: [w.F3, w.F2] })).files_count,
    ).toBe(2); // giữ tệp cũ + gắn tệp của mình
  });
});

describe("CR-196 · việc · huỷ (BR-QV-5)", () => {
  it("người giao huỷ: ghi ai, lúc nào, lịch sử, chuông tới người làm; người làm không huỷ; việc đã huỷ không đổi nữa", async () => {
    const t = await make(w.Q, w.K);
    expect(await code(uc.cancel(as(w.K), t.id, { version: 1 }))).toBe("WORK_FORBIDDEN");
    const c = await uc.cancel(as(w.Q), t.id, { version: 1 });
    expect([c.status, c.cancelled_by?.id, c.actions]).toEqual(["cancelled", w.Q, []]);
    expect(c.cancelled_at).not.toBeNull();
    expect((await events(t.id)).at(-1)?.kind).toBe("cancel");
    const b = (await bellsOf(o, w.T1)).filter(
      (x) => x.kind === "work.cancelled" && x.link.includes(t.id),
    );
    expect(b.map((x) => [x.u, x.title])).toEqual([
      [w.K, "Việc Chuẩn bị báo giá đã bị huỷ bởi Quân"],
    ]);
    expect(await code(uc.update(as(w.Q), t.id, { version: c.version, title: "Z" }))).toBe(
      "WORK_CANCELLED",
    );
    expect(await code(uc.changeStatus(as(w.K), t.id, { version: c.version, to: "doing" }))).toBe(
      "WORK_CANCELLED",
    );
    expect(await code(uc.cancel(as(w.Q), t.id, { version: c.version }))).toBe("WORK_CANCELLED");
  });

  it("trưởng phòng và Quản lý mọi việc huỷ được; việc đã Xong không huỷ", async () => {
    const a = await make(w.Q, w.K);
    expect((await uc.cancel(as(w.H), a.id, { version: 1 })).status).toBe("cancelled");
    const b = await make(w.Q, w.K);
    expect((await uc.cancel(as(w.M), b.id, { version: 1 })).status).toBe("cancelled");
    const c = await make(w.Q, w.K);
    const d = await uc.changeStatus(as(w.K), c.id, { version: 1, to: "done" });
    expect(await code(uc.cancel(as(w.Q), c.id, { version: d.version }))).toBe(
      "WORK_CANCEL_INVALID",
    );
  });
});

describe("CR-196 · việc · quyền đọc mỗi request từ DB (BR-NQ-7, BR-GV-3, BR-GV-8)", () => {
  it("đổi nhóm có hiệu lực ngay: người ở mức Việc của mình lên Giao việc thì giao được ngay, tụt xuống thì bị chặn ngay", async () => {
    expect(await code(make(w.O, w.K))).toBe("WORK_FORBIDDEN");
    const staff = (
      await o<
        { id: string }[]
      >`select id::text from admin.company_roles where tenant_id = ${w.T1} and key = 'staff'`
    )[0]?.id;
    const own = (
      await o<
        { id: string }[]
      >`select id::text from admin.company_roles where tenant_id = ${w.T1} and key = 'own'`
    )[0]?.id;
    await o`update admin.users set company_role_id = ${staff as string} where id = ${w.O}`;
    expect(await code(make(w.O, w.K))).toBe("ok");
    await o`update admin.users set company_role_id = ${own as string} where id = ${w.O}`;
    expect(await code(make(w.O, w.K))).toBe("WORK_FORBIDDEN");
  });

  it("người đã nghỉ không xem, không ghi được (403); việc của công ty khác ⇒ 404 WORK_NOT_FOUND", async () => {
    const t = await make(w.Q, w.K);
    expect(await code(uc.detail(as(w.Z), t.id))).toBe("WORK_FORBIDDEN");
    expect(await code(uc.detail(as(w.Z), "00000000-0000-4000-8000-000000000000"))).toBe(
      "WORK_FORBIDDEN",
    ); // không lộ id có tồn tại
    expect(await code(uc.changeStatus(as(w.Z), t.id, { version: 1, to: "doing" }))).toBe(
      "WORK_FORBIDDEN",
    );
    expect(await code(uc.detail(who(w.T2, w.V), t.id))).toBe("WORK_NOT_FOUND");
    expect(await code(uc.update(who(w.T2, w.V), t.id, { version: 1, title: "Z" }))).toBe(
      "WORK_NOT_FOUND",
    );
    expect(await code(uc.detail(as(w.O), "00000000-0000-4000-8000-000000000000"))).toBe(
      "WORK_NOT_FOUND",
    );
    expect((await uc.detail(as(w.O), t.id)).actions).toEqual([]); // mọi nhân viên xem được, người chỉ xem không có nút
  });
});
