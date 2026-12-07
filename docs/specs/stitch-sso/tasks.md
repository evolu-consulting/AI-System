---
id: stitch-sso
lát: stitch-sso
cr: CR-202
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Gắn app ngoài «Stitch – Kế toán» (cách B, `docs/platform/app-onboarding.md` mục 1) vào Apps switcher, mở bằng SSO (không đăng nhập lại) tại `https://app.<d>/stitch`. Chủ sở hữu đã đồng ý đổi contract `WEB_APPS` (CLAUDE.md mục 2) hôm nay.

## Làm
- [x] `WEB_APPS` + `"stitch"` (cookie `ai_rt_stitch`, X-App, SSO code/redeem); test contracts.
- [x] Catalog: `DEFAULT_APPS` hàng `stitch` (sso, order 26 sau Cộng đồng), `APP_URL_STITCH` (env admin-api + `seedUrlsFromEnv`).
- [x] Cổng quyền = feature `stitch-app` (xem Quyết định).
- [x] Edge: khối `STITCH-BEGIN..END` ở host app của `sohoptac2-staging.conf` + `sohoptac2.conf`: `/stitch/api/` → `/api/` của Stitch, `/stitch/` → `/stitch/`; `proxy_ssl_verify off` chỉ ở hai location; render thay `__STITCH_UPSTREAM__` bằng `S2_STITCH_UPSTREAM`, trống ⇒ gỡ khối.
- [x] env-contract + `env.template`/gen-env/compose hai kit; docs.
- [x] Seed STAGING (`deploy/stg-test/stg-seed.ts` → `tools/scripts/src/stg-seed-stitch.ts`): sau `up.sh` có feature `stitch-app`, hàng catalog `stitch` (bật, SSO, URL = `S2_PUBLIC_STITCH_URL`), entitlement tenant `demo`, nhóm `stitch-users` (thành viên `demo-owner`); `demo-editor`, `demo-viewer` KHÔNG có quyền (ca âm). `gen-env.sh` suy `S2_PUBLIC_STITCH_URL` = `<app-test>/stitch` khi đã đặt `S2_STITCH_UPSTREAM`. Test: `stg-seed-stitch.test.ts` (unit), `stg-seed-stitch.int.test.ts` (int, xanh trên evotest).

## Không làm / Chạm
- Không migration, không đổi CORS (host app đã có trong `CORS_ORIGINS`/`HUB_CORS_ORIGINS`; Stitch gọi `/auth/*` cùng origin qua `web` nginx).
- Không deploy, không push, không merge `main`. Không giá trị thật trong repo (chỉ tên biến).
- Chạm: `packages/contracts/src/auth.ts`, `apps/admin-api/src/{config/env.ts,modules/app-catalog/*seed*}`, `deploy/{env-contract.json,stg-test/*,prod-sohoptac2/*}`, docs.

## Test tối thiểu
- unit: `packages/contracts/src/auth.test.ts`, `apps/admin-api/src/modules/app-catalog/app-catalog.seed.test.ts`.
- int: `apps/admin-api/src/modules/auth/sso/sso.int.test.ts` (code + redeem Origin = origin URL catalog, refresh X-App stitch, Origin lạ 401, cổng feature).
- `bun run check:env-contract`, `bun run openspec:check`, tsc gói đổi, Biome file đổi.

## Quyết định trong lúc làm
- **required_feature** = `stitch-app` (không pack, không migration). Cơ chế sẵn có: `hasFeature` — feature không thuộc `TENANT_APP_FEATURES` ⇒ người dùng cần được cấp (Group/vai) feature đó; platform_admin luôn thấy. Feature `stitch-app` chưa có hàng ⇒ chỉ platform_admin thấy/mở được; platform_admin tạo feature ở Quản trị › Tính năng (nhóm «Khác») rồi cấp cho công ty/nhóm cần dùng. Không thêm migration ⇒ không cần soát Opus. (Đã cân nhắc `audience: platform` — chỉ platform_admin, không cấp được cho công ty; và migration feature `stitch-app` — thêm số migration chỉ để tạo hàng mà platform_admin tự tạo được.)
- Hàng catalog chỉ tự chèn khi bảng catalog rỗng (luật seed cũ, vì app xoá được); môi trường đã chạy (staging/prod) ⇒ platform_admin thêm hàng ở Quản trị › Ứng dụng với cùng giá trị (key `stitch`, URL `https://app.<d>/stitch`, SSO bật, feature `stitch-app`), hoặc đặt `APP_URL_STITCH` nếu hàng đã có URL rỗng.
- Biến mới (chỉ tên): `APP_URL_STITCH` (admin-api), `S2_PUBLIC_STITCH_URL` (compose; gen-env prod đặt `<host app>/stitch` khi có upstream và chế độ domain), `S2_STITCH_UPSTREAM` (edge; đặt tay trong `.env` trên server, dạng `https://host[:cổng]` không đường dẫn).
- Edge dùng `set $stitch_upstream` + `rewrite … break` (cùng khuôn `set $upstream` + resolver của file, nginx sống khi upstream tắt). `location = /stitch` ⇒ 301 `/stitch/`. Giữ `client_max_body_size 110m` của server block (khuôn tải lên hiện có), `proxy_request_buffering off`, timeout 600.
- **Runbook (soát Opus):** (1) KHÔNG BAO GIỜ xoá/để trống `required_feature` của hàng `stitch` (sẽ mở app cho mọi thành viên; chỉ test mới đặt null). (2) Stitch không dựng URL tuyệt đối từ `Host` và không tin `X-Forwarded-For` (edge chuyển giá trị client gửi + thêm). (3) Edge ghim chứng chỉ: `S2_STITCH_CA_FILE` (đường dẫn TRONG container edge, mount chỉ-đọc, đặt tay) + `S2_STITCH_SSL_NAME` (tên trong chứng chỉ); có upstream mà thiếu một trong hai ⇒ render lỗi, không bao giờ nối không xác minh; upstream chỉ `https://`. (4) `/stitch/` xoá `Cookie` + `Authorization`, ẩn `Set-Cookie`; `/stitch/api/` chỉ chuyển `Authorization` (Stitch tự xác minh Bearer nền tảng); `/stitch/` có `X-Frame-Options DENY` (không thấy nền tảng nhúng app trong khung) + `nosniff`. Biến thêm (tên): `S2_STITCH_CA_FILE`, `S2_STITCH_SSL_NAME`.
- Không kiểm được ở máy này: `nginx -t` thật (cần edge-proxy), bấm switcher thật, render shell bằng bash (máy này không có bash; test bash tự bỏ qua) — ghi «chưa kiểm».

## Delta (so với docs/current)
Trạng thái gộp: chưa gộp

### MODIFIED admin/ung-dung-quyen.md
#### Yêu cầu: Stitch (app ngoài) trong danh mục ứng dụng, mở bằng SSO tại app.<d>/stitch
Mục «Ứng dụng và gói»: sửa câu Seed thành «Seed: chat, contracts, community, stitch, studio, admin». Thêm: `stitch` (Stitch – Kế toán) là app NGOÀI repo (cách B): `WEB_APPS` gồm `stitch` nên xin mã SSO (`POST /auth/sso/code {app:"stitch"}`), đổi mã (`X-App: stitch`, `Origin` = origin của URL catalog, vd `https://app.<d>`) và refresh (cookie `ai_rt_stitch`) chạy như app web khác. URL khởi tạo từ env `APP_URL_STITCH`. Cổng quyền là feature `stitch-app` (không phải gói; không migration): chưa được cấp thì chỉ platform_admin thấy app. Edge-proxy (host app) chuyển `/stitch/` và `/stitch/api/` sang máy chủ Stitch theo `S2_STITCH_UPSTREAM` (trống ⇒ không có đường `/stitch/`).
- Kịch bản: khi platform_admin xin mã SSO cho `stitch` thì nhận target_url = URL catalog và đổi mã ở Origin đúng được phiên cookie `ai_rt_stitch`, refresh với X-App stitch được [test: apps/admin-api/src/modules/auth/sso/sso.int.test.ts » CR-202 · platform_admin xin mã ⇒ target_url là URL catalog, đổi mã ở Origin đúng ⇒ cookie ai_rt_stitch, refresh X-App stitch được]
- Kịch bản: khi đổi mã ở Origin lạ hoặc dùng lại mã thì 401 [test: apps/admin-api/src/modules/auth/sso/sso.int.test.ts » CR-202 · Origin lạ (web khác đánh cắp mã) ⇒ 401, mã dùng lại ⇒ 401]
- Kịch bản: khi thành viên thường chưa được cấp feature `stitch-app` thì xin mã 403 [test: apps/admin-api/src/modules/auth/sso/sso.int.test.ts » CR-202 · thành viên thường khi feature stitch-app chưa cấp ⇒ 403 xin mã, bỏ yêu cầu feature ⇒ 200]
- Kịch bản: khi liệt kê cookie refresh theo app thì có `ai_rt_stitch` và mã SSO cho stitch hợp lệ [test: packages/contracts/src/auth.test.ts » CR-202 · WEB_APPS có stitch ⇒ cookie ai_rt_stitch, mã SSO cho stitch hợp lệ]
- Kịch bản: khi đặt APP_URL_STITCH thì hàng catalog stitch có URL khởi tạo bỏ `/` cuối [test: apps/admin-api/src/modules/app-catalog/app-catalog.seed.test.ts » CR-202 · APP_URL_STITCH ⇒ URL khởi tạo bỏ dấu / cuối, vắng hoặc rỗng ⇒ không điền]
- Kịch bản: khi xem catalog mặc định thì hàng stitch bật SSO và đòi feature `stitch-app` [test: apps/admin-api/src/modules/app-catalog/app-catalog.seed.test.ts » CR-202 · hàng stitch: SSO bật, đối tượng all, đòi feature riêng stitch-app, đứng sau Cộng đồng]
- Kịch bản: khi bật S2_STITCH_UPSTREAM thì edge chuyển /stitch/ và /stitch/api/ sang Stitch, trống thì bỏ khối [test: thủ công — nginx -t và bấm switcher cần edge-proxy thật trên server, kiểm bằng smoke staging sau deploy]
- Seed staging dùng đúng đường nền tảng, không cơ chế thứ hai: feature = `createFeature` (service Quản trị › Tính năng), entitlement/nhóm/grant = `packs.repo` (như `enablePack`, kèm audit để giữ bất biến sự kiện ⇔ audit), thành viên = `grantGroup` (như `contracts-owner`), catalog = `app-catalog.repo` insert/update (chỉ sửa khi lệch). Chỉ chạy khi stack có URL Stitch hợp lệ (https, path `/stitch`); chưa đặt upstream ⇒ bỏ qua, không tạo gì. Chỉ `demo-owner` vào nhóm (một người có quyền, hai người không) — chọn tối thiểu, mở rộng sau nếu cần. Không đổi `DEFAULT_APPS` hay prod (prod vẫn do platform_admin thêm tay).
## Việc còn lại
- Người dùng/ops: đặt `S2_STITCH_UPSTREAM` trong `.env` server, chạy lại `gen-env.sh` (domain) + `up`, chạy `enable-domain.sh`/`edge.sh` để dựng lại conf, thêm hàng `stitch` + feature `stitch-app` ở Admin; rồi smoke.

- 2026-12-06 Chủ dự án («Chấp nhận, merge») giữ Stitch cùng origin pp.<d>/stitch như Sổ Hợp Tác, chấp nhận rủi ro review Opus mục 2 (XSS/máy chủ Stitch bị chiếm ⇒ chạy như app.<d>). Giảm thiểu đã làm: bỏ Cookie, Authorization chỉ ở /stitch/api/, ẩn Set-Cookie, X-Frame-Options DENY, nosniff, ghim chứng chỉ upstream. Việc sau: CSP chặt cho /stitch/.
