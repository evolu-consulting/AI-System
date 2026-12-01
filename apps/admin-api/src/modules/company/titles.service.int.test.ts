// CR-196 A8 · BR-CD-1..5: API chức danh qua HTTP (requireArea thật) + setJobTitle cũ + admin_rw hết quyền ghi job_title.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { generateKeyPairSync } from "node:crypto";
import { createDb, runMigrations } from "@ai/db";
import { runHubMigrations } from "@ai/db/migrate-hub";
import { resetTestDb } from "@ai/db/test-db";
import { Hono } from "hono";
import postgres from "postgres";
import type { AppVars } from "../../lib/auth-middleware";
import { AppError, toErrorBody } from "../../lib/errors";
import { type JwtKeys, loadJwtKeys, signAccessToken } from "../../lib/jwt";
import { setJobTitle } from "../org/org.service";
import { companyRoutes } from "./company.routes";
import { createTitle } from "./titles.service";

const OWNER = process.env.TEST_DATABASE_URL;
const API = process.env.TEST_ADMIN_API_DATABASE_URL;
if (!OWNER || !API) throw new Error("TEST_DATABASE_URL/TEST_ADMIN_API_DATABASE_URL chưa đặt");

const A = "01900000-0000-7000-8000-00000000a801";
const B = "01900000-0000-7000-8000-00000000a802";
const U = (n: number) => `01900000-0000-7000-8000-00000000a8${String(10 + n)}`;
const M1 = U(1);
const M2 = U(2);
const M3 = U(3);
const VIEWER = U(4);
const P1 = U(5);
const P2 = U(6);
const GONE = U(7);
const EXT = U(8);
const FOREIGN = U(9);
const ORG = "01900000-0000-7000-8000-00000000a8f1";
const owner = postgres(OWNER, { max: 1, onnotice: () => {} });
const raw = postgres(API, { max: 1, onnotice: () => {} });
const db = createDb(API, { max: 3 });
let keys: JwtKeys;
let app: Hono<AppVars>;

beforeAll(async () => {
  await resetTestDb(OWNER);
  await runMigrations({ url: OWNER, appEnv: "test" });
  await runHubMigrations({ url: OWNER, appEnv: "test" });
  await owner`insert into admin.tenants (id, key, name) values (${A}, 'ta', 'A'), (${B}, 'tb', 'B')`;
  await owner`select admin.seed_company_roles(${A})`;
  const roles = await owner`select id, key from admin.company_roles where tenant_id = ${A}`;
  const rid = (k: string) => roles.find((r) => r.key === k)?.id as string;
  await owner`insert into admin.external_orgs (id, tenant_id, name) values (${ORG}, ${A}, 'NCC')`;
  const mk = (id: string, t: string, name: string, role: string | null, kind = "internal") =>
    owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, kind, external_org_id, company_role_id)
      values (${id}, ${t}, ${name}, 'h', ${name}, 'member', ${kind}, ${kind === "external" ? ORG : null}, ${role})`;
  for (const [id, n] of [
    [M1, "m1"],
    [M2, "m2"],
    [M3, "m3"],
  ] as const)
    await mk(id, A, n, rid("manager"));
  await mk(VIEWER, A, "viewer", rid("viewer"));
  await mk(P1, A, "p1", rid("staff"));
  await mk(P2, A, "p2", rid("staff"));
  await mk(GONE, A, "gone", rid("staff"));
  await owner`update admin.users set active = false where id = ${GONE}`;
  await mk(EXT, A, "ext", null, "external");
  await mk(FOREIGN, B, "foreign", null);
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  keys = await loadJwtKeys({
    JWT_PRIVATE_KEY: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
    JWT_PUBLIC_KEY: publicKey.export({ type: "spki", format: "pem" }).toString(),
    JWT_KID: "a8",
  });
  app = new Hono<AppVars>();
  app.onError((e, c) =>
    e instanceof AppError
      ? c.json(toErrorBody(e.code, e.message, e.details), e.status)
      : c.text("x", 500),
  );
  app.route(
    "/admin/company",
    companyRoutes({ db, keys, limiter: undefined, now: () => new Date() }),
  );
});
afterAll(async () => {
  await db.close();
  await raw.end();
  await owner.end();
});

const call = async (who: string, method: string, path: string, body?: unknown) => {
  const t = await signAccessToken(keys, { sub: who, tid: A, role: "member", sid: null });
  const r = await app.request(`/admin/company${path}`, {
    method,
    headers: { authorization: `Bearer ${t}`, "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  return { status: r.status, json: text ? JSON.parse(text) : null };
};
const mkTitle = async (who: string, name: string) =>
  (await call(who, "POST", "/titles", { name })).json.id as string;
const copy = async (u: string) =>
  (await owner`select job_title from hub.people_profiles where user_id = ${u}`)[0]?.job_title ??
  null;
const rowsOf = async (u: string) =>
  owner`select title_id, is_primary from hub.person_titles where user_id = ${u}`;
const put = (who: string, u: string, primary: string | null, extras: string[] = []) =>
  call(who, "PUT", `/members/${u}/titles`, { primary, extras });

describe("CR-196 A8 · chức danh", () => {
  test("BR-CD-1 · tên trùng không phân hoa/thường ⇒ 409 NAME_TAKEN (tạo và đổi tên)", async () => {
    const a = await call(M1, "POST", "/titles", { name: "  Kế toán " });
    expect(a.status).toBe(201);
    expect(a.json.name).toBe("Kế toán");
    const dup = await call(M1, "POST", "/titles", { name: "KẾ TOÁN" });
    expect(dup.status).toBe(409);
    expect(dup.json.error.code).toBe("NAME_TAKEN");
    const b = await mkTitle(M1, "Thu ngân");
    const r = await call(M1, "PATCH", `/titles/${b}`, { version: 1, name: "kế toán" });
    expect(r.status).toBe(409);
    expect(r.json.error.code).toBe("NAME_TAKEN");
  });

  test("BR-CD-2 · một chính, kiêm nhiệm ≤ 5, kiêm nhiệm khác chính; hoán đổi chính với kiêm nhiệm khi đủ 5", async () => {
    const ids: string[] = [];
    for (let i = 0; i < 7; i++) ids.push(await mkTitle(M1, `CD2-${i}`));
    const [p, ...ex] = ids as [string, ...string[]];
    expect((await put(M1, P1, p, ex.slice(0, 6))).status).toBe(400); // 6 kiêm nhiệm
    expect((await put(M1, P1, p, [p])).status).toBeGreaterThanOrEqual(400); // trùng chính
    expect((await put(M1, P1, null, [p])).status).toBeGreaterThanOrEqual(400); // thiếu chính
    expect((await put(M1, P1, p, ex.slice(0, 5))).status).toBe(200);
    expect((await rowsOf(P1)).length).toBe(6);
    expect(await copy(P1)).toBe("CD2-0");
    const swap = await put(M1, P1, ex[0] as string, [p, ...ex.slice(1, 5)]);
    expect(swap.status).toBe(200);
    const rows = await rowsOf(P1);
    expect(rows.filter((r) => r.is_primary).map((r) => r.title_id)).toEqual([ex[0] as string]);
    expect(rows.length).toBe(6);
    expect(await copy(P1)).toBe("CD2-1");
    expect((await put(M1, P1, null)).status).toBe(200);
    expect((await rowsOf(P1)).length).toBe(0);
    expect(await copy(P1)).toBeNull();
  });

  test("BR-CD-3 · đổi tên ⇒ job_title người giữ chính đổi theo; version lệch ⇒ 409", async () => {
    const t = await mkTitle(M1, "CD3-cũ");
    await put(M1, P2, t);
    const r = await call(M1, "PATCH", `/titles/${t}`, { version: 1, name: "CD3-mới" });
    expect(r.status).toBe(200);
    expect(r.json.version).toBe(2);
    expect(r.json.holder_count).toBe(1);
    expect(await copy(P2)).toBe("CD3-mới");
    const stale = await call(M1, "PATCH", `/titles/${t}`, { version: 1, name: "CD3-x" });
    expect(stale.json.error.code).toBe("VERSION_CONFLICT");
  });

  test("BR-CD-4 · xoá đang dùng cần chức danh thay thế; chuyển chính và kiêm nhiệm, gộp trùng", async () => {
    const from = await mkTitle(M1, "CD4-từ");
    const to = await mkTitle(M1, "CD4-đến");
    const other = await mkTitle(M1, "CD4-khác");
    await put(M1, P1, from, [other]); // chính = from
    await put(M1, P2, other, [from, to]); // from kiêm nhiệm, đã có to
    await put(M1, M3, to, [from]); // chính = to, from kiêm nhiệm
    const noRep = await call(M1, "DELETE", `/titles/${from}`);
    expect(noRep.status).toBe(409);
    expect(noRep.json.error.code).toBe("TITLE_IN_USE");
    expect(noRep.json.error.details.holder_count).toBe(3);
    expect((await call(M1, "DELETE", `/titles/${from}?replace_with=${from}`)).status).toBe(422);
    expect((await call(M1, "DELETE", `/titles/${from}?replace_with=${to}`)).status).toBe(204);
    const p1 = await rowsOf(P1);
    expect(p1.find((r) => r.is_primary)?.title_id).toBe(to);
    expect(p1.length).toBe(2);
    expect(await copy(P1)).toBe("CD4-đến");
    expect((await rowsOf(P2)).map((r) => r.title_id).sort()).toEqual([other, to].sort());
    expect((await rowsOf(M3)).length).toBe(1);
    const list = await call(M1, "GET", "/titles");
    expect(list.json.items.some((x: { id: string }) => x.id === from)).toBe(false);
    const unused = await mkTitle(M1, "CD4-trống");
    expect((await call(M1, "DELETE", `/titles/${unused}`)).status).toBe(204);
    expect((await call(M1, "DELETE", `/titles/${unused}`)).status).toBe(404);
  });

  test("chỉ có Xem thì đọc được danh sách (số người giữ gồm kiêm nhiệm), ghi ⇒ 403", async () => {
    const t = await mkTitle(M1, "LIST-1");
    await put(M1, P1, t);
    await put(M1, P2, await mkTitle(M1, "LIST-2"), [t]);
    const l = await call(VIEWER, "GET", "/titles");
    expect(l.status).toBe(200);
    expect(l.json.items.find((x: { id: string }) => x.id === t).holder_count).toBe(2);
    expect((await call(VIEWER, "POST", "/titles", { name: "Nope" })).status).toBe(403);
    expect((await call(VIEWER, "PATCH", `/titles/${t}`, { version: 1, name: "Nope" })).status).toBe(
      403,
    );
    expect((await call(VIEWER, "DELETE", `/titles/${t}`)).status).toBe(403);
    expect((await put(VIEWER, P1, t)).status).toBe(403);
    const role = (
      await owner`select id from admin.company_roles where tenant_id = ${A} and key = 'staff'`
    )[0]?.id as string;
    const withRole = await call(M1, "POST", "/titles", {
      name: "LIST-ROLE",
      suggested_role_id: role,
    });
    expect(withRole.json.suggested_role_id).toBe(role);
    const bad = await call(M1, "POST", "/titles", { name: "LIST-BAD", suggested_role_id: FOREIGN });
    expect(bad.status).toBe(404);
  });

  test("N2 · M1 tạo chức danh, M2 gán cho người, M3 (người thứ ba) đổi tên ⇒ người giữ đổi theo", async () => {
    const t = await mkTitle(M1, "N2-gốc");
    expect((await put(M2, P1, t)).status).toBe(200);
    expect((await call(M3, "PATCH", `/titles/${t}`, { version: 1, name: "N2-mới" })).status).toBe(
      200,
    );
    expect(await copy(P1)).toBe("N2-mới");
    const audit =
      await owner`select actor_id from admin.audit_log where entity = 'config' and entity_id = ${t} order by seq`;
    expect(audit.map((a) => a.actor_id)).toEqual([M1, M3]);
  });

  test("người sai công ty, người ngoài, người đã nghỉ ⇒ 404 và không tạo hàng people_profiles", async () => {
    const t = await mkTitle(M1, "N-ALIEN");
    for (const u of [FOREIGN, EXT, GONE, "01900000-0000-7000-8000-00000000a8ee"]) {
      expect((await put(M1, u, t)).status).toBe(404);
    }
    const n =
      await owner`select 1 from hub.people_profiles where user_id in ${owner([FOREIGN, EXT, GONE])}`;
    expect(n.length).toBe(0);
    const foreignTitle = (
      await owner`insert into hub.job_titles (tenant_id, name) values (${B}, 'Của B') returning id`
    )[0]?.id as string;
    expect((await put(M1, P1, foreignTitle)).status).toBe(404);
  });

  test("setJobTitle cũ đi qua person_titles: dùng lại chức danh không phân hoa/thường, giữ kiêm nhiệm, null ⇒ bỏ", async () => {
    const c = {
      ctx: { db },
      actor: { userId: M1, tenantId: A, role: "tenant_admin" as const },
      scope: { kind: "tenant" as const, tenantId: A },
    };
    const keep = await mkTitle(M1, "LEG-kiêm");
    const existing = await mkTitle(M1, "Giám Đốc");
    await put(M1, M2, await mkTitle(M1, "LEG-cũ"), [keep]);
    const back = await setJobTitle(c, undefined, M2, { job_title: "giám đốc" });
    expect(back.job_title).toBe("Giám Đốc"); // trả tên đã lưu, không phải cách viết của người gọi
    const nobody = (id: string) =>
      setJobTitle(c, undefined, id, { job_title: "Gì đó" }).catch((e) => e.code);
    expect(await nobody(EXT)).toBe("NOT_FOUND"); // người ngoài
    expect(await nobody(GONE)).toBe("NOT_FOUND"); // đã nghỉ
    expect(await nobody(FOREIGN)).toBe("NOT_FOUND"); // công ty khác
    const rows = await rowsOf(M2);
    expect(rows.find((r) => r.is_primary)?.title_id).toBe(existing);
    expect(rows.length).toBe(2);
    expect(await copy(M2)).toBe("Giám Đốc");
    await setJobTitle(c, undefined, M2, { job_title: "Chức danh mới" });
    const made =
      await owner`select 1 from hub.job_titles where tenant_id = ${A} and name = 'Chức danh mới'`;
    expect(made.length).toBe(1);
    expect(await copy(M2)).toBe("Chức danh mới");
    await setJobTitle(c, undefined, M2, { job_title: null });
    expect((await rowsOf(M2)).length).toBe(0);
    expect(await copy(M2)).toBeNull();
  });

  test("admin_rw không còn UPDATE/INSERT job_title trực tiếp", async () => {
    await owner`insert into hub.people_profiles (tenant_id, user_id, job_title) values (${A}, ${M3}, 'X')
      on conflict (tenant_id, user_id) do update set job_title = 'X'`;
    const code = (p: PromiseLike<unknown>) =>
      Promise.resolve(p).then(
        () => "ok",
        (e: { code?: string }) => e.code,
      );
    await raw`select set_config('app.scope', 'tenant', false), set_config('app.tenant_id', ${A}, false)`;
    expect(
      await code(raw`update hub.people_profiles set job_title = 'Y' where user_id = ${M3}`),
    ).toBe("42501");
    expect(
      await code(
        raw`insert into hub.people_profiles (tenant_id, user_id, job_title) values (${A}, ${P1}, 'Z')`,
      ),
    ).toBe("42501");
    expect(
      await code(raw`update hub.people_profiles set updated_at = now() where user_id = ${M3}`),
    ).toBe("ok");
  });

  test("tối đa 500 chức danh mỗi công ty ⇒ 422 (tạo và setJobTitle cũ); xoá chéo A↔B song song không deadlock", async () => {
    const before = (
      await owner`select count(*)::int n from hub.job_titles where tenant_id = ${B}`
    )[0]?.n as number;
    await owner`insert into hub.job_titles (tenant_id, name) select ${B}, 'CAP-' || g from generate_series(1, ${500 - before}) g`;
    const c = {
      ctx: { db },
      actor: { userId: FOREIGN, tenantId: B, role: "tenant_admin" as const },
      scope: { kind: "tenant" as const, tenantId: B },
    };
    expect(
      await setJobTitle(c, undefined, FOREIGN, { job_title: "Thứ 501" }).catch((e) => e.code),
    ).toBe("TITLES_INVALID");
    expect(await createTitle(c, undefined, { name: "Thứ 501" }).catch((e) => e.code)).toBe(
      "TITLES_INVALID",
    );
    const x = await mkTitle(M1, "DL-X");
    const y = await mkTitle(M1, "DL-Y");
    const rs = await Promise.all([
      call(M1, "DELETE", `/titles/${x}?replace_with=${y}`),
      call(M2, "DELETE", `/titles/${y}?replace_with=${x}`),
    ]);
    expect(rs.map((r) => r.status).filter((s) => s >= 500)).toEqual([]);
  });

  test("A11b · người Evolu ghi chức danh: thiếu lý do ⇒ 422 REASON_REQUIRED; có lý do ⇒ audit support=true + lý do; admin công ty ⇒ không nhãn", async () => {
    const PT = "01900000-0000-7000-8000-00000000a8e1";
    const PU = "01900000-0000-7000-8000-00000000a8e2";
    await owner`insert into admin.tenants (id, key, name) values (${PT}, 'platform', 'P') on conflict do nothing`;
    const [pt] = await owner`select id from admin.tenants where key = 'platform'`;
    await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role)
      values (${PU}, ${pt?.id}, 'evolu', 'h', 'E', 'platform_admin')`;
    const tok = await signAccessToken(keys, {
      sub: PU,
      tid: pt?.id,
      role: "platform_admin",
      sid: null,
    });
    const post = (name: string, reason?: string) =>
      app.request(`/admin/company/titles?tenant_id=${A}`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${tok}`,
          "content-type": "application/json",
          ...(reason ? { "x-support-reason": encodeURIComponent(reason) } : {}),
        },
        body: JSON.stringify({ name }),
      });
    const noReason = await post("SP-1");
    expect(noReason.status).toBe(422);
    expect(((await noReason.json()) as { error: { code: string } }).error.code).toBe(
      "REASON_REQUIRED",
    );
    expect((await post("SP-2", "Công ty nhờ cứu hộ")).status).toBe(201);
    await call(M1, "POST", "/titles", { name: "SP-3" });
    const rows = await owner`select entity_name, summary from admin.audit_log
      where tenant_id = ${A} and entity_name in ('SP-1', 'SP-2', 'SP-3') order by seq`;
    expect(rows.map((r) => [r.entity_name, r.summary.support, r.summary.support_reason])).toEqual([
      ["SP-2", true, "Công ty nhờ cứu hộ"],
      ["SP-3", undefined, undefined],
    ]);
  });
});
