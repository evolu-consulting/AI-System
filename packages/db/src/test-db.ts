// ADM-NFR-06 · dọn DB test trước mỗi test tích hợp. Chỉ chạy trên DB tên kết thúc `_test`.
import { readFileSync } from "node:fs";
import postgres from "postgres";
import { HUB_TABLE } from "./migrate-hub";

export { deleteCascade } from "./test-db-reset";
export {
  type CloneOpts,
  cloneMigratedTestDb,
  dropTrashDbs,
  migrateAdminTest,
  migrateFullTest,
  migrationsHash,
  templateDbName,
} from "./test-db-template";

export async function resetTestDb(url: string | undefined): Promise<void> {
  if (!url) throw new Error("TEST_DATABASE_URL chưa đặt");
  const name = decodeURIComponent(new URL(url).pathname.replace(/^\//, ""));
  if (!name.endsWith("_test")) throw new Error("resetTestDb: tên DB phải kết thúc _test");
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  try {
    // `contracts` cũng gỡ: hàng còn lại của test gói (vd contracts.approvals mode='engine' của tenant đã mất) làm migration admin 0026
    // (DO-block gieo entitlement theo approvals) vi phạm FK khi áp lại — lỗi phụ thuộc thứ tự file trong cùng DB (TD-339).
    await sql`DROP SCHEMA IF EXISTS admin, hub, contracts, drizzle CASCADE`;
  } finally {
    await sql.end();
  }
}

/** Tag DB test riêng của một agent/worktree (TECH-DEBT #17, plan M3 §12). */
export const TEST_DB_TAG_RE = /^[a-z0-9_]{1,24}$/;

/** `ai_system_<tag>_test` — luôn hậu tố `_test` để `resetTestDb`/`db:test:drop` chấp nhận. Tag sai → ném. */
export function testDbName(tag: string): string {
  if (!TEST_DB_TAG_RE.test(tag))
    throw new Error(`tag DB test không hợp lệ: ${JSON.stringify(tag)} (cần ^[a-z0-9_]{1,24}$)`);
  return `ai_system_${tag}_test`;
}

/** Cùng URL nhưng đổi tên database (giữ user, mật khẩu, host, cổng, query). */
export function withDatabase(url: string, name: string): string {
  const u = new URL(url);
  u.pathname = `/${encodeURIComponent(name)}`;
  return u.toString();
}

/** Biến DB Hub/Runtime (mặc định trỏ DB chung `ai_system_h1_test`) — có thì đổi sang DB của tag, để int test
 * trên tag riêng không reset nhầm DB chung (P-b RV3). Vắng thì bỏ qua (không bắt buộc như hai biến TEST_*). */
const OPTIONAL_TEST_DB_KEYS = ["HUB_TEST_DATABASE_URL", "AGENT_RT_TEST_DATABASE_URL"];

/** Bản sao nội dung `.env` với `TEST_DATABASE_URL`, `TEST_ADMIN_API_DATABASE_URL` (bắt buộc) và
 * `HUB_TEST_DATABASE_URL`, `AGENT_RT_TEST_DATABASE_URL` (nếu có) trỏ DB `name`. */
export function testEnvFile(envText: string, name: string): string {
  const keys = ["TEST_DATABASE_URL", "TEST_ADMIN_API_DATABASE_URL"];
  const seen = new Set<string>();
  const lines = envText.split(/\r?\n/).map((line) => {
    const m = /^([A-Z_]+)=(.*)$/.exec(line);
    if (!m?.[1] || !(keys.includes(m[1]) || OPTIONAL_TEST_DB_KEYS.includes(m[1]))) return line;
    seen.add(m[1]);
    return `${m[1]}=${withDatabase(m[2] ?? "", name)}`;
  });
  const missing = keys.filter((k) => !seen.has(k));
  if (missing.length) throw new Error(`.env thiếu ${missing.join(", ")}`);
  return lines.join("\n");
}

/** Test: gỡ dòng journal Hub của migration `idx` và mọi migration sau nó; trả số migration bị gỡ (= số sẽ áp lại). */
export async function rollbackJournalFrom(
  owner: { unsafe: (q: string) => PromiseLike<unknown> },
  idx: number,
): Promise<number> {
  // Như resetTestDb: các lệnh drop/delete dưới đây chỉ được chạy trên DB test.
  const [db] = (await owner.unsafe("select current_database() as d")) as { d: string }[];
  if (!db?.d.endsWith("_test")) throw new Error("rollbackJournalFrom: tên DB phải kết thúc _test");
  const journal = JSON.parse(
    readFileSync(new URL("../migrations-hub/meta/_journal.json", import.meta.url), "utf8"),
  ) as { entries: { idx: number; when: number; tag?: string }[] };
  const from = journal.entries.filter((e) => e.idx >= idx);
  // Gỡ journal về trước 0068 = DB chưa có bảng gán cũ: 0068 sẽ dựng lại `process_slot_assignments`; nếu bảng `_legacy` (0091 đổi tên,
  // 0099 gỡ view) còn lại thì PK `process_slot_assignments_pkey` trùng tên ⇒ áp lại lỗi. Phản ánh đúng trạng thái "trước 0068".
  if (from.some((e) => e.tag?.startsWith("0068_"))) {
    await owner.unsafe("drop table if exists hub.process_slot_assignments_legacy");
    // 0068 dựng CHECK `process_defs_published_ck` bản chặt ("xuất bản ⇒ có khe"); 0110 mới nới cho flow có `trigger`. Flow mẫu Thư viện
    // do migration gieo (0121 CR-124: trigger, không khe, đã xuất bản) vi phạm bản chặt khi áp lại ⇒ 23514. Trạng thái "trước 0068" không
    // có flow trigger, nên bỏ cờ xuất bản của chúng (chỉ DB test; prod không bao giờ áp lại 0068 trên dữ liệu đã có).
    await owner.unsafe(
      "update hub.process_defs set published_version = null where slot is null and published_version is not null",
    );
  }
  // 0115 tạo policy bằng CREATE POLICY trần (không re-runnable; file đã áp không được sửa — migrate-guard): gỡ trước khi áp lại.
  if (from.some((e) => e.tag?.startsWith("0115_"))) {
    await owner.unsafe("drop policy if exists platform_settings_read on hub.platform_settings");
  }
  // 0155 tạo hub.sig_get_active/signature_for_stamp (cột trả về cũ) bằng CREATE OR REPLACE; 0161 đổi kiểu trả về nên DROP + CREATE (sig_create
  // thêm tham số, CREATE trần): áp lại 0155 trên DB đã có bản 0161 ⇒ 42P13 / 42710. Gỡ ba hàm trước, 0155 + 0161 dựng lại đúng thứ tự.
  if (from.some((e) => e.tag?.startsWith("0155_"))) {
    await owner.unsafe(`drop function if exists hub.sig_get_active(text);
      drop function if exists hub.sig_create(text, text, bytea, text);
      drop function if exists hub.signature_for_stamp(uuid, uuid, text)`);
  }
  await owner.unsafe(
    `delete from drizzle.${HUB_TABLE} where created_at >= ${Math.min(...from.map((e) => e.when))}`,
  );
  return from.length;
}
