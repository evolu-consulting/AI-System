# Gắn app mới vào nền tảng AI System (cho agent của dự án khác)

Đọc file này khi bạn là agent ở một repo/app khác và phải cắm một app nghiệp vụ vào nền tảng này, giống Sổ Hợp Tác (`contracts`) và Bảng tin (`community`). Bạn chưa biết repo này. File này tự đủ để bắt đầu; mọi chỗ cần chi tiết có đường dẫn.

Cập nhật 2026-12-06 từ code nhánh `staging`. **Code thắng tài liệu khi lệch** (mục 8 liệt kê chỗ đã thấy lệch). Chỗ chưa kiểm được ghi «chưa kiểm». Đọc thêm: `CLAUDE.md` (luật làm việc), `docs/platform/architecture.md` (kiến trúc), `docs/platform/pack-boundary.md` (ranh giới gói).

## 1. Hai cách gắn

### Cách A — app là một GÓI trong repo này (cách của Sổ Hợp Tác)
Một gói = một schema Postgres riêng (tên = khoá gói, vd `contracts`) + role DB `<khoá>_rw` + RLS theo tenant + một thư mục `apps/hub-api/src/modules/packs/<khoá>/` mount vào hub-api tại `/pack/<khoá>/*` + một module trong `apps/workspace-web` (một web, một phiên, một khung chung).
Được ngay, không viết thêm: đăng nhập chung, tenant/công ty, phòng ban, quyền theo vai, menu chung, danh mục app ở Admin, trợ lý chat và tool, AI client có trần token, flow/quy trình, thông báo/mail, FileBox, góp ý.

### Cách B — app ở repo/dịch vụ riêng, gọi nền tảng qua API
App chạy ngoài (web riêng, backend riêng, DB riêng). Nền tảng chỉ biết nó như một mục trong danh mục app (`admin.app_catalog`, có URL) và nó gọi API của nền tảng bằng token của người dùng. Ví dụ gần nhất: `apps/dlc-workspace` (nhưng phần DLC của Rowan cũng có một gói trong repo — xem `docs/platform/dlc-integration.md`; nó chủ yếu nói ai sở hữu đường nào, không phải khuôn tích hợp).
Dùng chung đăng nhập, dữ liệu chung (CDM), schema/DB và việc nền tảng phải làm cho app ngoài: xem `docs/platform/app-ngoai-auth-du-lieu.md`.
**Giới hạn thật của cách B hôm nay** (đã kiểm trong code):
- Không có «đăng ký app ngoài» tự phục vụ. SSO chỉ cho tập app cố định: `WEB_APPS = ["admin","chat","studio","contracts","community","stitch"]` (`packages/contracts/src/auth.ts:27`). App ngoài muốn SSO phải để nhóm nền tảng sửa enum này.
- `/mcp` của hub-api không dùng JWT người dùng; nó dùng token gắn với một job agent (`apps/hub-api/src/modules/mcp/mcp.routes.ts`, `mcp.service.ts`). App ngoài không tự gọi `/mcp` được.
- Không có API key theo app/dịch vụ. Gọi API bằng Bearer JWT của người dùng đã đăng nhập (hub-api kiểm bằng `JWT_PUBLIC_KEY`, `apps/hub-api/src/lib/auth.middleware.ts`) — chưa kiểm có đường token máy-máy nào khác.

### Quy tắc chọn
| Nếu app… | Chọn |
|---|---|
| dùng dữ liệu theo công ty, có vai/quyền, cần chat trợ lý đọc dữ liệu, flow duyệt, thông báo, FileBox | **A** |
| chịu được đi theo nhịp phát hành, luật và e2e của repo này | **A** |
| đã có sản phẩm hoàn chỉnh, DB riêng, đội riêng, chỉ cần «có mặt» trong danh mục app và dùng đăng nhập | **B**, và chấp nhận mục 4 |
| cần tự quyết lịch phát hành/ngôn ngữ/stack khác (không phải Bun + TS + Postgres + React) | **B** |

**Khuyến nghị mặc định: A** cho mọi app nghiệp vụ mới có dữ liệu theo công ty. Chọn B chỉ khi buộc phải tách repo; khi đó đừng cố bắt chước tính năng nền tảng (quyền, RLS, chat) trong app riêng — hãy hỏi nhóm nền tảng mở cổng còn thiếu trước.
Cắt giữa chừng: viết A theo khuôn «gói tách được» (mục 5) thì sau này tách thành dịch vụ riêng không phải viết lại (`pack-boundary.md` dòng đầu).

## 2. Bản đồ nền tảng cho app

| Việc | Nền tảng cho gì | Điểm vào (file/endpoint) |
|---|---|---|
| Đăng nhập, SSO | Một phiên cho mọi module trong `workspace-web` (header `X-App: contracts`, cookie `ai_rt_contracts`). Module mới trong web này KHÔNG cần SSO riêng. Chuyển sang web khác: `POST /auth/sso/code`, `POST /auth/sso/redeem` | `apps/admin-api/src/modules/auth/sso/sso.routes.ts`; `packages/contracts/src/auth.ts` |
| Tenant = công ty | Mọi bảng gói có `tenant_id`; hub chỉ nhận tenant từ token | `packages/db/src/pack-scope.ts` (`withPackScope`), `kit/adapters/pack-uow.ts` |
| Phòng ban, người | Group phòng ban + hồ sơ người; gói đọc qua cổng kit | `kit/public.ts`: `companyGroups`, `departmentsOfUsers`, `peopleReader`, `internalMembersOfGroups`, `workDirectoryOf` |
| Quyền theo gói | 3 feature `<khoá>-read/-write/-admin`, cấp qua Group, **không cấp user lẻ** (hub bỏ qua grant user) | `packages/contracts/src/packs.ts`; guard `kit/adapters/pack-guard.middleware.ts` (`packGuard(view, key, "read"\|"write"\|"admin")`) |
| Vai theo app | Bảng `admin.app_roles` (tenant, pack, key, mức, group 1–1); lưu vai ⇒ biên dịch một chiều xuống Group + grant + NOTIFY. Hub không đọc bảng vai | ADR-0033 (cả hai file cùng số: `0033-rbac-layer-app-roles.md`, `0033-app-roles-source-of-truth.md`); `apps/admin-api/src/modules/app-roles/`; migration `packages/db/migrations/0030_app_roles.sql` |
| Bật gói cho công ty | Một lệnh tạo entitlement + 3 Group vai + grant + agent + NOTIFY | `PUT /admin/tenants/:id/packs/:k?level=` (platform_admin) — `apps/admin-api/src/modules/packs/packs.service.ts` `enablePack` |
| Danh mục app (switcher, SSO đích) | Bảng `admin.app_catalog` (key, tên, icon, url, `required_feature`, sso, audience) | `GET /me/apps`; `POST/PUT /admin/apps` (platform_admin); seed `apps/admin-api/src/modules/app-catalog/app-catalog.seed.ts`; contract `packages/contracts/src/app-catalog.ts` |
| Menu chung, ẩn/hiện module | `GET /pack/me` (ETag, 0 SQL khi nóng) + sự kiện `config.changed` trên `/me/stream`; web đọc qua OpenFeature | `apps/workspace-web/src/platform/features/`; `apps/hub-api/src/modules/capabilities/` |
| Xem trước «công ty thấy gì» | Manifest dữ liệu của app | `packages/contracts/src/app-manifest/` (`APP_MANIFESTS`); admin `/apps/<key>` |
| RLS | `packs.install(k)` + `packs.secure_table(k, t)`: ENABLE + FORCE RLS, policy `tenant_id = app.tenant_id` | `packages/db/migrations-packs/0001_kit.sql` |
| Agent Hub, trợ lý chat | Một trợ lý chung `assistant`; gói thêm **tool** vào registry, trợ lý gọi qua `/mcp` | `kit/adapters/pack-tools.registry.ts`, `kit/application/pack-tools.ports.ts` (`PackToolDef`); `apps/hub-api/src/modules/mcp/pack-tools.provider.ts`; danh sách tool của trợ lý ở `apps/hub-api/seed/agents.yaml` (`assistant.runtime_options.pack_tools`) |
| Agent riêng của gói | Gói khai agent ở `packs.pack_agents`; bật gói ⇒ cấp cho 3 Group vai | `packages/db/migrations-packs/0005_pack_agents.sql` (`packs.grant_agents`) |
| AI client (gọi model có trần) | Gói KHÔNG gọi nhà cung cấp AI trực tiếp; dùng AI client chung (usage + trần token/ngày/tenant + bucket/phút) | `apps/hub-api/src/lib/ai-client/`; danh sách tính năng `AI_FEATURES` ở `ai-client.env.ts`; env `AI_PROVIDER`, `AI_PROVIDER_<FEATURE>`, `AI_TENANT_DAILY_TOKENS` |
| Flow/quy trình | Engine chạy flow theo **sự kiện của app** (`events[]` trong manifest) + node của app (`module:new`). Mô hình: `docs/platform/flow-model.md`, ADR-0038. Khe cũ (ADR-0035/0036) bị thay nhưng kiểm tra còn (mục 8) | `packages/contracts/src/app-manifest/`; `kit/application/flow-events.ports.ts`; mẫu `community/adapters/flow-ports.ts`, `packs/community-flow.mount.ts` |
| Thông báo, chuông, mail | `Notifier.enqueue` trong tx gói (cùng commit, dedup theo khoá); chuông chung; mail tắt/bật bằng `HUB_NOTIFY_MODE` | `kit/application/notify.ts`, `kit/adapters/pack-bell.ts`; chưa có tài liệu riêng; công tắc mail `HUB_NOTIFY_MODE` ghi ở `deploy/env-contract.json` |
| FileBox | Bảng `files` mỗi gói (org = `t_<tenant>`) + client FileBox tiêm sẵn | `kit/adapters/pack-files.filebox.ts` (`PackFileboxClient`), `pack-files.routes.ts` (`packFilesRoutes`), `packs/packs.filebox.ts` |
| Góp ý về app | Người dùng gửi/xem góp ý; admin xử lý. `app` là chuỗi khoá app | `/auth/feedback*`, `/admin/feedback*`; `packages/contracts/src/feedback.ts` |
| Menu «Việc cần làm» + số đếm | Gói đăng ký nguồn mục hàng việc | `kit/adapters/pack-nav-registry.ts` (`packNavRegistry`), `GET /pack/nav` |
| Theo dõi vận hành (ops-watch) | Kiểm khe thiếu adapter/def, tenant lệch add-on | ADR-0036/0044 nói có; vị trí code «chưa kiểm» |

## 3. Cách A — checklist theo thứ tự

Khuôn để chép: **`pkdemo`** là gói nhỏ nhất, đủ lớp (`apps/hub-api/src/modules/packs/pkdemo/`, `packages/db/migrations-pack-pkdemo/`). Nó chỉ chạy ở dev/test (`devOnly: true`, `pkdemoEnabled`); gói thật không có cờ này. Cho flow/thông báo/FileBox/duyệt đối tác xem `packs/community/` (mount: `community.mount.ts`) và `packs/contracts/`.
Nơi đã nối app hiện có: `apps/hub-api/src/modules/packs/packs.mount.ts` (`mountPacks`) là «điểm nối duy nhất» — sửa file này là việc của nhóm nền tảng; xin trước (mục 5, luật 8).

Mỗi bước: **việc** → **lệnh** → **bằng chứng**. Không bước nào dùng `--no-verify`. Chạy `bun run check` MỘT lần cuối cùng, không từng bước.

### Bước 0 — Chốt đầu vào
Trả lời mục 7 trước. Chạy Intake theo `CLAUDE.md` mục 3 (tách ý, `bun run spec:find "<câu>"`). Sinh CR + spec Delta (`docs/specs/<lát>/`), mỗi kịch bản có `[test: …]`. `bun run openspec:check` sạch trước khi code.

### Bước 1 — Khoá gói và schema (migration gói)
- Khoá gói: `^[a-z][a-z0-9_]{1,20}$`, không trùng `public/admin/hub/drizzle/packs/notify`, không `pg_` (`packages/contracts/src/packs.ts` `PackKeySchema`). Khoá = tên schema = tiền tố role `<khoá>_rw`. Khoá feature là `<khoá>-read|write|admin` (dấu `_` đổi thành `-`).
- Tạo `packages/db/migrations-pack-<khoá>/0001_init.sql` + `meta/_journal.json` theo `migrations-pack-pkdemo/`. Mở đầu `SELECT packs.install('<khoá>');` rồi `--> statement-breakpoint` giữa các câu.
- Mỗi bảng: `tenant_id uuid NOT NULL`; bảng cha `UNIQUE (id, tenant_id)`; bảng con FK kép `(cha_id, tenant_id)`; cuối cùng `SELECT packs.secure_table('<khoá>', '<bảng>');` (bật RLS + FORCE, policy theo tenant, grant S/I/U/D cho `<khoá>_rw`). Hàm/view thêm: tự `GRANT … TO <khoá>_rw` (kiểm: `rls-packs.int.test.ts`).
- Đánh số: **mỗi gói một bộ số riêng từ 0001**, bảng theo dõi `__drizzle_migrations_pack_<khoá>`. Migration chỉ được nhắc schema của chính gói, `packs.install`, `packs.secure_table`, `pg_catalog` (`bun run check:pack-sql`; nợ cũ nằm trong `KNOWN_DEBT` của `tools/scripts/src/check-pack-sql.ts` — vi phạm mới là đỏ). Migration hub (`packages/db/migrations-hub/`) đánh số chung toàn repo: **xin nhóm nền tảng cấp số trước**, `when` trong journal phải lớn hơn mọi `when` đã có.
- Đăng ký: thêm một dòng vào `PACK_DIRS` ở `packages/db/src/migrate-packs.ts` (`devOnly: false`) — file chung, xin phép.
- Bằng chứng: `bun run check:pack-sql`; int test RLS chéo tenant (bước 11).

### Bước 2 — Contract dùng chung
- Kiểu + zod của request/response đặt ở `packages/contracts/src/pack-<tên>/` (mẫu `pack-community/`, `pack-contracts/`); thêm export trong `packages/contracts/package.json` theo cách các gói cũ làm (chưa kiểm cú pháp `exports`). Chỉ zod + kiểu, không I/O (luật `contracts-only-zod`).
- Bằng chứng: `bun run check:contract-name`, `bun run check:error-codes`, unit test zod.

### Bước 3 — Hub-api: gói + mount
- Tạo `apps/hub-api/src/modules/packs/<khoá>/` theo 3 lớp `domain` (thuần) → `application` (use case + `ports.ts`) → `adapters` (repo, `*.routes.ts`, `*.tools.ts`). Mẫu code: `pkdemo.routes.ts` (`packGuard` read cho GET, write cho POST; body không mang tenant/user; `:id` lạ ⇒ 404).
- `<khoá>.mount.ts`: `createPackUow(db, KEY, repos)` + route; chỉ chạm bảng của mình qua `PackUow`.
- `public.ts` của gói: chỉ cổng, kiểu, hàm dựng mount, luật thuần (mẫu `packs/community/public.ts`). Module khác chỉ được import file này.
- Nối vào `packs.mount.ts` (xin nhóm nền tảng, hoặc làm theo hướng dẫn của họ): một dòng `app.route(`${PACK_PREFIX}/<khoá>`, …)` như `mountContracts`. Các thứ gói cần từ ngoài (múi giờ, config, egress) được **tiêm** ở đây qua port gói tự khai — gói không import module hub khác.
- Bằng chứng: `bun run check:boundaries` (< 1 s), `bun run depcruise`, unit + int của file mới. `verifyPackModules` lúc hub khởi động sẽ ném nếu node khai mà thiếu binding.

### Bước 4 — Quyền, vai, bật gói
- Quyền: gán `packGuard(view, KEY, "read"|"write"|"admin")` đúng từng route. Ghi ⇒ `write`; cấu hình/duyệt ⇒ `admin`. Mức cộng dồn ở UI (Xem = read; Sửa = read+write; Quản trị = cả ba) nhưng backend kiểm từng action độc lập (`kit/domain/pack-access.rules.ts`).
- Vai mặc định: `PUT /admin/tenants/:id/packs/<khoá>` tự tạo 3 Group `<khoá>-owner/-editor/-viewer` (nhãn Toàn quyền / Nhân viên / Chỉ xem) + grant + NOTIFY. Vai tuỳ biến: màn Phân quyền → `/admin/app-roles*`. Admin app-roles có hạn chế «chỉ gói nghiệp vụ» (ADR-0033) — gói mới có xuất hiện đủ trong màn đó không là «chưa kiểm»; thử bằng int test kiểu `apps/admin-api/src/modules/app-roles/app-roles.service.int.test.ts`.
- Đối tác (user ngoài): mặc định KHÔNG vào gói. Chỉ mở nếu app thật sự cho đối tác, qua bảng mặt API `PACK_SURFACES` / `EXTERNAL_SURFACES` ở `kit/domain/pack-surface.rules.ts`, `external-access.rules.ts` (ADR-0044). Hỏi nhóm nền tảng trước.
- Bằng chứng: int test quyền có ca «người được giao, không phải người tạo dữ liệu» (luật N2) + ca đối tác bị chặn.

### Bước 5 — Danh mục app Admin và manifest dữ liệu
- Mục danh mục: hàng `admin.app_catalog` với `key` (`^[a-z0-9-]{2,32}$`), `name {vi,en}`, `icon`, `required_feature` = `<khoá>-read`, `sso`, `audience`, `url`. Cách làm: thêm vào `DEFAULT_APPS` trong `app-catalog.seed.ts` + `APP_URL_<KEY>` ở `AppUrlEnv`/`seedUrlsFromEnv` (cùng file), hoặc platform_admin tạo qua `POST /admin/apps`. App nằm trong `workspace-web` thì URL = URL web gộp.
- Manifest dữ liệu: tạo `packages/contracts/src/app-manifest/<khoá>.manifest.ts` (mẫu `community.manifest.ts`, kiểu `AppManifest` ở `manifest.ts`): `levelFeatures` (read/write/admin → khoá feature), `nav` (mục menu, mức, `partner`), `events` (xem bước 8), `nodes` (`nodesOfApp(MODULES, "<khoá>")`). Thêm vào `APP_MANIFESTS` ở `app-manifest/index.ts`. Admin `/apps/<key>` và xem trước dùng file này.
- Bằng chứng: `bun run check:app-slots`, `bun run check:app-events` (mục 8 nói vì sao cả hai), `preview.test.ts` kiểu `packages/contracts/src/app-manifest/preview.test.ts`.

### Bước 6 — Web: module trong `workspace-web`
- `apps/workspace-web/src/modules/<khoá>/manifest.ts` (mẫu `modules/community/manifest.ts`, kiểu `ModuleManifest` ở `src/shared/kernel/module-manifest.ts`): `key`, `basePath = basePathOf(key)` (= `/<khoá>`), `home`, `requires: { pack: "<khoá>", action: "read" }`, `groupLabelKey`, `order`, `nav[]` (`to`, `labelKey`, `icon`, `cap`…), `accountMenu`. Nhãn nghiệp vụ, không từ kỹ thuật.
- Thêm một dòng vào `MODULES` ở `apps/workspace-web/src/shell/modules.ts` («Thêm app = thêm một dòng ở đây»). Shell chỉ đọc manifest.
- Route file-based TanStack: `apps/workspace-web/src/routes/_authed/<khoá>.tsx` (mẫu `community.tsx`) + thư mục `_authed/<khoá>/`. Trang nạp lười (`import()`), module tắt = không DOM/route/chunk.
- Cổng tính năng: FeatureGate đọc `/pack/me` (`apps/workspace-web/src/platform/features/index.ts`); chỉ import qua file này. Server vẫn fail-closed.
- i18n: một namespace riêng, **không trùng khoá** với module khác: `packages/i18n/locales/<khoá>/{vi,en}.json` (cách nạp vào web: theo `modules/community/i18n`, chưa kiểm chi tiết). Bằng chứng: `bun run i18n:check`, `bun run check:i18n-terms`, `check:i18n-unused --strict`.
- Giao diện: theo shell chung (`Btn`, dialog chung, token màu; `docs/current/web/giao-dien-chung.md`, `mobile.md`). Mọi chữ, trạng thái, lý do, ai làm bước kế phải hiểu được bởi người dùng thật (luật G3).
- Luật depcruise web (6 luật mức error, ADR-0034): không import chéo module; shell chỉ đọc manifest; domain thuần; ui không gọi adapters. Bằng chứng: `bun run depcruise`, `bun run check:ui-kit`, unit `manifest.test.ts` (mẫu `modules/community/manifest.test.ts`).
- Module có đối tác ngoài: cách ly ở route + chunk (xem `routes/_authed/contracts.tsx` cổng gói). Ngoài phạm vi nếu không có đối tác.

### Bước 7 — Trợ lý chat và tool MCP
- Tool: `PackToolDef` (`kit/application/pack-tools.ports.ts`): `pack`, `name = <khoá>-<việc>` (≤ 32, dạng `ProcessKey`), `description` (model đọc câu này — viết rõ), `params`, `side_effect`, `action: "read"|"write"`, `run(ctx, args)` chạy trong tx gói với danh tính người gọi (RLS thật). Đăng ký ở mount: `n2.tools.register(t)` như `pkdemo.mount.ts`; tool của hợp đồng làm mẫu: `mountAssistantTools` ở `packs.mount.ts`.
- Luật hiện: `/mcp` chỉ thấy tool KHÔNG `side_effect`, gói bật cho tenant, người gọi có quyền gói (`pack-tools.provider.ts`). Hành động thật (ghi, gửi) chỉ qua stage `real_action` sau duyệt. Token chat (Dify) chỉ nhận tool `action: read`.
- Cho trợ lý chung thấy tool: thêm tên vào `assistant.runtime_options.pack_tools` ở `apps/hub-api/seed/agents.yaml` (file nền tảng, xin) rồi `hub:seed`. Studio sửa agent thì seed không đè trường đã đổi. Muốn agent riêng: khai `packs.pack_agents` qua migration của nền tảng (pack migration chạm `packs.pack_agents` bị `check:pack-sql` coi là vi phạm mới — «chưa kiểm cách chuẩn»).
- Nhãn bản ghi đang xem cho khối ngữ cảnh: `recordLabelRegistry`/`ContextLabeler` ở kit (mẫu `contracts/context.mount.ts`).
- Bằng chứng: unit tool + int `pack-tools.provider.test.ts` kiểu; `pack-tools-check.test.ts` (`apps/hub-api/src/modules/studio/agents/`) bắt tool trùng catalog.

### Bước 8 — Flow/quy trình (nếu app có duyệt)
- Mô hình hiện hành là **sự kiện của app**, không phải khe (ADR-0038, `docs/platform/flow-model.md`). Khai `events[]` trong manifest (`AppEventDecl`: `key` dạng `thuc_the.viec`, `facts`, `outcomes` ≥ 1, `decides`, `required`, `defaultFlowKey` khi `required`). App phát sự kiện qua cổng engine của kit (`flowEngine`, `shadowEmit`, `kit/application/flow-events.ports.ts`) và đăng ký `FactsReader` + `OutcomeHandler` lúc mount (mẫu `community/adapters/flow-ports.ts`; chi tiết gọi phát sự kiện «chưa kiểm»).
- Flow mặc định của sự kiện `required` phải có trong seed thư viện (migration hub có `trigger`) — xin số migration hub.
- Node riêng của app: `bun run module:new <app> <node>` dựng `packages/contracts/src/modules/<app>/<node>/node.ts` + test, cập nhật `module.ts`, sinh `index.generated.ts`. Rồi tự viết `binding.ts` ở `apps/hub-api/src/modules/packs/<app>/nodes/<node>/` (đường dẫn thật; script in thiếu `modules/` — mục 8) và panel tuỳ chọn ở `apps/admin-web/src/features/processes/modules/`.
- Bằng chứng: `bun run check:modules` (+ lúc hub khởi động `moduleRegistry.verify`, mã `MOD_*`), `bun run check:app-events`, `bun run check:app-slots`, int engine kiểu `community-flow.mount.int.test.ts`. Chạm engine `processes` ⇒ thêm `bun run test:frozen` và `bun run dlc:check`.
- Không sửa module đóng băng (`docs/platform/modules.md`).

### Bước 9 — Thông báo, FileBox, AI
- Thông báo: dùng `Notifier` trong cùng tx với lệnh ghi (kit `notify.ts`), `dedup_key` để gửi lại vô hại; link bắt đầu bằng `/`. Chuông chung hiển thị; mail chỉ khi `HUB_NOTIFY_MODE=live`.
- FileBox: mount `packFilesRoutes` giống `pkdemo` (T5f) hoặc `community/adapters/files.routes.ts`; byte tệp qua `PackFileboxClient`. Giới hạn trong bảng `files` (≤ 20 MiB mỗi tệp theo CHECK).
- AI: thêm `"<khoá>.<tính năng>"` vào `AI_FEATURES` (`ai-client.env.ts`), gọi qua AI client chung (usage + trần). Không gọi Anthropic/Claude trực tiếp. Test không bao giờ gọi AI thật (`APP_ENV=test` ⇒ `off`).

### Bước 10 — Seed, onboard công ty, env triển khai
- Onboard một công ty: file `deploy/tenants/<tenant>.yaml` có `packs: [<khoá>]`, `addons: [...]`, `users`, `departments` (mẫu `deploy/tenants/evolu.yaml`, schema `apps/admin-api/src/modules/tenant-onboard/adapters/onboard.schema.ts`); chạy `tenant-onboard.cli.ts --file … --actor <uuid> --password-env …` (mật khẩu từ biến môi trường, KHÔNG ghi vào repo).
- **Cấu hình công ty phải đủ (luật D7):** gói bật + vai gán + người trong Group + flow mặc định + agent/tool + brand. Một công ty demo thiếu bất kỳ cái nào = chưa xong. Dữ liệu demo/stg: theo `tools/hub-dev/src/demo-packs.ts` và `deploy/stg-test/stg-seed.ts` (gán `contracts-*`; gói mới thêm tương tự).
- Env: chỉ **tên biến mới** của bộ triển khai vào `deploy/env-contract.json` + `gen-env.sh`/`env.template`/`docker-compose.yml` của `deploy/prod-sohoptac2` và `deploy/stg-test`; kiểm `bun run check:env-contract`. Không ghi giá trị bí mật vào repo. Biến theo gói đặt tên `<KHOÁ>_…` (mẫu `COMMUNITY_WEB_URL`, `COMMUNITY_SWEEP`).
- Không deploy prod: cần người dùng đồng ý từng lần (`CLAUDE.md` mục 2).

### Bước 11 — Test và e2e hành trình
- Tầng rẻ trước (luật N1): unit (luật thuần) → int (quyền, RLS, SQL; **mỗi bảng mới có ca chặn đọc chéo tenant**, kiểu `packages/test-kit/src/rls-packs.int.test.ts`) → e2e hành trình.
- e2e: mỗi bước do **đúng vai làm, khác người tạo** (luật N2), đặt trong `e2e/<nhóm>/` (xem `e2e/community-web`, `e2e/contracts-web`). Chỉ dùng `[test: …]` thật trong spec.
- Trong lát: chỉ unit + int của file đổi; `tsc` một lần; không chạy e2e toàn bộ (luật N3). Test nặng chạy ở evotest: `powershell -File deploy/evotest/run-tests.ps1 -Step int -Filter "<đường dẫn>"`.
- Cuối lát: `bun run check:boundaries`, `bun run check:modules`, `bun run openspec:check`; cuối đợt: `bun run check`.

## 4. Cách B — checklist

Nhớ giới hạn ở mục 1. Mỗi dòng ghi «chưa kiểm» là việc phải xác nhận với nhóm nền tảng.
1. **Danh mục app:** nhờ platform_admin tạo hàng `admin.app_catalog` (`POST /admin/apps`): `key`, `url` HTTPS của app, `required_feature` (null ⇒ mọi người; hoặc một feature công ty bật), `sso`. Người dùng sẽ thấy app trong switcher (`GET /me/apps`).
2. **Đăng nhập/SSO:** hai lựa chọn thật. (a) Người dùng đăng nhập ngay trên app của bạn bằng đăng nhập của admin-api (đường `/auth/*`, kèm `X-App`, nhưng `X-App` phải ∈ `WEB_APPS` — nên cần nhóm nền tảng thêm khoá app của bạn; chưa kiểm luồng cookie cho origin khác). (b) Nhận mã SSO: web nguồn gọi `POST /auth/sso/code {app}`, app đích đổi `POST /auth/sso/redeem` (cần `X-App` ∈ `WEB_APPS`, `Origin` khớp URL catalog). Cả hai đều cần nhóm nền tảng thêm app vào enum — không tự làm trong repo của bạn.
3. **Token và gọi API:** Bearer JWT người dùng (chứa `sub`, `tid`, `role`, `kind`); hub kiểm bằng khoá công khai. Tenant luôn lấy từ token, không từ body. Hub tra trạng thái tài khoản từ cache cấu hình (khoá/thu hồi hiệu lực ≤ 5 s). Không có API key máy-máy (chưa kiểm).
4. **Ánh xạ tenant/công ty:** dùng `tenant_id` trong token làm khoá công ty ở DB của bạn; lưu `user_id` (uuid) chứ không email. Công ty mới: onboard bằng YAML (bước 10 của cách A) trước khi app bạn thấy được.
5. **Quyền:** lấy `GET /pack/me` (hoặc feature do admin cấp cho `required_feature`) để biết người dùng được làm gì; kiểm lại ở backend của bạn mọi lần. Không sao chép bảng quyền sang DB của bạn.
6. **Tool/agent cho trợ lý:** hôm nay tool chỉ vào trợ lý qua `PackToolRegistry` trong hub-api (gói) hoặc workflow Dify qua `agents.yaml`; app ngoài không tự đăng ký MCP tool. Nếu bắt buộc: viết một gói mỏng trong repo này chỉ làm cầu (tool gọi API của app bạn, qua port egress tiêm ở `packs.mount.ts`) — cần nhóm nền tảng duyệt.
7. **Sự kiện/webhook:** nền tảng không có webhook ra cho app ngoài (chưa kiểm). Webhook vào đã có cho ký số (`mountEsignWebhook`, trước JWT) — đừng bắt chước nếu chưa thoả luận.
8. **KHÔNG làm:** tự sinh JWT; lưu mật khẩu người dùng; tự tạo bảng người dùng/công ty/vai song song (vi phạm «một nguồn sự thật», G1); đọc DB của nền tảng trực tiếp; gọi nhà cung cấp AI bằng khoá riêng cho người dùng nền tảng (qua AI client để có trần/usage); bắt chước giao diện khác shell; đưa bí mật vào repo; gọi `/mcp`.

## 5. Luật bắt buộc

1. **Ranh giới sở hữu:** chỉ sửa gói và module của app mình. Không sửa gói/module khác (`packs/<gói khác>/**`, `modules/<khác>/**`). Chỗ chung (`packs.mount.ts`, `migrate-packs.ts`, `agents.yaml`, `app-catalog.seed.ts`, `app-manifest/index.ts`, `shell/modules.ts`, `WEB_APPS`) — sửa đúng dòng của mình, diff nhỏ, báo trước.
2. **Module đóng băng không mở** (`docs/platform/modules.md`): `processes` route chat-web, `rooms`, `sources`, `kh`, admin workflows/transfer… Muốn tính năng ⇒ thêm vào kit/gói, không mở lại.
3. **DLC là của Rowan** (`docs/platform/dlc-integration.md`): không sửa, không test code DLC; chỉ giữ cửa tích hợp (`bun run dlc:check`).
4. **Không import chéo gói** trừ `public.ts`; gói chỉ qua `packs/kit/public.ts`. Gói không import module hub (`runs`, `agents`, `config`…) ở bất kỳ lớp nào; chỉ dùng `lib/auth.middleware`, `lib/ai-client/*`, `lib/errors|http|logger|loop|redis`, `@ai/contracts`, `@ai/db` (index). Nền tảng không import ruột gói (`platform-no-pack-internals`). Cần dữ liệu gói khác ⇒ port tự khai + tiêm ở `packs.mount.ts` (ADR-0031).
5. **Một nguồn sự thật (G1):** quyền ở `admin.features/groups/grants` (vai là lớp biên dịch); người/công ty ở bảng nền tảng; không sao chép sang bảng của gói.
6. **RLS cho mọi bảng mới** (`packs.secure_table`), kèm test chặn đọc chéo tenant. Không `BYPASSRLS`, không chạy bằng superuser (`apps/hub-api/src/lib/db-guard.ts` từ chối).
7. **Không bí mật trong repo:** không `.env` thật, mật khẩu, khoá API, token; mật khẩu onboarding qua biến môi trường.
8. **Hỏi trước:** thêm thư viện/dịch vụ trả tiền, đổi contract đã chốt, đụng điểm nối chung, deploy prod, push, merge `main`, xoá nhánh/worktree. Bị hệ thống quyền từ chối ⇒ dừng và báo, không đi đường vòng.
9. **Nhãn theo nghiệp vụ** (G3): không lộ khoá kỹ thuật (`pack`, `entitlement`, `RLS`…) trên UI; màn hình nói trạng thái, lý do, ai làm bước kế. Ít chữ.
10. **Xong = e2e hành trình thật xanh + đã soát UI góc người dùng** (G4). Thiếu một trong hai ⇒ nói «chưa xong».
11. **Test quyền có ca «người được giao ≠ người tạo»** (N2); lỗi sửa bằng test đỏ trước (N8); hiệu năng: SQL theo tập, không vòng theo hàng (N7).
12. Giữ file ≤ 400 dòng, hàm ≤ 50, component ≤ 200; commit có test cùng commit; format/lint chỉ file đổi (Biome).

## 6. Định nghĩa «xong» và smoke tối thiểu

App coi là đã gắn khi đủ **tất cả**:
- [ ] `packs.registry` có khoá gói; migration gói chạy sạch lần 1 và lần 2 ra 0 migration mới.
- [ ] Mọi bảng có RLS + test chéo tenant xanh; role `<khoá>_rw` không có quyền trên `hub`/`admin`.
- [ ] Bật gói cho công ty ⇒ có 3 Group vai, grant, mục trong danh mục app; tắt ⇒ app biến khỏi menu ≤ vài giây (`config.changed`).
- [ ] Hub khởi động không báo `MOD_*`; `check:modules`, `check:app-slots`, `check:app-events`, `check:boundaries`, `depcruise`, `check:pack-sql`, `openspec:check` xanh; `bun run check` xanh một lần.
- [ ] Web: module hiện đúng theo gói/quyền; module tắt không có route/chunk; có nhãn tiếng Việt + tiếng Anh; điện thoại dùng được.
- [ ] Trợ lý gọi được ít nhất một tool chỉ đọc của app theo quyền + RLS của người hỏi (và không lộ dữ liệu công ty khác).
- [ ] Công ty demo có cấu hình đủ (gói, vai, người, flow mặc định nếu có, tool).
- [ ] e2e hành trình với ≥ 2 vai khác nhau xanh; đã soát UI góc CEO/sale.

Smoke tối thiểu (tay hoặc script, mỗi lần phát hành staging — theo `deploy/stg-test/e2e-smoke.ps1`):
1. Đăng nhập admin công ty ⇒ `GET /pack/me` có `packs.<khoá>` với mức đúng, ETag lặp lại ⇒ 304.
2. Mở `/<khoá>` ở `workspace-web` bằng nhân viên đủ quyền ⇒ trang hiện; bằng người chỉ `read` ⇒ nút ghi bị khoá kèm lý do; bằng người không quyền ⇒ ẩn/403 gọn.
3. Tạo một bản ghi bằng vai A; vai B (người được giao) xử lý bước kế; vai C công ty khác không thấy.
4. Hỏi trợ lý một câu cần tool của app ⇒ trả lời có số liệu thật, không hiện dữ liệu công ty khác.
5. Chuông nhận một thông báo; tải tệp lên FileBox và tải lại được.
6. Góp ý: người dùng gửi một góp ý với `app=<khoá>` ⇒ admin thấy.

## 7. Hỏi trước khi làm — dự án khác phải mang theo

1. **Khoá app** (`^[a-z0-9-]{2,32}$`, dùng cho catalog/URL `/<khoá>`) và **khoá gói/schema** (`^[a-z][a-z0-9_]{1,20}$`). Thường trùng nhau (không `_` ở khoá app).
2. **Cách A hay B** và lý do (mục 1).
3. **Vai và mức:** những vai nào (mặc định Toàn quyền/Nhân viên/Chỉ xem), việc nào cần `read`/`write`/`admin`; có vai tuỳ biến không; có đối tác (user ngoài) dùng không.
4. **Danh sách tính năng nền tảng cần:** trợ lý/tool (những tool nào, chỉ đọc?), flow/duyệt (sự kiện nào, kết quả nào, ai duyệt), AI client (tính năng nào, model nào), thông báo/mail, FileBox, góp ý, đối tác ngoài.
5. **Dữ liệu:** bảng nào, bảng nào chứa thông tin khách (cần Opus soát RLS), có dữ liệu cũ phải chuyển không (cần backfill + dry-run).
6. **Số migration:** gói tự đánh số từ 0001; migration hub cần bao nhiêu (xin cấp số trước).
7. **Môi trường:** biến env mới, URL staging/prod của web, có job nền (sweeper) không.
8. **Công ty đầu tiên** (tenant key, người, phòng ban) và **ai là chủ** của app ở phía họ.
9. **Điểm nối chung phải sửa** (`packs.mount.ts`, `PACK_DIRS`, `agents.yaml`, `shell/modules.ts`, catalog seed, `WEB_APPS`) — ai sửa và ai duyệt.

## 8. Chỗ tài liệu lệch code (code thắng)

- **Khe vs sự kiện flow.** ADR-0035/0036 (khe + `FlowSlotAdapter`, `docs/current/admin/cau-hinh-app.md` mục «App phải khai báo khe») bị ADR-0038 thay bằng sự kiện app (`AppManifest.events`; `AppSlotDecl` ghi `@deprecated`). Nhưng `bun run check:app-slots` vẫn nằm trong `bun run check` và đỏ nếu app có 0 khe hoặc không có khe luôn bật; `check:app-events` đòi ≥ 1 sự kiện. Hôm nay app mới phải thoả **cả hai** tới khi nền tảng gỡ khe (lát R1).
- `docs/INDEX.md` ghi flow-model/CR-122 «chưa code»; code đã có `events`, `nodes`, `module:new`, `check:app-events`.
- **Community không còn là gói riêng** (ADR-0044): quyền của Bảng tin = `contracts-*` + add-on `contracts-community`; `/pack/community/*` là «mặt API» do gói `contracts` sở hữu (`PACK_SURFACES`). `docs/platform/modules.md` (dòng CR-102), `pack-boundary.md`, `docs/current/admin/ung-dung-quyen.md` vẫn nói gói `community` có feature `community-*`. Catalog seed vẫn có app `community` với `requiredFeature: contracts-community`. Schema `community` và `migrations-pack-community` vẫn tồn tại. Khuôn tham chiếu cho gói mới: dùng cấu trúc `community` (gói độc lập) nhưng đừng bắt chước cách gộp vào `contracts`.
- `ung-dung-quyen.md` ghi hướng «vai là nguồn: chưa code»; code đã có `admin.app_roles` (migration `0030_app_roles.sql`) và `/admin/app-roles*`.
- `bun run module:new` in đường dẫn `apps/hub-api/src/packs/<app>/nodes/<node>/binding.ts` và `apps/admin-web/src/modules/<app>/<node>/Panel.tsx`; đường dẫn thật theo `architecture.md` là `apps/hub-api/src/modules/packs/<app>/nodes/<node>/binding.ts` và `apps/admin-web/src/features/processes/modules/` (`tools/scripts/src/module-new.ts:41-42`).
- Hai file ADR cùng số 0033 (`0033-rbac-layer-app-roles.md`, `0033-app-roles-source-of-truth.md`): cả hai Accepted, nói cùng quyết định (vai biên dịch xuống feature-grant).
- `docs/platform/README.md` còn nói «clone AI-System, mgmt-app, gói lấy từ mgmt-app»; hiện `reference/mgmt-app-contracts/` chỉ là mã tham chiếu, không phải nguồn chạy.

## 9. Việc chưa kiểm (đọc trước khi tin)

- Cú pháp thêm export contract vào `packages/contracts/package.json` cho thư mục mới.
- Cách nạp namespace i18n mới vào instance i18next của `workspace-web` (theo `modules/community/i18n`).
- Màn Phân quyền (`/admin/app-roles*`) có nhận gói mới hay chỉ danh sách gói cố định.
- Cách chuẩn khai agent của gói (`packs.pack_agents`) khi `check:pack-sql` coi migration chạm bảng này là vi phạm mới.
- Gọi phát sự kiện flow chính xác từ gói (`flowEngine` / `shadowEmit`) và ví dụ tối thiểu.
- Vị trí code ops-watch và các check cho app mới.
- Cách B: luồng cookie/CORS với origin ngoài; có token máy-máy hay webhook ra không.
