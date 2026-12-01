---
id: cr196-a9-staff-api
lát: cr196-a9-staff-api
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: A5, A7, A8
---
## Plan (ngắn)
API nhân viên của công ty (`/admin/company/staff*`) + đổi gác `/admin/users*`, `/admin/org*` sang khu vực Nhân viên. Plan §1.6, §3 A9, §5.12, §5.13, §5.19.

## Làm
- [x] `staff.{routes,service,repo,rules}.ts`: danh sách một SQL, gợi ý tên đăng nhập, tạo, mở lại, cấp lại mật khẩu tạm, PATCH phòng/quản lý.
- [x] `users.routes.ts`, `org.routes.ts`: gác `requireArea('staff')` (GET ≥ Xem, còn lại Quản trị); PATCH role người nội bộ ⇒ 422 ROLE_DERIVED.
- [x] `org.service.setManagerIn`: tách phần ghi để tạo/sửa nhân viên dùng chung luật quản lý.

## Không làm / Chạm
Không frontend, không cho nghỉ (A10), không migration. Chạm `users.service.ts` (chỉ bớt dòng), `users.company-role.ts` (bỏ followLegacyRole).

## Test tối thiểu
int `staff.service.int.test.ts`, perf `staff.perf.int.test.ts`, unit `staff.rules.test.ts`.

## Quyết định trong lúc làm
- Trạng thái DTO `locked` = «Chưa đăng nhập» (must_change_password và last_login_at null); `left` = active=false; không đổi contract.
- Người không có Phân quyền: Quản trị tạo nhân viên: nhóm = gợi ý của chức danh chính, không có ⇒ «Nhân viên»; `role_id` gửi lên bị bỏ qua.
- PATCH phòng/quản lý không gọi lockAreaAdmins (không đổi quản trị; tránh đảo thứ tự khoá với advisory của cơ cấu).
- Lỗi nghiệp vụ không có mã riêng (nhân viên chưa nghỉ khi mở lại, đã nghỉ khi cấp lại mật khẩu, trưởng phòng bị chuyển) ⇒ 400 VALIDATION_ERROR kèm `details.reason`.
- Tìm q: ilike tên/tên đăng nhập (chưa có unaccent trong DB).
- Cấp lại mật khẩu dùng `users.service.resetPassword`: nhật ký chưa mang lý do hỗ trợ của người Evolu.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d8)

### ADDED company/nhan-vien-api.md
#### Yêu cầu: Danh sách nhân viên
Một lời gọi trả tên, tên đăng nhập, phòng ban, chức danh chính + kiêm nhiệm, quản lý, nhóm quyền, trạng thái, số theo trạng thái; email chỉ hiện cho người có Nhân viên: Quản trị.
- Kịch bản: khi người có Nhân viên: Xem mở danh sách thì thấy đủ người nhưng không có email, người Quản trị thấy email [test: apps/admin-api/src/modules/company/staff.service.int.test.ts » Nhân viên Xem thấy danh sách nhưng không có email]
- Kịch bản: khi 500 người thì danh sách vẫn đúng một câu SQL và p95 dưới 150 ms [test: apps/admin-api/src/modules/company/staff.perf.int.test.ts » 500 người: một câu SQL]
#### Yêu cầu: Quyền ghi
Thêm, mở lại, cấp lại mật khẩu, đổi phòng/quản lý cần Nhân viên: Quản trị; người Evolu phải có lý do.
- Kịch bản: khi người không có Nhân viên: Quản trị ghi thì bị 403 [test: apps/admin-api/src/modules/company/staff.service.int.test.ts » ⇒ 403 khi ghi]
- Kịch bản: khi người Evolu ghi không kèm lý do thì bị 422 REASON_REQUIRED [test: apps/admin-api/src/modules/company/staff.service.int.test.ts » người Evolu ghi mà không có lý do]
#### Yêu cầu: Thêm nhân viên
Tạo tài khoản mật khẩu tạm hiện một lần, kèm phòng, chức danh, quản lý, nhóm quyền; vào group Hợp đồng theo mức. Trùng người đang làm ⇒ 409; trùng người đã nghỉ ⇒ 409 STAFF_LEFT_EXISTS kèm id.
- Kịch bản: khi thêm người mới thì đủ phòng, chức danh, quản lý, nhóm, group Hợp đồng và trùng bị chặn [test: apps/admin-api/src/modules/company/staff.service.int.test.ts » tạo: phòng + chức danh]
- Kịch bản: khi người thêm không có Phân quyền: Quản trị thì nhóm theo chức danh gợi ý hoặc Nhân viên [test: apps/admin-api/src/modules/company/staff.service.int.test.ts » lấy nhóm gợi ý của chức danh]
- Kịch bản: khi gõ họ tên có dấu thì gợi ý tên đăng nhập không dấu, trùng thì thêm số [test: apps/admin-api/src/modules/company/staff.service.int.test.ts » gợi ý tên đăng nhập]
#### Yêu cầu: Mở lại và cấp lại mật khẩu
- Kịch bản: khi mở lại người đã nghỉ thì thành Nhân viên đang làm với mật khẩu tạm mới và group Hợp đồng trở lại [test: apps/admin-api/src/modules/company/staff.service.int.test.ts » mở lại: Nhân viên đang làm]
- Kịch bản: khi người khác người tạo cấp lại mật khẩu tạm thì mật khẩu cũ bị huỷ [test: apps/admin-api/src/modules/company/staff.service.int.test.ts » N2: người khác người tạo]
#### Yêu cầu: Đổi phòng ban và quản lý
- Kịch bản: khi đổi phòng và quản lý thì danh sách hiện đúng; phòng lạ ⇒ 404 [test: apps/admin-api/src/modules/company/staff.service.int.test.ts » PATCH phòng ban + quản lý]
### ADDED admin/gac-nhan-vien.md
#### Yêu cầu: Gác `/admin/users*` và `/admin/org*` theo khu vực Nhân viên
Đọc cần Nhân viên ≥ Xem, ghi cần Nhân viên: Quản trị; người Evolu qua. Đổi `role` của người nội bộ ⇒ 422 ROLE_DERIVED.
- Kịch bản: khi PATCH role người nội bộ thì 422 ROLE_DERIVED và không đổi gì [test: apps/admin-api/src/modules/users/users.service.int.test.ts » PATCH role trên người nội bộ]

## Việc còn lại
- Fixture acceptance (tests/acceptance, QC khoá) nào tạo tenant_admin bằng SQL thẳng không kèm nhóm quyền sẽ 403 ở `/admin/users*`, `/admin/org*`: QC cập nhật.

## Tranh chấp test
Test QC khoá cần QC cập nhật (không sửa ở lát này): `tests/acceptance/M1/users.int.test.ts`, `users-isolation.int.test.ts`, `error-codes.int.test.ts` các ca PATCH `role` người nội bộ (nay 422 ROLE_DERIVED, vai suy ra từ nhóm quyền, plan §1.6); `middleware.int.test.ts` «owner hạ role binh → member» (trigger A1 suy lại role từ nhóm ⇒ vẫn tenant_admin). Ca LAST_ADMIN qua PATCH role cũng đi theo ROLE_DERIVED.

**QC xử lý (26/11) — 8 ca sửa test, 1 ca trả code.** Theo plan §1.2, §1.6, Q4, quyết định 21 (soát Opus đồng ý):
- Sửa test (spec đổi, không phải lỗi): `users.int.test.ts` M1-R16, M1-R11 (binh/chi), M1-R12 (an→platform_admin); `users-isolation.int.test.ts` M1-AC05 (hoa tự hạ, hoa admin cuối), M1-R11 (zoe), M1-R12 (gán platform_admin); `middleware.int.test.ts` M1-R12. PATCH `role` người nội bộ ⇒ 422 ROLE_DERIVED + kiểm không đổi gì. Hạ quyền đổi sang chuyển nhóm quyền: middleware gán binh nhóm «Nhân viên» bằng SQL (trigger suy ra member) ⇒ 403; binh `PUT /admin/company/members/chi/role` «Nhân viên» ⇒ 200; admin chuyển hoa (Phân quyền: Quản trị cuối) sang «Nhân viên» ⇒ 409 LAST_PERM_ADMIN (giữ BR-08). Ca zoe trỏ sang `roles.service.int.test.ts` (BR-NQ-4). Khoá lại 4 file (`_fixtures.ts` thêm `expectCompanyErr`, `companyRoleId`).
- **Trả code (test đúng):** `users-isolation.int.test.ts` «đồng thời: admin và admin2 khoá nhau» — 0×200. `users.service.ts:310` (commit 3c3a8fc80) gọi `assertAreaAdmins` cả ở tenant platform (không có nhóm quyền, trigger 0044 bỏ qua) ⇒ platform_admin không khoá được nhau. BR-QT-4 chỉ áp cho công ty ⇒ bỏ qua tenant platform.
- Sửa thêm `db-schema.int.test.ts` «CHECK: role lạ» (đỏ do admin 0044 của lát này): ở công ty thường trigger suy lại role ⇒ kiểm role lạ thành member; CHECK 23514 kiểm trên tenant platform (trigger bỏ qua).
- `db-schema`/`db-rls` đếm bảng: thêm `admin.company_roles` (admin 0041, RLS bật, không FORCE) ⇒ 30 bảng admin.*, 24 bảng bật RLS. Bảng hub CR-196 (0173 job_titles/person_titles) nằm ở migrations-hub, không thuộc danh sách này. Spec đổi hợp lệ.
- Cần BA: M1-R16 «lên tenant_admin cần email» — nay lên qua nhóm quyền; chuyển nhóm có Phân quyền: Quản trị cho người chưa có email có bị chặn không? Chưa có test.
