// CR-196 · lát (11) · `POST /work-items/files` — DB thật + FileBox giả: lưu `contracts.files` với `created_by` = người tải; đối tác 403; > 20 MB 413;
// đuôi lạ 415; tệp rỗng 415; tệp của công ty khác / của người khác KHÔNG gắn được vào việc (N2: người gắn khác người tải); `/work-items/assignees` theo mức.
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { WORK_FILE_MAX_BYTES } from "@ai/contracts/pack-contracts";
import { packFeatureKey } from "@ai/contracts/packs";
import { createDb, type Db } from "@ai/db";
import { cloneDb, openOwner, type Sql } from "@ai/test-kit/db";
import { urls } from "@ai/test-kit/env";
import { Hono } from "hono";
import { AppError } from "../../../lib/errors";
import { workAssigneesOf } from "../kit/public";
import { workRoutes } from "./adapters/work.routes";
import { type WorkWorld, who, workApi, workWorld } from "./testing/work-world";
import { workFilesModule } from "./work-files.mount";

let o: Sql;
let db: Db;
let w: WorkWorld;
let api: ReturnType<typeof workApi>;
const clock = { now: new Date("2026-12-02T03:00:00Z") };
const puts: string[] = [];
const deletes: string[] = [];
let breakPut = false;
const fakeBox = () => ({
  postFile: async (name: string) => {
    puts.push(name);
    if (breakPut) return { fileId: null as never, versionId: "v1" };
    return { fileId: `fb-${puts.length}-${Math.random().toString(36).slice(2)}`, versionId: "v1" };
  },
  getLink: async (id: string) => `https://fb.test/${id}`,
  deleteFile: async (id: string) => {
    deletes.push(String(id));
    return true;
  },
});

beforeAll(async () => {
  await cloneDb("full");
  o = openOwner(2);
  w = await workWorld(o, 9811);
  db = createDb(urls().hubApi, { max: 4 });
  api = workApi(db, clock);
});
afterAll(async () => {
  await db?.close();
  await o?.end({ timeout: 2 });
});

const view = (T: string) => ({
  catalog: async () => ({
    features: [{ id: "f1", key: packFeatureKey("contracts", "read"), status: "on" }],
    entitled: new Set([`${T}:f1`]),
    grantGroups: new Map(),
  }),
  user: async () => undefined,
});
const app = (T: string, userId: string, userKind: "internal" | "external" = "internal") => {
  const a = new Hono();
  a.use("*", async (c, next) => {
    c.set("user" as never, { tenantId: T, userId, userKind } as never);
    await next();
  });
  a.route("/pack/contracts", workFilesModule(db, view(T) as never, fakeBox as never));
  a.route("/pack/contracts", workRoutes(view(T) as never, api.uc, workAssigneesOf(db)));
  a.onError((e, c) =>
    e instanceof AppError
      ? c.json({ code: e.code }, e.status)
      : c.json({ code: "X", m: String(e) }, 500),
  );
  return a;
};
const upload = (a: Hono, name: string, bytes: Uint8Array | string) => {
  const fd = new FormData();
  fd.append("file", new File([bytes], name));
  return a.request("/pack/contracts/work-items/files", { method: "POST", body: fd });
};
const code = (p: Promise<unknown>) =>
  p.then(
    () => "ok",
    (e: { code?: string }) => e.code,
  );

describe("CR-196 · việc · tải tệp đính kèm", () => {
  it("nhân viên tải được: lưu created_by = người tải, đúng tenant", async () => {
    const r = await upload(app(w.T1, w.Q), "bao-gia.pdf", "abc");
    expect(r.status).toBe(201);
    const b = (await r.json()) as { id: string; name: string; size_bytes: number };
    expect(b.name).toBe("bao-gia.pdf");
    expect(b.size_bytes).toBe(3);
    const [row] =
      await o`select tenant_id::text t, created_by::text u from contracts.files where id = ${b.id}`;
    expect([row?.t, row?.u]).toEqual([w.T1, w.Q]);
  });

  it("đối tác 403; tệp > 20 MB 413; đuôi lạ 415; tệp rỗng 415; thiếu tệp 400", async () => {
    expect((await upload(app(w.T1, w.X, "external"), "a.pdf", "abc")).status).toBe(403);
    const big = await upload(app(w.T1, w.Q), "to.pdf", new Uint8Array(WORK_FILE_MAX_BYTES + 1));
    expect(big.status).toBe(413);
    expect((await upload(app(w.T1, w.Q), "a.exe", "abc")).status).toBe(415);
    expect((await upload(app(w.T1, w.Q), "a.pdf", "")).status).toBe(415);
    const none = await app(w.T1, w.Q).request("/pack/contracts/work-items/files", {
      method: "POST",
      body: new FormData(),
    });
    expect(none.status).toBe(400);
  });

  it("chỉ người tải gắn được; người khác / công ty khác bị WORK_FILES_INVALID", async () => {
    const a = app(w.T1, w.Q);
    const f = (await (await upload(a, "hd.pdf", "xyz")).json()) as { id: string };
    const body = { title: "Gửi", description: "", due_date: "2026-12-10", file_ids: [f.id] };
    expect(await code(api.uc.create(who(w.T1, w.K), { ...body, assignee_id: w.K }))).toBe(
      "WORK_FILES_INVALID",
    );
    expect(await code(api.uc.create(who(w.T2, w.V), { ...body, assignee_id: w.V }))).toBe(
      "WORK_FILES_INVALID",
    );
    expect(await code(api.uc.create(who(w.T1, w.Q), { ...body, assignee_id: w.K }))).toBe("ok");
  });

  it("người đã nghỉ (còn phiên) tải ⇒ 403, không nhận byte", async () => {
    const before = puts.length;
    const r = await upload(app(w.T1, w.Z), "a.pdf", "abc");
    expect([r.status, ((await r.json()) as { code: string }).code]).toEqual([
      403,
      "WORK_FORBIDDEN",
    ]);
    expect(puts.length).toBe(before);
  });

  it("ghi DB lỗi ⇒ xoá byte vừa đưa lên kho, lỗi gốc vẫn ném ra", async () => {
    breakPut = true;
    const r = await upload(app(w.T1, w.Q), "a.pdf", "abc");
    breakPut = false;
    expect(r.status).toBe(500);
    expect(deletes).toContain("null");
  });

  it("danh sách người làm: mức «Việc của mình» chỉ có chính mình; mức giao việc có mọi nhân viên đang làm", async () => {
    const own = (await (
      await app(w.T1, w.O).request("/pack/contracts/work-items/assignees")
    ).json()) as { items: { id: string }[] };
    expect(own.items.map((x) => x.id)).toEqual([w.O]);
    const all = (await (
      await app(w.T1, w.Q).request("/pack/contracts/work-items/assignees")
    ).json()) as { items: { id: string }[] };
    const ids = all.items.map((x) => x.id);
    expect(ids).toContain(w.K);
    expect(ids).not.toContain(w.Z); // đã nghỉ
    expect(ids).not.toContain(w.X); // đối tác
    expect(ids).not.toContain(w.V); // công ty khác
    expect(
      (await app(w.T1, w.X, "external").request("/pack/contracts/work-items/assignees")).status,
    ).toBe(403);
  });

  it("link tải tệp đính kèm: người KHÁC người tải (người làm) tải được; tệp không gắn / công ty khác 404; đối tác 403", async () => {
    const f = (await (await upload(app(w.T1, w.Q), "kem.pdf", "xyz")).json()) as { id: string };
    const loose = (await (await upload(app(w.T1, w.Q), "roi.pdf", "xyz")).json()) as { id: string };
    const t = await api.uc.create(who(w.T1, w.Q), {
      title: "Có tệp",
      description: "",
      assignee_id: w.K,
      due_date: "2026-12-10",
      file_ids: [f.id],
    });
    const path = (tid: string, fid: string) =>
      `/pack/contracts/work-items/${tid}/files/${fid}/link`;
    const ok = await app(w.T1, w.K).request(path(t.id, f.id));
    expect(ok.status).toBe(200);
    expect(((await ok.json()) as { url: string }).url).toStartWith("https://fb.test/");
    expect((await app(w.T1, w.K).request(path(t.id, loose.id))).status).toBe(404);
    expect((await app(w.T2, w.V).request(path(t.id, f.id))).status).toBe(404);
    expect((await app(w.T1, w.X, "external").request(path(t.id, f.id))).status).toBe(403);
  });

  it("link tệp: người đã nghỉ (còn phiên) 403; tệp hợp đồng không gắn vào việc 404; id sai dạng không 500", async () => {
    const f = (await (await upload(app(w.T1, w.Q), "k2.pdf", "xyz")).json()) as { id: string };
    const contractFile = (await (await upload(app(w.T1, w.Q), "hd.pdf", "xyz")).json()) as {
      id: string;
    };
    const t = await api.uc.create(who(w.T1, w.Q), {
      title: "Có tệp 2",
      description: "",
      assignee_id: w.K,
      due_date: "2026-12-10",
      file_ids: [f.id],
    });
    const path = (tid: string, fid: string) =>
      `/pack/contracts/work-items/${tid}/files/${fid}/link`;
    const left = await app(w.T1, w.Z).request(path(t.id, f.id));
    expect([left.status, ((await left.json()) as { code: string }).code]).toEqual([
      403,
      "WORK_FORBIDDEN",
    ]);
    expect((await app(w.T1, w.K).request(path(t.id, contractFile.id))).status).toBe(404);
    const bad = await app(w.T1, w.K).request(path("khong-phai-uuid", f.id));
    expect([400, 404]).toContain(bad.status);
  });
});
