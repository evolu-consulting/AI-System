---
id: cr196-a18-e2e
lát: cr196-a18-e2e
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: A1–A17
---
## Plan (ngắn)
Việc e2e riêng `cr196` (stack thật journey-approval: admin-api + hub-api + workspace-web) chứa hành trình A1–A12 và 5 spec màn hình đợt A (trước đó dựng nhầm trên admin-web + người dùng `acme/binh/an` không tồn tại ở workspace-web). Sửa e2e cũ theo nhãn mới (tenant_admin hết tab «Thành viên» ở admin-web; OrgPage admin bị gỡ).

## Làm
- [x] `e2e/cr196/` : `playwright.cr196.config.ts` (cổng 3600..3607, DB `cr196`, Redis DB journey), `_cr196-stack.ts` (nhóm Kế toán, chức danh, người «Chưa đăng nhập»/«Đã nghỉ»), `_cr196-kit.ts` (nhân vật An/Bình/Quân/Khoa, API, đăng nhập)
- [x] Công ty mới `cr196` (hành trình), `cr196s` (4 spec màn hình), `cr196o` (Cho nghỉ việc, phá dữ liệu) trong `e2e/journey-approval/_ja-stack.ts`; đăng ký META `test-e2e-par.rules.ts`
- [x] 5 spec chuyển từ `e2e/cr196-*.spec.ts` sang `e2e/cr196/*.spec.ts`, dùng fixture thật (không còn `acme`/`binh`/`an`/id giả)
- [x] Sửa cũ: `cr112-nav`, `cr121-c14-tabs` (tenant_admin 4 tab), `cr196-admin-cleanup` (id thật), xoá `cr189-admin-org-ui` (màn Cơ cấu admin đã gỡ ở A17)
- [ ] Kết quả chạy evotest + khoá `tests/.lock` (xem «Việc còn lại»)

## Không làm / Chạm
Không sửa mã sản phẩm. A13 (backfill bản sao prod) phủ bởi int `packages/db/src/cr196-backfill.int.test.ts`.
Chưa phủ bằng e2e (đợt B chưa có UI hoặc cần quy trình duyệt): tab «Việc cả công ty» (A6 kiểm bằng `/auth/me` đổi mức ngay), ô «Phụ trách hợp đồng» (A11 kiểm danh sách đang làm), duyệt bước 2 của Khoa (A9 kiểm chỉ-xem), chuông gộp (A10).

## Test tối thiểu
`powershell -File deploy/evotest/run-tests.ps1 -Step e2e -Filter cr196`

## Quyết định trong lúc làm
- Nhân vật: An = `e2e-giamdoc` (quản trị), Bình = `e2e-kd-truong`, Quân = `e2e-kd-nv`, Khoa = `e2e-ketoan`, Trang tạo trong spec.
- 4 spec màn hình dùng chung công ty `cr196s`; Cho nghỉ việc dùng `cr196o` vì đổi dữ liệu không hoàn tác.
- Ca «bị chặn» của Cho nghỉ việc dựng bằng API: đưa Bình sang nhóm «Không dùng Hợp đồng» rồi trả lại.

## Delta (so với docs/current)
Trạng thái gộp: chưa gộp

### ADDED web/cong-ty-nghiem-thu-dot-a.md
#### Yêu cầu: Hành trình nghiệm thu đợt A (mỗi bước do đúng vai làm)
- Kịch bản: A1 thêm chức danh Phó giám đốc gợi ý nhóm Quản lý [test: e2e/cr196/journey-a.spec.ts » A1 · An thêm chức danh]
- Kịch bản: A2 gán kiêm nhiệm không đổi quyền [test: e2e/cr196/journey-a.spec.ts » A2 · An gán Bình kiêm nhiệm]
- Kịch bản: A3 đổi tên chức danh thì người giữ đổi theo [test: e2e/cr196/journey-a.spec.ts » A3 · An đổi tên]
- Kịch bản: A4 thêm nhân viên, nhóm quyền tự điền, mật khẩu tạm một lần [test: e2e/cr196/journey-a.spec.ts » A4 · An thêm]
- Kịch bản: A5 nhân viên mới đăng nhập bằng email và đổi mật khẩu [test: e2e/cr196/journey-a.spec.ts » A5 · Trang đăng nhập]
- Kịch bản: A6 gán nhóm mới có hiệu lực ngay không đăng nhập lại [test: e2e/cr196/journey-a.spec.ts » A6 · An tạo nhóm]
- Kịch bản: A7 người không có Phân quyền chỉ xem, API từ chối [test: e2e/cr196/journey-a.spec.ts » A7 · Bình mở Nhóm quyền]
- Kịch bản: A8 không tắt được người quản trị cuối [test: e2e/cr196/journey-a.spec.ts » A8 · An tắt Phân quyền]
- Kịch bản: A9 người chỉ xem hợp đồng không sửa được [test: e2e/cr196/journey-a.spec.ts » A9 · Khoa]
- Kịch bản: A10 cho nghỉ việc chuyển hợp đồng và đăng xuất [test: e2e/cr196/journey-a.spec.ts » A10 · An cho Quân nghỉ]
- Kịch bản: A11 người nghỉ không còn trong danh sách đang làm [test: e2e/cr196/journey-a.spec.ts » A11 · Bình]
- Kịch bản: A12 mở lại tài khoản thì đăng nhập lại, nhóm Nhân viên [test: e2e/cr196/journey-a.spec.ts » A12 · An mở lại]
- Kịch bản: A13 người dùng cũ sau backfill giữ quyền [test: packages/db/src/cr196-backfill.int.test.ts » Q3 · chạy backfill]

## Lỗi sản phẩm
- `tools/scripts/src/seed-niti.ts` (đường `provisionWith` / `provisionExtraJourneyTenant` ở `tools/scripts/src/seed-e2e-journey.ts:131`): công ty dựng bằng script KHÔNG có nhóm quyền công ty (`admin.company_roles` rỗng, `users.company_role_id` NULL) vì chỉ `enablePack`/onboard gọi `seedCompanyRoles`. Tái hiện: dựng tenant bằng seed-niti, `GET /admin/company/roles` ⇒ `items: []`. Hệ quả: tenant UAT/demo dựng bằng script sau CR-196 không dùng được màn Nhân viên/Nhóm quyền. Cách né trong e2e: `e2e/cr196/_cr196-stack.ts` gọi `admin.seed_company_roles` bằng SQL. Cần sửa seed-niti gọi cùng hàm.
- Admin-web, tenant_admin (BR-QT-1/7 bỏ có chủ ý) làm 4 ca cũ đỏ trên evotest (run root@1): `e2e/access-user-tab.spec.ts` (ADM-FR-36 · lan: bảng «Users»), `e2e/groups-list.spec.ts` (ADM-FR-62 · M3-R24: tab «Thành viên» không còn), `e2e/partners.spec.ts` (ADM-FR-74: mục con «Đối tác»), `e2e/users.spec.ts` (ADM-FR-04 · BR-09: bảng «Users»). Không phải lỗi sản phẩm: ca viết cho hành vi đã gỡ; chưa sửa (xem «Việc còn lại»).

## Việc còn lại
- 6 spec job `cr196` CHƯA chạy được tới ca nào (0 pass 0 fail): stack `_cr196-stack.ts` đỏ 3 lần liên tiếp vì lỗi test (thiếu nhóm quyền công ty; `name` nhóm là đối tượng {vi,en}). Lỗi cuối đã sửa ở commit cuối nhưng CHƯA chạy lại (hết 4 lượt e2e). Chạy: `run-tests.ps1 -Step e2e -Filter cr196`; đỏ nào sau đó là selector/nhãn của 5 spec cũ + hành trình (viết chưa từng chạy) ⇒ qc sửa rồi `test:lock:write`.
- Sửa 4 ca root ở trên: chuyển sang platform_admin mở `/tenants/<acme>?tab=members` hoặc thay bằng khẳng định hành vi mới (tenant_admin không còn bảng Users/tab Thành viên).
- Chưa rà: `e2e/contracts-web` (`legacy-routes.cw.ts`, `mobile-rules.cw.ts`, `org-visibility.cw.ts` còn `/contracts/settings/members`), ảnh nền `e2e/contracts-web/baseline/*/s01-login-*`, `e2e/deployed/02-contracts-pages.deployed.ts`, `e2e/app-roles.spec.ts` («Toàn quyền» ở RolesPanel admin-web, không đổi), `e2e/cr161/*`, `e2e/cr169/*` (mô tả «Toàn quyền» chỉ là chú thích). Chưa chạy job contracts-web.
- tests/.lock đã ghi lại (1645 file, verify OK) kèm các file e2e chưa xanh — qc phải khoá lại sau khi sửa.
