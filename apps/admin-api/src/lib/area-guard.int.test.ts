// CR-196 A6 · BR-NQ-7, BR-QT-4, BR-NQ-4, BR-NG-7: requireArea đọc mức từ DB mỗi request; lockAreaAdmins/assertAreaAdmins; /auth/me company.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { generateKeyPairSync } from "node:crypto";
import { createDb, runMigrations, withScope } from "@ai/db";
import { resetTestDb } from "@ai/db/test-db";
import { sql } from "drizzle-orm";
import { Hono, type MiddlewareHandler } from "hono";
import postgres from "postgres";
import { getMe } from "../modules/auth/auth.service";
import type { AuthCtx } from "../modules/auth/auth.session";
import { companyRoutes } from "../modules/company/company.routes";
import { assertAreaAdmins, lockAreaAdmins } from "../modules/company/public";
import { type AreaVars, requireArea } from "./area-guard";
import { type Actor, type AppVars, requireAuth } from "./auth-middleware";
import { AppError, toErrorBody } from "./errors";
import { type JwtKeys, loadJwtKeys, signAccessToken } from "./jwt";

const OWNER = process.env.TEST_DATABASE_URL;
const API = process.env.TEST_ADMIN_API_DATABASE_URL;
if (!OWNER || !API) throw new Error("TEST_DATABASE_URL/TEST_ADMIN_API_DATABASE_URL chưa đặt");

const PLATFORM = "01900000-0000-7000-8000-00000000e001";
const ACME = "01900000-0000-7000-8000-00000000e002";
const ROOT = "01900000-0000-7000-8000-00000000e011";
const MGR = "01900000-0000-7000-8000-00000000e012";
const STF = "01900000-0000-7000-8000-00000000e013";
const NOGRP = "01900000-0000-7000-8000-00000000e014";
const EXT = "01900000-0000-7000-8000-00000000e015";
const GONE = "01900000-0000-7000-8000-00000000e016";
const ORG = "01900000-0000-7000-8000-00000000e021";
const owner = postgres(OWNER, { max: 1, onnotice: () => {} });
const db = createDb(API, { max: 3 });
let keys: JwtKeys;
let app: Hono<AppVars & AreaVars>;
const roleId: Record<string, string> = {};

const setRole = (user: string, key: string) =>
  owner`update admin.users set company_role_id = ${roleId[key] as string} where id = ${user}`;

const stub =
  (actor: Actor): MiddlewareHandler<AppVars> =>
  async (c, next) => {
    c.set("actor", actor);
    await next();
  };

beforeAll(async () => {
  await resetTestDb(OWNER);
  await runMigrations({ url: OWNER, appEnv: "test" });
  await owner`insert into admin.tenants (id, key, name) values (${PLATFORM}, 'platform', 'P'), (${ACME}, 'acme', 'A')`;
  await owner`select admin.seed_company_roles(${ACME})`;
  for (const r of await owner`select id, key from admin.company_roles where tenant_id = ${ACME}`)
    roleId[r.key as string] = r.id as string;
  // nhóm chỉ có Phân quyền: Quản trị (Nhân viên: Xem) và nhóm chỉ có Nhân viên: Quản trị
  for (const [key, staff, perm] of [
    ["permonly", "view", "admin"],
    ["staffonly", "admin", "none"],
  ] as const) {
    const [r] =
      await owner`insert into admin.company_roles (tenant_id, key, name, contracts_level, staff_level, perm_level, task_level)
      values (${ACME}, ${key}, ${owner.json({ vi: key })}, 'read', ${staff}, ${perm}, 'own') returning id`;
    roleId[key] = r?.id as string;
  }
  await owner`insert into admin.external_orgs (id, tenant_id, name) values (${ORG}, ${ACME}, 'NCC')`;
  await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role)
    values (${ROOT}, ${PLATFORM}, 'root', 'h', 'R', 'platform_admin'),
           (${MGR}, ${ACME}, 'mgr', 'h', 'M', 'member'), (${STF}, ${ACME}, 'stf', 'h', 'S', 'member'),
           (${NOGRP}, ${ACME}, 'nogrp', 'h', 'N', 'member'), (${GONE}, ${ACME}, 'gone', 'h', 'G', 'member')`;
  await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, kind, external_org_id)
    values (${EXT}, ${ACME}, 'ext', 'h', 'E', 'member', 'external', ${ORG})`;
  await owner`update admin.users set company_role_id = null where id = ${NOGRP}`; // 0044 gán «Nhân viên» khi INSERT; test cần người chưa có nhóm
  await setRole(MGR, "manager");
  await setRole(STF, "staff");
  await setRole(GONE, "manager");
  await owner`update admin.users set active = false where id = ${GONE}`;
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  keys = await loadJwtKeys({
    JWT_PRIVATE_KEY: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
    JWT_PUBLIC_KEY: publicKey.export({ type: "spki", format: "pem" }).toString(),
    JWT_KID: "ag",
  });
  app = new Hono<AppVars & AreaVars>();
  app.onError((e, c) =>
    e instanceof AppError ? c.json(toErrorBody(e.code, e.message), e.status) : c.text("x", 500),
  );
  app.use("/real/*", requireAuth({ db, keys }));
  app.route(
    "/admin/company",
    companyRoutes({ db, keys, limiter: undefined, now: () => new Date() }),
  );
  app.get("/real/staff-admin", requireArea({ db }, "staff", "admin"), (c) =>
    c.json({ support: c.get("support") ?? false }),
  );
  app.get("/real/staff-view", requireArea({ db }, "staff", "view"), (c) => c.text("ok"));
  app.get("/real/perm-admin", requireArea({ db }, "perm", "admin"), (c) => c.text("ok"));
  app.get("/real/task-all", requireArea({ db }, "task", "all"), (c) => c.text("ok"));
  const gone: Actor = {
    userId: GONE,
    tenantId: ACME,
    tenantKey: "acme",
    role: "member",
    sid: null,
  };
  const ext: Actor = { ...gone, userId: EXT, userKind: "external", extOrgId: ORG };
  app.get("/stub/gone", stub(gone), requireArea({ db }, "staff", "view"), (c) => c.text("ok"));
  app.get("/stub/ext", stub(ext), requireArea({ db }, "staff", "view"), (c) => c.text("ok"));
});
afterAll(async () => {
  await db.close();
  await owner.end();
});

const tok = (sub: string, tid: string, role: "platform_admin" | "member") =>
  signAccessToken(keys, { sub, tid, role, sid: null });
const get = async (path: string, t?: string) =>
  app.request(path, { headers: t ? { authorization: `Bearer ${t}` } : {} });
const guard = (): Promise<unknown> =>
  withScope(db, { kind: "tenant", tenantId: ACME }, async (tx) => {
    await lockAreaAdmins(tx, ACME);
    await assertAreaAdmins(tx, ACME);
  }).then(
    () => "ok",
    (e: AppError) => e.code,
  );

/** Hạ một người xuống nhóm `staff` theo đúng quy trình: khoá tenant → ghi → đếm (một transaction). */
const demote = (user: string): Promise<unknown> =>
  withScope(db, { kind: "tenant", tenantId: ACME }, async (tx) => {
    await lockAreaAdmins(tx, ACME);
    await tx.execute(
      sql`update admin.users set company_role_id = ${roleId.staff as string} where id = ${user}`,
    );
    await assertAreaAdmins(tx, ACME);
  }).then(
    () => "ok",
    (e: AppError) => e.code,
  );

describe("CR-196 A6 · requireArea", () => {
  test("N2 · người được người khác gán nhóm (không phải người tạo dữ liệu) vào đúng khu vực", async () => {
    const t = await tok(STF, ACME, "member"); // STF do MGR gán nhóm Nhân viên; không tạo gì
    expect((await get("/real/staff-view", t)).status).toBe(200);
    expect((await get("/real/staff-admin", t)).status).toBe(403);
    expect((await get("/real/perm-admin", t)).status).toBe(403);
    const m = await tok(MGR, ACME, "member");
    expect((await get("/real/staff-admin", m)).status).toBe(200);
    expect((await get("/real/task-all", m)).status).toBe(200);
  });

  test("người chưa có nhóm quyền bị 403", async () => {
    expect((await get("/real/staff-view", await tok(NOGRP, ACME, "member"))).status).toBe(403);
  });

  test("platform_admin qua và gắn cờ support", async () => {
    const r = await get("/real/staff-admin", await tok(ROOT, PLATFORM, "platform_admin"));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ support: true });
    const m = await get("/real/staff-admin", await tok(MGR, ACME, "member"));
    expect(await m.json()).toEqual({ support: false });
  });

  test("người ngoài ⇒ 403; người đã nghỉ/bị khoá (token còn hạn) ⇒ 401 như middleware đăng nhập", async () => {
    expect((await get("/stub/ext")).status).toBe(403);
    expect((await get("/stub/gone")).status).toBe(401);
  });

  test("đổi mức có hiệu lực ở request kế, không cần token mới", async () => {
    const t = await tok(STF, ACME, "member");
    expect((await get("/real/staff-admin", t)).status).toBe(403);
    await setRole(STF, "staffonly");
    expect((await get("/real/staff-admin", t)).status).toBe(200);
    await setRole(STF, "viewer");
    expect((await get("/real/staff-admin", t)).status).toBe(403);
    await setRole(STF, "staff");
  });
});

describe("CR-196 A6 · lockAreaAdmins + assertAreaAdmins", () => {
  test("còn người quản trị đủ 2 khu vực ⇒ qua", async () => {
    expect(await guard()).toBe("ok");
  });

  test("mất người Phân quyền: Quản trị cuối ⇒ LAST_PERM_ADMIN", async () => {
    await setRole(MGR, "staff");
    expect(await guard()).toBe("LAST_PERM_ADMIN");
  });

  test("còn Phân quyền nhưng hết Nhân viên: Quản trị ⇒ LAST_STAFF_ADMIN", async () => {
    await setRole(MGR, "permonly");
    expect(await guard()).toBe("LAST_STAFF_ADMIN");
  });

  test("hai người khác nhau giữ hai khu vực ⇒ qua; người đã nghỉ không tính", async () => {
    await setRole(STF, "staffonly");
    expect(await guard()).toBe("ok");
    await owner`update admin.users set active = false where id = ${STF}`;
    expect(await guard()).toBe("LAST_STAFF_ADMIN");
    await owner`update admin.users set active = true where id = ${STF}`;
    await setRole(MGR, "manager");
  });
});

describe("CR-196 A6 · khoá đồng thời và khung route", () => {
  test("hai lần hạ song song hai người Phân quyền: Quản trị cuối ⇒ đúng một 409 LAST_PERM_ADMIN, không deadlock", async () => {
    await setRole(MGR, "manager");
    await setRole(STF, "manager");
    const r = await Promise.all([demote(MGR), demote(STF)]);
    expect(r.filter((x) => x === "ok")).toHaveLength(1);
    expect(r.filter((x) => x === "LAST_PERM_ADMIN")).toHaveLength(1);
    await setRole(MGR, "manager");
    await setRole(STF, "staff");
  });

  test("GET /admin/company/roles không token ⇒ 401", async () => {
    expect((await get("/admin/company/roles")).status).toBe(401);
  });
});

describe("CR-196 A6 · /auth/me company", () => {
  const ctx = { db } as unknown as AuthCtx;
  const actor = (userId: string, role: Actor["role"], tenantId = ACME): Actor => ({
    userId,
    tenantId,
    tenantKey: "x",
    role,
    sid: null,
  });

  test("người có nhóm quyền nhận khối company đúng mức", async () => {
    const me = await getMe(ctx, actor(MGR, "member"));
    expect(me.company).toEqual({
      role_id: roleId.manager as string,
      role_name: "Manager", // users.locale mặc định en
      levels: { contracts: "admin", staff: "admin", perm: "admin", task: "all" },
    });
  });

  test("platform_admin, người ngoài và người chưa có nhóm ⇒ không có company", async () => {
    expect((await getMe(ctx, actor(ROOT, "platform_admin", PLATFORM))).company).toBeUndefined();
    expect((await getMe(ctx, actor(EXT, "member"))).company).toBeUndefined();
    expect((await getMe(ctx, actor(NOGRP, "member"))).company).toBeUndefined();
  });
});
