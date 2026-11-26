# CR-196 đợt A — Kế hoạch kỹ thuật

Nguồn nghiệp vụ: `nghiep-vu.md` (BR-*), `decisions.md` (D*, Q*). Bản mẫu: `prototype.html`. Lập 2026-11-26 (Opus, đã đối chiếu code).
Đợt A = Nhân viên + Chức danh + Nhóm quyền (4 khu vực) + đăng nhập email + dọn Admin. Đợt B (Việc) ngoài phạm vi, nhưng mức «Việc» lưu ngay ở đợt A.

## 1. Thiết kế

1. **Nhóm quyền** = bảng mới `admin.company_roles` + cột `admin.users.company_role_id` (Q2: một nhóm/người).
   - Mức Hợp đồng (`contracts_level`) là nguồn; thực thi qua app_role + group contracts sẵn có (CR-112) ⇒ packGuard, grants, compile không đổi.
   - Không gộp, không chuyển group khi backfill (luồng HĐ trỏ group id: `partner_settings.signer_group_id`, visibility). Nhóm tự tạo CR-112 giữ group riêng, map 1:1 sang company role.
   - Company role mới / «Quản lý hợp đồng» trỏ vào bucket mặc định theo mức (`contracts-owner|editor|viewer`).
   - Đổi mức: app_role mặc định ⇒ trỏ sang bucket mới + chuyển thành viên của đúng nhóm đó (theo tập); app_role riêng ⇒ gọi đường `updateRole` nội bộ (mở chặn level của default qua đường nội bộ mới) để compile lại, giữ id group.
2. **tenant_admin tính ra** bằng trigger DB: BEFORE INSERT/UPDATE OF company_role_id trên `users` đặt `role`; AFTER UPDATE OF levels trên `company_roles` cập nhật thành viên. Bỏ qua platform_admin và người ngoài. ~100 chỗ kiểm tenant_admin giữ nguyên.
   - Quy tắc suy ra (chốt Q4): **tenant_admin ⇔ perm_level=admin**. Nhân viên: Quản trị chỉ mở các route gác `requireArea('staff','admin')`.
   - role nằm trong JWT (TTL 900 s): route gác tenant_admin ăn đổi ≤ 15 phút; route gác theo khu vực đọc DB ⇒ thao tác kế tiếp (BR-NQ-7).
   - `lockAreaAdmins` (khoá hàng tenant FOR NO KEY UPDATE, ĐẦU giao dịch, trước mọi ghi; thứ tự khoá tenant → company_roles → users) + `assertAreaAdmins` (đếm sau ghi): sau mỗi ghi còn ≥1 người đang làm có Phân quyền: Quản trị và ≥1 có Nhân viên: Quản trị. Gọi ở: gán nhóm, đổi mức nhóm, khoá, cho nghỉ, xoá.
   - Health check `app-roles.check.ts`: luật 1 chỉ xét contracts; thêm luật 6 (role = giá trị suy ra) và 7 (thành viên group contracts khớp company role; cảnh báo).
3. **Backfill** (Q3): mỗi người theo mức cao nhất đang có; nhiều group contracts ⇒ cao nhất, hoà thì nhóm riêng thắng, giữ thành viên thừa. tenant_admin → «Quản lý»; owner không admin → «Quản lý hợp đồng»; editor → «Nhân viên»; viewer → «Chỉ xem»; nhóm CR-112 → company role 1:1 (khu vực khác = mặc định Nhân viên); trong công ty có contracts mà không thuộc group nào → «Không dùng Hợp đồng» (Hợp đồng Không, còn lại như Nhân viên). Công ty không có contracts: tenant_admin → Quản lý, còn lại → Nhân viên. **Không ghi** group_members, feature_grants, users.role. Đổi «Toàn quyền» → «Quản lý» ở groups.name, app_roles.name nơi còn giá trị mặc định (như 0022). Precheck P1 phải = 0, khác 0 ⇒ dừng, hỏi người dùng.
4. **Chức danh**: bảng hub `hub.job_titles`, `hub.person_titles` (không FK sang admin, theo quy ước hub). `people_profiles.job_title` giữ làm **bản sao tên chức danh chính**, chỉ trigger (SECURITY DEFINER) ghi, thu hồi UPDATE(job_title) của admin_rw ⇒ một người ghi. 8 hàm SQL + mọi chỗ đọc giữ nguyên. Lệch G1 có chủ đích: ghi TECH-DEBT, chuyển chỗ đọc ở CR sau. Backfill: trim + gộp không phân biệt hoa thường, lấy cách viết phổ biến nhất. Kiểm dấu ký chụp chức danh lúc ký (BR-CD-3).
5. **Đăng nhập email**: chuỗi có '@' ⇒ tìm `lower(email)` trong công ty (regex username không có '@'; email đã duy nhất theo công ty). LoginRequest nhận ≤ 254 ký tự. Khoá rate-limit theo chuỗi viết thường.
6. **API**: module admin-api mới `company` (danh sách nhân viên gộp, tạo kèm chức danh + nhóm, chức danh, nhóm quyền, xem trước cho nghỉ). `/admin/users*`, `/admin/org*` đổi gác từ `requireRole(tenant_admin)` sang `requireArea('staff','admin')` (đọc cần Nhân viên ≥ Xem); platform_admin qua và bị gắn nhãn hỗ trợ. Không làm endpoint trùng (G2). PATCH role người nội bộ ⇒ 422 `ROLE_DERIVED`.
7. **Cho nghỉ** (BR-NG-1): một giao dịch trong hub-api (hub_rw đã ghi contracts.* và review task, sở hữu luật reassign `claim.rules.ts:76`). Phần admin qua hàm SECURITY DEFINER `admin.offboard_lock(tenant,user,actor)` (khoá, thu hồi refresh token, audit, bump config, NOTIFY; tự kiểm lại actor có Nhân viên: Quản trị). Cổng đóng góp: gói contracts chuyển phụ trách HĐ + review task (đợt B thêm Việc). Một mục không chuyển được ⇒ huỷ hết, trả danh sách chặn. Uỷ quyền: chỉ liệt kê.
8. **Dọn Admin**: tenant_admin không còn thấy users, groups, org, access, partners, agents, tab contracts của RolesPanel (knowledge giữ). Giữ tổng quan, hồ sơ công ty, apps (xem), nhật ký. Banner trỏ sang CÔNG TY. Nhãn hỗ trợ: trong `configWrite`/`recordAudit`, actor platform_admin sửa tenant khác platform ⇒ `summary.support=true`; endpoint company bắt `reason` với người Evolu; nhật ký hiện «Thao tác hỗ trợ của Evolu».
9. **Frontend**: module `ww/modules/company/manifest.ts`, path `/company`, đứng đầu, không cần pack (nếu `requires` đang bắt buộc thì cho tuỳ chọn; người ngoài bị lọc). Trang `/company/staff` (tab Sơ đồ / Nhân viên / Chức danh) và `/company/roles`. Chuyển hướng `/contracts/org`, `/contracts/settings/members`; bỏ ORG_NAV khỏi manifest contracts. Mức quyền tới FE qua `/auth/me`: `company: {role_id, role_name, levels{contracts,staff,perm,task}}`. Hub đọc cùng nguồn qua hàm `admin.user_area_levels()`.

## 2. Migration

| Số | Tên | Nội dung |
|---|---|---|
| admin 0041 | cr196_company_roles | Bảng `company_roles` (id, tenant_id, key, name jsonb{vi,en}, is_default, contracts_level none\|read\|write\|admin, contracts_role_id NULL, staff_level view\|admin, perm_level none\|admin, task_level own\|assign\|all, version, timestamps); UNIQUE (tenant_id,key), (tenant_id, lower(name->>'vi')); is_default ⇒ key ∈ {manager,staff,viewer}; FK (tenant_id,contracts_role_id) → app_roles(tenant_id,id) RESTRICT (thêm UNIQUE (tenant_id,id) trên app_roles). `users.company_role_id` + FK + index. Trigger suy ra role. Hàm `user_area_levels`, `seed_company_roles`. RLS như app_roles. Không dữ liệu. |
| admin 0042 | cr196_company_roles_backfill | Backfill §1.3, đổi tên «Toàn quyền», chạy lại an toàn, theo tập. |
| admin 0043 | cr196_offboard_lock | Hàm SECURITY DEFINER `admin.offboard_lock()`; GRANT EXECUTE cho hub_rw. |
| hub 0173 | cr196_job_titles | `job_titles(id, tenant_id, name ≤80, suggested_role_id NULL, version, …, UNIQUE(tenant_id, lower(name)))`; `person_titles(tenant_id,user_id,title_id,is_primary, PK(tenant_id,user_id,title_id))`, UNIQUE một chính mỗi người, trigger ≤5 kiêm nhiệm; RLS; trigger ghi `people_profiles.job_title`; thu hồi UPDATE(job_title); backfill. |
| contracts 0130 | — | Giữ cho đợt B. |

**Kiểm quyền không đổi** (`scripts/verify/cr196-perms.sql`, chỉ đếm/băm, không in giá trị; chạy trong verify:predeploy và sau migration):
- P1 (trước) = 0: tenant_admin không thuộc contracts-owner trong công ty có contracts.
- V1: băm group_members, feature_grants, (users.id, role, active) trước = sau.
- V2 = 0: người nội bộ (không platform) chưa có company_role_id.
- V3 = 0: role lưu ≠ role suy ra (tenant_admin ⇔ perm_level=admin).
- V4 = 0: contracts_level ≠ mức thực từ group→grant (công ty có contracts).
- V5 = 0: job_title ≠ tên chức danh chính.
- R1 (báo cáo): số người thuộc >1 group contracts; số chức danh gộp do hoa thường.

## 3. Lát

Luật: tối đa 4 song song; lát chung file chạy nối tiếp. A1 viết **mọi DTO zod đợt A** ở `packages/contracts/src/company.ts`; A6 tạo `aa/modules/company/company.routes.ts` với các router con rỗng; A13 tạo `packages/i18n/src/company-locales.ts` đủ chữ đợt A. Sau đó mỗi lát chỉ điền file của mình. (`aa` = apps/admin-api/src, `ha` = apps/hub-api/src, `ww` = apps/workspace-web/src, `aw` = apps/admin-web/src.)

| Lát | Việc | Model | File sở hữu | Sau | Migration | Test | Phút | Soát Opus |
|---|---|---|---|---|---|---|---|---|
| A1 | Schema company_roles, trigger suy ra, hàm mức, DTO | Sonnet high | packages/db/migrations/0041, db/src/schema/admin.ts, contracts/src/company.ts | – | admin 0041 | int packages/db/src/cr196-company-roles.int.test.ts | 20 | ✔ |
| A2 | Bảng chức danh, trigger bản sao, backfill | Sonnet high | packages/db/migrations-hub/0173 | – | hub 0173 | int packages/db/src/hub-cr196-titles.int.test.ts | 20 | ✔ |
| A3 | Đăng nhập bằng email | Sonnet | aa/modules/auth/auth.service.ts, auth.repo.ts, contracts LoginRequest, ww/features/auth/components/LoginForm.tsx | – | – | unit aa/modules/auth/auth.rules.test.ts; int aa/modules/auth/auth.service.int.test.ts | 15 | |
| A4 | Backfill, đổi tên, script kiểm | Sonnet high | db/migrations/0042, aa/modules/packs/packs.rules.ts, scripts/verify/cr196-perms.sql | A1 | admin 0042 | int packages/db/src/cr196-backfill.int.test.ts | 20 | ✔ |
| A5 | Seed: tạo công ty/onboard → Quản lý; enablePack nối role + compile; createUser nhận company_role_id | Sonnet | aa/modules/packs/packs.service.ts, packs.repo.ts, tenants.service, onboard.repo.ts, users.service.ts (createUserIn) | A4 | – | int packs.first-admin.int.test.ts, users.service.int.test.ts | 20 | ✔ |
| A6 | Gác `requireArea`, guardAreaAdmins, `/auth/me` mức, khung route company | Sonnet | aa/lib/area-guard.ts, aa/modules/company/company.rules.ts, company.routes.ts, auth.me.routes.ts | A1 | – | unit company.rules.test.ts; int aa/lib/area-guard.int.test.ts (N2) | 20 | ✔ |
| A7 | API nhóm quyền: list, CRUD, gán người + đồng bộ group + audit + chuông | Opus | aa/modules/company/roles.{routes,service,repo}.ts | A5, A6 | – | int roles.service.int.test.ts (BR-NQ-2..7, khoá đồng thời, vượt trần 422) | 35 | ✔ |
| A8 | API chức danh: CRUD, xoá có thay thế, chính + kiêm nhiệm; setJobTitle → danh sách; thu hồi UPDATE(job_title) của admin_rw; kiểm người dùng thuộc đúng công ty | Sonnet | aa/modules/company/titles.*, org.service.ts (chỉ setJobTitle), migrations-hub/0174 | A2, A6 | hub 0174 | int titles.service.int.test.ts (BR-CD-1..5) | 20 | |
| A9 | API nhân viên: danh sách 1 SQL, tạo (mật khẩu tạm, gợi ý username, trùng/mở lại), đổi gác users/org, ROLE_DERIVED | Sonnet high | aa/modules/company/staff.*, users.routes.ts, users.service.ts, org.routes.ts | A5, A7, A8 | – | int staff.service.int.test.ts; perf staff.perf.int.test.ts (500 người, số câu cố định) | 20 | ✔ |
| A10 | Cho nghỉ: xem trước + thực hiện, cổng đóng góp, HĐ + review task, chuông gộp | Opus | db/migrations/0043, ha/modules/staff-offboard/*, contracts offboard contributor | A6 | admin 0043 | int ha/modules/staff-offboard/offboard.int.test.ts (lỗi giữa chừng ⇒ không đổi gì; người nhận nghỉ; admin cuối; chính mình) | 40 | ✔ |
| A11a | Health check luật 1, 6, 7 | Sonnet | ha/modules/ops/adapters/checks/app-roles.check.ts | A4 | – | unit+int app-roles.check.test.ts | 15 | |
| A11b | Nhãn hỗ trợ trong audit + lý do | Sonnet | aa/lib/config/config-write.ts, aa/lib/audit/audit.write.ts | A4 | – | unit audit.write.test.ts; int config-write.int.test.ts | 15 | ✔ |
| A12 | Dọn admin-web + nhãn | Sonnet | aw/features/tenants/lib/workspace-tabs.ts, aw nav.ts, RolesPanel, huy hiệu nhật ký | A11b | – | unit workspace-tabs.test.ts; e2e aw/e2e/cr196-admin-cleanup.spec.ts | 20 | |
| A13 | Khung workspace: manifest company, route, chuyển hướng, useCompanyLevels, tab Sơ đồ, toàn bộ chữ | Sonnet | ww/modules/company/*, ww/shell/modules.ts, legacy-routes, packages/i18n/src/company-locales.ts + index.ts, manifest contracts (bỏ ORG_NAV) | A6 | – | unit ww/modules/company/manifest.test.ts | 20 | |
| A14a | Tab Nhân viên: bảng/thẻ, chip, lọc, chọn nhóm, menu ⋯ | Sonnet | ww/features/company/staff/* | A13, A9 | – | unit staff.lib.test.ts; e2e ww/e2e/cr196-staff.spec.ts | 20 | |
| A14b | Hộp Thêm nhân viên + mở lại + mật khẩu tạm | Sonnet | ww/features/company/staff/AddStaffDialog* | A14a | – | e2e cr196-add-staff.spec.ts | 15 | |
| A15 | Tab Chức danh + ô chức danh / kiêm nhiệm | Sonnet | ww/features/company/titles/* | A13, A8 | – | e2e cr196-titles.spec.ts | 20 | |
| A16 | Màn Nhóm quyền + hộp sửa | Sonnet | ww/features/company/roles/* | A13, A7 | – | e2e cr196-roles.spec.ts | 20 | |
| A17 | Hộp Cho nghỉ việc | Sonnet | ww/features/company/staff/OffboardDialog* | A14b, A10 | – | e2e cr196-offboard.spec.ts | 15 | |
| A19 | Chuông «Nhóm quyền của bạn đã đổi thành …»: hàm SECURITY DEFINER hẹp `hub.notify_company_role_changed(tenant, user_ids[], role_name)` GRANT EXECUTE cho admin_rw (không mở lại quyền INSERT hub.notifications đã thu ở hub 0040); A7 gọi sau commit | Sonnet | migrations-hub/0176, aa/modules/company/roles.service.ts (chỗ TODO) | A7 | hub 0176 | int packages/db + roles.service.int.test.ts | 15 | ✔ |
| A18 | e2e hành trình đợt A + sửa e2e cũ theo nhãn mới | Sonnet | ww/e2e/cr196-journey-a.spec.ts, spec e2e cũ dùng nhãn cũ | tất cả | – | e2e cr196-journey-a.spec.ts (điều phối chạy một lần) | 20 | Soát UI |

Thứ tự (≤ 4 cùng lúc): ① A2, A3, A1 ② A1 → A4, A6 ③ A5, A8, A11a, A13 ④ A7, A11b, A15 ⑤ A9, A10, A12, A16 ⑥ A14a → A14b → A17, rồi A18.

## 3b. Ghi chú từ soát Opus (bắt buộc với lát sau)
- A7: thứ tự khoá `company_roles` (FOR SHARE/UPDATE) → `users`; int test hạ `perm_level` của nhóm admin cuối ⇒ 409 LAST_PERM_ADMIN (trigger 2 không qua checkLastAdmin).
- A4 và A9 nên cùng một đợt deploy (đường PATCH role cũ); trigger 1 đã suy lại role khi ghi tay.
- Mọi FK trong hub/admin mới phải gồm `tenant_id` (FK bỏ qua RLS).
- A7, A9, A10: mọi route GHI của company dùng `reasonGuard`/`requireSupportReason` (header `X-Support-Reason` mã hoá URL) cho người Evolu, như titles.routes.ts.
- A12: nhãn «Thao tác hỗ trợ của Evolu» KHÔNG hiện cho việc vận hành của nền tảng (entity tenant, quota, entitlement, feature; tạo công ty/onboarding) — chỉ cho sửa nội bộ công ty (user, group, grant, config, chức danh, nhóm quyền). Sửa luật ở packages/db/src/audit-log.ts + isSupportWrite. Lý do hỏng mã `%` ⇒ 422 thay vì lưu nguyên văn; titles.routes gọi requireSupportReason một lần.
- A14b/A17 + client admin-web: gửi lý do bằng `encodeURIComponent`.

## 4. Câu hỏi đã chốt
- **Q4** (26/11): tenant_admin ⇔ Phân quyền: Quản trị. V3 kiểm theo quy tắc này.

## 5. Quyết định trong lúc làm
1. Nhóm CR-112 giữ group riêng; không gộp group (luồng HĐ trỏ group id).
2. contracts_level là nguồn; app_role/group chỉ là thực thi; luật health 7 bắt lệch.
3. Backfill không đụng thành viên/grant; người thuộc nhiều group giữ phần thừa tới lần đổi nhóm kế tiếp; có báo số lượng.
4. «Không dùng Hợp đồng» chỉ tạo ở công ty có người chưa thuộc group contracts nào.
5. Đổi tenant_admin ăn ≤ 15 phút với route gác tenant_admin (JWT); route gác khu vực ăn ngay. Khoá tài khoản: access token đã cấp còn hạn tới khi hết — A10 kiểm xem snapshot user ở hub đã chặn người bị khoá chưa.
6. enablePack từ nay cấp contracts cho mọi người theo nhóm quyền, không chỉ admin đầu tiên — ghi release notes.
7. Giữ job_title làm bản sao (lệch G1) — ghi TECH-DEBT, CR sau chuyển chỗ đọc.
8. Chức danh khác hoa thường được gộp về cách viết phổ biến nhất; báo số dòng.
9. Cho nghỉ: tất cả hoặc không; review task người nhận không nhận được (luật group) ⇒ chặn kèm danh sách. Vai quy trình tương lai và uỷ quyền chỉ cảnh báo.
10. Cho nghỉ chạy trong hub-api, quyền hệ thống, sau khi kiểm khu vực trong cùng giao dịch; phần admin qua hàm DEFINER kiểm lại.
11. Gói knowledge ngoài phạm vi; vai của nó vẫn ở RolesPanel admin-web.
12. «Đã nghỉ» = active=false; «Chưa đăng nhập» = must_change_password và chưa từng đăng nhập. Không thêm cột.
13. Người không phải admin xem danh sách nhân viên không thấy email.
14. Prod: P1 = 0 trước deploy, V1–V5 sau, backup bắt buộc (điểm dừng mục 2).
15. Đổi nhãn «Thành viên», «Chức vụ», «Toàn quyền» làm vỡ e2e/ảnh cũ — A18 sửa cùng lát.
16. Cho nghỉ: chuyển người phụ trách các HĐ draft/processing/done chưa bị thay (người phụ trách quyết định nhắc hạn và quyền xem); HĐ bị từ chối và phiên bản cũ giữ nguyên (BR-NG-4 áp cho lịch sử, sự kiện, chữ ký). Người nhận có Hợp đồng: Không ⇒ chặn. Hub migration 0175 = index review_tasks(claimed_by).
17. Nhãn «Thao tác hỗ trợ của Evolu» chỉ cho sửa nội bộ công ty; bỏ cho entity tenant, quota, entitlement, feature (A12).
18. DTO danh sách nhóm quyền có thêm `contracts_ceiling` (trần Evolu cho Hợp đồng) — chỉ thêm trường, CR chưa phát hành.
19. Đổi mức một nhóm không làm mất quyền thừa từ backfill; hạ nhóm có vai Hợp đồng riêng xuống Không vẫn giữ liên kết và id group (luồng ký trỏ group id). Người đã nghỉ/bị khoá không được thêm vào group khi đồng bộ.
20. e2e mới (cr196-*.spec.ts) phải được QC khoá (`tests/.lock`) ở A18 — `test:lock:verify` đang báo UNLOCKED.
21. Nhân viên: Quản trị KHÔNG được: tạo hoặc gợi ý người có Phân quyền: Quản trị, cấp lại mật khẩu/tắt 2FA/khoá/đổi email của tenant_admin, xem /admin/users (chỉ /company/staff). Admin 0044: trigger tự gán nhóm quyền (tenant_admin ⇒ Quản lý, khác ⇒ Nhân viên) cho mọi INSERT người nội bộ thiếu nhóm (V2=0 ở mọi đường).
