// ADM-FR-53 · NOTIFY `config_changed` sau commit, đúng một lần (plan M3 §5.2, TECH-DEBT #13). Listener = kết nối riêng
// đóng vai Hub. Âm tính chứng minh bằng sentinel (ghi chắc chắn bump rồi chờ nó), không ngủ cố định.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  type ConfigChangedPayload,
  ConfigChangedPayloadSchema,
  type ConfigEvent,
} from "@ai/contracts/config";
import {
  type ConfigSink,
  createDb,
  type Db,
  runMigrations,
  withConfigWrite,
  withScope,
} from "@ai/db";
import { resetTestDb } from "@ai/db/test-db";
import { sql } from "drizzle-orm";
import postgres from "postgres";
import { auditOf, recordAudit } from "../audit/audit.write";
import { configWrite } from "./config-write";

const OWNER = process.env.TEST_DATABASE_URL;
const API = process.env.TEST_ADMIN_API_DATABASE_URL;
if (!OWNER || !API) throw new Error("TEST_DATABASE_URL/TEST_ADMIN_API_DATABASE_URL chưa đặt");

const owner = postgres(OWNER, { max: 1, onnotice: () => {} });
const listener = postgres(OWNER, { max: 1, onnotice: () => {} });
const db = createDb(API, { max: 3 });
const ROOT = "01900000-0000-7000-8000-0000000c0002";
const call = (d: Db = db, hooks?: Parameters<typeof configWrite>[0]["ctx"]["hooks"]) => ({
  ctx: { db: d, hooks },
  scope: { kind: "platform" } as const,
  actor: { userId: ROOT },
});
const msgs: { at: number; p: ConfigChangedPayload }[] = [];
const ev = { entity: "secret", tenantId: null } as const;
/** Ghi có sự kiện luôn kèm audit (bất biến event⇔audit, plan M4 §4.1). */
const touch = (ch: ConfigSink, e: ConfigEvent = ev) => {
  ch.changed(e);
  ch.audit(
    auditOf("update", "secret", {
      entityId: null,
      entityName: "T",
      tenantId: null,
      before: null,
      after: null,
    }),
  );
};
const cfg = async () =>
  (await owner<{ v: number }[]>`select config_version as v from admin.config_meta`)[0]?.v ?? -1;

async function waitFor(pred: () => boolean, ms = 1000): Promise<void> {
  const end = performance.now() + ms;
  while (!pred()) {
    if (performance.now() > end) throw new Error("NOTIFY: quá hạn chờ");
    await Bun.sleep(5);
  }
}

/** Ghi sentinel (bump chắc chắn), chờ nó tới; trả payload đến trước sentinel kể từ `from`. */
async function settle(from: number): Promise<ConfigChangedPayload[]> {
  await configWrite(call(), "group.save", async (_tx, ch) =>
    touch(ch, { entity: "command", tenantId: null }),
  );
  const v = await cfg();
  await waitFor(() => msgs.some((m) => m.p.v === v));
  return msgs
    .slice(
      from,
      msgs.findIndex((m) => m.p.v === v),
    )
    .map((m) => m.p);
}

beforeAll(async () => {
  await resetTestDb(OWNER);
  await runMigrations({ url: OWNER, appEnv: "test" });
  await seedActor();
  await listener.listen("config_changed", (raw) => {
    msgs.push({ at: performance.now(), p: ConfigChangedPayloadSchema.parse(JSON.parse(raw)) });
  });
});
afterAll(async () => {
  await listener.end({ timeout: 1 });
  await owner.end();
  await db.close();
});

describe("ADM-FR-53 · configWrite + NOTIFY sau commit (M3-R16)", () => {
  test("ghi có đổi → đúng 1 NOTIFY ≤ 1 s, v = config_version, payload không lộ dữ liệu", async () => {
    const from = msgs.length;
    const t0 = performance.now();
    await configWrite(call(), "secret.save", async (_tx, ch) => touch(ch));
    const v = await cfg();
    await waitFor(() => msgs.length > from);
    expect((msgs[from]?.at ?? Number.POSITIVE_INFINITY) - t0).toBeLessThan(1000);
    expect(msgs[from]?.p).toEqual({ v, entity: "secret" });
    expect(await settle(from + 1)).toEqual([]);
  });

  test("no-op, lỗi luật (rollback), retry 40P01 → không NOTIFY thừa", async () => {
    const from = msgs.length;
    await configWrite(call(), "secret.save", async () => 0);
    // try/catch thay `expect(p).rejects`: Bun 1.3.14 treo khi `rejects` chờ promise của transaction postgres.js.
    const failed = await configWrite(call(), "secret.save", async (_tx, ch) => {
      ch.changed(ev);
      throw new Error("luật");
    }).then(
      () => "",
      (e: Error) => e.message,
    );
    expect(failed).toBe("luật");
    let n = 0;
    const hooks = {
      afterLock: async () => {
        n += 1;
        if (n === 1) throw Object.assign(new Error("test deadlock"), { code: "40P01" });
      },
    };
    await configWrite(call(db, hooks), "group.save", async (_tx, ch) =>
      touch(ch, { entity: "group", tenantId: null }),
    );
    expect(n).toBe(2);
    expect((await settle(from)).map((p) => p.entity)).toEqual(["group"]);
  });

  test("Db.notify ném → configWrite vẫn trả kết quả (đã commit), không ném", async () => {
    const broken: Db = { ...db, notify: () => Promise.reject(new Error("notify hỏng")) };
    const before = await cfg();
    const r = await configWrite(call(broken), "secret.save", async (_t, ch) => {
      touch(ch);
      return "done";
    });
    expect(r).toBe("done");
    expect(await cfg()).toBe(before + 1);
  });
});

const PLATFORM = "01900000-0000-7000-8000-0000000c0001";
const actorCall = (hooks?: Parameters<typeof configWrite>[0]["ctx"]["hooks"]) => ({
  ...call(db, hooks),
  actor: { userId: ROOT },
});
type AuditRow = {
  action: string;
  entity: string;
  entity_name: string;
  actor_id: string | null;
  actor_username: string | null;
  config_version: number | null;
  before: unknown;
  after: unknown;
  snapshot: boolean;
};
const auditsAfter = async (seq: number): Promise<AuditRow[]> => [
  ...(await owner<AuditRow[]>`select action, entity, entity_name, actor_id, actor_username,
    config_version, before, after, snapshot from admin.audit_log where seq > ${seq} order by seq`),
];
const lastSeq = async () =>
  (await owner<{ m: number }[]>`select coalesce(max(seq), 0)::int as m from admin.audit_log`)[0]
    ?.m ?? 0;
/** Hook ném 40P01 ở lần bump đầu → `withScope` thử lại. */
function deadlockOnce() {
  let n = 0;
  const hooks = {
    afterLock: async () => {
      n += 1;
      if (n === 1) throw Object.assign(new Error("test deadlock"), { code: "40P01" });
    },
  };
  return { hooks, calls: () => n };
}
async function seedActor(): Promise<void> {
  await owner`insert into admin.tenants (id, key, name) values (${PLATFORM}, 'platform', 'P')
    on conflict do nothing`;
  await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role)
    values (${ROOT}, ${PLATFORM}, 'root', 'h', 'R', 'platform_admin') on conflict do nothing`;
}
const secretAudit = (name: string) =>
  auditOf("create", "secret", {
    entityId: null,
    entityName: name,
    tenantId: null,
    before: null,
    after: { name, note: null, value: "sk-LEAK", last4: "LEAK" },
  });

describe("ADM-FR-51 · M4-R10 · audit trong configWrite (sau bump, cùng tx)", () => {
  beforeAll(seedActor);

  test("2 ch.audit + changed → 2 hàng, config_version = v mới, actor_username snapshot, allowlist lọc giá trị", async () => {
    const from = await lastSeq();
    await configWrite(actorCall(), "secret.save", async (_tx, ch) => {
      ch.changed(ev);
      ch.audit(secretAudit("A_KEY"));
      ch.audit({ ...secretAudit("B_KEY"), snapshot: true });
    });
    const v = await cfg();
    const rows = await auditsAfter(from);
    expect(rows).toEqual([
      expect.objectContaining({ entity_name: "A_KEY", config_version: v, snapshot: false }),
      expect.objectContaining({ entity_name: "B_KEY", config_version: v, snapshot: true }),
    ]);
    for (const r of rows) {
      expect(r).toMatchObject({
        action: "create",
        entity: "secret",
        actor_id: ROOT,
        actor_username: "root",
      });
      expect(r.before).toBeNull();
      expect(r.after).toEqual({ name: r.entity_name, note: null });
    }
  });

  test("rollback → không audit; retry 40P01 → audit của lần hỏng bị bỏ (đúng 1 hàng)", async () => {
    const from = await lastSeq();
    const failed = await configWrite(actorCall(), "secret.save", async (_tx, ch) => {
      ch.changed(ev);
      ch.audit(secretAudit("ROLLED"));
      throw new Error("luật");
    }).then(
      () => "",
      (e: Error) => e.message,
    );
    expect(failed).toBe("luật");
    const d = deadlockOnce();
    await configWrite(actorCall(d.hooks), "secret.save", async (_tx, ch) => {
      ch.changed(ev);
      ch.audit(secretAudit("RETRIED"));
    });
    expect(d.calls()).toBe(2);
    expect((await auditsAfter(from)).map((r) => r.entity_name)).toEqual(["RETRIED"]);
  });
});

describe("ADM-FR-51 · M4-R10 · audit: thiếu actor, tx không bump", () => {
  beforeAll(seedActor);

  // `ConfigCall.actor` bắt buộc ở kiểu (T1b); lưới an toàn còn lại ở `withConfigWrite` (opts thiếu `actorId`).
  test("ch.audit mà withConfigWrite thiếu actorId → ném, rollback (không bump, không audit)", async () => {
    const from = await lastSeq();
    const before = await cfg();
    const failed = await withConfigWrite(db, { kind: "platform" }, async (_tx, ch) => {
      ch.changed(ev);
      ch.audit(secretAudit("NO_ACTOR"));
    }).then(
      () => "",
      (e: Error) => e.message,
    );
    expect(failed).toContain("actorId");
    expect(await cfg()).toBe(before);
    expect(await auditsAfter(from)).toEqual([]);
  });

  test("bất biến T1c: sự kiện mà không audit / audit mà không sự kiện → ném, rollback", async () => {
    const from = await lastSeq();
    const before = await cfg();
    const run = (fn: (ch: ConfigSink) => void) =>
      configWrite(call(), "secret.save", async (_tx, ch) => fn(ch)).then(
        () => "",
        (e: Error) => e.message,
      );
    expect(await run((ch) => ch.changed(ev))).toBe("audit/event mismatch");
    expect(await run((ch) => ch.audit(secretAudit("ONLY_AUDIT")))).toBe("audit/event mismatch");
    expect(await cfg()).toBe(before);
    expect(await auditsAfter(from)).toEqual([]);
  });

  test("recordAudit (tx không bump) → config_version NULL, actor_username snapshot", async () => {
    const from = await lastSeq();
    const before = await cfg();
    await withScope(db, { kind: "platform" }, (tx) =>
      recordAudit(tx, { ...secretAudit("NO_BUMP"), action: "update", actorId: ROOT }),
    );
    expect(await cfg()).toBe(before);
    expect(await auditsAfter(from)).toEqual([
      expect.objectContaining({
        action: "update",
        entity_name: "NO_BUMP",
        config_version: null,
        actor_username: "root",
      }),
    ]);
  });
});

// Đo hiệu năng không chặn mốc (người dùng 2026-10-03): chỉ chạy trong `bun run test:perf` (PERF=1).
describe.skipIf(!process.env.PERF)("ADM-FR-53 · chi phí bump + NOTIFY (spec M3 §6)", () => {
  // Hai nhánh cùng UPDATE một hàng không phải cấu hình: mọi configWrite thật đều đã ghi dữ liệu, nên chi phí commit
  // tx có ghi (WAL flush) là của câu ghi, không phải của bump. So nhánh chỉ đọc sẽ tính nhầm phần đó vào bump.
  beforeAll(async () => {
    await owner`create table if not exists public.config_write_perf (id int primary key, n bigint not null)`;
    await owner`insert into public.config_write_perf values (1, 0) on conflict do nothing`;
    await owner`grant select, update on public.config_write_perf to admin_api`;
  });
  afterAll(async () => {
    await owner`drop table if exists public.config_write_perf`;
  });

  test("≤ 5 ms/ghi: trung vị của hiệu từng cặp (ghi, ghi + bump) chạy xen kẽ 50 lần — bớt nhiễu khi máy bận", async () => {
    const once = async (bump: boolean) => {
      const t = performance.now();
      await configWrite(call(), "secret.save", async (tx, ch) => {
        await tx.execute(sql`update public.config_write_perf set n = n + 1 where id = 1`);
        if (bump) touch(ch);
      });
      return performance.now() - t;
    };
    const diffs: number[] = [];
    for (let i = 0; i < 50; i++) diffs.push((await once(true)) - (await once(false)));
    const median = diffs.sort((x, y) => x - y)[25] ?? 0;
    expect(median).toBeLessThan(5);
  });
});

describe("CR-196 A11b · nhãn «Thao tác hỗ trợ của Evolu» trong audit", () => {
  const TX = "01900000-0000-7000-8000-0000000c0a11";
  const TADMIN = "01900000-0000-7000-8000-0000000c0a12";
  const summariesOf = async (seq: number) =>
    (
      await owner<{ summary: Record<string, unknown> }[]>`select summary from admin.audit_log
        where seq > ${seq} order by seq`
    ).map((r) => r.summary);
  const write = (
    tenantId: string,
    who: { userId: string },
    scope: Parameters<typeof configWrite>[0]["scope"],
    supportReason?: string,
    entity: "group" | "quota" | "tenant" = "group",
  ) =>
    configWrite(
      { ctx: { db }, scope, actor: who, supportReason },
      "group.save",
      async (_tx, ch) => {
        ch.changed({ entity: "group", tenantId });
        ch.audit(
          auditOf("update", entity, {
            entityId: null,
            entityName: "G",
            tenantId,
            before: null,
            after: null,
            summary: { note: "x" },
          }),
        );
      },
    );

  beforeAll(async () => {
    await seedActor();
    await owner`insert into admin.tenants (id, key, name) values (${TX}, 'cty-x', 'X') on conflict do nothing`;
    await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role)
      values (${TADMIN}, ${TX}, 'xadmin', 'h', 'XA', 'tenant_admin') on conflict do nothing`;
  });

  test("người Evolu sửa công ty khác ⇒ support=true + support_reason", async () => {
    const from = await lastSeq();
    await write(TX, { userId: ROOT }, { kind: "platform" }, "Công ty nhờ cứu hộ");
    expect(await summariesOf(from)).toEqual([
      { note: "x", support: true, support_reason: "Công ty nhờ cứu hộ" },
    ]);
  });

  test("admin công ty sửa công ty mình ⇒ không nhãn (kể cả có lý do)", async () => {
    const from = await lastSeq();
    await write(TX, { userId: TADMIN }, { kind: "tenant", tenantId: TX }, "bỏ qua");
    expect(await summariesOf(from)).toEqual([{ note: "x" }]);
  });

  test("người Evolu sửa tenant nền tảng ⇒ không nhãn", async () => {
    const from = await lastSeq();
    const [p] = await owner<{ id: string }[]>`select id from admin.tenants where key = 'platform'`;
    await write(p?.id ?? "", { userId: ROOT }, { kind: "platform" }, "x");
    expect(await summariesOf(from)).toEqual([{ note: "x" }]);
  });

  test("CR-196 A12 · việc vận hành nền tảng (quota, tạo/onboard công ty = entity tenant) ⇒ không nhãn; sửa user ⇒ có nhãn", async () => {
    const from = await lastSeq();
    await write(TX, { userId: ROOT }, { kind: "platform" }, "x", "quota");
    await write(TX, { userId: ROOT }, { kind: "platform" }, "x", "tenant");
    expect(await summariesOf(from)).toEqual([{ note: "x" }, { note: "x" }]);
    const from2 = await lastSeq();
    await write(TX, { userId: ROOT }, { kind: "platform" }, "Cứu hộ");
    expect(await summariesOf(from2)).toEqual([
      { note: "x", support: true, support_reason: "Cứu hộ" },
    ]);
  });

  test("recordAudit (không bump) của người Evolu trên công ty khác ⇒ support=true", async () => {
    const from = await lastSeq();
    await withScope(db, { kind: "platform" }, (tx) =>
      recordAudit(tx, {
        ...auditOf("update", "group", {
          entityId: null,
          entityName: "G",
          tenantId: TX,
          before: null,
          after: null,
        }),
        actorId: ROOT,
      }),
    );
    expect(await summariesOf(from)).toEqual([{ support: true }]);
  });
});
