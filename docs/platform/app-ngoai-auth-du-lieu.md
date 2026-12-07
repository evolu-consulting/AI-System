# App ngoài repo: dùng chung đăng nhập, mô hình dữ liệu chung (CDM), schema và DB

Đọc file này khi bạn là agent của một app Ở REPO KHÁC (cách B trong `docs/platform/app-onboarding.md`), phải **dùng lại đăng nhập của nền tảng** và có thể làm việc trên **cùng dữ liệu** (cùng công ty, người, phòng ban, đối tác, hợp đồng, sản phẩm…). Cập nhật 2026-12-06 từ code nhánh `staging`. **Code thắng tài liệu.** Chỗ không kiểm được ghi «chưa kiểm». Chỗ chưa có trong code ghi «CHƯA CÓ» và là đề xuất cho nhóm nền tảng, không phải việc đã làm.

## 1. Tóm tắt quyết định

1. **Nền tảng là nguồn sự thật duy nhất** cho danh tính, công ty (tenant), người, phòng ban, vai/quyền (luật G1). App ngoài không có bảng users/tenants/roles riêng làm nguồn.
2. **App ngoài KHÔNG BAO GIỜ ghi trực tiếp vào bảng của nền tảng** (schema `admin`, `hub`, `packs`, `contracts`, `community`…). Ghi dữ liệu chung = gọi API của nền tảng.
3. **Đọc: API trước** (mức a, mặc định). Đọc DB trực tiếp chỉ qua một role chỉ-đọc + view riêng cho app ngoài (mức b). Role/view đó **CHƯA CÓ**, nhóm nền tảng phải dựng (mục 6); đừng giả định nó tồn tại và đừng dùng role hiện có.
4. **App ngoài chỉ lưu khoá ngoại mềm** (`tenant_id`, `user_id`, `party_key`, `contract_id`, `product_id`…) cộng dữ liệu của chính nó, trong **DB/schema riêng**. Không có foreign key xuyên DB; tính toàn vẹn kiểm ở tầng ứng dụng.
5. **Đăng nhập dùng chung bằng JWT của admin-api** (EdDSA, khoá công khai). Backend app ngoài tự xác minh token. Hôm nay chưa có JWKS, chưa có app-key SSO tự phục vụ, chưa có token máy-máy an toàn: là việc nền tảng (mục 2.4).
6. **Đồng bộ dữ liệu sang DB riêng (mức c) chỉ khi cần báo cáo/nhanh**, qua sự kiện/outbox. Hôm nay nền tảng **chưa có webhook/outbox ra cho app ngoài**; chỉ có `LISTEN/NOTIFY` nội bộ và luồng `/me/stream` theo người dùng (mục 5).
7. **Tenant luôn lấy từ token, không từ body/URL của client.** Mọi bảng của app ngoài có `tenant_id` và RLS theo `tenant_id` (cùng khuôn nền tảng, mục 4.3).
8. **Nếu sau này dữ liệu chung nhiều và chặt**, cân nhắc chuyển app thành gói cách A (`app-onboarding.md` mục 1): được RLS, quyền, FileBox, thông báo, chat miễn phí. Cách B là con đường đắt hơn.

## 2. Xác thực dùng chung

### 2.1 Token hôm nay (đã kiểm trong code)

| Mục | Giá trị | Nguồn |
|---|---|---|
| Thuật toán | `EdDSA` (Ed25519), header có `kid` = env `JWT_KID` | `apps/admin-api/src/lib/jwt.ts:9,63-71` |
| Issuer (`iss`) | `admin` | `jwt.ts:10` |
| Audience (`aud`) | `ai-system` (access token). Token đổi mật khẩu/TOTP dùng `aud` khác, không dùng lẫn được | `jwt.ts:11-13` |
| Hạn | 900 giây (15 phút). `iat`, `exp` theo giờ thật | `jwt.ts:14`, `packages/contracts/src/auth.ts:32` |
| Claim | `sub` = user_id (uuid), `tid` = tenant_id (uuid), `role` ∈ `platform_admin\|tenant_admin\|member`, `sid` = family_id phiên (có thể null) | `jwt.ts:23-29,74-78` |
| Claim user ngoài | `kind:"external"` + `xorg` (uuid công ty đối tác). Vắng cả hai ⇒ nội bộ. `kind` lạ hoặc `xorg` lẻ ⇒ token hỏng | `jwt.ts:80-88` |
| KHÔNG có | claim `app`, `groups`, `features`, email, tên. Quyền theo app phải hỏi nền tảng | `jwt.ts:74-78` |
| Khoá | Admin ký bằng `JWT_PRIVATE_KEY`; hub-api chỉ có `JWT_PUBLIC_KEY` (PEM SPKI Ed25519) và chỉ xác minh | `apps/admin-api/src/config/env.ts:24-25`, `apps/hub-api/src/lib/jwt.ts:3,34-37` |
| JWKS / OIDC discovery | **CHƯA CÓ** (không có endpoint `.well-known`, không có chỗ nào xuất khoá) | grep toàn `apps/*/src` |

Hub xác minh token: chữ ký + `alg=EdDSA` + `iss` + `aud` + có `sub/iat/exp` + `sub`,`tid` là uuid + `role` hợp lệ (`apps/hub-api/src/lib/jwt.ts:45-72`). Sau đó hub còn hỏi cache cấu hình `accountUsable(tid, sub)`: tài khoản bị khoá/công ty tắt ⇒ 401 `AUTH_EXPIRED` trong ≤ 5 giây nhờ `LISTEN config_changed` (`apps/hub-api/src/lib/auth.middleware.ts:41-59`). **Chỉ xác minh chữ ký thì không biết user bị khoá giữa chừng**: token còn sống tới 15 phút.

Hồ sơ người đăng nhập: `GET /auth/me` ở admin-api trả `MeSchema` (id, tenant {id,key,name}, username, display_name, email, role, locale, kind, ext_org_id, company…) (`packages/contracts/src/auth.ts:53-72`).

### 2.2 Các đường lấy token

1. **Đăng nhập trực tiếp** `POST /auth/login {tenant_key, username, password}` ở admin-api, kèm header `X-App` (`auth.ts:45-50`). Có thể trả bước 2 (đổi mật khẩu/TOTP). Web nhận refresh token ở cookie `ai_rt_<app>`: `HttpOnly; SameSite=Strict; Path=/auth; Max-Age 30 ngày` (`apps/admin-api/src/lib/cookie.ts:8-18`). Client gửi `X-Client: extension` thì nhận `refresh_token` trong body, không cookie (`auth.ts:20-22,75-83`).
2. **SSO giữa các web** (đăng nhập một lần): web nguồn có Bearer gọi `POST /auth/sso/code {app}` → nhận mã một lần 60 giây + `target_url` lấy từ `admin.app_catalog`; web đích gọi `POST /auth/sso/redeem {code}` với `X-App`, `Origin` → nhận TokenGrant + cookie `ai_rt_<app>` (`apps/admin-api/src/modules/auth/sso/sso.routes.ts:17-43`, `sso.service.ts:22-84`). Mã băm SHA-256, lưu Redis, lấy-là-xoá. Đổi mã chỉ được khi app đích còn `enabled`, `sso=true`, và `Origin` đúng origin của `url` trong catalog (`app-catalog.rules.ts:112-120`). Mọi lỗi = 401 `UNAUTHORIZED` không lộ lý do.
3. **Refresh**: `POST /auth/refresh` (cookie hoặc `refresh_token` trong body của extension). Xoay vòng token, phát hiện dùng lại ⇒ thu hồi cả chuỗi (`REVOKE_REASONS` ở `packages/db/src/schema/admin.ts:160-169`).
4. **Token cho việc nền do Hub gọi**: `POST /internal/tokens` mint access token cho một user, bảo vệ bằng `HUB_INTERNAL_TOKEN` (`apps/admin-api/src/modules/internal-tokens/internal-tokens.routes.ts`). Đây là **quyền giả danh bất kỳ user**. TUYỆT ĐỐI không đưa `HUB_INTERNAL_TOKEN` cho app ngoài.

### 2.3 Việc backend của app ngoài (theo thứ tự)

1. Lấy khoá công khai Ed25519 (PEM SPKI) do nhóm nền tảng cấp qua kênh ngoài repo. Lưu thành env `PLATFORM_JWT_PUBLIC_KEY` (không commit). Hôm nay không có JWKS để tự lấy; xoay khoá = nhóm nền tảng báo, app ngoài đổi env (chưa có cơ chế hai khoá chạy song song: «chưa kiểm»).
2. Mỗi request đọc `Authorization: Bearer <jwt>` (regex `^Bearer [A-Za-z0-9._-]+$` như `auth.middleware.ts:38`). Thiếu/sai ⇒ 401, **không** trả lý do chi tiết.
3. Xác minh bằng thư viện chuẩn (ví dụ `jose`): `algorithms: ["EdDSA"]` (CẤM nhận `none`/`HS*`), `issuer: "admin"`, `audience: "ai-system"`, bắt buộc `sub, iat, exp`. Cho lệch đồng hồ ≤ 30 giây (nền tảng không đặt `clockTolerance`; chọn nhỏ).
4. Kiểm `sub` và `tid` là uuid, `role` ∈ 3 giá trị. Nếu có `kind` mà không phải `external` hoặc `external` thiếu `xorg` ⇒ từ chối (đúng luật `kindOfClaims`).
5. Đặt danh tính request = `{ userId: sub, tenantId: tid, role, kind, extOrgId }`. **Mọi truy vấn DB của app mở transaction đặt `app.tenant_id` = `tid` và `app.user_id` = `sub`** (mục 4.3). Không nhận `tenant_id` từ body/query.
6. Thu hồi/khoá: token sống tối đa 15 phút. Với thao tác nhạy cảm (ghi, xuất dữ liệu) gọi thêm `GET /auth/me` ở admin-api (hoặc API hub) bằng chính Bearer đó; 401 ⇒ từ chối. Cache kết quả ≤ 5 giây để đồng nhịp hub. Cách tốt hơn (đẩy sự kiện thu hồi) CHƯA CÓ.
7. Quyền theo app: không suy từ `role`. Hỏi `GET /pack/me` ở hub (ETag; trả mức `read/write/admin` theo gói và Group) hoặc kiểm `required_feature` qua `GET /me/apps` ở admin-api. Cache theo ETag.
8. **Frontend**: (i) nếu app ngoài chạy cùng site với admin-api (cùng domain cha) thì gọi `/auth/*` với `X-App: <khoá>`; (ii) nếu khác site thì cookie `SameSite=Strict; Path=/auth` KHÔNG được gửi ⇒ refresh hỏng. Cách khả thi hôm nay: nhận mã SSO ở trang `/sso` của app ngoài và để **backend của app ngoài** làm BFF (xem 2.4 mục 5). Luồng cookie/CORS với origin ngoài: «chưa kiểm».
9. Không tự ký JWT, không lưu mật khẩu, không gọi `/mcp`, không giữ `refresh_token` ở localStorage.

### 2.4 Phía nền tảng phải đổi để app ngoài vào được (có đường dẫn)

| # | Việc | File | Trạng thái |
|---|---|---|---|
| 1 | Thêm khoá app vào `WEB_APPS` (SSO code, redeem, cookie `ai_rt_<app>` đều dựa vào enum này) | `packages/contracts/src/auth.ts:27` | Cần sửa code, mỗi app một lần. **Đã làm cho `stitch` (CR-202)** |
| 2 | Thêm hàng `admin.app_catalog` (`key`, `url` HTTPS, `sso=true`, `required_feature`, `audience`) | `POST /admin/apps` hoặc `apps/admin-api/src/modules/app-catalog/app-catalog.seed.ts` (`DEFAULT_APPS`, `APP_URL_<KEY>`) | Có sẵn cơ chế. **Đã làm cho `stitch` (CR-202)**: seed `DEFAULT_APPS` + `APP_URL_STITCH`, `required_feature=stitch-app` (platform_admin tạo feature ở Quản trị › Tính năng); môi trường đã chạy thêm hàng ở Quản trị › Ứng dụng |
| 3 | Thêm origin của app ngoài vào CORS admin-api và hub-api (`credentials: true`, header `X-App`, `X-Client` đã cho phép) | env `CORS_ORIGINS` (`apps/admin-api/src/config/env.ts:21`), `HUB_CORS_ORIGINS` (`apps/hub-api/src/config/env.ts:39`); deploy ghi ở `deploy/env-contract.json` | Cấu hình. **Đã làm cho `stitch` (CR-202)**: không cần thêm origin vì app chạy cùng host `app.<d>/stitch` (đã nằm trong CORS); edge-proxy `/stitch/` + `/stitch/api/` theo env `S2_STITCH_UPSTREAM` (ghi ở `deploy/env-contract.json`, kèm `APP_URL_STITCH`, `S2_PUBLIC_STITCH_URL`) |
| 4 | Cấp feature `required_feature` cho Group/vai của công ty | `PUT /admin/tenants/:id/packs/:k` hoặc `/admin/app-roles*` | Có sẵn (chỉ chắc cho gói nghiệp vụ, xem `app-onboarding.md` mục 9) |
| 5 | Domain cookie: SameSite=Strict + Path=/auth cố định, không cấu hình được | `apps/admin-api/src/lib/cookie.ts:9-10` | Hạn chế; app ngoài khác site phải dùng BFF |

### 2.5 «CHƯA CÓ», đề xuất việc cho nền tảng

- **JWKS**: `GET /.well-known/jwks.json` ở admin-api, nhiều khoá theo `kid`, để app ngoài tự lấy và xoay khoá không đứt.
- **Đăng ký app ngoài tự phục vụ** (thay vì sửa enum `WEB_APPS` mỗi lần): bảng/field cho `app_key`, `redirect_origins`, `audience` riêng; `WEB_APPS` đọc từ catalog.
- **Token máy-máy có phạm vi** (client credentials) cho app ngoài gọi API nền tảng khi không có người dùng (job đồng bộ). Không dùng `/internal/tokens`.
- **Claim `app`/audience theo app** để một token không dùng lẫn giữa app (hôm nay một token mở được mọi API hub).
- **Endpoint thu hồi/introspect** nhẹ (`POST /auth/introspect`) hoặc sự kiện thu hồi.

## 3. CDM: Mô hình dữ liệu chung

Quy ước cột «Phạm vi»: **T** = có `tenant_id` + RLS theo tenant; **G** = toàn hệ thống (không theo tenant). «Ghi» = service duy nhất được ghi. «API đọc» = đường nên dùng (nhiều đường chỉ tenant_admin gọi được: chưa kiểm từng route).

| Thực thể | Bảng (schema.table) | Khoá chính | Cột chính | Phạm vi | Ghi | API đọc |
|---|---|---|---|---|---|---|
| Công ty (tenant) | `admin.tenants` | `id` uuid | `key` (`^[a-z0-9-]{2,32}$`, duy nhất), `name`, `active`, `timezone`, `legal_name`, `tax_code`, `address`, `ceo_user_id`, `director_user_id`, `directory_listed`, `profile` jsonb | G (platform thấy tất cả) | admin-api | `GET /auth/me` (tenant của mình); `GET /admin/directory?q=` (danh bạ công ty, ≤ 20 dòng, chỉ cột công khai) |
| Người dùng | `admin.users` | `id` uuid | `tenant_id`, `username`, `email`, `display_name`, `role`, `active`, `kind` internal/external, `external_org_id`, `company_role_id`, `locale` | T | admin-api | `GET /auth/me`; `GET /admin/users`, `/admin/users/:id` (quản trị); `GET /pack/<k>/members` (tìm người cho ô chọn người, cần quyền gói) |
| Phòng ban | `admin.groups` + `admin.departments` (`group_id` PK, `head_user_id`) | `groups.id`; `departments.group_id` | `groups.key`, `name` jsonb {vi,en}; phòng ban = Group có hàng `departments` | T | admin-api | `GET /admin/org`, `/admin/org/members` (quản trị) |
| Thành viên nhóm | `admin.group_members` | `(group_id, user_id)` | `tenant_id`, FK kép `(tenant_id, user_id)` | T | admin-api | qua `/admin/groups`, `/admin/org` |
| Cấp quản lý | `admin.user_managers` (1 quản lý/người), `admin.user_reports` (closure, chỉ trigger ghi) | `user_id`; `(tenant_id, manager_id, user_id)` | `depth` | T | admin-api | `/admin/org` |
| Nhóm quyền công ty / chức danh | `admin.company_roles` | uuid | CR-196 | T | admin-api | `GET /auth/me` → `company` |
| Danh mục tính năng | `admin.features` | `id` uuid | `key` (`contracts-read`…), `status` | G | admin-api, `packs.install` | `/admin/features` |
| Quyền (grant) | `admin.feature_grants`, `admin.feature_entitlements` | uuid | `group_id` hoặc `user_id` (CHECK đúng một), `feature_id`; hub **bỏ qua grant user lẻ** | T | admin-api | `GET /pack/me` (đã tính sẵn) |
| Vai theo app | `admin.app_roles` | `id` uuid | `pack`, `key`, `level` read/write/admin, `group_id` (1-1), `is_default` | T | admin-api (biên dịch xuống Group + grant) | `/admin/app-roles*` |
| Danh mục app + quyền bật | `admin.app_catalog` (+ `feature_entitlements`) | `key` text | `url`, `sso`, `required_feature`, `audience`, `enabled` | G | admin-api (`/admin/apps`) | `GET /me/apps` |
| Công ty ngoài (đối tác có tài khoản) | `admin.external_orgs` | `id` uuid | gắn `users.external_org_id` | T | admin-api | `/admin/external-orgs` |
| Đối tác (bên ký HĐ) | `contracts.companies`, `contracts.partner_roles`, `contracts.partner_profiles`, `contracts.partner_contacts` | `companies.id` uuid; **danh tính nghiệp vụ = `(tenant_id, party_key)`** | `party_key` text = `tax:<chỉ số MST>` hoặc `name:<tên đã gấp dấu>` (`contracts.party_key()`); `partner_roles.role` ∈ supplier/customer/commission_payer; `partner_profiles.ext_org_id` | T | hub-api gói `contracts` | `GET /pack/contracts/companies`, `/partners`, `/partners/roles`, `/partners/lookup`, `/partners/search`, `/partners/profile` |
| Hợp đồng | `contracts.contracts` (+ `contract_items`, `obligations`, `contract_events`, `contract_files`) | `id` uuid; `contract_events.id` bigint identity | `kind`, `parent_id`, `title`, `direction`, `status`, `owner_user_id`, `created_by`, `fields` jsonb, `file_id`, `version` | T | hub-api gói `contracts` | `GET /pack/contracts/contracts`, `/contracts/:id`, `/contracts/facets`, `/contracts/export` |
| Sản phẩm | `contracts.products` (+ `product_components`, `product_rules`, `product_supplier_prices`) | `id` uuid; duy nhất `(tenant_id, name_key)` | `name`, `unit`, `grp` service/goods/referral, `main_supplier_party_key` | T | hub-api gói `contracts` | `GET /pack/contracts/products`, `/products/:id`, `POST /products/match` |
| Giá | `contracts.price_quotes` | `id` uuid | `product_key`, `supplier_party_key`, `price` bigint, `quoted_at` date, `source` | T | hub-api gói `contracts` | `GET /pack/contracts/prices/products`, `/prices/compare` |
| Giao dịch/sổ | `contracts.transactions`, `partner_events`, `stock_moves` | uuid / bigint identity | `party_key`, `deal`, `total` bigint | T | gói `contracts` | `/pack/contracts/deals*`, `/partners/score` (đã có route; chưa liệt kê hết) |
| Tệp (FileBox) | `<gói>.files` mỗi gói (vd `contracts.files`) | `id` uuid | `file_id` (FileBox), `org` = `t_<tenant_id>`, `name`, `mime`, `size_bytes` ≤ 20 MiB, `deleted_at` | T | gói + FileBox | `GET /pack/<k>/files/:id/content` (302 tới link FileBox) |
| Thông báo | `notify.notifications` (ghi qua hàm `notify.enqueue`) | uuid | người nhận trong tenant, `read_at` | T | hub (`Notifier`), không INSERT thẳng | chuông qua hub (route chưa kiểm) |
| Góp ý | `admin.feedback`, `admin.feedback_files` | uuid | `app` = khoá app | T | admin-api | `/auth/feedback*`, `/admin/feedback*` |
| Trần/usage AI | `hub.usage_logs`, `admin.tenant_daily_limits`, `admin.tenant_quotas` | — | token/ngày/tenant | T | hub-api (AI client chung) | `/admin/usage*` (chưa kiểm route) |
| Sự kiện flow | `hub.flow_events` | uuid; duy nhất `(tenant_id, event_id)` | `event`, `ref`, `facts`, `outcome` | T | engine hub | không có API ngoài |

**Lõi** = `admin.*` (admin-api viết) và `hub.*` (hub-api viết). **Của gói** = `contracts.*`, `community.*`, `knowledge.*`, `dlc.*` (mỗi gói một schema, hub-api viết bằng role `<gói>_rw`). Bảng `contracts.companies` là **bản ghi đối tác theo từng công ty**, KHÁC `tenants.directory_listed` (danh bạ công ty của cả nền tảng). Đừng nhầm hai thứ.

```mermaid
erDiagram
  TENANT ||--o{ USER : "tenant_id"
  TENANT ||--o{ GROUP_DEPT : "tenant_id"
  GROUP_DEPT ||--o{ GROUP_MEMBER : "group_id"
  USER ||--o{ GROUP_MEMBER : "user_id"
  GROUP_DEPT ||--o| APP_ROLE : "group_id 1-1"
  TENANT ||--o{ PARTNER : "tenant_id + party_key"
  PARTNER ||--o{ CONTRACT : "party_key"
  USER ||--o{ CONTRACT : "owner_user_id"
  TENANT ||--o{ PRODUCT : "tenant_id"
  PARTNER ||--o{ PRODUCT : "main_supplier_party_key"
  CONTRACT ||--o{ FILE : "contract_files"
  TENANT {
    uuid id PK
    text key "core admin"
  }
  USER {
    uuid id PK
    text role "core admin"
  }
  GROUP_DEPT {
    uuid id PK
    text key "core admin: groups+departments"
  }
  APP_ROLE {
    uuid id PK
    text level "core admin"
  }
  PARTNER {
    text party_key "pack contracts: companies+partner_roles"
  }
  CONTRACT {
    uuid id PK
    text status "pack contracts"
  }
  PRODUCT {
    uuid id PK
    text name_key "pack contracts"
  }
  FILE {
    uuid id PK
    text org "pack contracts.files + FileBox"
  }
```

Cách app ngoài tham chiếu (chỉ khoá mềm, không FK xuyên DB):

- Công ty: `tenant_id` (uuid, lấy từ `tid`).
- Người: `user_id` (uuid), không lưu email làm khoá.
- Phòng ban: `group_id` của Group có hàng `departments`.
- Đối tác: `party_key` (text) cùng `tenant_id`; khoá này do MST hoặc tên quyết định, nên đổi tên/MST đối tác có thể đổi khoá («chưa kiểm» hành vi hợp nhất). Muốn khoá ổn định hãy tham chiếu thêm `contracts.companies.id`.
- Hợp đồng: `contract_id` (uuid); sản phẩm: `product_id` (uuid).

## 4. Schema và DB

### 4.1 Schema đang dùng

| Schema | Chủ / ghi bởi | Mục đích | Migration |
|---|---|---|---|
| `admin` | admin-api (role `admin_api` → `SET ROLE admin_rw`) | Danh tính, tenant, quyền, catalog app, audit, góp ý | `packages/db/migrations/` (đánh số chung, hiện tới 0047) |
| `hub` | hub-api (`hub_api`, `hub_rw`; `agent_runtime`) | Agent, run, process, flow, usage, phòng, tệp đính kèm | `packages/db/migrations-hub/` (đánh số chung) |
| `packs` | kit gói | Registry gói, hàm `packs.install`, `packs.secure_table`, `packs.scope_*` | `packages/db/migrations-packs/` |
| `notify` | hub | Chuông/mail, hàm `notify.enqueue` | `migrations-hub/0040_n3_notify.sql` |
| `contracts` | hub-api, role `contracts_rw` (+ `contracts_job`, `contracts_sc` chỉ đọc) | Sổ Hợp Tác: HĐ, đối tác, sản phẩm, giá, ký số, tin nhắn | `migrations-pack-contracts/` (từ 0001) |
| `community` | `community_rw` | Bảng tin (quyền hiện thuộc gói contracts, ADR-0044) | `migrations-pack-community/` |
| `knowledge` | `knowledge_api`, `knowledge_search` | Tri thức/RAG | `migrations-pack-knowledge/` |
| `dlc` | của Rowan, KHÔNG đụng | Flow DLC | `migrations-pack-dlc/` |
| `pkdemo` | dev/test (`devOnly`) | Mẫu | `migrations-pack-pkdemo/` |
| `drizzle` | công cụ migrate | Bảng theo dõi; mỗi gói `__drizzle_migrations_pack_<khoá>` | — |

Danh sách gói đăng ký ở `PACK_DIRS` (`packages/db/src/migrate-packs.ts:17-26`). Schema của app ngoài **không** nằm trong danh sách này và **không** đặt cùng cụm Postgres của nền tảng nếu có thể (mục 4.5).

### 4.2 Quy ước (để dữ liệu của app ngoài khớp)

- **ID**: `uuid`. Mặc định DB là `gen_random_uuid()` (UUIDv4), `defaultRandom()` trong Drizzle. **Không có UUIDv7** trong code (grep không thấy). Bảng sự kiện/nhật ký dùng `bigint GENERATED ALWAYS AS IDENTITY` (`contract_events`, `partner_events`, `index_outbox`). Khoá nghiệp vụ dạng chuỗi: `party_key`, `app_catalog.key`, `tenants.key`.
- **Thời gian**: `timestamptz` (UTC) cho mốc; `date` cho ngày nghiệp vụ (`quoted_at`, `due_date`). Múi giờ hiển thị theo `tenants.timezone` (mặc định `Asia/Ho_Chi_Minh`).
- **Tiền/số**: số nguyên `bigint` theo đơn vị nhỏ nhất (đồng), có CHECK dải (vd `price BETWEEN 1 AND 1000000000000000`). Không dùng `float`.
- **Văn bản đa ngôn ngữ**: `jsonb` có khoá `vi` bắt buộc (`name`), `en` tuỳ chọn.
- **Xoá**: tệp = `deleted_at` (không DELETE, role gói bị REVOKE DELETE); tài khoản = `active=false` + `deactivated_at` (không mở lại); bản ghi khác: xoá thật kèm nhật ký (`contract_delete_log`). Không có cột `deleted_at` chung cho mọi bảng.
- **Phiên bản/khoá lạc quan**: cột `version int` (CHECK ≥ 1) ở bảng cấu hình.
- **Tên**: bảng số nhiều, `snake_case`, khoá ngoại kép `(x_id, tenant_id)` tới `UNIQUE (id, tenant_id)` của bảng cha (chặn tham chiếu chéo tenant ở DB).
- **Giới hạn độ dài** bằng CHECK ở DB, không chỉ ở zod.

### 4.3 RLS và session

- Bảng gói: `packs.secure_table(k, t)` = `ENABLE` + **`FORCE`** RLS, policy `<t>_tenant` `tenant_id = app.tenant_id` cho role `<k>_rw`, và bắt buộc có cột `tenant_id uuid NOT NULL` (`migrations-packs/0001_kit.sql:38-48`).
- Bảng `admin.*`: policy theo `app.scope` = `platform` (thấy mọi tenant) hoặc `tenant` (đúng `app.tenant_id`); không khớp ⇒ không thấy gì (`migrations/0002_admin_rls.sql`, `0014_m1_org.sql`). Trong các migration `admin` tôi không thấy `FORCE`: «chưa kiểm» vì sao (có thể do chủ bảng không phải role chạy).
- Session settings, đặt **transaction-local** bằng `set_config(..., true)`:
  - Admin/hub: `app.scope`, `app.tenant_id`, (hub thêm `app.user_id`) (`packages/db/src/scope.ts:20`, `hub-scope.ts:13-18`).
  - Gói (`withPackScope`): một câu đầu tiên đặt `role = <k>_rw`, `app.tenant_id`, `app.user_id`, `app.user_kind`, `app.ext_org_id`, `jit=off` (`packages/db/src/pack-scope.ts:105-111`). `userId=null` cho việc nền.
- User ngoài (đối tác): `app.user_kind='external'` làm RLS của gói chặn thêm (vd contracts 0067); app ngoài nên có luật tương tự nếu có đối tác.

### 4.4 Role DB

| Role | Quyền | Ghi chú |
|---|---|---|
| `admin_api` (LOGIN, NOBYPASSRLS) → `admin_rw` | Ghi `admin.*` theo policy scope | `SET ROLE` trong tx |
| `hub_api` (LOGIN, NOBYPASSRLS), `hub_rw` | Ghi `hub.*`; `SET ROLE <gói>_rw` trong tx gói; không quyền gì trên bảng gói ngoài tx đó | `0000_hub_core.sql`; `GRANT <k>_rw TO hub_api WITH INHERIT FALSE, SET TRUE` |
| `hub_ro` | **Chỉ đọc** `admin.*` với policy `USING (true)` (MỌI tenant); `admin.users` chỉ vài cột (không `password_hash`) | `0002_admin_rls.sql:46-55`. **Không lọc theo tenant ở DB** ⇒ KHÔNG được cấp cho app ngoài |
| `<k>_rw` (NOLOGIN) | S/I/U/D bảng của gói, lọc theo `app.tenant_id` | `packs.install` |
| `<k>_job`, `contracts_sc`, `knowledge_search` | Quét chéo tenant/chỉ đọc cột hẹp cho việc nền | không dùng cho app ngoài |
| `agent_runtime` | Runtime agent | không dùng |

Chốt: **chưa có role chỉ-đọc theo tenant dành cho app ngoài** và chưa có view báo cáo (`reporting`/`ext_*`) nào. Hub từ chối kết nối bằng superuser/BYPASSRLS (`apps/hub-api/src/lib/db-guard.ts`).

### 4.5 Quy tắc cho DB của app ngoài

- **DB/schema riêng**, role riêng NOBYPASSRLS, không superuser. Khuyến nghị DB tách (khác cụm) để lỗi migration không chạm nền tảng.
- Mọi bảng có `tenant_id uuid NOT NULL` + RLS FORCE theo `current_setting('app.tenant_id', true)`; mở tx của request đặt `app.tenant_id`/`app.user_id` đúng như 4.3. Mỗi bảng có test «không đọc chéo tenant».
- Chỉ lưu khoá mềm đến dữ liệu nền tảng; **không** cache cột tên/email người để làm nguồn, chỉ làm bản sao hiển thị có hạn (và phải làm tươi theo mục 5c).
- Migration của app ngoài: bộ số riêng trong repo của nó, bảng theo dõi riêng. **Không** thêm migration vào `packages/db` của nền tảng. Nếu cần thêm cột/bảng ở lõi nền tảng: xin nhóm nền tảng (số migration hub/admin đánh chung, `when` trong journal phải lớn hơn mọi `when` cũ; `app-onboarding.md` mục 3, bước 1).
- Ngôn ngữ/stack tự do, nhưng cổng DB phải tôn trọng: UTC, `timestamptz`, `bigint` tiền, `uuid` id.

## 5. Ba mức chia sẻ dữ liệu

### (a) Qua API nền tảng, MẶC ĐỊNH
App ngoài gọi `admin-api` (`/auth/*`, `/admin/*`, `/me/apps`) và `hub-api` (`/pack/<gói>/*`, `/pack/me`) bằng Bearer của người dùng.
- Ưu: quyền + RLS + nhật ký của nền tảng áp dụng đúng; dữ liệu luôn tươi; không phụ thuộc schema nội bộ.
- Nhược: chậm hơn với lô lớn; một số API chỉ cho tenant_admin (đọc người/phòng ban của cả công ty); không có API cho job nền không người dùng; cần CORS.
- Dùng khi: đọc/ghi từng bản ghi theo người dùng, tra cứu, hiển thị.

### (b) Đọc DB qua view chỉ-đọc: **CHƯA CÓ**, nền tảng phải dựng
Đề xuất: schema `ext_read` chứa **view** (cột công khai, không `password_hash`), role `ext_<app>_ro` NOLOGIN→LOGIN riêng mỗi app, NOBYPASSRLS, view chạy `security_invoker` hoặc có policy `tenant_id = app.tenant_id`; app ngoài đặt `app.tenant_id` mỗi tx. Chỉ gồm: tenants (rút gọn), users (rút gọn), groups/departments/members, partner (companies/partner_roles), products, contracts (cột tóm tắt).
- Ưu: nhanh, join được báo cáo, không qua HTTP.
- Nhược: khoá chặt vào schema nền tảng (đổi cột = vỡ app ngoài); cần hợp đồng ổn định view; rủi ro lộ nếu policy sai; cùng cụm Postgres.
- Dùng khi: báo cáo/phân tích đọc nhiều, sau khi nền tảng duyệt và có test chéo tenant. Không dùng `hub_ro` (nó thấy mọi tenant).

### (c) Đồng bộ theo sự kiện/outbox vào DB riêng của app
Nền tảng đẩy thay đổi; app ngoài giữ bản sao **chỉ đọc** (kèm `synced_at`) và đối chiếu định kỳ.
Cái đã có, và chưa đủ:
- `pg_notify`: `config_changed` (admin, sau commit, theo entity `group`, `workflow`, gói…) và `hub_config_changed` (hub, trong tx) (`apps/admin-api/src/lib/config/config-write.ts`, `apps/hub-api/src/lib/hub-config-write.ts:41`). Nội bộ, payload là phiên bản cấu hình, **không** phải sự kiện dữ liệu cho bên ngoài.
- `GET /me/stream` (SSE theo người dùng, có `Last-Event-ID`; sự kiện `room.read`, quy trình, `config.changed`) (`apps/hub-api/src/modules/me-stream/`). Theo người dùng, token 15 phút, không dành cho job.
- `hub.flow_events` (hàng đợi sự kiện app của engine, `(tenant_id, event_id)` duy nhất) và `contracts.contract_events`, `partner_events` (nhật ký theo bản ghi, id bigint tăng dần): đọc được ở DB, **không có API/webhook**.
- `<gói>.index_outbox` (`entity`, `entity_id`, `op` upsert/delete, `processed_at`): dành cho worker tìm kiếm của nền tảng (role riêng), app ngoài không đọc.
- Nền tảng **không có webhook ra** (`app-onboarding.md` mục 4 dòng 7).
Cần dựng: outbox công khai `ext_events` (id bigint tăng, `tenant_id`, `entity`, `entity_id`, `op`, `occurred_at`, payload tối thiểu = id) + endpoint kéo (`GET /ext/events?after=<id>`) bằng token máy-máy, hoặc webhook ký HMAC. App ngoài **kéo theo id, xử lý idempotent**, rồi gọi API (a) để lấy bản đầy đủ.
- Ưu: DB riêng nhanh, không kéo chéo lúc chạy. Nhược: độ trễ, phải xử lý xoá/sửa, trùng lặp dữ liệu (nguy cơ nguồn thứ hai, chỉ chấp nhận khi là bản sao chỉ đọc).

### Không làm (cấm)
1. **Ghi chung vào bảng nền tảng** (INSERT/UPDATE/DELETE bất kỳ bảng `admin`, `hub`, gói) từ app ngoài, kể cả «chỉ một cột».
2. **Sao chép người/công ty thành nguồn thứ hai** (bảng users/tenants/roles riêng của app dùng để quyết quyền hay đăng nhập). Chỉ được bản sao hiển thị chỉ đọc, làm tươi từ nền tảng.
3. **Vượt RLS bằng role chủ/BYPASSRLS/superuser** hoặc dùng `hub_ro`, `contracts_sc`, `*_job` cho app ngoài.
4. **Foreign key xuyên DB/schema** tới bảng nền tảng (không thể đảm bảo; làm vỡ migration của cả hai bên).
5. Tin `tenant_id`/`user_id` từ body/query/header do client gửi; luôn lấy từ token đã xác minh.
6. Tự ký JWT; giữ `HUB_INTERNAL_TOKEN`; gọi `/mcp`; gọi nhà cung cấp AI bằng khoá riêng cho người dùng nền tảng (dùng AI client chung để có trần/usage).

## 6. Việc phải làm

### 6.1 Nền tảng (đề xuất, chưa làm; mỗi dòng một việc + file)
1. Thêm khoá app mới vào `WEB_APPS`, rồi (đề xuất) chuyển `WEB_APPS` sang đọc catalog: `packages/contracts/src/auth.ts:27`, `apps/admin-api/src/lib/http.ts:69-72`. (Đã làm cho `stitch`, CR-202; phần «đọc từ catalog» vẫn đề xuất.)
2. Seed/tạo hàng `admin.app_catalog` cho app ngoài (`url` HTTPS, `sso=true`): `apps/admin-api/src/modules/app-catalog/app-catalog.seed.ts`. (Đã làm cho `stitch`, CR-202.)
3. Thêm origin app ngoài vào `CORS_ORIGINS` và `HUB_CORS_ORIGINS`; ghi ở `deploy/env-contract.json`, `deploy/prod-sohoptac2`, `deploy/stg-test`. (Đã làm cho `stitch`, CR-202: cùng host nên không cần origin mới; thêm edge `/stitch/` + biến `S2_STITCH_UPSTREAM`.)
4. Cung cấp JWKS `GET /.well-known/jwks.json`: `apps/admin-api/src/lib/jwt.ts` (xuất khoá công khai theo `kid`, hỗ trợ nhiều khoá).
5. Token máy-máy có phạm vi (client credentials) thay `/internal/tokens` cho job của app ngoài: `apps/admin-api/src/modules/internal-tokens/`.
6. Claim/audience theo app (`app`), kiểm ở hub: `apps/admin-api/src/lib/jwt.ts:74-78`, `apps/hub-api/src/lib/jwt.ts:45-72`.
7. Endpoint thu hồi/introspect nhẹ hoặc sự kiện thu hồi: `apps/admin-api/src/modules/auth/`.
8. API đọc người/phòng ban cho **member** (hôm nay chỉ `/pack/<k>/members` cho người có quyền gói và `/admin/*` cho quản trị): `apps/admin-api/src/modules/org/org.routes.ts`, `apps/hub-api/src/modules/packs/kit/adapters/members.route.ts`.
9. Dựng schema `ext_read` + role `ext_<app>_ro` + view + test chéo tenant: migration mới ở `packages/db/migrations/` (xin số, Opus soát RLS).
10. Dựng outbox công khai `ext_events` + endpoint kéo hoặc webhook ký: `packages/db/migrations-hub/` + module mới ở `apps/hub-api/src/modules/`.
11. Tài liệu hợp đồng API công khai (OpenAPI) cho các route `/pack/contracts/*` mà app ngoài được phép dùng, đánh dấu ổn định: `packages/contracts/src/pack-contracts/`.
12. Cấp khoá công khai và quy trình xoay khoá qua kênh an toàn (ngoài repo).

### 6.2 App ngoài
1. Điền «Hỏi trước khi làm» (`app-onboarding.md` mục 7) và chọn mức chia sẻ (a/b/c) cho từng thực thể ở mục 3.
2. Backend: xác minh JWT đúng 2.3 (EdDSA, `iss=admin`, `aud=ai-system`); cache khoá và `GET /pack/me` theo ETag.
3. DB riêng, bảng nào cũng `tenant_id` + RLS FORCE + test chéo tenant; chỉ lưu khoá mềm (`tenant_id`, `user_id`, `party_key`, `contract_id`, `product_id`).
4. Không viết bảng users/tenants/roles làm nguồn; hiển thị tên người/đối tác bằng cách gọi API hoặc bản sao chỉ đọc có `synced_at`.
5. Mọi ghi vào dữ liệu chung đi qua API nền tảng; xử lý lỗi 401/403/404 theo hợp đồng (404 cho cả «không thấy» và «tenant khác»).
6. Ghi lại phụ thuộc API nền tảng (route, phiên bản) để báo khi đổi; nợ «chưa có» ghi vào backlog nền tảng, không tự làm đường vòng.
7. Giữ bí mật ngoài repo: `PLATFORM_JWT_PUBLIC_KEY`, thông tin DB.

## 7. Chưa kiểm

- Guard từng route `/admin/users`, `/admin/org`, `/admin/groups`: tôi thấy chúng là route quản trị nhưng chưa xác nhận mức vai tối thiểu từng route; coi như chỉ `tenant_admin`+.
- Có nhận khoá công khai mới song song (xoay khoá) không; `JWT_KID` chỉ đặt vào header, hub không chọn khoá theo `kid`.
- Luồng cookie `ai_rt_<app>`/CORS khi app ngoài khác site; `/auth/refresh` với `X-App` lạ.
- `admin.*` có `FORCE ROW LEVEL SECURITY` không (không thấy trong migration admin đã đọc).
- Hành vi `party_key` khi đối tác đổi MST/tên (hợp nhất hay tách bản ghi).
- `product_supplier_prices`, `stock_moves`, `transactions`: cột và route đọc chưa liệt kê đủ; `community.partner_companies` chưa đọc.
- Route chuông thông báo, route usage/trần AI: tên route chính xác.
- Giá trị thực của `PACK_PREFIX` ở môi trường triển khai (code: `/pack`) và nginx/proxy ở `deploy/`.
- `redisSsoStore` có thật sự bật ở prod (`apps/admin-api/src/server.ts:125`: chỉ khi có Redis `limit`, nếu không dùng bộ nhớ trong).
- Không có tài liệu hay test nào của nền tảng chứng minh app khác site đăng nhập chạy được end-to-end.
