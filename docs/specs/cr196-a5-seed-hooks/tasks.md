---
id: cr196-a5-seed-hooks
lát: cr196-a5-seed-hooks
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: cr196-a1-company-roles, cr196-a4-backfill
---
## Plan (ngắn)
Từ nay công ty mới / người mới / bật contracts luôn giữ nhóm quyền nhất quán: không ai có `company_role_id` NULL, thành viên group contracts theo mức Hợp đồng của nhóm. Plan §1.1, §1.2, §3 dòng A5, §5.6.

## Làm
- [x] `aa/modules/company/company-seed.repo.ts`: seed nhóm (theo tập), nối nhóm mặc định ↔ vai app contracts, thêm người vào group theo nhóm (3 câu SQL cố định).
- [x] `createFirstAdmin` (tenants.service) seed + người đầu là «Quản lý»; `onboard.repo.insertTenant` seed; import: seed + nhóm cho người nhập.
- [x] `enablePack` contracts: nối vai + mọi người nội bộ vào group theo nhóm (thay «chỉ tenant_admin → owner»); gói khác giữ cách cũ.
- [x] `createUser`/`createUserIn`: nhận `company_role_id` (UserCreateRequest, tuỳ chọn), mặc định «Nhân viên», `role` kiểu cũ ánh xạ, vào group contracts.
- [x] Test int: `packs.first-admin.int.test.ts`, `users.service.int.test.ts`.

## Không làm / Chạm
Không API nhóm quyền (A7), API nhân viên (A9), FE, migration. Chạm `packages/contracts/src/users.ts` (thêm `company_role_id` tuỳ chọn).

## Test tối thiểu
int `packs.first-admin.int.test.ts`, `users.service.int.test.ts`; chạy lại int tenant-onboard + identity-import đã có.

## Quyết định trong lúc làm
- Hành vi mới cho vận hành (plan §5.6): bật contracts qua wizard/onboard cấp group cho MỌI người nội bộ theo nhóm quyền của họ, không chỉ tenant_admin → owner. Ghi release notes.
- Chỉ gói `contracts` đổi; gói khác (pkdemo...) vẫn chỉ đưa tenant_admin vào vai Chủ gói.
- Vẫn bật bằng `opts.grantTenantAdmins` (wizard/onboard); importer/CLI không truyền ⇒ không tự thêm ai (như cũ).
- `company-seed.repo.ts` import trực tiếp, không qua `company/public.ts`, vì public kéo routes (A9 sẽ import users.service) ⇒ vòng.
- `createUserIn` luôn gọi seed (idempotent, một câu) để công ty tạo bằng SQL thô vẫn có nhóm; người ngoài và platform_admin không có nhóm.
- Có `company_role_id` thì bỏ qua `role` gửi lên; role thật do trigger suy (`perm_level=admin` ⇒ tenant_admin); email vẫn bắt buộc với quản trị.
- `company_role_id` khác công ty / không tồn tại ⇒ 400 `INVALID_REFERENCE` (không lộ công ty khác).
- PATCH `role` kiểu cũ trên người nội bộ ⇒ đổi sang nhóm Quản lý/Nhân viên (giữ tương thích onboarding yaml «lên quản trị»; A9 thay bằng ROLE_DERIVED). Không đổi group contracts khi đổi nhóm theo đường này (health luật 7 sẽ báo).
- Chấp nhận PATCH `role` cũ không đổi group contracts CHỈ KHI A9 (ROLE_DERIVED) phát hành cùng đợt deploy; nếu A5 lên trước A9 thì health luật 7 sẽ báo lệch.
- PATCH `role` cũ đổi nhóm xong gọi `assertAreaAdmins` (còn ≥1 Quản trị Phân quyền và Nhân viên) ⇒ 409; `company_role_id` kèm người ngoài/platform_admin ⇒ 400 INVALID_REFERENCE.
- Import: sau `insertDefaultRolesFor` gọi `linkContractsRoles` theo tập để nhóm mặc định nối vai app.
- Import: quản trị ⇒ Quản lý, vai gói viewer ⇒ Chỉ xem, còn lại ⇒ Nhân viên; group vẫn do đường import cũ gán.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-link)

### ADDED admin/nhom-quyen-gieo-tao.md
#### Yêu cầu: Công ty mới, người mới và bật Hợp đồng giữ nhóm quyền nhất quán
Công ty mới có 3 nhóm mặc định; người đầu tiên là «Quản lý»; người mới mặc định «Nhân viên» (hoặc nhóm chọn); bật Hợp đồng đưa mọi người vào group theo mức Hợp đồng của nhóm.
- Kịch bản: khi tạo công ty mới thì có 3 nhóm mặc định và người đầu tiên là Quản lý, tenant_admin [test: apps/admin-api/src/modules/packs/packs.first-admin.int.test.ts » công ty mới ⇒ 3 nhóm quyền mặc định]
- Kịch bản: khi onboarding tạo công ty thì có 3 nhóm mặc định [test: apps/admin-api/src/modules/packs/packs.first-admin.int.test.ts » onboarding insertTenant ⇒ công ty có 3 nhóm quyền mặc định]
- Kịch bản: khi bật Hợp đồng thì mọi người vào group đúng nhóm, nhóm mức Không không có group, bật lại không nhân đôi [test: apps/admin-api/src/modules/packs/packs.first-admin.int.test.ts » bật contracts ⇒ mọi người nội bộ vào group đúng nhóm quyền]
- Kịch bản: khi tạo người mới không chọn nhóm thì là Nhân viên và vào group editor [test: apps/admin-api/src/modules/users/users.service.int.test.ts » createUser mặc định ⇒ nhóm Nhân viên]
- Kịch bản: khi tạo người mới ở công ty chưa bật Hợp đồng thì có nhóm Nhân viên nhưng không group [test: apps/admin-api/src/modules/users/users.service.int.test.ts » công ty chưa bật contracts ⇒ có nhóm Nhân viên]
- Kịch bản: khi chọn nhóm Chỉ xem thì vào group viewer, nhóm mức Không thì không group [test: apps/admin-api/src/modules/users/users.service.int.test.ts » company_role_id Chỉ xem ⇒ group viewer]
- Kịch bản: khi chọn nhóm của công ty khác thì bị từ chối và không tạo người [test: apps/admin-api/src/modules/users/users.service.int.test.ts » company_role_id của công ty khác ⇒ INVALID_REFERENCE]
- Kịch bản: khi gọi kiểu cũ role=tenant_admin thì là Quản lý, role=member thì là Nhân viên [test: apps/admin-api/src/modules/users/users.service.int.test.ts » tham số role kiểu cũ]
- Kịch bản: khi PATCH role kiểu cũ lên tenant_admin thì người đó chuyển sang nhóm Quản lý [test: thủ công — luật đã được cr196-a9-staff-api thay (PATCH role trên người nội bộ ⇒ 422 ROLE_DERIVED, users.service.int.test.ts)]
- Kịch bản: khi import công ty mới thì owner/editor/viewer vào nhóm Quản lý/Nhân viên/Chỉ xem, nhóm nối vai app, đúng group, import lại không nhân đôi [test: apps/admin-api/src/modules/identity-import/import.roles.int.test.ts » import ⇒ owner→Quản lý]
- Kịch bản: khi PATCH role cũ hạ người Quản lý duy nhất có Nhân viên: Quản trị thì bị 409 và không đổi gì [test: apps/admin-api/src/modules/users/users.service.int.test.ts » hạ người Quản lý duy nhất]
- Kịch bản: khi tạo người ngoài kèm company_role_id thì bị từ chối [test: apps/admin-api/src/modules/users/users.service.int.test.ts » người ngoài kèm company_role_id]

## Việc còn lại
- Chạy int trên evotest.
