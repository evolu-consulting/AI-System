// HUB-FR-75, WRK-FR-24 · runHubMigrations trên DB riêng `ai_system_h1_test` (plan H1 §1 P1, §7; không đụng TEST_DATABASE_URL).
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import postgres from "postgres";
import { runMigrations } from "./migrate";
import { runHubMigrations } from "./migrate-hub";
import { resetTestDb, withDatabase } from "./test-db";

const BASE = process.env.HUB_TEST_DATABASE_URL ?? process.env.TEST_DATABASE_URL;
if (!BASE)
  throw new Error("HUB_TEST_DATABASE_URL/TEST_DATABASE_URL chưa đặt — chạy `bun run keys:dev`");
const URL = process.env.HUB_TEST_DATABASE_URL ?? withDatabase(BASE, "ai_system_h1_test");
const sql = postgres(URL, { max: 1, onnotice: () => {} });
/** Số migration main = số entry journal (thêm migration không phải sửa test). */
const MAIN_N = (
  JSON.parse(
    readFileSync(new globalThis.URL("../migrations/meta/_journal.json", import.meta.url), "utf8"),
  ) as { entries: unknown[] }
).entries.length;
/** Số migration Hub = số entry journal (thêm migration không phải sửa test). */
const HUB_N = (
  JSON.parse(
    readFileSync(
      new globalThis.URL("../migrations-hub/meta/_journal.json", import.meta.url),
      "utf8",
    ),
  ) as { entries: unknown[] }
).entries.length;
/** Số migration hub-dev (dev/test) = số entry journal (R1 thêm `0001_knowledge_login_dev`). */
const HUB_DEV_N = (
  JSON.parse(
    readFileSync(
      new globalThis.URL("../migrations-hub-dev/meta/_journal.json", import.meta.url),
      "utf8",
    ),
  ) as { entries: unknown[] }
).entries.length;

beforeAll(async () => {
  const name = "ai_system_h1_test";
  if (process.env.HUB_TEST_DATABASE_URL) return;
  const m = postgres(withDatabase(BASE, "postgres"), { max: 1, onnotice: () => {} });
  try {
    const [row] = await m`select 1 as one from pg_database where datname = ${name}`;
    if (!row) await m.unsafe(`CREATE DATABASE "${name}"`);
  } finally {
    await m.end();
  }
});
afterAll(() => sql.end());
beforeEach(() => resetTestDb(URL));

const HUB_TABLES = [
  "agent_entitlements",
  "agent_grants",
  "agent_hooks", // dlc-dify hub 0064
  "agent_kh",
  "agent_team_entitlements",
  "agent_team_members",
  "agent_teams",
  "agent_types",
  "agent_workflows",
  "agents",
  "ai_token_holds", // M3c hub 0043 · giữ chỗ trần token AI (review B #13)
  "artifact_runs", // hub 0084 · hub_artifacts
  "artifacts",
  "attachments",
  "audit_log",
  "autofix_applies",
  "autofix_results",
  "cli_sessions",
  "company_flows", // CR-122 hub 0106 · flow công ty
  "config_meta",
  "conversations",
  "delegations", // CR-127 hub 0131 · uỷ quyền
  "dify_runs", // dify-workflows hub 0056
  "dlc_step_templates", // dlc-step-library hub 0071
  "dlc_workflows",
  "evidence", // CR-127 hub 0131 · bằng chứng bất biến
  "flow_events", // CR-122 hub 0105 · sự kiện flow (outbox gói → engine)
  "flows",
  "job_titles", // CR-196 · hub 0173 · chức danh công ty
  "jobs",
  "kh_connections",
  "kh_jobs",
  "kh_stage_usage",
  "kh_writes",
  "messages",
  "model_profiles",
  "notification_deliveries",
  "notifications",
  "notify_prefs",
  "ops_checks", // CR-104 hub 0065 · ops-watch
  "ops_events",
  "ops_settings",
  "orchestrator_settings",
  "partner_email_events", // CR-124 · hộp thư đối tác
  "partner_links",
  "partner_mailbox",
  "partner_sign_sessions", // CR-127 · P1 hub 0132 · phiên ký chung
  "people_profiles", // CR-147b · hub 0142 · avatar, ảnh bìa, chức vụ
  "person_titles", // CR-196 · hub 0173 · chức danh chính + kiêm nhiệm
  "platform_settings", // CR-122 p22 hub 0115 · cài đặt nền tảng (process.stages_max)
  "pmsg_eligible_v", // CR-169 · hub 0152 · VIEW «người hợp lệ» (chỉ hàm DEFINER đọc)
  "pmsg_files", // CR-169 · hub 0149 · tệp tin nhắn người–người giữa công ty kết nối
  "pmsg_messages", // CR-169 · hub 0149
  "pmsg_threads", // CR-169 · hub 0149
  "process_back_events",
  "process_def_releases", // hub 0068 · thư viện quy trình / CR-118 hub 0087 (routing, slot)
  "process_defs",
  "process_notices",
  "process_outputs",
  "process_role_assignments", // CR-182 hub 0159 · gán vai trò quy trình
  "process_routing_rules",
  "process_routings",
  "process_run_events", // CR-120 hub 0093 · sự kiện gói bắn cho node wait_event
  "process_run_files", // CR-125 hub 0130 · file gắn vào lượt chạy
  "process_runs",
  "process_slot_assignments_legacy", // CR-120 hub 0091 · bảng cũ đổi tên (giữ dữ liệu); VIEW cùng tên đã gỡ ở hub 0099 (CR-121)
  "process_slots",
  "process_tenant_defs",
  "process_thread_events",
  "process_timers",
  "provider_models",
  "provider_state",
  "providers",
  "push_subscriptions",
  "review_task_assignees",
  "review_task_votes", // CR-127 hub 0131 · phiếu "Cần: tất cả"
  "review_tasks",
  "room_flow_reads",
  "room_members",
  "room_messages",
  "rooms",
  "run_steps",
  "runs",
  "secrets",
  "signature_change_grants", // CR-181 · hub 0155 · xin/cho phép đổi chữ ký (một lần)
  "signature_settings", // CR-181 · hub 0155 · thiết lập chữ ký theo công ty
  "source_job_reads",
  "sources",
  "stage_runs",
  "task_signals", // CR-127 hub 0131 · tín hiệu gói → engine đóng việc
  "team_runs",
  "tenant_agent_defaults",
  "tenant_flow_settings", // CR-122 hub 0106 · cài đặt flow theo tenant
  "tool_confirmations",
  "usage_daily", // hub 0049 · tổng hợp usage theo ngày
  "usage_daily_dim",
  "usage_logs",
  "user_signatures", // CR-181 · hub 0155 · chữ ký nội bộ của người dùng
  "workflow_flags",
];

const hubTables = async () =>
  (
    await sql<{ t: string }[]>`
      select table_name as t from information_schema.tables where table_schema = 'hub' order by 1`
  ).map((r) => r.t);

const can = async (role: string, table: string, priv: string) =>
  (await sql<{ ok: boolean }[]>`select has_table_privilege(${role}, ${table}, ${priv}) as ok`)[0]
    ?.ok;

const code = (p: Promise<unknown>) =>
  p.then(
    () => "ok",
    (e: { code?: string }) => e.code,
  );

/** DB stub M4 (test) có sẵn 1 grant + 1 usage_logs cũ, rồi migrate Hub. Trả tenant của dòng cũ. */
async function migrateOverStub(): Promise<string> {
  expect(await runMigrations({ url: URL, appEnv: "test" })).toEqual({ main: MAIN_N, dev: 3 });
  const tid = crypto.randomUUID();
  await sql`insert into hub.agent_grants (agent_id, tenant_id, subject_type, subject_id)
    values (${crypto.randomUUID()}, ${tid}, 'user', ${crypto.randomUUID()})`;
  await sql`insert into hub.usage_logs (tenant_id, billing) values (${tid}, 'api')`;
  expect(await runHubMigrations({ url: URL, appEnv: "test" })).toEqual({
    hub: HUB_N,
    hubDev: HUB_DEV_N,
  });
  return tid;
}

const migrateAll = async (appEnv: "test" | "production") => {
  await runMigrations({ url: URL, appEnv });
  await runHubMigrations({ url: URL, appEnv });
};

describe("HUB-FR-75 · runHubMigrations (int, ai_system_h1_test)", () => {
  test("DB sạch (production): main → hub đủ bảng (H3b + audit_log + 3 bảng phòng X2a), không hub-dev; lần 2 {0,0}", async () => {
    expect(await runMigrations({ url: URL, appEnv: "production" })).toEqual({
      main: MAIN_N,
      dev: 0,
    });
    expect(await runHubMigrations({ url: URL, appEnv: "production" })).toEqual({
      hub: HUB_N,
      hubDev: 0,
    });
    expect(await hubTables()).toEqual(HUB_TABLES);
    // CR-169: hàm tin nhắn công ty kết nối (0149) + cc_links (DROP + tạo lại ở 0149) có quyền đúng trên DB dựng sạch: hub_rw gọi được, PUBLIC thì không;
    // hàm nội bộ (ctx/eligible) không ai gọi được; hàm trò chuyện chung CR-161 đã gỡ.
    const fn = await sql<{ f: string; rw: boolean; pub: boolean }[]>`
      select f, has_function_privilege('hub_rw', f, 'execute') as rw, has_function_privilege('public', f, 'execute') as pub
      from unnest(array['hub.pmsg_send(uuid, uuid, text, uuid[])', 'hub.pmsg_inbox(uuid, timestamptz, uuid, integer)',
        'hub.cc_links(text, timestamptz, uuid, integer)', 'hub.pmsg_ctx()', 'hub.pmsg_eligible_raw(uuid, uuid)',
        'hub.pmsg_file_add(uuid, uuid, text, text, text, bigint, text)', 'hub.pmsg_people(uuid[], text, text, uuid, integer)',
        'hub.pmsg_files_sweep(interval)', 'hub.pmsg_connected(uuid)']) as f`;
    expect(fn.map((x) => [x.f, x.rw, x.pub])).toEqual([
      ["hub.pmsg_send(uuid, uuid, text, uuid[])", true, false],
      ["hub.pmsg_inbox(uuid, timestamptz, uuid, integer)", true, false],
      ["hub.cc_links(text, timestamptz, uuid, integer)", true, false],
      ["hub.pmsg_ctx()", false, false],
      ["hub.pmsg_eligible_raw(uuid, uuid)", false, false],
      ["hub.pmsg_file_add(uuid, uuid, text, text, text, bigint, text)", true, false],
      ["hub.pmsg_people(uuid[], text, text, uuid, integer)", true, false],
      ["hub.pmsg_files_sweep(interval)", true, false],
      ["hub.pmsg_connected(uuid)", false, false],
    ]);
    // CR-169 0152: view «người hợp lệ» không ai đọc trực tiếp (chỉ hàm DEFINER, quyền chủ sở hữu).
    const [v] = await sql<{ rw: boolean; pub: boolean }[]>`
      select has_table_privilege('hub_rw', 'hub.pmsg_eligible_v', 'select') as rw, has_table_privilege('public', 'hub.pmsg_eligible_v', 'select') as pub`;
    expect(v).toEqual({ rw: false, pub: false });
    // CR-169: không còn hàm trò chuyện chung cc_* (thread/send/file/unread/ctx) sau 0149.
    const gone = await sql<{ n: string }[]>`
      select p.proname as n from pg_proc p join pg_namespace s on s.oid = p.pronamespace
      where s.nspname = 'hub' and p.proname in ('cc_thread_page', 'cc_send', 'cc_mark_read', 'cc_file_add', 'cc_file_get',
        'cc_unread', 'cc_files_sweep', 'cc_thread_ensure', 'cc_msg_json', 'cc_ctx')`;
    expect(gone.length).toBe(0);
    expect(await runHubMigrations({ url: URL, appEnv: "production" })).toEqual({
      hub: 0,
      hubDev: 0,
    });
    // Stub dev áp sau hub (đổi production → test trên cùng DB) không lỗi, runMigrations không đổi số.
    expect(await runMigrations({ url: URL, appEnv: "test" })).toEqual({ main: 0, dev: 3 });
    expect(await runHubMigrations({ url: URL, appEnv: "test" })).toEqual({
      hub: 0,
      hubDev: HUB_DEV_N,
    });
  });

  test("DB có stub: dòng cũ giữ (FK NOT VALID), dòng mới phải có agent; lần 2 {0,0}", async () => {
    await migrateOverStub();
    expect(await runHubMigrations({ url: URL, appEnv: "development" })).toEqual({
      hub: 0,
      hubDev: 0,
    });
    expect(await hubTables()).toEqual(HUB_TABLES);
    const fks = await sql<{ conname: string; convalidated: boolean }[]>`
      select conname, convalidated from pg_constraint
      where conname in ('agent_grants_agent_id_fkey', 'agent_workflows_agent_id_fkey') order by 1`;
    expect([...fks]).toEqual([
      { conname: "agent_grants_agent_id_fkey", convalidated: false },
      { conname: "agent_workflows_agent_id_fkey", convalidated: false },
    ]);
    expect(
      await code(sql`insert into hub.agent_workflows (agent_id, workflow_id)
        values (${crypto.randomUUID()}, ${crypto.randomUUID()})`),
    ).toBe("23503");
  });
});

describe("HUB-FR-83 · usage_logs trên DB có stub (int)", () => {
  test("HUB-FR-83 · cột mới nullable (dòng cũ giữ), token ≥ 0, billing ∈ {api, subscription, dify}; admin_rw đọc được", async () => {
    const tid = await migrateOverStub();
    const [u] = await sql`select job_id, cache_read_tokens, cache_write_tokens from hub.usage_logs`;
    expect(u).toEqual({ job_id: null, cache_read_tokens: null, cache_write_tokens: null });
    const ins = (cols: Record<string, string | number>) =>
      code(sql`insert into hub.usage_logs ${sql({ tenant_id: tid, billing: "api", ...cols })}`);
    expect(await ins({ cache_read_tokens: -1 })).toBe("23514");
    expect(await ins({ input_tokens: -1 })).toBe("23514");
    expect(await ins({ billing: "free" })).toBe("23514");
    expect(await ins({ billing: "subscription", cost_usd: 0 })).toBe("ok");
    for (const t of ["hub.agent_workflows", "hub.agent_grants", "hub.usage_logs"])
      expect(await can("admin_rw", t, "SELECT")).toBe(true);
    expect(await can("admin_rw", "hub.runs", "SELECT")).toBe(false);
  });

  test("HUB-FR-33 · mỗi job tối đa một dòng usage (unique job_id; ON CONFLICT bỏ qua), dòng không job không giới hạn", async () => {
    const tid = await migrateOverStub();
    const job = crypto.randomUUID();
    const ins = (jobId: string | null) =>
      code(sql`insert into hub.usage_logs (tenant_id, billing, job_id)
        values (${tid}, 'subscription', ${jobId})`);
    expect(await ins(job)).toBe("ok");
    expect(await ins(job)).toBe("23505");
    await sql`insert into hub.usage_logs (tenant_id, billing, job_id)
      values (${tid}, 'subscription', ${job}) on conflict (job_id) where job_id is not null do nothing`;
    expect(await ins(null)).toBe("ok");
    const [n] = await sql<{ n: number }[]>`
      select count(*)::int as n from hub.usage_logs where job_id = ${job}`;
    expect(n?.n).toBe(1);
  });
});

describe("HUB-FR-75 · role + GRANT (int)", () => {
  test("agent_runtime chỉ bảng runtime; hub_api = hub_rw + hub_ro, không BYPASSRLS", async () => {
    await migrateAll("test");
    const roles = await sql<{ rolname: string; rolcanlogin: boolean; rolbypassrls: boolean }[]>`
      select rolname, rolcanlogin, rolbypassrls from pg_roles
      where rolname in ('hub_rw', 'hub_api', 'agent_runtime') order by 1`;
    expect([...roles]).toEqual([
      { rolname: "agent_runtime", rolcanlogin: true, rolbypassrls: false },
      { rolname: "hub_api", rolcanlogin: true, rolbypassrls: false },
      { rolname: "hub_rw", rolcanlogin: false, rolbypassrls: false },
    ]);
    const [m] = await sql<{ rw: boolean; ro: boolean }[]>`
      select pg_has_role('hub_api', 'hub_rw', 'member') as rw, pg_has_role('hub_api', 'hub_ro', 'member') as ro`;
    expect(m).toEqual({ rw: true, ro: true });
    expect(await can("agent_runtime", "hub.conversations", "SELECT")).toBe(false);
    expect(await can("agent_runtime", "hub.runs", "SELECT")).toBe(false);
    expect(await can("agent_runtime", "admin.tenants", "SELECT")).toBe(false);
    expect(await can("agent_runtime", "hub.jobs", "UPDATE")).toBe(true);
    expect(await can("agent_runtime", "hub.jobs", "INSERT")).toBe(false);
    expect(await can("agent_runtime", "hub.cli_sessions", "DELETE")).toBe(true);
    expect(await can("hub_rw", "hub.runs", "DELETE")).toBe(true);
    expect(await can("hub_rw", "hub.jobs", "DELETE")).toBe(false);
    // H2a (0002): dify-agent đọc/ghi session (R14); 0005 (REVIEW 1): thêm DELETE để xoá phiên Dify hết hạn (404).
    expect(await can("hub_rw", "hub.cli_sessions", "SELECT")).toBe(true);
    expect(await can("hub_rw", "hub.cli_sessions", "DELETE")).toBe(true);
  });
});

describe("HUB-FR-86 · hub.tenant_sub_limit — slot subscription theo tenant (int)", () => {
  test("HUB-FR-86 · chỉ agent_runtime EXECUTE; trả max_concurrent_sub của tenant (null = không giới hạn)", async () => {
    await migrateAll("test");
    const [ex] = await sql<{ rt: boolean; pub: boolean }[]>`
      select has_function_privilege('agent_runtime', 'hub.tenant_sub_limit(uuid)', 'EXECUTE') as rt,
             has_function_privilege('hub_api', 'hub.tenant_sub_limit(uuid)', 'EXECUTE') as pub`;
    expect(ex).toEqual({ rt: true, pub: false });
    const ts = await sql<{ id: string }[]>`
      insert into admin.tenants (key, name, max_concurrent_sub)
      values ('h1-mig', 'H1', 3), ('h1-mig-free', 'H1 free', null) returning id`;
    const limit = (id: string) =>
      sql.begin(async (tx) => {
        await tx`set local role agent_runtime`;
        const [r] = await tx<{ n: number | null }[]>`select hub.tenant_sub_limit(${id}::uuid) as n`;
        return r?.n;
      });
    expect(await limit(ts[0]?.id ?? "")).toBe(3);
    expect(await limit(ts[1]?.id ?? "")).toBeNull();
  });
});

describe("HUB-FR-75 · runs CHECK (int)", () => {
  test("runs: CHECK runs_error_cols_ck, error_code ⇔ failed/cancelled, locale; unique run running mỗi flow", async () => {
    await runMigrations({ url: URL, appEnv: "production" });
    await runHubMigrations({ url: URL, appEnv: "production" });
    const tid = crypto.randomUUID();
    const uid = crypto.randomUUID();
    const [c] = await sql<
      { id: string }[]
    >`insert into hub.conversations (tenant_id, user_id, title, title_norm)
      values (${tid}, ${uid}, 'a', 'a') returning id`;
    const [f] = await sql<
      { id: string }[]
    >`insert into hub.flows (tenant_id, user_id, conversation_id, title)
      values (${tid}, ${uid}, ${c?.id ?? ""}, 'a') returning id`;
    const run = (extra: Record<string, unknown>) =>
      sql`insert into hub.runs ${sql({
        tenant_id: tid,
        user_id: uid,
        conversation_id: c?.id,
        flow_id: f?.id,
        status: "running",
        config_version: "1",
        user_message_id: crypto.randomUUID(),
        answer_message_id: crypto.randomUUID(),
        ...extra,
      } as Record<string, string>)}`;
    const done = { status: "failed", finished_at: new Date().toISOString() };
    expect(await code(run({ ...done, error_code: "TIMEOUT", error_message: "m" }))).toBe("23514");
    expect(
      await code(run({ ...done, error_code: "NOPE", error_message: "m", error_hint: "h" })),
    ).toBe("23514");
    expect(await code(run(done))).toBe("23514");
    expect(await code(run({ locale: "fr" }))).toBe("23514");
    expect(await code(run({ status: "finished" }))).toBe("23514");
    expect(
      await code(run({ ...done, error_code: "TIMEOUT", error_message: "m", error_hint: "" })),
    ).toBe("ok");
    expect(await code(run({}))).toBe("ok");
    expect(await code(run({}))).toBe("23505");
    const [r] = await sql<
      { locale: string }[]
    >`select locale from hub.runs where status = 'running'`;
    expect(r?.locale).toBe("vi");
  });
});

describe("CR-196 A19 · hub.notify_company_role_changed (int)", () => {
  test("A19 · admin_rw EXECUTE được nhưng không INSERT hub.notifications; chỉ ghi chuông cho người đúng tenant", async () => {
    await migrateAll("test");
    const priv = await sql<{ fn: boolean; ins: boolean; pub: boolean }[]>`
      select has_function_privilege('admin_rw', 'hub.notify_company_role_changed(uuid, uuid[], text, text, text)', 'EXECUTE') as fn,
             has_table_privilege('admin_rw', 'hub.notifications', 'INSERT') as ins,
             has_function_privilege('hub_api', 'hub.notify_company_role_changed(uuid, uuid[], text, text, text)', 'EXECUTE') as pub`;
    expect(priv[0]).toEqual({ fn: true, ins: false, pub: false });
    const ts = await sql<{ id: string }[]>`
      insert into admin.tenants (key, name) values ('a19-a', 'A'), ('a19-b', 'B') returning id`;
    const [ta, tb] = [ts[0]?.id ?? "", ts[1]?.id ?? ""];
    const us = await sql<{ id: string }[]>`
      insert into admin.users (tenant_id, username, password_hash, display_name, role)
      values (${ta}, 'a19a', 'x', 'A', 'member'), (${tb}, 'a19b', 'x', 'B', 'member') returning id`;
    const [ua, ub] = [us[0]?.id ?? "", us[1]?.id ?? ""];
    const call = (ids: string[], name = "Kế toán", sess = ta, mode = "assigned") =>
      sql.begin(async (tx) => {
        await tx`set local role admin_rw`;
        await tx`select set_config('app.scope', 'tenant', true), set_config('app.tenant_id', ${sess}, true)`;
        const [r] = await tx<{ n: number }[]>`
          select hub.notify_company_role_changed(${ta}::uuid, ${ids}::uuid[], ${name}, ${mode}, 'ref1') as n`;
        return r?.n;
      });
    expect(await call([ua, ub])).toBe(1); // người tenant khác bị bỏ qua
    const rows = await sql<{ user_id: string; title: string }[]>`
      select user_id, title from hub.notifications where kind = 'company.role_changed'`;
    expect([...rows]).toEqual([{ user_id: ua, title: "Nhóm quyền của bạn đã đổi thành Kế toán" }]);
    expect(await code(call([ua], "Kế toán", tb))).toBe("42501"); // phiên tenant B gọi cho tenant A
    expect(await call([ua], "Kế toán")).toBe(0); // cùng lần đổi: dedup xác định
    expect(await call([ua], "Pháp chế", ta, "levels")).toBe(1);
    expect(
      (await sql`select title from hub.notifications where title like 'Quyền của nhóm%'`)[0]?.title,
    ).toBe("Quyền của nhóm Pháp chế đã thay đổi");
    expect(await code(call([ua], "Kế toán", ta, "bad"))).toBe("22023");
    expect(await code(call(Array.from({ length: 1001 }, () => ua)))).toBe("22023");
    expect(await code(call([ua], ""))).toBe("22023");
    expect(
      await code(
        sql.begin(async (tx) => {
          await tx`set local role admin_rw`;
          await tx`insert into hub.notifications (tenant_id, user_id, source, kind, title, dedup_key)
        values (${ta}, ${ua}, 'company', 'x.y', 't', 'k')`;
        }),
      ),
    ).toBe("42501");
  });
});
