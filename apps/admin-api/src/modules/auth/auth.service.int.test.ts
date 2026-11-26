// ADM-FR-01, ADM-FR-02, ADM-FR-03, ADM-FR-06, ADM-FR-07 · auth.service trên DB thật qua role admin_api (plan M1 §8).
// Chỉ phủ đổi mật khẩu bắt buộc; tự đổi kiểm ở T5 (cần middleware).
import { afterAll, beforeAll, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { generateKeyPairSync } from "node:crypto";
import * as dbm from "@ai/db";
import { createDb, hashPassword, runMigrations } from "@ai/db";
import { resetTestDb } from "@ai/db/test-db";
import postgres from "postgres";
import { isAppError } from "../../lib/errors";
import { loadJwtKeys } from "../../lib/jwt";
import {
  type AuthCtx,
  changePasswordForced,
  createDummyHash,
  login,
  logout,
  refresh,
} from "./auth.service";

const OWNER = process.env.TEST_DATABASE_URL;
const API = process.env.TEST_ADMIN_API_DATABASE_URL;
if (!OWNER || !API) throw new Error("TEST_DATABASE_URL/TEST_ADMIN_API_DATABASE_URL chưa đặt");

const TID = "01900000-0000-7000-8000-00000000c001";
const AN = "01900000-0000-7000-8000-00000000c011";
const DUNG = "01900000-0000-7000-8000-00000000c012";
const PW = "Svc-Passw0rd-1";
const WEB = { client: "web" as const, userAgent: "bun-test" };
const owner = postgres(OWNER, { max: 2, onnotice: () => {} });
const db = createDb(API, { max: 6 });
let ctx: AuthCtx;
let clock = new Date("2026-10-01T09:00:00.000Z");
let hash = "";

const code = async (p: Promise<unknown>) => {
  try {
    await p;
    return "ok";
  } catch (e) {
    return isAppError(e) ? e.code : String(e);
  }
};

beforeAll(async () => {
  await resetTestDb(OWNER);
  await runMigrations({ url: OWNER, appEnv: "test" });
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  const keys = await loadJwtKeys({
    JWT_PRIVATE_KEY: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
    JWT_PUBLIC_KEY: publicKey.export({ type: "spki", format: "pem" }).toString(),
    JWT_KID: "svc",
  });
  hash = await hashPassword(PW);
  ctx = { db, keys, now: () => clock, dummyHash: await createDummyHash() };
});
beforeEach(async () => {
  clock = new Date("2026-10-01T09:00:00.000Z");
  await owner`truncate admin.refresh_tokens, admin.users, admin.tenants cascade`;
  await owner`insert into admin.tenants (id, key, name) values (${TID}, 'acme', 'Acme')`;
  await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, must_change_password)
    values (${AN}, ${TID}, 'an', ${hash}, 'An', 'member', false),
           (${DUNG}, ${TID}, 'dung', ${hash}, 'Dung', 'member', true)`;
});
afterAll(async () => {
  await db.close();
  await owner.end();
});

const signIn = () => login(ctx, { tenant_key: "acme", username: "an", password: PW }, WEB);

describe("CR-196 A3 · đăng nhập bằng email", () => {
  const TB = "01900000-0000-7000-8000-00000000c002";
  const bad = (username: string) =>
    code(login(ctx, { tenant_key: "acme", username, password: PW }, WEB));
  test("email viết hoa thường lẫn lộn → vào được; username vẫn như cũ", async () => {
    await owner`update admin.users set email = 'An.Nguyen@Acme.vn' where id = ${AN}`;
    const r = await login(
      ctx,
      { tenant_key: "acme", username: "an.nguyen@acme.vn", password: PW },
      WEB,
    );
    expect(r.kind).toBe("session");
    const r2 = await login(
      ctx,
      { tenant_key: "acme", username: "AN.NGUYEN@ACME.VN", password: PW },
      WEB,
    );
    expect(r2.kind).toBe("session");
    expect((await signIn()).kind).toBe("session");
  });
  test("email của người công ty khác → INVALID_CREDENTIALS; email lạ cũng cùng mã", async () => {
    await owner`insert into admin.tenants (id, key, name) values (${TB}, 'beta', 'Beta')`;
    await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, must_change_password, email)
      values ('01900000-0000-7000-8000-00000000c021', ${TB}, 'bo', ${hash}, 'Bo', 'member', false, 'bo@beta.vn')`;
    expect(await bad("bo@beta.vn")).toBe("INVALID_CREDENTIALS");
    expect(await bad("khong.co@acme.vn")).toBe("INVALID_CREDENTIALS");
  });
  test("user bị khoá tạm đăng nhập bằng email → TEMP_LOCKED", async () => {
    await owner`update admin.users set email = 'an@acme.vn', locked_until = ${new Date("2026-10-01T09:10:00.000Z")} where id = ${AN}`;
    expect(await bad("an@acme.vn")).toBe("TEMP_LOCKED");
  });
  test("user không có email: username không đổi, '@' không khớp ai", async () => {
    expect((await signIn()).kind).toBe("session");
    expect(await bad("an@acme.vn")).toBe("INVALID_CREDENTIALS");
  });
});

describe("ADM-FR-01 · login", () => {
  test("ADM-FR-01 · tenant/user không có → verify giả rồi INVALID_CREDENTIALS", async () => {
    const spy = spyOn(dbm, "verifyPassword");
    try {
      const r = await code(login(ctx, { tenant_key: "nope", username: "an", password: PW }, WEB));
      expect(r).toBe("INVALID_CREDENTIALS");
      expect(await code(login(ctx, { tenant_key: "acme", username: "x", password: PW }, WEB))).toBe(
        "INVALID_CREDENTIALS",
      );
      expect(spy).toHaveBeenCalledTimes(2);
    } finally {
      spy.mockRestore();
    }
  });

  test("ADM-FR-07 · 5 lần sai song song không vượt quá: khoá đúng một lần, đếm về 0", async () => {
    const bad = { tenant_key: "acme", username: "an", password: "Wrong-Passw0rd-1" };
    const r = await Promise.all(Array.from({ length: 5 }, () => code(login(ctx, bad, WEB))));
    expect(r).toEqual(Array(5).fill("INVALID_CREDENTIALS"));
    const [u] = await owner`select failed_logins, locked_until from admin.users where id = ${AN}`;
    expect(u?.failed_logins).toBe(0);
    expect(new Date(u?.locked_until).toISOString()).toBe("2026-10-01T09:15:00.000Z");
    expect(await code(signIn())).toBe("TEMP_LOCKED");
  });

  test("ADM-FR-06 · must_change_password → change; đổi xong token cũ dùng lại → INVALID_CHANGE_TOKEN", async () => {
    const r = await login(ctx, { tenant_key: "acme", username: "dung", password: PW }, WEB);
    expect(r.kind).toBe("change");
    if (r.kind !== "change") return;
    const input = { change_token: r.body.change_token, new_password: "New-Passw0rd-9" };
    expect(await code(changePasswordForced(ctx, { ...input, new_password: PW }, WEB))).toBe(
      "PASSWORD_UNCHANGED",
    );
    const both = await Promise.all([1, 2].map(() => code(changePasswordForced(ctx, input, WEB))));
    expect(both.sort()).toEqual(["INVALID_CHANGE_TOKEN", "ok"]);
    const [u] =
      await owner`select must_change_password, version from admin.users where id = ${DUNG}`;
    expect(u).toEqual({ must_change_password: false, version: 2 });
  });
});

describe("ADM-FR-02 · refresh / ADM-FR-03 · logout", () => {
  // Đồng hồ giả: lùi revoked_at của token đã xoay (không sleep).
  const ageRotated = (secs: number) =>
    owner`update admin.refresh_tokens set revoked_at = revoked_at - make_interval(secs => ${secs})
      where revoked_reason = 'rotated'`;

  const active = async () =>
    (await owner`select count(*)::int as n from admin.refresh_tokens where revoked_at is null`)[0]
      ?.n;
  const session = async () => {
    const s = await signIn();
    if (s.kind !== "session") throw new Error("expected session");
    return s;
  };

  test("ADM-FR-02 · xoay: dùng lại token cũ ≤ 30 s → 200 và chỉ còn MỘT lá sống, lá chưa dùng bị thay, sau đó lá mới vẫn xoay được", async () => {
    const s = await session();
    const next = await refresh(ctx, s.refreshToken, WEB);
    const again = await refresh(ctx, s.refreshToken, WEB); // tải lại trang: phản hồi xoay bị huỷ
    expect(again.refreshToken).not.toBe(next.refreshToken);
    expect(await active()).toBe(1);
    const rows =
      await owner`select id, revoked_reason, replaced_by from admin.refresh_tokens order by created_at`;
    expect(rows.map((x) => x.revoked_reason)).toEqual(["rotated", "reuse", null]); // lá bị thay mang lý do reuse: trình lại ⇒ thu hồi chuỗi, không cấp lại lần hai
    expect(rows[0]?.replaced_by).toBe(rows[2]?.id);
    expect(rows[1]?.replaced_by).toBe(rows[2]?.id); // token cũ và lá bị thay đều trỏ tới lá mới
    expect(await code(refresh(ctx, again.refreshToken, WEB))).toBe("ok");
  });

  test("ADM-FR-02 · xoay: lùi 31 s → reuse, thu hồi cả chuỗi kể cả lá mới", async () => {
    const s = await session();
    const next = await refresh(ctx, s.refreshToken, WEB);
    await ageRotated(31);
    expect(await code(refresh(ctx, s.refreshToken, WEB))).toBe("INVALID_REFRESH_TOKEN");
    expect(await code(refresh(ctx, next.refreshToken, WEB))).toBe("INVALID_REFRESH_TOKEN");
    expect(await active()).toBe(0);
    const rows = await owner`select revoked_reason from admin.refresh_tokens order by created_at`;
    expect(rows.map((x) => x.revoked_reason)).toEqual(["rotated", "reuse"]);
  });

  test("ADM-FR-02 · kẻ trộm phát lại token cũ ≤ 30 s → lá của chủ bị thu hồi, chỉ một lá sống, chủ trình lá bị thay → reuse cả chuỗi", async () => {
    const s = await session();
    const victim = await refresh(ctx, s.refreshToken, WEB);
    const thief = await refresh(ctx, s.refreshToken, WEB);
    expect(await active()).toBe(1);
    expect(await code(refresh(ctx, victim.refreshToken, WEB))).toBe("INVALID_REFRESH_TOKEN");
    expect(await code(refresh(ctx, thief.refreshToken, WEB))).toBe("INVALID_REFRESH_TOKEN");
    expect(await active()).toBe(0);
  });

  test("ADM-FR-02 · lá bị thay (reason reuse) trình lại trong ân hạn → reuse, không cấp lại lần hai, thu hồi cả chuỗi (chống ping-pong)", async () => {
    const s = await session();
    const swapped = await refresh(ctx, s.refreshToken, WEB);
    const live = await refresh(ctx, s.refreshToken, WEB); // thay lá `swapped` bằng `live`
    expect(await code(refresh(ctx, swapped.refreshToken, WEB))).toBe("INVALID_REFRESH_TOKEN");
    expect(await active()).toBe(0);
    expect(await code(refresh(ctx, live.refreshToken, WEB))).toBe("INVALID_REFRESH_TOKEN");
  });
  test("ADM-FR-02 · chủ đã dùng lá kế nhiệm rồi kẻ trộm phát lại token cũ ≤ 30 s → reuse, thu hồi cả chuỗi", async () => {
    const s = await session();
    const v1 = await refresh(ctx, s.refreshToken, WEB);
    const v2 = await refresh(ctx, v1.refreshToken, WEB); // chủ đã đi tiếp
    expect(await code(refresh(ctx, s.refreshToken, WEB))).toBe("INVALID_REFRESH_TOKEN");
    expect(await active()).toBe(0);
    expect(await code(refresh(ctx, v2.refreshToken, WEB))).toBe("INVALID_REFRESH_TOKEN");
  });

  test("ADM-FR-02 · 4 refresh song song → cả 4 thành công và cuối cùng đúng MỘT lá sống trong chuỗi", async () => {
    const s = await session();
    const r = await Promise.all(
      [1, 2, 3, 4].map(async () => (await refresh(ctx, s.refreshToken, WEB)).refreshToken),
    );
    expect(new Set(r).size).toBe(4);
    expect(await active()).toBe(1);
    const fam = await owner`select count(distinct family_id)::int as n from admin.refresh_tokens`;
    expect(fam[0]?.n).toBe(1);
  });
  test("ADM-FR-02 · cô lập tenant: reuse ở tenant A không đụng chuỗi tenant B, token B trong ân hạn chỉ cấp phiên B, B bị khoá → 401", async () => {
    const TB = "01900000-0000-7000-8000-00000000c002";
    const UB = "01900000-0000-7000-8000-00000000c021";
    await owner`insert into admin.tenants (id, key, name) values (${TB}, 'beta', 'Beta')`;
    await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, must_change_password)
      values (${UB}, ${TB}, 'an', ${hash}, 'An B', 'member', false)`;
    const a = await signIn();
    const b = await login(ctx, { tenant_key: "beta", username: "an", password: PW }, WEB);
    if (a.kind !== "session" || b.kind !== "session") throw new Error("expected session");
    await refresh(ctx, a.refreshToken, WEB);
    await refresh(ctx, b.refreshToken, WEB);
    await owner`update admin.refresh_tokens set revoked_at = revoked_at - interval '31 seconds'
      where tenant_id = ${TID} and revoked_reason = 'rotated'`;
    expect(await code(refresh(ctx, a.refreshToken, WEB))).toBe("INVALID_REFRESH_TOKEN");
    const bRows = await owner`select revoked_reason from admin.refresh_tokens
      where tenant_id = ${TB} order by created_at`;
    expect(bRows.map((x) => x.revoked_reason)).toEqual(["rotated", null]);
    // B vẫn trong ân hạn → cấp lại phiên của chính B (không lẫn user/tenant A).
    const again = await refresh(ctx, b.refreshToken, WEB);
    expect(again.grant.status === "authenticated" && again.grant.user.id).toBe(UB);
    await owner`update admin.tenants set active = false where id = ${TB}`;
    expect(await code(refresh(ctx, b.refreshToken, WEB))).toBe("INVALID_REFRESH_TOKEN");
  });

  test("ADM-FR-03 · logout idempotent; refresh sau logout → INVALID_REFRESH_TOKEN", async () => {
    const s = await signIn();
    if (s.kind !== "session") throw new Error("expected session");
    await logout(ctx, s.refreshToken);
    await logout(ctx, s.refreshToken);
    await logout(ctx, "khong-co");
    await logout(ctx, undefined);
    expect(await code(refresh(ctx, s.refreshToken, WEB))).toBe("INVALID_REFRESH_TOKEN");
  });
});

describe("ADM-FR-07 · review vòng 1 #3 · race khoá tạm", () => {
  test("ADM-FR-07 · ảnh chụp chưa khoá, nhưng 5 lần sai chen vào trước khi verify → lần đúng nhận TEMP_LOCKED, không cấp phiên", async () => {
    const bad = { tenant_key: "acme", username: "an", password: "Wrong-Passw0rd-1" };
    const racing: AuthCtx = {
      ...ctx,
      beforeVerify: async () => {
        for (let i = 0; i < 5; i++) await code(login(ctx, bad, WEB));
      },
    };
    const r = await code(login(racing, { tenant_key: "acme", username: "an", password: PW }, WEB));
    expect(r).toBe("TEMP_LOCKED");
    const [t] = await owner`select count(*)::int as n from admin.refresh_tokens`;
    expect(t?.n).toBe(0);
    const [u] = await owner`select last_login_at, locked_until from admin.users where id = ${AN}`;
    expect(u?.last_login_at).toBeNull();
    expect(u?.locked_until).not.toBeNull();
  });

  test("ADM-FR-06 · cùng race ở nhánh must_change_password → không phát change_token", async () => {
    const bad = { tenant_key: "acme", username: "dung", password: "Wrong-Passw0rd-1" };
    const racing: AuthCtx = {
      ...ctx,
      beforeVerify: async () => {
        for (let i = 0; i < 5; i++) await code(login(ctx, bad, WEB));
      },
    };
    const input = { tenant_key: "acme", username: "dung", password: PW };
    expect(await code(login(racing, input, WEB))).toBe("TEMP_LOCKED");
  });

  test("ADM-FR-06 · đổi mật khẩu bắt buộc ghi last_login_at (review vòng 1 #2)", async () => {
    const r = await login(ctx, { tenant_key: "acme", username: "dung", password: PW }, WEB);
    if (r.kind !== "change") throw new Error("expected change");
    await changePasswordForced(
      ctx,
      { change_token: r.body.change_token, new_password: "New-Passw0rd-9" },
      WEB,
    );
    const [u] = await owner`select last_login_at from admin.users where id = ${DUNG}`;
    expect(new Date(u?.last_login_at).toISOString()).toBe(clock.toISOString());
  });
});
