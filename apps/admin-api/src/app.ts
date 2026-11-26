// ADM-NFR-06, ADM-FR-01 · dựng app Hono (spec M0 §3.1, plan M1 §6.1). Factory thuần: không đọc env, để test in-process.
// `deps` vắng → chỉ /health (giữ test khoá M0); có `deps` → mount /auth, /admin/*.
import type { AppEnv, Db } from "@ai/db";
import { Hono } from "hono";
import { cors } from "hono/cors";
import type { AppVars } from "./lib/auth-middleware";
import { AppError, extOrgError, toErrorBody } from "./lib/errors";
import type { JwtKeys } from "./lib/jwt";
import { logger } from "./lib/logger";
import type { Mailer } from "./lib/mailer";
import { externalGuardViolation, safeErrorFields } from "./lib/pg-errors";
import type { SecretKey } from "./lib/secret-crypto";
import { Semaphore } from "./lib/semaphore";
import { tenantWorkspaceGate } from "./lib/tenant-scope";
import type { TestHooks } from "./lib/test-hooks";
import { accessRoutes } from "./modules/access/access.routes";
import {
  appCatalogRoutes,
  meAppsRoutes,
  tenantDefaultAppRoutes,
} from "./modules/app-catalog/app-catalog.routes";
import { appRolesRoutes } from "./modules/app-roles/app-roles.routes";
import { auditRoutes } from "./modules/audit/audit.routes";
import { meRoutes, selfChangeHandler } from "./modules/auth/auth.me.routes";
import { authRoutes } from "./modules/auth/auth.routes";
import type { LoginLimiter } from "./modules/auth/limit/limit.redis";
import { ssoRoutes } from "./modules/auth/sso/sso.routes";
import { memorySsoStore, type SsoCodeStore } from "./modules/auth/sso/sso.store";
import { totpRoutes } from "./modules/auth/totp/totp.routes";
import type { HubConfig } from "./modules/commands/commands.hub-client";
import { commandsRoutes } from "./modules/commands/commands.routes";
import { companyRoutes } from "./modules/company/company.routes";
import type { DailyCounterStore } from "./modules/daily-limits/daily-limits.counter";
import { dailyLimitsRoutes } from "./modules/daily-limits/daily-limits.routes";
import { externalOrgsRoutes } from "./modules/external-orgs/external-orgs.routes";
import { featuresRoutes } from "./modules/features/features.routes";
import { feedbackAdminRoutes, feedbackUserRoutes } from "./modules/feedback/feedback.routes";
import type { FetchFn, TrelloConfig } from "./modules/feedback/feedback.trello";
import { trelloConfigRoutes } from "./modules/feedback/trello-config.routes";
import { grantsRoutes } from "./modules/grants/grants.routes";
import { groupsRoutes } from "./modules/groups/groups.routes";
import { healthRoutes } from "./modules/health/health.routes";
import { internalTokensRoutes } from "./modules/internal-tokens/internal-tokens.routes";
import { orgRoutes } from "./modules/org/org.routes";
import { overviewRoutes } from "./modules/overview/overview.routes";
import { packsRoutes } from "./modules/packs/packs.routes";
import { partnerConfirmRoutes } from "./modules/partner-confirm/partner-confirm.routes";
import { quotaBannerRoutes } from "./modules/quotas/quotas.banner";
import { startQuotaListener } from "./modules/quotas/quotas.listener";
import { quotasRoutes } from "./modules/quotas/quotas.routes";
import { secretsRoutes } from "./modules/secrets/secrets.routes";
import { templateFixesRoutes } from "./modules/template-fixes/template-fixes.routes";
import { directoryRoutes, tenantsRoutes } from "./modules/tenants/tenants.routes";
import { exportRoutes, importRoutes } from "./modules/transfer/transfer.routes";
import { usageRoutes } from "./modules/usage/usage.routes";
import { usageAnalyticsRoutes } from "./modules/usage-analytics/analytics.routes";
import { usersRoutes } from "./modules/users/users.routes";
import {
  mountAiToolsUsage,
  mountWorkflowTools,
} from "./modules/workflow-tools/workflow-tools.mount";
import { workflowsRoutes } from "./modules/workflows/workflows.routes";

export type AppConfig = { version: string; corsOrigins: string[] };
export type AppDeps = {
  db: Db;
  keys: JwtKeys;
  appEnv: AppEnv;
  dummyHash: string;
  /** N5B-FR-04 (`LEGACY_HASH_SUNSET`); vắng ⇒ mặc định. */
  legacySunset?: Date;
  now?: () => Date;
  /** Khoá mã hoá secret (M2); vắng (fixture M1) → POST/PUT /admin/secrets trả 500. */
  secretKey?: SecretKey;
  /** Điểm dừng sau khoá cho test khoá hàng (G8); chỉ dùng khi `appEnv === "test"`, khác → bỏ qua. */
  testHooks?: TestHooks;
  /** Mailer (TM); có → LISTEN `quota_threshold` + evaluator gửi mail (M4 §5.2). Dừng LISTEN = `db.close()`. */
  mailer?: Mailer;
  /** Gốc admin-web cho link trong mail (`ADMIN_WEB_URL`). */
  adminWebUrl?: string;
  /** Hub cho "Chạy thử" lệnh (`ADMIN_HUB_URL` + `HUB_INTERNAL_TOKEN`); vắng ⇒ 503 `HUB_NOT_CONFIGURED`. */
  hub?: HubConfig;
  /** CR-125 c5b · gốc Hub (`ADMIN_HUB_URL`) cho route sửa nhanh mẫu: hỏi readiness bằng token của người gọi; vắng ⇒ 503 `HUB_NOT_CONFIGURED`. */
  hubUrl?: string;
  /** F1 (CR-095) · `false` ⇒ không mount `/admin/{workflows,commands,export,import}` + workflow-tools (đóng băng). Vắng ⇒ mount (test in-process); `server.ts` điền từ `ADMIN_FROZEN_MODULES` (mặc định off). */
  frozenModules?: boolean;
  /** dlc-dify · = `HUB_INTERNAL_TOKEN`; có ⇒ mount `POST /internal/tokens` (Hub xin access token thay user). */
  internalToken?: string;
  /** dify-workflows · gốc Dify console (`DIFY_CONSOLE_URL`) để dựng link "Mở trong Dify"; vắng ⇒ nút ẩn. */
  difyConsoleUrl?: string;
  /** feedback · đẩy góp ý sang Trello (`TRELLO_*`); vắng ⇒ chỉ lưu trong app. */
  trello?: TrelloConfig;
  /** trello-config-ui · fetch giả cho test (chỉ dùng khi `appEnv === "test"`). */
  trelloFetch?: FetchFn;
  /** L1 (#224) · giới hạn đăng nhập (Redis). Vắng ⇒ không giới hạn — chỉ test in-process; server.ts bắt buộc ở production. */
  loginLimiter?: LoginLimiter;
  /** L1 · trần băm mật khẩu đồng thời; vắng ⇒ `defaultHashSlots()`. */
  hashSlots?: Semaphore;
  /** L1 · `TRUST_PROXY_HOPS` (IP client từ X-Forwarded-For); vắng ⇒ 0. */
  trustProxyHops?: number;
  /** sso-switch · kho mã chuyển phiên (Redis ở production); vắng ⇒ Map trong bộ nhớ (một tiến trình). */
  ssoStore?: SsoCodeStore;
  /** tenant-quotas · bộ đếm ngày của hub-api trên Redis (đọc "đã dùng", "Đặt lại hôm nay"); vắng ⇒ đã dùng = null, đặt lại 503. */
  dailyCounter?: DailyCounterStore;
};

/** Trần mặc định: số lõi (≥ 2) phép băm cùng lúc, hàng đợi 100 — vượt ⇒ 503 AUTH_UNAVAILABLE. */
export const defaultHashSlots = (max = Math.max(2, navigator.hardwareConcurrency || 2)) =>
  new Semaphore(max, 100);

const REQUEST_ID_HEADER = "X-Request-Id";
const REQUEST_ID_RE = /^[A-Za-z0-9._-]{1,128}$/;
const ALLOW_HEADERS = ["Content-Type", "Authorization", "X-Client", "X-App", REQUEST_ID_HEADER];

function apiCtx(deps: AppDeps) {
  return {
    db: deps.db,
    keys: deps.keys,
    dummyHash: deps.dummyHash,
    legacySunset: deps.legacySunset,
    now: deps.now ?? (() => new Date()),
    limiter: deps.loginLimiter,
    hashSlots: deps.hashSlots ?? defaultHashSlots(),
  };
}
type ApiCtx = ReturnType<typeof apiCtx>;

function mountAuth(app: Hono<AppVars>, deps: AppDeps, ctx: ApiCtx): void {
  const secureCookie = deps.appEnv === "production";
  app.route(
    "/auth",
    authRoutes({
      ...ctx,
      secretKey: deps.secretKey,
      secureCookie,
      selfChange: selfChangeHandler(ctx),
      trustProxyHops: deps.trustProxyHops,
    }),
  );
  app.route("/auth", meRoutes(ctx));
  app.route(
    "/auth",
    ssoRoutes({
      ...ctx,
      ssoStore: deps.ssoStore ?? memorySsoStore(),
      secureCookie,
      trustProxyHops: deps.trustProxyHops,
    }),
  );
  app.route("/auth/totp", totpRoutes({ ...ctx, secretKey: deps.secretKey }));
}

function mountApi(app: Hono<AppVars>, deps: AppDeps): void {
  const ctx = apiCtx(deps);
  const hooks = deps.appEnv === "test" ? deps.testHooks : undefined;
  mountAuth(app, deps, ctx);
  const qctx = { ...ctx, mailer: deps.mailer, webUrl: deps.adminWebUrl };
  if (deps.mailer) startQuotaListener(qctx);
  app.route("/admin/quota-banner", quotaBannerRoutes(qctx));
  // CR-112 · ADM-FR-81: cổng phạm vi chung cho MỌI route `/admin/tenants/:id*` (gắn trước các router bên dưới).
  app.use("/admin/tenants/:id", ...tenantWorkspaceGate(ctx));
  app.use("/admin/tenants/:id/*", ...tenantWorkspaceGate(ctx));
  app.route("/admin/tenants", quotasRoutes({ ...qctx, hooks }));
  app.route(
    "/admin/tenants",
    dailyLimitsRoutes({
      ...ctx,
      hooks,
      ...(deps.dailyCounter ? { counter: deps.dailyCounter } : {}),
    }),
  ); // tenant-quotas
  app.route("/admin/directory", directoryRoutes(ctx));
  app.route("/admin/tenants", tenantsRoutes({ ...ctx, hooks }));
  // CR-125 UX-S7 · điều kiện + công tắc Đối tác xác nhận. PHẢI đứng TRƯỚC packsRoutes (`use("*")` chỉ-platform áp cho mọi đường dưới nó): GET mở cho quản trị công ty mình.
  app.route("/admin/tenants", partnerConfirmRoutes({ ...ctx, hooks, hubUrl: deps.hubUrl }));
  app.route("/admin/tenants", packsRoutes({ ...ctx, hooks })); // N1 · PK-FR-05
  app.route("/admin/tenants", tenantDefaultAppRoutes(ctx)); // tenant-default-app
  app.route("/admin/tenants", templateFixesRoutes({ ...ctx, hooks, hubUrl: deps.hubUrl })); // CR-125 c5b · bật tính năng / tạo nhóm cho mẫu Thư viện
  const frozenOn = deps.frozenModules !== false;
  mountAiToolsUsage(app, { ...ctx, hooks }, frozenOn); // c16: "Dùng bởi" không theo cờ đóng băng
  if (frozenOn) mountWorkflowTools(app, { ...ctx, hooks });
  app.route("/admin/users", accessRoutes(ctx));
  app.route("/admin/users", usersRoutes({ ...ctx, hooks }));
  app.route("/admin/groups", groupsRoutes({ ...ctx, hooks }));
  app.route("/admin/app-roles", appRolesRoutes({ ...ctx, hooks })); // CR-112 · vai theo app
  app.route("/admin/external-orgs", externalOrgsRoutes({ ...ctx, hooks })); // CR-102a · com-c1
  app.route("/admin/org", orgRoutes({ ...ctx, hooks })); // M1D
  app.route("/admin/company", companyRoutes(ctx)); // CR-196 A6 · khung; A7-A9 điền
  app.route("/admin/grants", grantsRoutes({ ...ctx, hooks }));
  app.route("/admin/secrets", secretsRoutes({ ...ctx, secretKey: deps.secretKey, hooks }));
  app.route("/admin/features", featuresRoutes({ ...ctx, hooks }));
  app.route("/admin/apps", appCatalogRoutes(ctx)); // app-catalog
  app.route("/admin/feedback", feedbackAdminRoutes(ctx)); // feedback: admin lọc/đổi trạng thái/trả lời
  const tctx = {
    ...ctx,
    secretKey: deps.secretKey,
    trello: deps.trello,
    trelloFetch: deps.appEnv === "test" ? deps.trelloFetch : undefined,
  };
  app.route("/auth/feedback", feedbackUserRoutes(tctx)); // feedback: user gửi/xem của mình (mọi web proxy /auth)
  app.route("/admin/integrations/trello", trelloConfigRoutes(tctx)); // trello-config-ui: platform_admin cấu hình Trello
  app.route("/me", meAppsRoutes(ctx));
  // Cùng handler dưới `/auth/*`: mọi web đã proxy `/auth` tới admin-api (studio-web/chat-web không proxy `/me`).
  app.route("/auth/me", meAppsRoutes(ctx));
  // dify-workflows: catalog Workflow Dify + lịch sử chạy luôn mount (không phụ thuộc cờ đóng băng của engine quy trình).
  app.route(
    "/admin/workflows",
    workflowsRoutes({ ...ctx, hooks, difyConsoleUrl: deps.difyConsoleUrl }),
  );
  // commands-unfreeze: catalog lệnh (slash command gọi Dify) luôn mount; export/import (transfer) vẫn đóng băng.
  app.route("/admin/commands", commandsRoutes({ ...ctx, hooks, hub: deps.hub }));
  if (frozenOn) {
    app.route("/admin/export", exportRoutes({ ...ctx, hooks }));
    app.route("/admin/import", importRoutes({ ...qctx, secretKey: deps.secretKey, hooks }));
  }
  app.route("/admin/audit", auditRoutes({ ...qctx, hooks }));
  if (deps.internalToken)
    app.route(
      "/internal",
      internalTokensRoutes({ db: deps.db, keys: deps.keys, token: deps.internalToken }),
    );
  app.route("/admin", usageRoutes(ctx));
  app.route("/admin", usageAnalyticsRoutes(ctx)); // ADM-FR-42 · usage-analytics
  app.route("/admin", overviewRoutes(qctx));
}

export function createApp(cfg: AppConfig, deps?: AppDeps): Hono<AppVars> {
  const app = new Hono<AppVars>();

  // Tự viết thay `hono/request-id`: bản của Hono từ chối dấu "." mà spec cho phép.
  // Không bao giờ log body, Authorization, Cookie, Set-Cookie (CONVENTIONS §5).
  app.use(async (c, next) => {
    const incoming = c.req.header(REQUEST_ID_HEADER);
    const id = incoming && REQUEST_ID_RE.test(incoming) ? incoming : crypto.randomUUID();
    c.set("requestId", id);
    const t0 = performance.now();
    await next();
    c.res.headers.set(REQUEST_ID_HEADER, id);
    const actor = c.get("actor") as AppVars["Variables"]["actor"] | undefined;
    logger.info("request", {
      request_id: id,
      method: c.req.method,
      path: c.req.path,
      status: c.res.status,
      ms: Math.round((performance.now() - t0) * 10) / 10,
      ...(actor ? { tenant_id: actor.tenantId, user_id: actor.userId } : {}),
    });
  });
  app.use(
    cors({
      origin: cfg.corsOrigins,
      credentials: true,
      allowHeaders: ALLOW_HEADERS,
      exposeHeaders: [REQUEST_ID_HEADER, "Content-Disposition", "X-Config-Version"],
    }),
  );

  app.route("/health", healthRoutes(cfg));
  if (deps) mountApi(app, deps);

  app.notFound((c) => c.json(toErrorBody("NOT_FOUND", "Not found"), 404));
  app.onError((err, c) => {
    if (err instanceof AppError) {
      return c.json(toErrorBody(err.code, err.message, err.details), err.status, err.headers);
    }
    // CR-102a · com-c2: trigger chặn user ngoài lọt tới (import identity/mgmt, đường ghi chưa tự kiểm) ⇒ 422 rõ, không 500.
    if (externalGuardViolation(err)) {
      const e = extOrgError("EXTERNAL_USER_NOT_ALLOWED");
      return c.json(toErrorBody(e.code, e.message), e.status);
    }
    logger.error("unhandled", { request_id: c.get("requestId"), ...safeErrorFields(err) });
    return c.json(toErrorBody("INTERNAL_ERROR", "Internal server error"), 500);
  });

  return app;
}
