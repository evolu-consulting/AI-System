// CR-196 · Q11: API cũ `/admin/users/:id/reset-password` (users.service.resetPassword) trên DB thật.
// Chỉ quản trị công ty (Phân quyền: Quản trị, đọc từ DB) cấp lại cho người nội bộ; đối tác và Evolu giữ luật cũ.
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { createDb, hashPassword, verifyPassword } from "@ai/db";
import { cloneMigratedTestDb, migrateFullTest } from "@ai/db/test-db";
import postgres from "postgres";
import { isAppError } from "../../lib/errors";
import { U as FX, seedRoles } from "../company/roles.int-fixture";
import { type Call, resetPassword } from "./users.service";

const OWNER = process.env.TEST_DATABASE_URL;
const API = process.env.TEST_ADMIN_API_DATABASE_URL;
if (!OWNER || !API) throw new Error("TEST_DATABASE_URL/TEST_ADMIN_API_DATABASE_URL chưa đặt");

const { A, M1, M2, S1, EXT, FOREIGN } = FX;
const HR = "01900000-0000-7000-8000-00000000d101"; // Nhân viên: Quản trị, không Phân quyền
const OLD = "mat-khau-cu-1";
const owner = postgres(OWNER, { max: 1, onnotice: () => {} });
const db = createDb(API, { max: 4 });
const ctx = { db };
let oldHash = "";
let nextSeq = 0;

/** `role` = vai trong JWT (có thể cũ hơn DB). */
const as = (userId: string, role: "tenant_admin" | "member" = "tenant_admin"): Call => ({
  ctx,
  actor: { userId, tenantId: A, role },
  scope: { kind: "tenant", tenantId: A },
});
const code = (p: Promise<unknown>) =>
  p.then(
    () => "ok",
    (e) => (isAppError(e) ? e.code : String(e)),
  );
const reasonOf = (p: Promise<unknown>) =>
  p.then(
    () => undefined,
    (e) => (isAppError(e) ? (e.details as { reason?: string } | undefined)?.reason : undefined),
  );

beforeAll(async () => {
  await cloneMigratedTestDb(OWNER, { key: "full", migrate: migrateFullTest });
  await seedRoles(owner, db);
  oldHash = await hashPassword(OLD);
  const hr = (
    await owner`insert into admin.company_roles (tenant_id, key, name, contracts_level, staff_level, perm_level, task_level)
      values (${A}, 'hr', '{"vi":"hr"}'::jsonb, 'write', 'admin', 'none', 'assign') returning id`
  )[0]?.id as string;
  await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, company_role_id)
    values (${HR}, ${A}, 'hr1', 'h', 'HR', 'member', ${hr})`;
});
beforeEach(async () => {
  nextSeq = Number((await owner`select coalesce(max(seq), 0) as m from admin.audit_log`)[0]?.m);
  await owner`update admin.users set password_hash = ${oldHash}, must_change_password = false, active = true where id in (${M1}, ${M2}, ${S1}, ${EXT}, ${FOREIGN}, ${HR})`;
  for (const u of [M1, M2, S1, EXT, FOREIGN, HR]) await arm(u);
});
afterAll(async () => {
  await db.close();
  await owner.end();
});

/** Cho mỗi người một phiên còn hiệu lực để kiểm phiên không bị thu hồi khi bị từ chối. */
async function arm(u: string) {
  await owner`delete from admin.refresh_tokens where user_id = ${u}`;
  await owner`insert into admin.refresh_tokens (user_id, tenant_id, family_id, token_hash, client, expires_at)
    select id, tenant_id, gen_random_uuid(), decode(md5(id::text) || md5('x'), 'hex'), 'web', now() + interval '1 day'
    from admin.users where id = ${u}`;
}
async function snap(u: string) {
  const r = (
    await owner`select u.password_hash as h, u.must_change_password as m,
      (select count(*)::int from admin.refresh_tokens r where r.user_id = u.id and r.revoked_at is null) as tokens,
      (select count(*)::int from admin.audit_log a where a.entity_id = u.id and a.seq > ${nextSeq}) as audits
      from admin.users u where u.id = ${u}`
  )[0];
  return { ...r } as { h: string; m: boolean; tokens: number; audits: number };
}

describe("CR-196 · API cũ reset-password chỉ cho quản trị công ty (Q11)", () => {
  test("quản trị công ty (M1) cấp lại cho nhân viên S1 ⇒ ok, mật khẩu tạm dùng được, một audit", async () => {
    const r = await resetPassword(as(M1), S1);
    const after = await snap(S1);
    expect(await verifyPassword(OLD, after.h)).toBe(false);
    expect(await verifyPassword(r.temp_password, after.h)).toBe(true);
    expect([after.m, after.tokens, after.audits]).toEqual([true, 0, 1]);
  });
  test("HR (Nhân viên: Quản trị, không Phân quyền) ⇒ FORBIDDEN, mật khẩu và nhật ký không đổi", async () => {
    const before = await snap(S1);
    expect(await code(resetPassword(as(HR, "member"), S1))).toBe("FORBIDDEN");
    expect(await snap(S1)).toEqual(before);
  });
  test("JWT còn ghi tenant_admin nhưng DB đã hạ quyền (HR) ⇒ FORBIDDEN, dữ liệu không đổi", async () => {
    const before = await snap(S1);
    expect(await code(resetPassword(as(HR, "tenant_admin"), S1))).toBe("FORBIDDEN");
    expect(await snap(S1)).toEqual(before);
  });
  test("quản trị công ty khác ⇒ ACCOUNT_ACTION_DENIED protected; chính mình ⇒ SELF_ACTION_FORBIDDEN; dữ liệu không đổi", async () => {
    const before = await snap(M2);
    expect(await code(resetPassword(as(M1), M2))).toBe("ACCOUNT_ACTION_DENIED");
    expect(await reasonOf(resetPassword(as(M1), M2))).toBe("protected");
    expect(await snap(M2)).toEqual(before);
    const self = await snap(M1);
    expect(await code(resetPassword(as(M1), M1))).toBe("SELF_ACTION_FORBIDDEN");
    expect(await snap(M1)).toEqual(self);
  });
  test("người công ty khác ⇒ NOT_FOUND (không lộ), dữ liệu không đổi", async () => {
    const before = await snap(FOREIGN);
    expect(await code(resetPassword(as(M1), FOREIGN))).toBe("NOT_FOUND");
    expect(await code(resetPassword(as(HR, "member"), FOREIGN))).toBe("NOT_FOUND");
    expect(await snap(FOREIGN)).toEqual(before);
  });
  test("đối tác (kind external) giữ hành vi cũ: người gọi quản trị vẫn cấp lại được", async () => {
    const r = await resetPassword(as(M1), EXT);
    expect(await verifyPassword(r.temp_password, (await snap(EXT)).h)).toBe(true);
  });
  test("đối tượng đã nghỉ/bị khoá (active=false) ⇒ VALIDATION_ERROR staff_left như API công ty, mật khẩu, phiên, nhật ký không đổi", async () => {
    await owner`update admin.users set active = false where id = ${S1}`;
    const before = await snap(S1);
    expect(await code(resetPassword(as(M1), S1))).toBe("VALIDATION_ERROR");
    expect(await reasonOf(resetPassword(as(M1), S1))).toBe("staff_left");
    expect(await snap(S1)).toEqual(before);
  });
  test("người gọi active=false nhưng DB còn Phân quyền: Quản trị, gọi thẳng service ⇒ FORBIDDEN, dữ liệu không đổi", async () => {
    await owner`update admin.users set active = false where id = ${M1}`;
    const before = await snap(S1);
    expect(await code(resetPassword(as(M1), S1))).toBe("FORBIDDEN");
    expect(await snap(S1)).toEqual(before);
  });
});
