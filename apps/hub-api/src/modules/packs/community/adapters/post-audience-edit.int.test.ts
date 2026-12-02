// CR-197 · lát cr197-post-edit · Q2/R3/R4 · sửa «Ai thấy bài» của bài công ty mình: khoá hành vi máy chủ HIỆN CÓ (không đổi luật).
// Route + RLS thật. N2: người sửa (hA, quản trị) KHÁC người đăng (hM, nhân viên). Công ty bị bỏ ra không đọc được cả bài lẫn bình luận;
// người được nhắc cùng tenant bị bỏ ra vẫn còn hàng post_mentions nhưng KHÔNG đọc được bài (tên trong danh sách nhắc không cho quyền xem);
// chỉ đổi audience ⇒ không mở lại lượt duyệt, kể cả khi mở rộng.
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { createDb, type Db } from "@ai/db";
import { users } from "@ai/test-kit/builders";
import { cloneDb, openOwner, type Sql } from "@ai/test-kit/db";
import { urls } from "@ai/test-kit/env";
import { Hono } from "hono";
import { type Cast, seedCast } from "../../../../../../../tests/acceptance/com-c3/_support/cast";
import { mapError } from "../../../../lib/errors";
import { pgExternalOrgResolver } from "../../kit/adapters/ext-org.pg";
import type { PackAccessView, PackGuardVars } from "../../kit/adapters/pack-guard.middleware";
import type { CommunityBlobs } from "../application/pack-ports";
import { communityModule } from "../community.mount";

let own: Sql;
let db: Db;
let c: Cast;
let app: Hono<PackGuardVars>;
let uB2: string;
let uA2: string; // đồng nghiệp cùng công ty A (CR-198)
let moderationOn = false; // bật chỉ ở ca «đã duyệt»: bài mới sẽ chờ duyệt, đối tác chưa thấy
/** Kho byte giả theo tenant (như community-files.int.test.ts). */
const store = new Map<string, Uint8Array>();
let seq = 0;
const blobs: CommunityBlobs = {
  put: async (tenantId, _name, bytes) => {
    const fileId = `fb-${++seq}`;
    store.set(`${tenantId}/${fileId}`, bytes);
    return { fileId, versionId: "v1" };
  },
  get: async (tenantId, fileId) => store.get(`${tenantId}/${fileId}`) ?? null,
  drop: async (tenantId, fileId) => {
    store.delete(`${tenantId}/${fileId}`);
  },
};
const PDF = new TextEncoder().encode("%PDF-1.7\n1 0 obj << >> endobj\ntrailer\n%%EOF\n");
const uploadPdf = async (who: Who): Promise<string> => {
  const res = await app.request("/files", {
    method: "POST",
    headers: { "x-who": who, "x-filename": encodeURIComponent("bang-gia.pdf") },
    body: PDF,
  });
  expect(res.status).toBe(201);
  return ((await res.json()) as { id: string }).id;
};
const download = async (who: Who, fileId: string): Promise<number> =>
  (await app.request(`/files/${fileId}`, { headers: { "x-who": who } })).status;

const F = { read: "pae-r", write: "pae-w", admin: "pae-a", addon: "pae-ad" };
type Who = "hA" | "hM" | "hB" | "s1a" | "b1" | "uA2";

const tenantOf = (w: Who): string => (w === "hB" ? c.B : c.A);
const ORG: Partial<Record<Who, keyof Cast>> = { s1a: "S1", b1: "B1" };

const view = (): PackAccessView => ({
  catalog: async () => ({
    features: [
      { id: F.read, key: "contracts-read", status: "on" },
      { id: F.write, key: "contracts-write", status: "on" },
      { id: F.admin, key: "contracts-admin", status: "on" },
      { id: F.addon, key: "contracts-community", status: "on" },
    ],
    entitled: new Set([c.A, c.B].flatMap((t) => Object.values(F).map((f) => `${t}:${f}`))),
    grantGroups: new Map([
      [`${c.A}:${F.read}`, [c.roles.owner, c.roles.editor]],
      [`${c.A}:${F.write}`, [c.roles.owner, c.roles.editor]],
      [`${c.A}:${F.admin}`, [c.roles.owner]],
      [`${c.B}:${F.read}`, [c.rolesB.owner, c.rolesB.editor]],
      [`${c.B}:${F.write}`, [c.rolesB.owner, c.rolesB.editor]],
    ]),
  }),
  user: async (id) => {
    const g: Record<string, string> = {
      [c.hA]: c.roles.owner,
      [c.hM]: c.roles.editor,
      [c.hB]: c.rolesB.owner,
      [uB2]: c.rolesB.editor,
      [uA2]: c.roles.editor,
    };
    return {
      tenantId: id === c.hB || id === uB2 ? c.B : c.A,
      groupIds: new Set(g[id] ? [g[id] as string] : []),
    };
  },
});

const call = async (who: Who, method: string, path: string, body?: unknown) => {
  const res = await app.request(path, {
    method,
    headers: { "x-who": who, "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null };
};
const aud = (mode: string, o: { companies?: string[]; tenants?: string[] } = {}) => ({
  mode,
  cats: [],
  companies: o.companies ?? [],
  tenants: o.tenants ?? [],
});
const mk = async (title: string, audience: unknown, extra: object = {}, who: Who = "hM") => {
  const r = await call(who, "POST", "/posts", {
    type: "note",
    title,
    body: "Nội dung",
    audience,
    ...extra,
  });
  expect(r.status).toBe(201);
  return r.json.id as string;
};
/** Thấy bài trong bảng tin. */
const inFeed = async (who: Who, id: string): Promise<boolean> => {
  const r = await call(who, "GET", "/feed");
  expect(r.status).toBe(200);
  return (r.json.items as { id: string }[]).some((x) => x.id === id);
};
/** Đọc được bình luận của bài (bài không thấy ⇒ 404). */
const readsComments = async (who: Who, id: string): Promise<boolean> => {
  const r = await call(who, "GET", `/posts/${id}/comments`);
  expect([200, 404]).toContain(r.status);
  return r.status === 200;
};
const patchAud = (who: Who, id: string, audience: unknown) =>
  call(who, "PATCH", `/posts/${id}`, { audience });
const dbRow = async (id: string) =>
  (
    (await own`select moderation, mod_task_id::text as task, edited from community.posts where id = ${id}::uuid`) as unknown as {
      moderation: string;
      task: string | null;
      edited: boolean;
    }[]
  )[0];

beforeAll(async () => {
  await cloneDb("full");
  own = openOwner(2);
  c = await seedCast(own, 59);
  [uB2] = (await users(own, c.B, 1, { from: 5992 })) as [string];
  [uA2] = (await users(own, c.A, 1, { from: 5993 })) as [string];
  await own`insert into hub.partner_links (from_tenant, to_tenant, accepted_at)
    values (${c.A}, ${c.B}, now()), (${c.B}, ${c.A}, now())`;
  await own`insert into admin.feature_entitlements (feature_id, tenant_id)
    select f.id, t from admin.features f, unnest(${own.array([c.A, c.B])}::uuid[]) t where f.key = 'contracts-community'
    on conflict (feature_id, tenant_id) do update set revoked_at = null`;
  db = createDb(urls().hubApi, { max: 2 });
  const h = new Hono<PackGuardVars>();
  h.use("*", async (ctx, next) => {
    const who = ctx.req.header("x-who") as Who;
    const org = ORG[who];
    ctx.set("user", {
      userId: who === "uA2" ? uA2 : c[who],
      tenantId: tenantOf(who),
      role: who === "hA" || who === "hB" ? "tenant_admin" : "member",
      ...(org ? { userKind: "external", extOrgId: c[org] } : { userKind: "internal" }),
    } as never);
    await next();
  });
  h.route(
    "/",
    communityModule(db, view(), pgExternalOrgResolver(db), {
      flows: {
        agents: {
          call: async () => {
            throw new Error("không gọi tác tử trong test này");
          },
        },
        moderationOn: async () => moderationOn,
        background: () => undefined,
      },
      blobs,
    } as never),
  );
  h.onError((e, ctx) => {
    const m = mapError(e);
    return ctx.json(m.body, m.status);
  });
  app = h;
}, 120_000);
afterAll(async () => {
  await db?.close();
  await own?.end({ timeout: 2 });
});

/** Bài «Tất cả đối tác» có tệp + bình luận của s1a, b1, hB; kiểm TRƯỚC khi thu hẹp ai cũng đọc và tải được. */
async function seedOpenPost(title: string) {
  const fileId = await uploadPdf("hM");
  const id = await mk(title, aud("all"), { media: [{ id: "x", kind: "file", label: "", fileId }] });
  for (const who of ["s1a", "b1", "hB"] as const) {
    expect(await inFeed(who, id)).toBe(true);
    const w = await call(who, "POST", `/posts/${id}/comments`, { text: `Từ ${who}`, mentions: [] });
    expect(w.status).toBe(201);
    expect(await readsComments(who, id)).toBe(true);
    expect(await download(who, fileId)).toBe(200);
  }
  return { id, fileId };
}

describe("CR-197 · sửa «Ai thấy bài»: công ty bị bỏ ra", () => {
  it("thu hẹp «Tất cả» sang «Nhà cung cấp»: khách hàng và công ty kết nối mất bài + bình luận, nhà cung cấp và nhân viên còn", async () => {
    const { id } = await seedOpenPost("Thu hẹp sang NCC");
    const up = await patchAud("hM", id, aud("suppliers")); // CR-198: chỉ người đăng (hM) sửa
    expect(up.status).toBe(200);
    expect(await inFeed("s1a", id)).toBe(true);
    expect(await readsComments("s1a", id)).toBe(true);
    for (const who of ["b1", "hB"] as const) {
      expect(await inFeed(who, id)).toBe(false);
      expect(await readsComments(who, id)).toBe(false);
    }
    for (const who of ["hA", "hM"] as const) {
      expect(await inFeed(who, id)).toBe(true);
      expect(await readsComments(who, id)).toBe(true);
    }
  });

  it("thu hẹp: người bị bỏ ra (đối tác cộng đồng và công ty kết nối) không tải được tệp của bài (404), nhà cung cấp vẫn tải được", async () => {
    const { id, fileId } = await seedOpenPost("Thu hẹp, tệp");
    expect((await patchAud("hM", id, aud("suppliers"))).status).toBe(200);
    expect(await download("s1a", fileId)).toBe(200);
    expect(await download("b1", fileId)).toBe(404);
    expect(await download("hB", fileId)).toBe(404);
  });
});

describe("CR-197 · «Chọn công ty» bỏ đối tác", () => {
  it("«Chọn công ty» bỏ một đối tác trong cộng đồng, rồi bỏ công ty kết nối: người bị bỏ không đọc được bài và bình luận, người còn lại vẫn đọc", async () => {
    const id = await mk(
      "Chọn công ty",
      aud("companies", { companies: [c.S1, c.B1], tenants: [c.B] }),
    );
    for (const who of ["s1a", "b1", "hB"] as const) {
      expect(await inFeed(who, id)).toBe(true);
      expect(await readsComments(who, id)).toBe(true); // TRƯỚC khi thu hẹp
    }
    expect(
      (await call("b1", "POST", `/posts/${id}/comments`, { text: "B1 hỏi", mentions: [] })).status,
    ).toBe(201);
    expect(
      (await patchAud("hM", id, aud("companies", { companies: [c.S1], tenants: [c.B] }))).status,
    ).toBe(200);
    expect(await inFeed("b1", id)).toBe(false);
    expect(await readsComments("b1", id)).toBe(false);
    expect(await inFeed("s1a", id)).toBe(true);
    expect(await inFeed("hB", id)).toBe(true);
    expect(await readsComments("hB", id)).toBe(true);
    expect((await patchAud("hM", id, aud("companies", { companies: [c.S1] }))).status).toBe(200);
    expect(await inFeed("hB", id)).toBe(false);
    expect(await readsComments("hB", id)).toBe(false);
    expect(await inFeed("s1a", id)).toBe(true);
    expect(await inFeed("hM", id)).toBe(true);
  });
});

describe("CR-197 · người được nhắc khi thu hẹp", () => {
  it("đối tác cùng tenant bị bỏ ra: còn hàng post_mentions nhưng KHÔNG đọc được bài, hàng của người công ty kết nối bị xoá", async () => {
    const id = await mk("Nhắc rồi thu hẹp", aud("all"), { mentionUserIds: [c.b1, c.hB] });
    const rows = async () =>
      (
        (await own`select user_id::text as u from community.post_mentions where post_id = ${id}::uuid`) as unknown as {
          u: string;
        }[]
      ).map((r) => r.u);
    expect((await rows()).sort()).toEqual([c.b1, c.hB].sort());
    for (const who of ["b1", "hB"] as const) {
      expect(await inFeed(who, id)).toBe(true);
      expect(await readsComments(who, id)).toBe(true); // TRƯỚC khi thu hẹp
    }
    expect((await patchAud("hM", id, aud("companies", { companies: [c.S1] }))).status).toBe(200);
    expect(await rows()).toEqual([c.b1]); // hB (công ty kết nối) bị xoá; b1 (cùng tenant) còn tên
    expect(await inFeed("b1", id)).toBe(false); // tên còn trong danh sách nhắc KHÔNG cho quyền xem
    expect(await readsComments("b1", id)).toBe(false);
    expect(await inFeed("hB", id)).toBe(false);
    expect(await readsComments("hB", id)).toBe(false);
  });
});

describe("CR-197 · chỉ đổi audience không duyệt lại", () => {
  it("bài đã duyệt: thu hẹp rồi mở rộng «Ai thấy bài» ⇒ vẫn đã duyệt, không có lượt duyệt mới", async () => {
    const id = await mk("Đã duyệt", aud("internal"));
    await own`update community.posts set moderation = 'approved', mod_task_id = null where id = ${id}::uuid`;
    moderationOn = true; // duyệt bài đang bật
    try {
      expect((await patchAud("hM", id, aud("all"))).status).toBe(200); // mở rộng
      expect(await dbRow(id)).toMatchObject({ moderation: "approved", task: null });
      expect((await patchAud("hM", id, aud("suppliers"))).status).toBe(200); // thu hẹp
      expect(await dbRow(id)).toMatchObject({ moderation: "approved", task: null, edited: true });
      // chứng minh duyệt bài đang bật: sửa NỘI DUNG thì bài chờ duyệt lại
      expect((await call("hM", "PATCH", `/posts/${id}`, { body: "Đổi nội dung" })).status).toBe(
        200,
      );
      expect((await dbRow(id))?.moderation).toBe("pending");
    } finally {
      moderationOn = false;
    }
  });
});

describe("CR-198 · chỉ người đăng sửa bài công ty mình", () => {
  it("đồng nghiệp (uA2), quản trị (hA), đối tác (s1a) và công ty kết nối (hB) không sửa bài của hM: không có `edit`, PATCH title/audience/media 404, bài không đổi", async () => {
    const id = await mk("Bài của hM", aud("all"), {}, "hM");
    const fileId = await uploadPdf("hM");
    const read = async (who: Who) =>
      (await call(who, "GET", "/feed")).json.items.find((x: { id: string }) => x.id === id);
    const before = await read("hM");
    expect(before.actions).toContain("edit");
    // ngoài công ty: chỉ gửi title (audience bị chặn trước khi tới editable)
    for (const who of ["s1a", "hB"] as const) {
      expect((await call(who, "PATCH", `/posts/${id}`, { title: "Đổi" })).status).toBe(404);
    }
    for (const who of ["uA2", "hA"] as const) {
      const seen = await read(who);
      expect(seen.actions).not.toContain("edit");
      expect(seen.actions).toEqual(who === "hA" ? ["archive", "delete"] : []); // CR-200: quản trị lưu trữ/xoá được (note: không «xong»), đồng nghiệp không gì
      expect((await call(who, "PATCH", `/posts/${id}`, { title: "Đổi" })).status).toBe(404);
      expect((await patchAud(who, id, aud("internal"))).status).toBe(404);
      const m = [{ id: "x", kind: "file", label: "", fileId }];
      expect((await call(who, "PATCH", `/posts/${id}`, { media: m })).status).toBe(404);
    }
    expect(await read("hM")).toEqual(before);
    const media = [{ id: "x", kind: "file", label: "", fileId }];
    expect((await call("hM", "PATCH", `/posts/${id}`, { media })).status).toBe(200);
    expect((await call("hM", "PATCH", `/posts/${id}`, { title: "Đã đổi" })).status).toBe(200);
  });

  it("CR-200: đồng nghiệp (uA2) KHÔNG lưu trữ/bỏ lưu trữ/xong/xoá bài của hM (404, bài không đổi, không có trong actions)", async () => {
    const id = await mk("Bài của hM (đồng nghiệp)", aud("internal"), {}, "hM");
    const row = async () =>
      (await call("hM", "GET", "/feed")).json.items.find((x: { id: string }) => x.id === id);
    const before = await row();
    for (const action of ["archive", "unarchive", "done", "delete"]) {
      expect((await call("uA2", "POST", `/posts/${id}/actions`, { action })).status).toBe(404);
    }
    expect(await row()).toEqual(before);
    expect(await inFeed("hM", id)).toBe(true);
  });

  it("CR-200: quản trị (hA, không phải người đăng) lưu trữ, bỏ lưu trữ, đánh dấu xong và xoá bài của hM, người đăng vẫn làm được", async () => {
    const a = await mk("Quản trị lưu trữ", aud("internal"), {}, "hM");
    expect(
      (await call("hA", "POST", `/posts/${a}/actions`, { action: "archive" })).json.status,
    ).toBe("archived");
    expect(
      (await call("hA", "POST", `/posts/${a}/actions`, { action: "unarchive" })).json.status,
    ).toBe("active");
    expect((await call("hA", "POST", `/posts/${a}/actions`, { action: "delete" })).status).toBe(
      204,
    );
    expect(await inFeed("hM", a)).toBe(false);
    const m = await mk(
      "Cần bán",
      aud("internal"),
      { type: "sell", fields: { product: "Hàng", price: null } },
      "hM",
    );
    const d = await call("hA", "POST", `/posts/${m}/actions`, { action: "done" });
    expect({ st: d.status, status: d.json.status }).toEqual({ st: 200, status: "done" });
    const mine = await mk("Người đăng tự làm", aud("internal"), {}, "hM");
    expect((await call("hM", "POST", `/posts/${mine}/actions`, { action: "archive" })).status).toBe(
      200,
    );
    expect((await call("hM", "POST", `/posts/${mine}/actions`, { action: "delete" })).status).toBe(
      204,
    );
  });

  it("CR-200: người đăng đã bị khoá ⇒ quản trị công ty vẫn lưu trữ và xoá được bài", async () => {
    const id = await mk("Người đăng nghỉ", aud("internal"), {}, "hM");
    await own`update admin.users set active = false, deactivated_at = now() where id = ${c.hM}::uuid`;
    try {
      expect((await call("hA", "POST", `/posts/${id}/actions`, { action: "archive" })).status).toBe(
        200,
      );
      expect((await call("hA", "POST", `/posts/${id}/actions`, { action: "delete" })).status).toBe(
        204,
      );
    } finally {
      await own`update admin.users set active = true, deactivated_at = null where id = ${c.hM}::uuid`;
    }
  });

  it("CR-200: vai quản trị lấy từ DB, không từ token — token tenant_admin nhưng DB member ⇒ 404, bài không đổi", async () => {
    const id = await mk("Vừa bị hạ quyền", aud("internal"), {}, "hM");
    const row = async () =>
      (await call("hM", "GET", "/feed")).json.items.find((x: { id: string }) => x.id === id);
    const before = await row();
    await own`update admin.users set company_role_id = null, role = 'member' where id = ${c.hA}::uuid`;
    try {
      const seen = (await call("hA", "GET", "/feed")).json.items.find(
        (x: { id: string }) => x.id === id,
      );
      expect(seen.actions).toEqual([]);
      for (const action of ["archive", "done", "delete"])
        expect((await call("hA", "POST", `/posts/${id}/actions`, { action })).status).toBe(404);
    } finally {
      await own`update admin.users set company_role_id = null, role = 'tenant_admin' where id = ${c.hA}::uuid`;
    }
    expect(await row()).toEqual(before);
  });

  it("CR-200: token member nhưng DB tenant_admin (vừa được nâng quyền) ⇒ xoá được bài người khác", async () => {
    const id = await mk("Vừa được nâng quyền", aud("internal"), {}, "hM");
    await own`update admin.users set company_role_id = null, role = 'tenant_admin' where id = ${uA2}::uuid`;
    try {
      expect((await call("uA2", "POST", `/posts/${id}/actions`, { action: "delete" })).status).toBe(
        204,
      );
    } finally {
      await own`update admin.users set company_role_id = null, role = 'member' where id = ${uA2}::uuid`;
    }
  });

  it("CR-200: đối tác (s1a) và công ty kết nối (hB) không thao tác bài của hM (404)", async () => {
    const id = await mk("Bài của hM (ngoài)", aud("all"), {}, "hM");
    for (const who of ["s1a", "hB"] as const)
      for (const action of ["archive", "delete"])
        expect((await call(who, "POST", `/posts/${id}/actions`, { action })).status).toBe(404);
    expect(await inFeed("hM", id)).toBe(true);
  });
});
