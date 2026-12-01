// CR-196 A9 · BR-NV-1..7, BR-CD-5, §5.12/5.13: API nhân viên qua HTTP (requireArea thật) trên công ty A của roles.int-fixture.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { generateKeyPairSync } from "node:crypto";
import { createDb } from "@ai/db";
import { cloneMigratedTestDb, migrateFullTest } from "@ai/db/test-db";
import { Hono } from "hono";
import postgres from "postgres";
import type { AppVars } from "../../lib/auth-middleware";
import { AppError, toErrorBody } from "../../lib/errors";
import { loadJwtKeys, signAccessToken } from "../../lib/jwt";
import { usersRoutes } from "../users/users.routes";
import {
  createUser,
  disableUserTotp,
  lockUser,
  logoutAll,
  unlockUser,
  updateUser,
} from "../users/users.service";
import { type Client, makeClient, platformCall, seedRoles, U } from "./roles.int-fixture";

const OWNER = process.env.TEST_DATABASE_URL;
const API = process.env.TEST_ADMIN_API_DATABASE_URL;
if (!OWNER || !API) throw new Error("TEST_DATABASE_URL/TEST_ADMIN_API_DATABASE_URL chưa đặt");

const { A, M1, M2, S1, S2, V1, GONE } = U;
const HR = "01900000-0000-7000-8000-00000000a7f1";
const NOROLE = "01900000-0000-7000-8000-00000000a7f2";
const owner = postgres(OWNER, { max: 1, onnotice: () => {} });
const db = createDb(API, { max: 4 });
let rid: Record<string, string> = {};
let pt = "";
let client: Client;
let dept = "";
let titleId = "";

beforeAll(async () => {
  await cloneMigratedTestDb(OWNER, { key: "full", migrate: migrateFullTest });
  ({ rid, pt } = await seedRoles(owner, db));
  client = await makeClient(db, pt);
  await owner`update admin.users set must_change_password = false, last_login_at = now() where id in (${M1}, ${S1}, ${V1})`;
  await owner`update admin.users set email = 'm1@a.test' where id = ${M1}`;
  await owner`insert into admin.company_roles (tenant_id, key, name, staff_level, perm_level, contracts_level)
    values (${A}, 'hr', '{"vi":"Nhân sự"}'::jsonb, 'admin', 'none', 'none')`;
  const hr = (
    await owner`select id from admin.company_roles where tenant_id = ${A} and key = 'hr'`
  )[0]?.id;
  await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, company_role_id)
    values (${HR}, ${A}, 'hr1', 'h', 'HR', 'member', ${hr}), (${NOROLE}, ${A}, 'norole', 'h', 'No', 'member', null)`;
  await owner`update admin.users set company_role_id = null where id = ${NOROLE}`;
  const g = (
    await owner`insert into admin.groups (tenant_id, key, name) values (${A}, 'kt', '{"vi":"Kế toán"}') returning id`
  )[0];
  dept = g?.id;
  await owner`insert into admin.departments (tenant_id, group_id, head_user_id) values (${A}, ${dept}, ${M1})`;
  titleId = (await client.call(M1, "POST", "/titles", { name: "Kế toán trưởng" })).json.id;
});
afterAll(async () => {
  await db.close();
  await owner.end();
});

const call = (who: string, method: string, path: string, body?: unknown) =>
  client.call(who, method, path, body);
const newStaff = (o: Record<string, unknown> = {}) => ({
  display_name: "Phạm Thu Trang",
  username: "trang.pham",
  email: "trang@a.test",
  role_id: rid.staff,
  department_id: dept,
  manager_id: M1,
  titles: { primary: titleId, extras: [] },
  ...o,
});
const cgroups = async (u: string) =>
  (
    await owner`select g.key from admin.group_members gm join admin.groups g on g.id = gm.group_id
      join admin.app_roles ar on ar.tenant_id = g.tenant_id and ar.group_id = g.id and ar.pack = 'contracts'
      where gm.user_id = ${u} order by g.key`
  ).map((r) => r.key as string);
// biome-ignore lint/suspicious/noExplicitAny: thân JSON của test
const rowOf = async (who: string, u: string): Promise<any> =>
  (await call(who, "GET", "/staff?limit=200")).json.items.find(
    (x: { user_id: string }) => x.user_id === u,
  );

describe("CR-196 A9 · danh sách + quyền", () => {
  test("Nhân viên Xem thấy danh sách nhưng không có email; Quản trị thấy email; trạng thái Đang làm/Chưa đăng nhập/Đã nghỉ", async () => {
    const v = await call(S1, "GET", "/staff?limit=200");
    expect(v.status).toBe(200);
    expect(v.json.items.every((x: { email: unknown }) => x.email === null)).toBe(true);
    expect((await rowOf(M1, M1)).email).toBe("m1@a.test");
    expect((await rowOf(M1, M1)).status).toBe("active");
    expect((await rowOf(M1, M2)).status).toBe("locked");
    expect((await rowOf(M1, GONE)).status).toBe("left");
    expect(v.json.counts.left).toBeGreaterThanOrEqual(1);
    const left = await call(M1, "GET", "/staff?status=left");
    expect(left.json.items.map((x: { user_id: string }) => x.user_id)).toEqual([GONE]);
    expect(left.json.total).toBe(1);
  });
  test("người không có Nhân viên: Quản trị ⇒ 403 khi ghi; người không có nhóm quyền ⇒ 403 cả đọc", async () => {
    expect((await call(S1, "POST", "/staff", newStaff())).status).toBe(403);
    expect((await call(V1, "POST", `/staff/${S2}/reset-password`)).status).toBe(403);
    expect((await call(S1, "PATCH", `/staff/${S2}`, { manager_id: null })).status).toBe(403);
    expect((await call(NOROLE, "GET", "/staff")).status).toBe(403);
  });
  test("gợi ý tên đăng nhập: không dấu, tên + họ; trùng thì thêm số", async () => {
    const q = `/staff/suggest-username?name=${encodeURIComponent("Phạm Thu Trang")}`;
    expect((await call(M1, "GET", q)).json.username).toBe("trang.pham");
    await owner`insert into admin.users (tenant_id, username, password_hash, display_name, role)
      values (${A}, 'trang.pham', 'h', 'x', 'member'), (${A}, 'trang.pham2', 'h', 'y', 'member')`;
    expect((await call(M1, "GET", q)).json.username).toBe("trang.pham3");
    await owner`delete from admin.users where tenant_id = ${A} and username like 'trang.pham%'`;
  });
});

describe("CR-196 A9 · tạo, trùng, mở lại", () => {
  test("tạo: phòng + chức danh + quản lý + nhóm + group Hợp đồng; trùng ⇒ 409; trùng người đã nghỉ ⇒ STAFF_LEFT_EXISTS", async () => {
    const r = await call(M1, "POST", "/staff", newStaff());
    expect(r.status).toBe(201);
    expect(r.json.temp_password.length).toBeGreaterThanOrEqual(8);
    const row = await rowOf(M1, r.json.user_id);
    expect(row.department.name).toBe("Kế toán");
    expect(row.title_primary.name).toBe("Kế toán trưởng");
    expect(row.manager.user_id).toBe(M1);
    expect(row.role.id).toBe(rid.staff);
    expect(row.status).toBe("locked");
    expect((await cgroups(r.json.user_id)).length).toBe(1);
    const dupU = await call(M1, "POST", "/staff", newStaff({ email: "other@a.test" }));
    expect(dupU.json.error.code).toBe("USERNAME_TAKEN");
    const dupE = await call(M1, "POST", "/staff", newStaff({ username: "khac.ten" }));
    expect(dupE.json.error.code).toBe("EMAIL_TAKEN");
    const l = await call(
      M1,
      "POST",
      "/staff",
      newStaff({ username: "gone", email: "gone@a.test" }),
    );
    expect(l.status).toBe(409);
    expect(l.json.error.code).toBe("STAFF_LEFT_EXISTS");
    expect(l.json.error.details.user_id).toBe(GONE);
  });
  test("N2: người khác người tạo (M2) cấp lại mật khẩu tạm cho người M1 vừa tạo; người đã nghỉ ⇒ 400", async () => {
    const id = (await owner`select id from admin.users where username = 'trang.pham'`)[0]?.id;
    const before = (await owner`select password_hash h from admin.users where id = ${id}`)[0]?.h;
    const r = await call(M2, "POST", `/staff/${id}/reset-password`);
    expect(r.status).toBe(200);
    expect(r.json.temp_password.length).toBeGreaterThanOrEqual(8);
    const after = (await owner`select password_hash h from admin.users where id = ${id}`)[0]?.h;
    expect(after).not.toBe(before);
    expect((await call(M2, "POST", `/staff/${GONE}/reset-password`)).status).toBe(400);
  });
  test("mở lại: Nhân viên đang làm, nhóm «Nhân viên», mật khẩu tạm mới, group Hợp đồng trở lại; người đang làm ⇒ 400", async () => {
    await owner`delete from admin.group_members where user_id = ${GONE}`;
    const r = await call(M2, "POST", `/staff/${GONE}/reopen`);
    expect(r.status).toBe(200);
    expect(r.json.reopened).toBe(true);
    const u = (
      await owner`select active, company_role_id r, must_change_password m from admin.users where id = ${GONE}`
    )[0];
    expect(u).toMatchObject({ active: true, r: rid.staff, m: true });
    expect((await cgroups(GONE)).length).toBe(1);
    expect((await call(M2, "POST", `/staff/${GONE}/reopen`)).status).toBe(400);
  });
});

describe("CR-196 A9 · nhóm quyền theo chức danh, Evolu, PATCH, ROLE_DERIVED", () => {
  test("người không có Phân quyền: Quản trị không chọn được nhóm: lấy nhóm gợi ý của chức danh, không có thì «Nhân viên»", async () => {
    const t2 = (
      await call(M1, "POST", "/titles", { name: "Kiểm toán", suggested_role_id: rid.viewer })
    ).json.id;
    const base = { email: "hr.base@a.test", role_id: rid.manager };
    const a = await call(
      HR,
      "POST",
      "/staff",
      newStaff({
        ...base,
        email: "hr.a@a.test",
        username: "hr.a",
        titles: { primary: t2, extras: [] },
      }),
    );
    expect((await rowOf(M1, a.json.user_id)).role.id).toBe(rid.viewer);
    const b = await call(
      HR,
      "POST",
      "/staff",
      newStaff({ ...base, email: "hr.b@a.test", username: "hr.b", titles: undefined }),
    );
    expect((await rowOf(M1, b.json.user_id)).role.id).toBe(rid.staff);
  });
  test("người Evolu ghi mà không có lý do ⇒ 422 REASON_REQUIRED; có lý do ⇒ tạo được", async () => {
    const body = newStaff({ username: "evolu.a", email: "evolu.a@a.test", manager_id: undefined });
    const path = `/staff?tenant_id=${A}`;
    const no = await client.asEvolu({ method: "POST", path, body });
    expect(no.status).toBe(422);
    expect(no.json.error.code).toBe("REASON_REQUIRED");
    const ok = await client.asEvolu({ method: "POST", path, body, reason: "Hỗ trợ khách" });
    expect(ok.status).toBe(201);
  });
  test("PATCH phòng ban + quản lý; phòng lạ ⇒ 404; người đang là trưởng phòng khác không bị chuyển", async () => {
    const ok = await call(M1, "PATCH", `/staff/${S2}`, { department_id: dept, manager_id: M1 });
    expect(ok.status).toBe(200);
    const row = await rowOf(M1, S2);
    expect(row.department.group_id).toBe(dept);
    expect(row.manager.user_id).toBe(M1);
    expect((await call(M1, "PATCH", `/staff/${S2}`, { department_id: M1 })).status).toBe(404);
    expect((await call(M1, "PATCH", `/staff/${M1}`, { department_id: null })).status).toBe(400);
  });
  test("PATCH role người nội bộ ⇒ 422 ROLE_DERIVED", async () => {
    const v = (await owner`select version from admin.users where id = ${S1}`)[0]?.version;
    await expect(
      updateUser(platformCall(db, pt), S1, { version: v, role: "tenant_admin" }),
    ).rejects.toMatchObject({ code: "ROLE_DERIVED" });
  });
});

const hrCall = () => ({
  ctx: { db },
  actor: { userId: HR, tenantId: A, role: "member" as const },
  scope: { kind: "tenant" as const, tenantId: A },
});
const code = (p: Promise<unknown>) =>
  p.then(
    () => "ok",
    (e: { code?: string }) => e.code,
  );

describe("CR-196 A9 fix · Nhân viên: Quản trị không nâng quyền (Q4)", () => {
  test("B1: tạo user qua /admin/users không được chọn nhóm, đặt tenant_admin hay tạo người có perm=admin ⇒ 403; tạo member thường vẫn được", async () => {
    const base = { display_name: "X", locale: "vi" as const, role: "member" as const };
    const mk = (o: object, u: string) =>
      createUser(hrCall(), undefined, { ...base, username: u, ...o });
    expect(await code(mk({ company_role_id: rid.staff }, "b1a"))).toBe("FORBIDDEN");
    expect(await code(mk({ role: "tenant_admin", email: "b1@a.test" }, "b1b"))).toBe("FORBIDDEN");
    expect(await code(mk({}, "b1c"))).toBe("ok");
  });
  test("B2: khoá, cấp lại mật khẩu, tắt 2FA, sửa email người đang là quản trị ⇒ 403 (đọc mức từ DB)", async () => {
    expect(await code(lockUser(hrCall(), M2))).toBe("FORBIDDEN");
    expect((await call(HR, "POST", `/staff/${M2}/reset-password`)).status).toBe(403);
    const v = (await owner`select version from admin.users where id = ${M2}`)[0]?.version;
    expect(await code(updateUser(hrCall(), M2, { version: v, email: "m2@a.test" }))).toBe(
      "FORBIDDEN",
    );
  });
  test("B3: nhóm gợi ý có perm=admin không áp cho người không có Phân quyền: Quản trị; HR cũng không gợi ý được; quản trị Phân quyền thì được", async () => {
    const tm = await call(M1, "POST", "/titles", {
      name: "Giám đốc",
      suggested_role_id: rid.manager,
    });
    expect(tm.status).toBe(201);
    expect(
      (await call(HR, "POST", "/titles", { name: "GĐ2", suggested_role_id: rid.manager })).status,
    ).toBe(403);
    const r = await call(
      HR,
      "POST",
      "/staff",
      newStaff({ username: "b3", email: "b3@a.test", titles: { primary: tm.json.id, extras: [] } }),
    );
    expect((await rowOf(M1, r.json.user_id)).role.id).toBe(rid.staff);
  });
});

describe("CR-196 A9 fix · M6/M7 cấp lại mật khẩu", () => {
  test("M7 (đổi theo Q5): cấp lại mật khẩu cho cả người đã đăng nhập ⇒ 200; chi tiết ở staff.account.int.test.ts", async () => {
    const r = await call(M1, "POST", `/staff/${S1}/reset-password`);
    expect(r.status).toBe(200);
    expect(typeof r.json.temp_password).toBe("string");
  });
  test("M6: người Evolu cấp lại mật khẩu ⇒ nhật ký có support_reason", async () => {
    const r = await client.asEvolu({
      method: "POST",
      path: `/staff/${S2}/reset-password?tenant_id=${A}`,
      reason: "Khách quên",
    });
    expect(r.status).toBe(200);
    const row = (
      await owner`select summary from admin.audit_log where entity_id = ${S2} order by seq desc limit 1`
    )[0];
    expect(row?.summary.support_reason).toBe("Khách quên");
  });
});

describe("CR-196 A9 test · /admin/users chỉ cho Nhân viên: Quản trị", () => {
  test("Nhân viên Xem: GET /admin/users và /:id ⇒ 403 nhưng GET /admin/company/staff ⇒ 200 không email", async () => {
    const { privateKey, publicKey } = generateKeyPairSync("ed25519");
    const keys = await loadJwtKeys({
      JWT_PRIVATE_KEY: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
      JWT_PUBLIC_KEY: publicKey.export({ type: "spki", format: "pem" }).toString(),
      JWT_KID: "a9t",
    });
    const app = new Hono<AppVars>();
    app.onError((e, c) =>
      e instanceof AppError
        ? c.json(toErrorBody(e.code, e.message), e.status)
        : c.text(String(e), 500),
    );
    app.route("/admin/users", usersRoutes({ db, keys }));
    const tok = await signAccessToken(keys, { sub: S1, tid: A, role: "member", sid: null });
    const get = (path: string) =>
      app.request(path, { headers: { authorization: `Bearer ${tok}` } });
    expect((await get("/admin/users")).status).toBe(403);
    expect((await get(`/admin/users/${S2}`)).status).toBe(403);
    const r = await call(S1, "GET", "/staff");
    expect(r.status).toBe(200);
    expect(r.json.items.every((x: { email: unknown }) => x.email === null)).toBe(true);
  });
  test("Nhân viên: Quản trị (không Phân quyền) ⇒ 403 khi tắt 2FA, mở khoá, đăng xuất mọi nơi của người có Phân quyền: Quản trị", async () => {
    expect(await code(disableUserTotp(hrCall(), M2))).toBe("FORBIDDEN");
    expect(await code(unlockUser(hrCall(), M2))).toBe("FORBIDDEN");
    expect(await code(logoutAll(hrCall(), M2))).toBe("FORBIDDEN");
  });
});

describe("CR-196 A9 fix 2 · M1-R16 quản trị phải có email", () => {
  test("gán nhóm perm=admin cho người không có email, tạo nhân viên với nhóm đó không email, nâng perm của nhóm có người không email ⇒ EMAIL_REQUIRED", async () => {
    const assign = await call(M1, "PUT", `/members/${S2}/role`, { role_id: rid.manager });
    expect(assign.json.error.code).toBe("EMAIL_REQUIRED");
    const mk = await call(M1, "POST", "/staff", {
      ...newStaff({ username: "noemail", role_id: rid.manager }),
      email: undefined,
    });
    // CR-197 Q1: email bắt buộc ngay ở hợp đồng ⇒ 400 VALIDATION_ERROR, path ["email"] (không còn tới service)
    expect(mk.status).toBe(400);
    expect(mk.json.error.code).toBe("VALIDATION_ERROR");
    expect(
      mk.json.error.details.issues.some((i: { path: string[] }) => i.path[0] === "email"),
    ).toBe(true);
    const lv = { contracts: "read", staff: "view", perm: "none", task: "own" };
    const role = (await call(M1, "POST", "/roles", { name: { vi: "Nhóm thử email" }, levels: lv }))
      .json;
    expect((await call(M1, "PUT", `/members/${S2}/role`, { role_id: role.id })).status).toBe(200);
    const up = await call(M1, "PATCH", `/roles/${role.id}`, {
      version: role.version,
      levels: { ...lv, perm: "admin" },
    });
    expect(up.json.error.code).toBe("EMAIL_REQUIRED");
    expect(up.json.error.details.count).toBe(1);
  });
});
