// TS1 · `bun run test:e2e:par` (và bước e2e của `test:all`): chạy MỌI cấu hình Playwright song song có kiểm soát.
// Hàm thuần: nhận danh sách cấu hình + file spec gốc + thời lượng đã đo, trả danh sách "việc" (job) mỗi việc có DB test,
// Redis DB, cổng và thư mục dựng riêng (không hai việc chạy cùng lúc dùng chung). `test-e2e-par.ts` lo spawn.
/** Redis DB cấp cho các việc e2e (0 = dev, 1..6 = ô worker của test:int:par; DB 7–15 dành cho e2e). */
export const REDIS_DBS: readonly number[] = [7, 8, 9, 10, 11, 12, 13, 14, 15];
export type Meta = {
  /** Tag DB test riêng (`ai_system_e2e_<tag>_test`); vắng = việc không dùng DB (mock thuần). */
  db?: string;
  /** Biến env mang Redis DB: `db` ⇒ số, `url` ⇒ `redis://localhost:6379/<n>`. */
  redis?: { kind: "db" | "url"; vars: string[] };
  /** Biến env cố định thêm (đổi cổng mặc định đụng việc khác chạy cùng lúc). */
  env?: Record<string, string>;
  /** Ước lượng giây (lượt GX2) khi chưa có số đo mới. */
  cost: number;
};

const REDIS_DB = (v: string): Meta["redis"] => ({ kind: "db", vars: [v] });
const REDIS_URL = (v: string): Meta["redis"] => ({ kind: "url", vars: [v] });
/** Cấu hình con của journey: cùng stack, DB + dịch cổng riêng. */
const JA_SUB = (db: string, shift: string): Meta => ({
  db,
  redis: REDIS_DB("JA_REDIS_DB"),
  env: { E2E_PORT_SHIFT: shift },
  cost: 60,
});

/** Siêu dữ liệu theo cấu hình; cấu hình lạ ⇒ `fallbackMeta` (có DB riêng, không Redis). */
export const META: Record<string, Meta> = {
  "e2e/K1/playwright.k1.config.ts": { db: "k1", redis: REDIS_DB("K1_REDIS_DB"), cost: 30 },
  "e2e/N1/playwright.config.ts": { cost: 21 },
  "e2e/N2/playwright.n2.config.ts": { db: "n2", redis: REDIS_DB("N2_REDIS_DB"), cost: 22 },
  "e2e/ops/playwright.ops.config.ts": { db: "ops", redis: REDIS_DB("OPS_REDIS_DB"), cost: 40 },
  "e2e/P-a/playwright.pa.config.ts": { db: "pa", redis: REDIS_DB("PA_REDIS_DB"), cost: 150 },
  "e2e/P-b/playwright.pb.config.ts": { db: "pb", redis: REDIS_DB("PB_REDIS_DB"), cost: 69 },
  "e2e/P-b2/playwright.pb2.config.ts": { db: "pb2", redis: REDIS_DB("PB2_REDIS_DB"), cost: 76 },
  "e2e/P-c/playwright.pc.config.ts": { db: "pc", redis: REDIS_DB("PC_REDIS_DB"), cost: 47 },
  "e2e/P-c2/playwright.pc2.config.ts": { db: "pc2", redis: REDIS_DB("PC2_REDIS_DB"), cost: 58 },
  "e2e/P-d/playwright.pd.config.ts": { db: "pd", redis: REDIS_DB("PD_REDIS_DB"), cost: 75 },
  // Mock tools/mocks đọc GITHUB_MOCK_PORT=4040 / KH_MOCK_PORT=4030 từ .env.local: trùng hub của combine / stub của x1.
  "e2e/chat/playwright.config.ts": {
    env: { GITHUB_MOCK_PORT: "4041", KH_MOCK_PORT: "4031" },
    cost: 89,
  },
  "e2e/chat/playwright.x2a.config.ts": { db: "x2a", redis: REDIS_URL("X2A_REDIS_URL"), cost: 44 },
  "e2e/chat/playwright.x2b.config.ts": { db: "x2b", redis: REDIS_URL("X2B_REDIS_URL"), cost: 50 },
  // Cổng Runtime giả mặc định 4059 trùng "sẵn sàng" của x2a (trước đây chạy nối tiếp nên không lộ).
  "e2e/chat/playwright.x2b2.config.ts": {
    db: "x2b2",
    redis: REDIS_URL("X2B_REDIS_URL"),
    env: { CHAT_E2E_RT_PORT: "4079" },
    cost: 34,
  },
  "e2e/combine/playwright.config.ts": {
    db: "combine",
    redis: REDIS_URL("REDIS_TEST_URL"),
    cost: 24,
  },
  "e2e/community-web/playwright.stack.config.ts": {
    db: "cs",
    redis: REDIS_DB("CS_REDIS_DB"),
    cost: 60,
  },
  // CR-118 · cr118-auth: login gộp workspace-web trên stack thật (backend dùng chung `_cs-stack.ts`).
  "e2e/workspace-web/playwright.stack.config.ts": {
    db: "ss",
    redis: REDIS_DB("SS_REDIS_DB"),
    cost: 60,
  },
  "e2e/pm-checklist/playwright.pm.config.ts": {
    db: "pmc",
    redis: REDIS_DB("PMC_REDIS_DB"),
    cost: 90,
  },
  // e2e-journey-approval: hành trình duyệt HĐ không mock (admin-web + workspace-web + admin-api + hub-api, CLI Claude giả).
  "e2e/journey-approval/playwright.journey.config.ts": {
    db: "ja",
    redis: REDIS_DB("JA_REDIS_DB"),
    cost: 150,
  },
  // Cấu hình con của journey (cùng stack, chỉ lọc spec): PHẢI có DB + Redis DB + dịch cổng RIÊNG, nếu không rơi vào `fallbackMeta` (DB chung `x_e2e_journey_approv`\n  // cho cả -ms/-fsc, cổng 3440 và `JA_REDIS_DB`=11 mặc định đụng việc `journey-approval-journey`). `E2E_PORT_SHIFT` (cộng thêm dịch làn) ⇒ cổng 3460.. (-ms) / 3490.. (-fsc).\n  // `--only` khớp TIỀN TỐ tên việc: `journey-approval-journey` kéo cả -ms và -fsc; chọn riêng việc gốc bằng đường dẫn cấu hình `e2e/journey-approval/playwright.journey.config.ts`.
  "e2e/journey-approval/playwright.journey-ms.config.ts": JA_SUB("jams", "20"),
  "e2e/journey-approval/playwright.journey-fsc.config.ts": JA_SUB("jafsc", "50"),
  // CR-126 · ca mua hàng 11 bước: việc riêng (trình duyệt mới), cổng 3520..
  "e2e/journey-approval/playwright.journey-purchase.config.ts": JA_SUB("japur", "80"),
  // CR-127 · 10 hành trình U2–U6 (cùng stack journey + `_cr127-stack.ts`): việc riêng, cổng 3550..
  "e2e/cr127/playwright.cr127.config.ts": JA_SUB("cr127", "110"),
  // CR-161 kết nối 2 công ty (cổng 3560..) · CR-169 nhắn tin (3570..) · CR-165 flows3 quy trình thật 3 công ty (`_flows3-stack.ts`, 3580..): cùng stack journey, việc riêng.
  "e2e/cr161/playwright.cr161.config.ts": JA_SUB("cr161", "120"),
  "e2e/cr169/playwright.cr169.config.ts": JA_SUB("cr169", "130"),
  "e2e/flows3/playwright.flows3.config.ts": JA_SUB("flows3", "140"),
  "e2e/cr181/playwright.cr181.config.ts": JA_SUB("cr181", "150"), // CR-181 cổng 3595.. · cr196 (Nhân viên/Chức danh/Nhóm quyền) cổng 3600..3607
  "e2e/cr196/playwright.cr196.config.ts": JA_SUB("cr196", "160"),
  "e2e/contracts-web/playwright.config.ts": { cost: 22 },
  // Mock thuần (không DB). Cổng web mặc định 3410 TRÙNG web của workspace-web stack (3410) ⇒ riêng 3470 để hai việc chạy cùng lúc trong một slot.
  "e2e/community-web/playwright.config.ts": { env: { COMMUNITY_E2E_PORT: "3470" }, cost: 25 },
  "e2e/studio/playwright.config.ts": { cost: 101 },
  "e2e/x1/playwright.config.ts": { db: "x1", cost: 62 },
  "playwright.config.ts": { db: "root", redis: REDIS_URL("E2E_ROOT_REDIS_URL"), cost: 613 },
};

import { type Piece, parsePiece, pieceName, ROOT_CLOCK_PORT } from "./e2e-pieces.rules";

export const norm = (p: string): string => p.replaceAll("\\", "/");

export function fallbackMeta(config: string): Meta {
  const tag = norm(config)
    .replace(/\.config\.ts$/, "")
    .replace(/[^a-z0-9]+/gi, "_")
    .toLowerCase()
    .slice(0, 18);
  return { db: `x_${tag}`, cost: 60 };
}

/** Tên ngắn của việc: `e2e/P-a/playwright.pa.config.ts` → `P-a`, `e2e/chat/playwright.x2a.config.ts` → `chat-x2a`. */
export function jobSlug(config: string): string {
  const c = norm(config);
  if (c === "playwright.config.ts") return "root";
  const parts = c.replace(/^e2e\//, "").split("/");
  const dir = parts[0] ?? c;
  const m = /^playwright\.(.+)\.config\.ts$/.exec(parts.at(-1) ?? "");
  const alnum = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  return m?.[1] && !alnum(dir).endsWith(alnum(m[1])) ? `${dir}-${m[1]}` : dir;
}

export type Job = {
  name: string;
  config: string;
  /** Đối số thêm cho Playwright (lọc file spec). */
  files: string[];
  meta: Meta;
  /** Cổng web gốc riêng của việc (chỉ việc `root` ≥ 1); vắng = mặc định của cấu hình. */
  rootPort?: number;
  /** Việc dùng đồng hồ máy chủ giả (spec chờ bước TOTP bằng cách dịch đồng hồ, không ngủ chờ). */
  clock?: boolean;
  cost: number;
};

/** Regex Playwright khớp đúng một file spec ở gốc `e2e/`. */
export const specPattern = (file: string): string =>
  `${norm(file)
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replaceAll("/", "[\\\\/]")}$`;

export type SpecInfo = { file: string; cost: number; pin0: boolean; clock: boolean };

/** Chia spec gốc: file ghim cổng 3000 vào ca 0; file dùng đồng hồ giả riêng một ca; phần còn lại LPT theo thời lượng. */
export function splitRoot(specs: readonly SpecInfo[], shards: number): SpecInfo[][] {
  const clock = specs.filter((s) => s.clock);
  const rest = specs.filter((s) => !s.clock);
  const n = Math.max(1, shards);
  const bins: SpecInfo[][] = Array.from({ length: n }, () => []);
  const load = new Array<number>(n).fill(0);
  const put = (i: number, s: SpecInfo) => {
    (bins[i] as SpecInfo[]).push(s);
    load[i] = (load[i] ?? 0) + s.cost;
  };
  for (const s of rest.filter((x) => x.pin0)) put(0, s);
  const free = rest
    .filter((x) => !x.pin0)
    .sort((a, b) => b.cost - a.cost || a.file.localeCompare(b.file));
  for (const s of free) put(load.indexOf(Math.min(...load)), s);
  return [...bins.filter((b) => b.length), ...(clock.length ? [clock] : [])];
}

const ROOT_PORT0 = 3000;
const ROOT_PORT_STEP = 10;
// 3600+: dải trống (3400–3470 là cổng cố định của community/workspace stack, pm-checklist, journey, community-web chạy cùng slot); cổng web = 3600 + 10k, API = web + 1.
const ROOT_PORT_BASE = 3600;

/** Việc gốc: một việc mỗi ca; ca 0 giữ cổng 3000/3001 như cũ, ca khác từ 3610 (cổng web; API = web + 1). */
export function rootJobs(specs: readonly SpecInfo[], shards: number, meta: Meta): Job[] {
  return splitRoot(specs, shards).map((files, i) => {
    const clock = files.some((f) => f.clock);
    return {
      name: `root-${clock ? "clock" : i}`,
      config: "playwright.config.ts",
      files: files.map((f) => specPattern(f.file)),
      meta: clock ? { ...meta, db: "root_clock" } : { ...meta, db: i === 0 ? "root" : `root${i}` },
      rootPort: i === 0 ? ROOT_PORT0 : ROOT_PORT_BASE + i * ROOT_PORT_STEP,
      ...(clock ? { clock: true } : {}),
      cost: files.reduce((a, f) => a + f.cost, 0),
    };
  });
}

export type Plan = { configs: readonly string[]; specs: readonly SpecInfo[]; rootShards: number };

/** Danh sách việc, việc nặng trước (LPT). `only`: lọc theo tên việc hoặc đường dẫn cấu hình (tiền tố). */
export function planJobs(p: Plan, timings: Readonly<Record<string, number>>, only?: string): Job[] {
  const jobs: Job[] = [];
  for (const raw of p.configs) {
    const config = norm(raw);
    const meta = { ...(META[config] ?? fallbackMeta(config)) };
    meta.cost = timings[config] ?? meta.cost;
    if (config === "playwright.config.ts") jobs.push(...rootJobs(p.specs, p.rootShards, meta));
    else jobs.push({ name: jobSlug(config), config, files: [], meta, cost: meta.cost });
  }
  // `only`: một hoặc nhiều (ngăn bằng dấu phẩy hoặc dấu cách) tên việc / tiền tố đường dẫn cấu hình.
  const wants = onlyWants(only);
  const plain = wants.filter((w) => !parsePiece(w));
  const keep = (j: Job) => !wants.length || plain.some((w) => jobMatches(j, w));
  const pieces = wants.flatMap((w) => pieceJobs(p, timings, w));
  return [...jobs.filter(keep), ...pieces].sort(
    (a, b) => b.cost - a.cost || a.name.localeCompare(b.name),
  );
}

/** Việc của một mảnh (`root@k=files` / `việc@i/n`, xem e2e-pieces.rules.ts); không phải mảnh hoặc không có cấu hình ⇒ []. */
function pieceJobs(p: Plan, timings: Readonly<Record<string, number>>, tok: string): Job[] {
  const pc = parsePiece(tok);
  if (!pc) return [];
  if (pc.kind === "root") return [rootPieceJob(pc, timings)];
  const config = p.configs
    .map(norm)
    .find((c) => c !== "playwright.config.ts" && jobSlug(c) === pc.job);
  if (!config) return [];
  const meta = { ...(META[config] ?? fallbackMeta(config)) };
  return [
    {
      name: pieceName(pc),
      config,
      files: [`--shard=${pc.i}/${pc.n}`, "--pass-with-no-tests"],
      meta,
      cost: (timings[config] ?? meta.cost) / pc.n,
    },
  ];
}

/** Mảnh gốc `k`: DB `root`/`root<k>` + cổng 3000 / 3400+10k; mảnh `clock` dùng đồng hồ giả, DB và cổng riêng. */
function rootPieceJob(
  pc: Extract<Piece, { kind: "root" }>,
  timings: Readonly<Record<string, number>>,
): Job {
  const meta = { ...(META["playwright.config.ts"] ?? fallbackMeta("playwright.config.ts")) };
  const clock = pc.key === "clock";
  const k = clock ? 0 : Number(pc.key);
  const port = k === 0 ? ROOT_PORT0 : ROOT_PORT_BASE + k * ROOT_PORT_STEP;
  return {
    name: pieceName(pc),
    config: "playwright.config.ts",
    files: pc.files.map(specPattern),
    meta: { ...meta, db: clock ? "root_clock" : k === 0 ? "root" : `root${k}` },
    rootPort: clock ? ROOT_CLOCK_PORT : port,
    ...(clock ? { clock: true } : {}),
    cost: pc.files.reduce((a, f) => a + (timings[f] ?? 20), 0),
  };
}

/** `--only=` → danh sách tên (ngăn bằng dấu phẩy và/hoặc khoảng trắng: `"root,N1"`, `"contracts-web P-a"`). */
export const onlyWants = (only?: string): string[] => (only ?? "").split(/[\s,]+/).filter(Boolean);

export const jobMatches = (j: Pick<Job, "name" | "config">, w: string): boolean =>
  j.name === w || j.name.startsWith(w) || j.config.startsWith(norm(w));

/**
 * Cấu hình được `--only` NÊU TÊN tường minh (đúng tên việc / đúng đường dẫn cấu hình / tiền tố đường dẫn có `/`).
 * Dùng cho cấu hình đóng băng: nêu tên ⇒ vẫn chạy không cần -All; tiền tố tên việc chung chung (`P`) thì không.
 */
export function explicitlyNamed(config: string, only?: string): boolean {
  const c = norm(config);
  return onlyWants(only).some((w) => {
    const n = norm(w);
    return jobSlug(c) === n || c === n || (n.includes("/") && c.startsWith(n));
  });
}

/** Tên trong `--only` không khớp việc nào của cả danh sách (gõ sai / việc bị bỏ vì đóng băng) — để báo lỗi rõ thay vì chạy 0 việc. */
export function unmatchedOnly(
  all: readonly Pick<Job, "name" | "config">[],
  only?: string,
): string[] {
  return onlyWants(only).filter((w) => {
    const pc = parsePiece(w);
    if (pc) return !all.some((j) => jobMatches(j, pc.kind === "root" ? "root" : pc.job));
    return !all.some((j) => jobMatches(j, w));
  });
}

import { laneDbEnv, portShift, shiftNumericEnv } from "./e2e-lane.rules";

/** DB test riêng của việc (URL của chủ và của `admin_api` giữ user/mật khẩu, chỉ đổi tên DB). */
function dbEnv(
  job: Job,
  base: Readonly<Record<string, string | undefined>>,
  lane = 0,
): Record<string, string> {
  return job.meta.db ? laneDbEnv(lane, job.meta.db, base) : {};
}

/** Redis DB đã cấp cho việc, ghi vào đúng biến của cấu hình (`db` ⇒ số, `url` ⇒ URL). */
function redisEnv(
  job: Job,
  base: Readonly<Record<string, string | undefined>>,
  redisDb: number | undefined,
): Record<string, string> {
  const r = job.meta.redis;
  if (!r || redisDb === undefined) return {};
  const url = new URL(base.REDIS_URL ?? "redis://localhost:6379");
  url.pathname = `/${redisDb}`;
  return Object.fromEntries(
    r.vars.map((v) => [v, r.kind === "db" ? String(redisDb) : url.toString()]),
  );
}

/** Trần lượt đăng nhập mỗi IP cho admin-api trong e2e (admin-api chỉ nhận biến này ngoài production). */
export const E2E_LOGIN_IP_MAX = "100000";

/** Biến môi trường riêng của một việc (đè lên `.env.local` vì `loadEnvFile` không ghi đè biến đã có). */
export function jobEnv(
  job: Job,
  base: Readonly<Record<string, string | undefined>>,
  redisDb: number | undefined,
  dir: { dist: string; clockFile: string },
  lane = 0,
): Record<string, string> {
  return {
    E2E_DIST_DIR: dir.dist,
    // T1: mọi việc gọi admin-api từ cùng IP 127.0.0.1 và chung Redis ⇒ trần IP 30/10' (L1) chặn đăng nhập của cả lượt.
    LOGIN_IP_MAX_ATTEMPTS: E2E_LOGIN_IP_MAX,
    ...(job.clock ? { E2E_CLOCK_FILE: dir.clockFile } : {}),
    ...shiftNumericEnv(job.meta.env ?? {}, lane),
    ...dbEnv(job, base, lane),
    ...redisEnv(job, base, redisDb),
    ...(job.rootPort !== undefined
      ? { E2E_ROOT_WEB_PORT: String(job.rootPort + portShift(lane)) }
      : {}),
  };
}

/** Số việc chạy cùng lúc: mặc định theo lõi (tối đa số Redis DB e2e), `--jobs=N` ghi đè (1..REDIS_DBS.length). */
export function jobConcurrency(want: number | undefined, cores: number): number {
  const n = want ?? Math.max(2, Math.min(5, Math.floor(cores / 2) - 1));
  if (!Number.isInteger(n) || n < 1 || n > REDIS_DBS.length)
    throw new Error(
      `--jobs phải là số nguyên 1..${REDIS_DBS.length}, nhận ${JSON.stringify(want)}`,
    );
  return n;
}

/** `list`: chỉ in kế hoạch việc (JSON `[{name,cost}]`) rồi thoát - dùng để chia việc cho nhiều slot evotest; `timings`: file thời lượng thay `.data/e2e-timings.json`. */
export type E2eArgs = {
  jobs?: number;
  only?: string;
  shards: number;
  list?: boolean;
  timings?: string;
};

export function parseE2eArgs(argv: readonly string[]): E2eArgs {
  const val = (k: string) => argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const j = val("jobs");
  const s = val("shards");
  return {
    jobs: j === undefined ? undefined : Number(j),
    only: val("only"),
    shards: s ? Number(s) : 3,
    ...(argv.includes("--list") ? { list: true } : {}),
    ...(val("timings") ? { timings: val("timings") } : {}),
  };
}

/** Việc chậm nhất (mới → cũ) để in cuối lượt: `top` việc, mỗi dòng `tên  12.3 s`. */
export function slowestJobs(done: readonly { name: string; ms: number }[], top = 10): string[] {
  return [...done]
    .sort((a, b) => b.ms - a.ms)
    .slice(0, top)
    .map((d) => `${d.name}  ${(d.ms / 1000).toFixed(1)} s`);
}

/** Tổng kết một việc từ báo cáo JSON của Playwright (`stats` + danh sách ca đỏ). */
export type Report = {
  stats?: { expected?: number; unexpected?: number; flaky?: number; skipped?: number };
  suites?: unknown[];
};

type Spec = { title: string; file: string; tests?: { results?: { duration?: number }[] }[] };
type Suite = { specs?: Spec[]; suites?: Suite[] };

function eachSpec(s: Suite, f: (sp: Spec) => void): void {
  for (const sp of s.specs ?? []) f(sp);
  for (const c of s.suites ?? []) eachSpec(c, f);
}

/** Giây mỗi file spec (tổng `duration` các lần chạy của mọi ca trong file). */
export function fileSeconds(rep: Report): Record<string, number> {
  const out: Record<string, number> = {};
  for (const s of (rep.suites ?? []) as Suite[])
    eachSpec(s, (sp) => {
      const ms = (sp.tests ?? [])
        .flatMap((t) => t.results ?? [])
        .reduce((a, r) => a + (r.duration ?? 0), 0);
      out[sp.file] = (out[sp.file] ?? 0) + ms / 1000;
    });
  return out;
}

export function summarize(rep: Report): { pass: number; fail: number; flaky: number } {
  const s = rep.stats ?? {};
  return { pass: s.expected ?? 0, fail: s.unexpected ?? 0, flaky: s.flaky ?? 0 };
}
