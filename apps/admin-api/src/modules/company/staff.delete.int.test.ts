// CR-201 · «Xoá (tạo nhầm)» + hàm DEFINER `hub.staff_refs` (hub 0177): chỉ xoá khi chưa đăng nhập, không dữ liệu (kể cả đã đóng), không phải
// quản trị/chính mình/quản lý; một tx; nhật ký; tên đăng nhập dùng lại được; tenant khác không đếm lẫn.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { createDb, withScope } from "@ai/db";
import { cloneMigratedTestDb, migrateFullTest } from "@ai/db/test-db";
import { sql } from "drizzle-orm";
import postgres from "postgres";
import { type Client, makeClient, seedRoles, U } from "./roles.int-fixture";

const OWNER = process.env.TEST_DATABASE_URL;
const API = process.env.TEST_ADMIN_API_DATABASE_URL;
if (!OWNER || !API) throw new Error("TEST_DATABASE_URL/TEST_ADMIN_API_DATABASE_URL chưa đặt");

const { A, B, M1, S1, V1, FOREIGN } = U;
const id = (n: number) => `01900000-0000-7000-8000-00000000d${String(n).padStart(3, "0")}`;
const HR = id(1); // người được giao quyền Nhân viên: Quản trị — KHÔNG phải người tạo nhân viên
const owner = postgres(OWNER, { max: 1, onnotice: () => {} });
const db = createDb(API, { max: 4 });
let rid: Record<string, string> = {};
let client: Client;
let seq = 10;

beforeAll(async () => {
  await cloneMigratedTestDb(OWNER, { key: "full", migrate: migrateFullTest });
  let pt: string;
  ({ rid, pt } = await seedRoles(owner, db));
  client = await makeClient(db, pt);
  await owner`update admin.users set must_change_password = false, last_login_at = now() where id in (${M1}, ${S1}, ${V1})`;
  await owner`insert into admin.company_roles (tenant_id, key, name, staff_level, perm_level, contracts_level)
    values (${A}, 'hr', '{"vi":"Nhân sự"}'::jsonb, 'admin', 'none', 'none')`;
  const hr = (
    await owner`select id from admin.company_roles where tenant_id = ${A} and key = 'hr'`
  )[0]?.id;
  await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, company_role_id, last_login_at)
    values (${HR}, ${A}, 'hr1', 'h', 'HR', 'member', ${hr}, now())`;
});
afterAll(async () => {
  await db.close();
  await owner.end();
});

const call = (who: string, method: string, path: string, body?: unknown) =>
  client.call(who, method, path, body);
/** Người mới do MỘT quản trị tạo (chưa đăng nhập). */
async function fresh(name = `nv${++seq}`): Promise<string> {
  const uid = id(seq);
  await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, company_role_id)
    values (${uid}, ${A}, ${name}, 'h', ${name}, 'member', ${rid.staff as string})`;
  return uid;
}
const exists = async (uid: string) =>
  (await owner`select 1 from admin.users where id = ${uid}`).length === 1;
// biome-ignore lint/suspicious/noExplicitAny: thân JSON của test
const rowOf = async (who: string, uid: string): Promise<any> =>
  (await call(who, "GET", "/staff?limit=200")).json.items.find(
    (x: { user_id: string }) => x.user_id === uid,
  );
const refs = (t: string, users: string[], scope: "platform" | "tenant" = "platform", st = t) =>
  withScope(
    db,
    scope === "platform" ? { kind: "platform" } : { kind: "tenant", tenantId: st },
    async (tx) =>
      (await tx.execute(
        sql`select user_id, kind, n from hub.staff_refs(${t}::uuid, array[${sql.join(
          users.map((u) => sql`${u}::uuid`),
          sql`, `,
        )}])`,
      )) as unknown as { user_id: string; kind: string; n: number }[],
  );

describe("CR-201 · xoá nhân viên tạo nhầm", () => {
  test("chưa đăng nhập, không dữ liệu ⇒ cờ can_delete = true, xoá được, nhật ký ghi, tên đăng nhập dùng lại được", async () => {
    const u = await fresh("tao.nham");
    await owner`insert into hub.person_titles (tenant_id, user_id, title_id, is_primary)
      select ${A}, ${u}, j.id, true from hub.job_titles j where j.tenant_id = ${A} limit 1`;
    const mark = Number(
      (await owner`select coalesce(max(seq), 0) as m from admin.audit_log`)[0]?.m,
    );
    expect((await rowOf(M1, u)).can_delete).toBe(true);
    const r = await call(M1, "DELETE", `/staff/${u}`);
    expect(r.status).toBe(200);
    expect(await exists(u)).toBe(false);
    expect((await owner`select 1 from hub.person_titles where user_id = ${u}`).length).toBe(0);
    const a =
      await owner`select action, entity_name from admin.audit_log where entity_id = ${u} and seq > ${mark}`;
    expect(a.map((x) => x.action)).toEqual(["delete"]);
    const again = await call(M1, "POST", "/staff", {
      display_name: "Tạo Nhầm",
      username: "tao.nham",
      email: "tn@a.test",
      role_id: rid.staff,
    });
    expect(again.status).toBe(201);
  });

  test("đã đăng nhập ⇒ cờ false, DELETE 409 logged_in, người vẫn còn", async () => {
    const u = await fresh();
    await owner`update admin.users set last_login_at = now() where id = ${u}`;
    expect((await rowOf(M1, u)).can_delete).toBe(false);
    const r = await call(M1, "DELETE", `/staff/${u}`);
    expect(r.status).toBe(409);
    expect(r.json.error.code).toBe("STAFF_DELETE_BLOCKED");
    expect(r.json.error.details.reason).toBe("logged_in");
    expect(await exists(u)).toBe(true);
  });

  test("còn dữ liệu ở hub (uỷ quyền đã thu hồi vẫn tính) ⇒ cờ false, 409 has_data, không xoá gì", async () => {
    const u = await fresh();
    await owner`insert into hub.delegations (tenant_id, from_user_id, to_user_id, from_at, to_at, kinds, created_by, revoked_at)
      values (${A}, ${M1}, ${u}, now() - interval '3 day', now() - interval '2 day', array['approve'], ${M1}, now() - interval '2 day')`;
    expect((await rowOf(M1, u)).can_delete).toBe(false);
    const r = await call(M1, "DELETE", `/staff/${u}`);
    expect(r.status).toBe(409);
    expect(r.json.error.details.reason).toBe("has_data");
    expect(await exists(u)).toBe(true);
  });

  test("còn việc / tin nhắn ở gói Hợp đồng (đã xong cũng tính) ⇒ 409 has_data", async () => {
    const u = await fresh();
    await owner`insert into contracts.tasks (tenant_id, title, assigner_id, assignee_id, due_date, status, done_at)
      values (${A}, 'x', ${M1}, ${u}, current_date, 'done', now())`;
    expect((await call(M1, "DELETE", `/staff/${u}`)).json.error.details.reason).toBe("has_data");
    const v = await fresh();
    const [c] =
      await owner`insert into contracts.msg_conversations (tenant_id, kind, title, created_by)
      values (${A}, 'group', 'nhom', ${M1}) returning id`;
    await owner`insert into contracts.msg_members (tenant_id, conversation_id, user_id) values (${A}, ${c?.id}, ${v})`;
    expect((await call(M1, "DELETE", `/staff/${v}`)).json.error.details.reason).toBe("has_data");
  });

  test("từng loại tham chiếu còn lại đều chặn xoá: HĐ nhận (người phụ trách), luồng duyệt (người duyệt, người ký), agent, chữ ký xin đổi", async () => {
    const hasData = async (u: string) => {
      const r = await call(M1, "DELETE", `/staff/${u}`);
      expect([r.status, r.json.error.details.reason]).toEqual([409, "has_data"]);
      expect(await exists(u)).toBe(true);
    };
    // «người phụ trách HĐ nhận»: sau CR-146b nằm ở `trigger.params.owner_user_id` của quy trình (bảng `contracts.partner_settings` đã gỡ, 0111).
    const ps = await fresh();
    const trig = JSON.stringify({ event: "contract.received", params: { owner_user_id: ps } });
    await owner`insert into hub.process_defs (tenant_id, key, name, stages, trigger)
      values (${A}, 'nhan-hd-cr201', 'Nhận HĐ', '[{}]'::jsonb, ${trig}::text::jsonb)`;
    await hasData(ps);
    await owner`delete from hub.process_defs where tenant_id = ${A} and key = 'nhan-hd-cr201'`;
    for (const step of [
      { approver_user_id: "" },
      { company_signer: { mode: "user", user_id: "" } },
    ]) {
      const u = await fresh();
      const steps = JSON.stringify([JSON.parse(JSON.stringify(step).replace('""', `"${u}"`))]);
      await owner`insert into contracts.approval_flows (tenant_id, steps) values (${A}, ${steps}::text::jsonb)`;
      await hasData(u);
      await owner`delete from contracts.approval_flows where tenant_id = ${A}`;
    }
    const ag = await fresh();
    const agent = (await owner`select id from hub.agents limit 1`)[0]?.id ?? id(900);
    await owner.begin(async (tx) => {
      await tx`set local session_replication_role = replica`; // không phụ thuộc có sẵn agent nào
      await tx`insert into hub.agent_grants (agent_id, tenant_id, subject_type, subject_id) values (${agent}, ${A}, 'user', ${ag})`;
    });
    await hasData(ag);
    const sg = await fresh();
    await owner`insert into hub.signature_change_grants (tenant_id, user_id) values (${A}, ${sg})`;
    await hasData(sg);
  });

  test("đang quản lý người khác ⇒ 409 has_org (xoá sẽ làm người khác mất quản lý)", async () => {
    const boss = await fresh();
    const sub = await fresh();
    await owner`insert into admin.user_managers (tenant_id, user_id, manager_id) values (${A}, ${sub}, ${boss})`;
    const r = await call(M1, "DELETE", `/staff/${boss}`);
    expect(r.json.error.details.reason).toBe("has_org");
    expect((await call(M1, "DELETE", `/staff/${sub}`)).status).toBe(200);
    expect((await call(M1, "DELETE", `/staff/${boss}`)).status).toBe(200);
  });

  test("quyền: chỉ có Xem ⇒ 403, không xoá chính mình, người công ty khác ⇒ 404 (RLS)", async () => {
    const u = await fresh();
    expect((await call(V1, "DELETE", `/staff/${u}`)).status).toBe(403);
    expect((await call(S1, "DELETE", `/staff/${u}`)).status).toBe(403);
    expect((await rowOf(S1, u)).can_delete).toBe(false);
    const self = await call(M1, "DELETE", `/staff/${M1}`);
    expect(self.json.error.code).toBe("SELF_ACTION_FORBIDDEN");
    expect((await call(M1, "DELETE", `/staff/${FOREIGN}`)).status).toBe(404);
    expect(await exists(FOREIGN)).toBe(true);
    expect(await exists(u)).toBe(true);
  });

  test("N2: người được giao quyền Nhân viên: Quản trị (không phải người tạo) xoá được người do M1 tạo", async () => {
    const made = await call(M1, "POST", "/staff", {
      display_name: "Do M1 Tao",
      username: "do.m1.tao",
      email: "m1tao@a.test",
      role_id: rid.staff,
    });
    expect(made.status).toBe(201);
    const uid = made.json.user_id as string;
    expect((await rowOf(HR, uid)).can_delete).toBe(true);
    expect((await call(HR, "DELETE", `/staff/${uid}`)).status).toBe(200);
    expect(await exists(uid)).toBe(false);
  });

  test("người Evolu (platform_admin + ?tenant_id): thiếu lý do ⇒ từ chối, có lý do ⇒ xoá được", async () => {
    const u = await fresh();
    const path = `/staff/${u}?tenant_id=${A}`;
    const no = await client.asEvolu({ method: "DELETE", path });
    expect(no.status).toBe(422);
    expect(await exists(u)).toBe(true);
    const ok = await client.asEvolu({
      method: "DELETE",
      path,
      reason: "Khách tạo nhầm, yêu cầu xoá",
    });
    expect(ok.status).toBe(200);
    expect(await exists(u)).toBe(false);
  });

  test("người đang/từng là quản trị ⇒ 409 admin (kể cả chưa đăng nhập)", async () => {
    const u = await fresh();
    await owner`update admin.users set was_company_admin = true where id = ${u}`;
    expect((await call(M1, "DELETE", `/staff/${u}`)).json.error.details.reason).toBe("admin");
  });
});

describe("CR-201 · hub.staff_refs: chỉ số đếm, đúng công ty", () => {
  test("công ty khác không đếm lẫn, gọi sai công ty ⇒ từ chối, chỉ admin_rw gọi được", async () => {
    const u = await fresh();
    // dữ liệu của CÙNG id người nhưng ở công ty B (không được tính cho A)
    await owner`insert into hub.delegations (tenant_id, from_user_id, to_user_id, from_at, to_at, kinds, created_by)
      values (${B}, ${u}, ${FOREIGN}, now(), now() + interval '1 day', array['approve'], ${FOREIGN})`;
    expect(await refs(A, [u], "tenant", A)).toEqual([]);
    expect((await refs(B, [u])).map((r) => [r.kind, r.n])).toEqual([["delegation", 1]]);
    await owner`insert into hub.delegations (tenant_id, from_user_id, to_user_id, from_at, to_at, kinds, created_by)
      values (${A}, ${u}, ${M1}, now(), now() + interval '1 day', array['approve'], ${M1}),
             (${A}, ${M1}, ${u}, now() + interval '2 day', now() + interval '3 day', array['approve'], ${M1})`;
    expect((await refs(A, [u], "tenant", A)).map((r) => [r.kind, r.n])).toEqual([
      ["delegation", 2],
    ]);
    await expect(refs(B, [u], "tenant", A)).rejects.toThrow();
    const g =
      await owner`select has_function_privilege('admin_rw', 'hub.staff_refs(uuid, uuid[])', 'EXECUTE') as a,
      has_function_privilege('public', 'hub.staff_refs(uuid, uuid[])', 'EXECUTE') as p`;
    expect(g[0]).toEqual({ a: true, p: false });
  });
});
