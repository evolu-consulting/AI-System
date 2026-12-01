// CR-199 (Major của soát Opus) · mở lại / cấp lại mật khẩu phải gỡ cả khoá tạm Redis, không chỉ cột DB: người từng sai 5 lần phải
// đăng nhập được ngay bằng mật khẩu tạm, cả bằng tên đăng nhập LẪN email (hai khoá Redis riêng). Redis + Postgres thật (evotest).
// Đối chứng: thao tác bị từ chối ⇒ khoá còn nguyên; người khác, công ty khác, trần IP không bị ảnh hưởng. Không in mật khẩu.
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { generateKeyPairSync, randomBytes } from "node:crypto";
import { createDb, hashPassword } from "@ai/db";
import { cloneMigratedTestDb, migrateFullTest } from "@ai/db/test-db";
import postgres from "postgres";
import { createApp } from "../../../app";
import { type JwtKeys, loadJwtKeys } from "../../../lib/jwt";
import { createRedis, type Redis } from "../../../lib/redis";
import { parseMasterKey } from "../../../lib/secret-crypto";
import { seedRoles, U } from "../../company/roles.int-fixture";
import { createDummyHash } from "../auth.service";
import { redisLoginLimiter } from "./limit.redis";
import { DEFAULT_LIMIT_POLICY, type LimitPolicy } from "./limit.rules";

const OWNER = process.env.TEST_DATABASE_URL;
const API = process.env.TEST_ADMIN_API_DATABASE_URL;
const REDIS = process.env.HUB_TEST_REDIS_URL;
if (!OWNER || !API || !REDIS) {
  throw new Error("TEST_DATABASE_URL/TEST_ADMIN_API_DATABASE_URL/HUB_TEST_REDIS_URL chưa đặt");
}

const { A, B, M1, S1, S2, GONE, EXT, PU, FOREIGN, V1 } = U;
const PU2 = "01900000-0000-7000-8000-00000000d902"; // nhân viên Evolu thứ hai
const BS1 = "01900000-0000-7000-8000-00000000d903"; // công ty B, cùng tên đăng nhập `s1`
const PW = "mat-khau-cu-d9";
const WHY = "Khách bị khoá do nhập sai nhiều lần";
const KEY = { A: "ta", B: "tb", P: "platform" };

const owner = postgres(OWNER, { max: 2, onnotice: () => {} });
const db = createDb(API, { max: 10 });
const redis: Redis = createRedis(REDIS);
let keys: JwtKeys;
let dummyHash: string;
let ipSeq = 0;
const freshIp = () => `203.0.113.${++ipSeq % 250}`;
type App = ReturnType<typeof createApp>;
let app: App;

function mkApp(policy: Partial<LimitPolicy> = {}, clearFails = false): App {
  const real = redisLoginLimiter(redis, {
    prefix: `t:cr199:${Bun.randomUUIDv7()}:`,
    policy: { ...DEFAULT_LIMIT_POLICY, ...policy },
  });
  // Redis `clear` lỗi (limiter giả, Redis thật vẫn chạy): chỉ ghi đè `clear`, các hàm đăng nhập vẫn thật.
  const loginLimiter = clearFails
    ? {
        ...real,
        clear: async () => {
          throw new Error("redis clear failed");
        },
      }
    : real;
  return createApp(
    { version: "0.0.0", corsOrigins: ["http://localhost:3000"] },
    {
      db,
      keys,
      appEnv: "test",
      dummyHash,
      legacySunset: new Date("2999-01-01T00:00:00.000Z"),
      now: () => new Date(),
      loginLimiter,
      trustProxyHops: 1,
      secretKey: parseMasterKey(randomBytes(32).toString("base64")),
    },
  );
}

type Res = { status: number; json: { error?: { code?: string } } & Record<string, unknown> };
async function post(path: string, body: unknown, o: { ip?: string; token?: string; why?: string }) {
  const res = await app.request(path, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": `6.6.6.6, ${o.ip ?? freshIp()}`,
      ...(o.token ? { authorization: `Bearer ${o.token}` } : {}),
      ...(o.why ? { "x-support-reason": encodeURIComponent(o.why) } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : {} } as Res;
}
const login = (tenant: string, ident: string, password: string, ip?: string) =>
  post("/auth/login", { tenant_key: tenant, username: ident, password }, { ip });
const tokenOf = async (tenant: string, ident: string) =>
  String((await login(tenant, ident, PW)).json.access_token);

/** 5 lần sai (401) rồi lần 6 thấy 423: khoá tạm theo danh xưng đã gõ (tên hoặc email). */
async function lockOut(tenant: string, ident: string): Promise<void> {
  for (let i = 0; i < 5; i++) expect((await login(tenant, ident, "sai-mat-khau")).status).toBe(401);
  expect((await login(tenant, ident, PW)).status).toBe(423);
}
/** Xoá bộ đếm Ở DB: sau đó 423 chỉ còn có thể đến từ Redis (DB vẫn trả 423 nếu để nguyên, làm ca đối chứng xanh giả). */
const dbOpen = (...ids: string[]) =>
  owner`update admin.users set failed_logins = 0, locked_until = null where id in ${owner(ids)}`;
const blocked = async (tenant: string, ident: string) => (await login(tenant, ident, PW)).status;
const emailOf = (n: string) => `${n}@d9.test`;

beforeAll(async () => {
  await cloneMigratedTestDb(OWNER, { key: "full", migrate: migrateFullTest });
  const { pt, rid } = await seedRoles(owner, db);
  const h = await hashPassword(PW);
  await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role)
    values (${PU2}, ${pt}, 'evolu2', ${h}, 'E2', 'platform_admin')`;
  await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, company_role_id)
    values (${BS1}, ${B}, 's1', ${h}, 'B s1', 'member', ${rid.foreign as string})`;
  await owner`update admin.users set password_hash = ${h}, must_change_password = false, email = username || '@d9.test'
    where id in (${M1}, ${S1}, ${S2}, ${GONE}, ${EXT}, ${PU}, ${PU2}, ${FOREIGN}, ${V1}, ${BS1})`;
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  keys = await loadJwtKeys({
    JWT_PRIVATE_KEY: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
    JWT_PUBLIC_KEY: publicKey.export({ type: "spki", format: "pem" }).toString(),
    JWT_KID: "d9",
  });
  dummyHash = await createDummyHash();
  await redis.connect();
}, 60_000);
beforeEach(async () => {
  app = mkApp();
  await owner`update admin.users set failed_logins = 0, locked_until = null, password_hash = ${await hashPassword(PW)},
    must_change_password = false, active = true where id in (${S1}, ${S2}, ${GONE}, ${EXT}, ${PU2}, ${BS1})`;
});
afterAll(async () => {
  await redis.quit().catch(() => {});
  await db.close();
  await owner.end();
});

/** Sau thao tác: mật khẩu tạm đăng nhập được bằng cả tên lẫn email; mật khẩu cũ không còn dùng được. */
async function expectCanLogin(tenant: string, name: string, temp: string): Promise<void> {
  expect((await login(tenant, name, temp)).status).toBe(200);
  expect((await login(tenant, emailOf(name), temp)).status).toBe(200);
  expect((await login(tenant, name, PW)).status).toBe(401);
}
const tempOf = (r: Res) => String(r.json.temp_password);

/** Khoá tạm được tạo bằng cách gõ sai TÊN đăng nhập hoặc EMAIL (hai khoá Redis riêng; DB dùng chung một bộ đếm). */
for (const how of ["tên đăng nhập", "email"] as const) {
  const id = (n: string) => (how === "email" ? emailOf(n) : n);

  describe(`CR-199 · sau khi cấp lại / mở lại thì đăng nhập được ngay (gỡ khoá Redis theo tên VÀ email) [khoá bằng ${how}]`, () => {
    test("API công ty /staff/:id/reset-password: quản trị công ty cấp cho S1 đang bị khoá", async () => {
      await lockOut(KEY.A, id("s1"));
      const r = await post(`/admin/company/staff/${S1}/reset-password`, undefined, {
        token: await tokenOf(KEY.A, "m1"),
      });
      expect(r.status).toBe(200);
      await expectCanLogin(KEY.A, "s1", tempOf(r));
    });
    test("API cũ /admin/users/:id/reset-password: quản trị công ty cấp cho S2 đang bị khoá", async () => {
      await lockOut(KEY.A, id("s2"));
      const r = await post(`/admin/users/${S2}/reset-password`, undefined, {
        token: await tokenOf(KEY.A, "m1"),
      });
      expect(r.status).toBe(200);
      await expectCanLogin(KEY.A, "s2", tempOf(r));
    });
    test("API cũ: Evolu (có lý do) cấp cho S1; không cần lý do cho đối tác và nhân viên Evolu, đều đăng nhập được", async () => {
      const evolu = await tokenOf(KEY.P, "evolu");
      await lockOut(KEY.A, id("s1"));
      const r = await post(`/admin/users/${S1}/reset-password`, undefined, {
        token: evolu,
        why: WHY,
      });
      expect(r.status).toBe(200);
      await expectCanLogin(KEY.A, "s1", tempOf(r));
      await lockOut(KEY.A, id("ext"));
      const e = await post(`/admin/users/${EXT}/reset-password`, undefined, { token: evolu });
      expect(e.status).toBe(200);
      await expectCanLogin(KEY.A, "ext", tempOf(e));
      await lockOut(KEY.P, id("evolu2"));
      const p = await post(`/admin/users/${PU2}/reset-password`, undefined, { token: evolu });
      expect(p.status).toBe(200);
      await expectCanLogin(KEY.P, "evolu2", tempOf(p));
    });
    test("/staff/:id/reopen: Evolu mở lại người đã nghỉ (từng bị khoá) bằng lý do", async () => {
      await lockOut(KEY.A, id("gone"));
      await owner`update admin.users set active = false where id = ${GONE}`;
      const r = await post(`/admin/company/staff/${GONE}/reopen?tenant_id=${A}`, undefined, {
        token: await tokenOf(KEY.P, "evolu"),
        why: WHY,
      });
      expect(r.status).toBe(200);
      await expectCanLogin(KEY.A, "gone", tempOf(r));
    });
    test("/staff/:id/reopen: quản trị công ty mở lại người đã nghỉ", async () => {
      await lockOut(KEY.A, id("gone"));
      await owner`update admin.users set active = false where id = ${GONE}`;
      const r = await post(`/admin/company/staff/${GONE}/reopen`, undefined, {
        token: await tokenOf(KEY.A, "m1"),
      });
      expect(r.status).toBe(200);
      await expectCanLogin(KEY.A, "gone", tempOf(r));
    });
  });

  describe(`CR-199 · đối chứng: bị từ chối thì khoá còn nguyên; người khác, công ty khác, IP không bị ảnh hưởng [khoá bằng ${how}]`, () => {
    test("Evolu thiếu lý do, người thiếu quyền, quản trị công ty khác: đều bị từ chối và S1 vẫn bị khoá ", async () => {
      await lockOut(KEY.A, id("s1"));
      await dbOpen(S1);
      const evolu = await tokenOf(KEY.P, "evolu");
      const tries: [string, Res][] = [
        [
          "thiếu lý do (API cũ)",
          await post(`/admin/users/${S1}/reset-password`, undefined, { token: evolu }),
        ],
        [
          "thiếu lý do (API công ty)",
          await post(`/admin/company/staff/${S1}/reset-password?tenant_id=${A}`, undefined, {
            token: evolu,
          }),
        ],
        [
          "thiếu quyền (người chỉ Xem)",
          await post(`/admin/company/staff/${S1}/reset-password`, undefined, {
            token: await tokenOf(KEY.A, "v1"),
          }),
        ],
        [
          "công ty khác (API cũ)",
          await post(`/admin/users/${S1}/reset-password`, undefined, {
            token: await tokenOf(KEY.B, "foreign"),
          }),
        ],
        [
          "công ty khác (API công ty)",
          await post(`/admin/company/staff/${S1}/reset-password`, undefined, {
            token: await tokenOf(KEY.B, "foreign"),
          }),
        ],
      ];
      for (const [name, r] of tries) expect([name, r.status >= 400]).toEqual([name, true]);
      expect(await blocked(KEY.A, id("s1"))).toBe(423);
    });
    test("mở lại bị từ chối (thiếu lý do) thì khoá và trạng thái nghỉ còn nguyên", async () => {
      await lockOut(KEY.A, id("gone"));
      await dbOpen(GONE);
      await owner`update admin.users set active = false where id = ${GONE}`;
      const r = await post(`/admin/company/staff/${GONE}/reopen?tenant_id=${A}`, undefined, {
        token: await tokenOf(KEY.P, "evolu"),
      });
      expect(r.status).toBe(422);
      await owner`update admin.users set active = true where id = ${GONE}`;
      expect(await blocked(KEY.A, id("gone"))).toBe(423);
    });
    test("cấp lại cho S1 không gỡ khoá của S2 (cùng công ty) và của `s1` công ty B (cùng tên đăng nhập)", async () => {
      await lockOut(KEY.A, id("s1"));
      await lockOut(KEY.A, id("s2"));
      await lockOut(KEY.B, id("s1"));
      await dbOpen(S2, BS1);
      const r = await post(`/admin/company/staff/${S1}/reset-password`, undefined, {
        token: await tokenOf(KEY.A, "m1"),
      });
      expect(r.status).toBe(200);
      expect(await blocked(KEY.A, id("s2"))).toBe(423);
      expect(await blocked(KEY.B, id("s1"))).toBe(423);
      expect((await login(KEY.A, "s1", tempOf(r))).status).toBe(200);
    });
    test("giới hạn theo IP giữ nguyên: IP đã chạm trần vẫn 429 sau khi cấp lại", async () => {
      app = mkApp({ ipMaxAttempts: 6 });
      const ip = "198.51.100.77";
      for (let i = 0; i < 6; i++) await login(KEY.A, `khong-co-${i}`, "x", ip);
      expect((await login(KEY.A, "khong-co-9", "x", ip)).status).toBe(429);
      const r = await post(`/admin/company/staff/${S1}/reset-password`, undefined, {
        token: await tokenOf(KEY.A, "m1"),
      });
      expect(r.status).toBe(200);
      expect((await login(KEY.A, "s1", tempOf(r), ip)).status).toBe(429);
    });
  });
}

/** Dấu vết DB của một người + số audit + config_version (so bằng nhau, không in hash). */
async function dbState(u: string) {
  const r = (
    await owner`select to_jsonb(u)::text as row,
      (select count(*)::int from admin.refresh_tokens r where r.user_id = u.id and r.revoked_at is null) as tokens,
      (select coalesce(string_agg(group_id::text, ',' order by group_id), '') from admin.group_members m where m.user_id = u.id) as groups,
      (select coalesce(max(seq), 0)::int from admin.audit_log) as audits,
      (select config_version from admin.config_meta limit 1) as cv
      from admin.users u where u.id = ${u}`
  )[0];
  return { ...r };
}

describe("CR-199 · Redis `clear` lỗi ⇒ 503 và DB không đổi (cả ba đường)", () => {
  const cases: [string, string, string, boolean][] = [
    ["/staff/:id/reopen (Evolu)", `/admin/company/staff/${GONE}/reopen?tenant_id=${A}`, GONE, true],
    [
      "/staff/:id/reset-password (quản trị công ty)",
      `/admin/company/staff/${S1}/reset-password`,
      S1,
      false,
    ],
    [
      "/admin/users/:id/reset-password (API cũ, quản trị công ty)",
      `/admin/users/${S2}/reset-password`,
      S2,
      false,
    ],
  ];
  test.each(cases)("%s", async (_n, path, target, evoluCalls) => {
    app = mkApp({}, true);
    const token = evoluCalls ? await tokenOf(KEY.P, "evolu") : await tokenOf(KEY.A, "m1");
    if (target === GONE) await owner`update admin.users set active = false where id = ${GONE}`;
    const before = await dbState(target);
    const r = await post(path, undefined, { token, why: evoluCalls ? WHY : undefined });
    expect([r.status, r.json.error?.code]).toEqual([503, "AUTH_UNAVAILABLE"]);
    expect(await dbState(target)).toEqual(before);
  });
});
