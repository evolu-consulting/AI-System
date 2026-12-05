---
id: cr201-staff-delete
lát: cr201-staff-delete
cr: CR-201
làn: đầy đủ
migration: chưa rõ (agent quyết, ưu tiên không)
phụ thuộc:
---
## Plan (ngắn)
Nhân viên: «Xoá (tạo nhầm)» trong menu ⋯. Chỉ khi tài khoản chưa đăng nhập lần nào (last_login_at null) VÀ chưa dính dữ liệu ở hub (hợp đồng, việc, bước duyệt, uỷ quyền, tin nhắn… — dùng lại cách đếm của offboard-preview). Không đủ ⇒ mục mờ kèm lý do (khuôn «resetDenied»). Quyền: Nhân viên: Quản trị; không xoá chính mình; nhật ký ghi lại. Xoá xong tên đăng nhập dùng lại được. Ngoại lệ hẹp của BR-NG-4 (docs/specs/CR-196/nghiep-vu.md:232).

## Làm
- [x] hub `0177_cr201_staff_refs.sql` (+ `_journal.json`): hàm DEFINER `hub.staff_refs(tenant, users[])` chỉ trả số đếm (người, loại, n) trên review/uỷ quyền/quy trình/hội thoại/chữ ký (hub) + hợp đồng/việc/tin nhắn (gói Hợp đồng) + bài/bình luận (Bảng tin), bảng chưa có ⇒ bỏ qua; EXECUTE chỉ `admin_rw`.
- [x] `staff.rules.ts` `deleteDenial` (một luật cho cờ danh sách và DELETE); `staff.repo.ts` `deleteFacts`/`hubRefCounts`/`deleteStaffRow`; `staff.delete.ts` `deleteDenials` (theo tập, 3 câu cố định mỗi trang) + `deleteStaff` (một tx configWrite: lockAreaAdmins → khoá hàng → đọc lại mọi điều kiện kể cả staff_refs ngay trước DELETE → xoá trong savepoint, FK ⇒ 409 has_data → assertAreaAdmins → audit `delete`).
- [x] `DELETE /admin/company/staff/:id` (`guard staff admin` + `reasonGuard`); mã lỗi mới `STAFF_DELETE_BLOCKED` 409 `details.reason ∈ logged_in|admin|has_org|has_data`; `StaffRow.can_delete`.
- [x] Web: `menuActions` thêm `delete`/`deleteDenied`; `DeleteConfirm.tsx`; `deleteStaff` api; mutation trong `use-staff-actions`; i18n vi/en.
- [x] e2e `e2e/cr196/staff-delete.spec.ts` (viết, chưa chạy).

## Không làm / Chạm
Không làm: sửa tên/tên đăng nhập; đổi luồng Cho nghỉ việc; xoá dữ liệu hub (chỉ `hub.person_titles` của chính người đó); đếm bảng thông báo/hồ sơ/tuỳ chọn riêng của người (không phải dữ liệu nghiệp vụ, mồ côi vô hại).
Chạm: `packages/db/migrations-hub/0177*`, `apps/admin-api/src/modules/company/staff.{rules,repo,delete,account,routes}.ts`, `lib/errors.ts`, `packages/contracts/src/company.ts`, `apps/workspace-web/src/features/company/staff/*`, `packages/i18n/locales/company/*`.

## Test tối thiểu
unit `staff.rules.test.ts`, `staff.lib.test.ts`, `staff.form.test.ts`; int `staff.delete.int.test.ts` (kèm hàm DEFINER); e2e viết, chưa chạy; tsc admin-api, workspace-web, contracts.

## Quyết định trong lúc làm
- Migration hub 0177 bắt buộc (điều phối chốt phương án A): `admin_rw` không đọc bảng hub/gói, không có FK từ hub tới `admin.users`.
- Chỉ MỘT cờ `can_delete` + một câu lý do cố định ở mục mờ (không trả lý do riêng từng dòng) — khuôn `resetDenied`; lý do cụ thể có ở 409 `details.reason`.
- Người đang/từng là quản trị, đang quản lý người khác/trưởng phòng/giám đốc ⇒ không xoá (xoá sẽ làm người khác mất quản lý qua CASCADE) ⇒ dùng Cho nghỉ việc. Nên không cần bàn «quản trị cuối».
- Hub có mà hàm không gọi được ⇒ fail-closed (cờ false; DELETE 409 has_data), DB không có Hub ⇒ xoá được.
- `hub.staff_refs` dùng EXISTS theo từng người (n = số nguồn còn tham chiếu, không phải số hàng); chỉ người còn là ứng viên (chưa đăng nhập, không bị luật admin/cơ cấu chặn) mới bị đếm ở hub ⇒ mỗi trang tối đa 3 câu xoá (`deleteFacts`, kiểm hàm, `staff_refs`), 0 câu nếu người gọi không có quyền xoá. Khe TOCTOU còn lại ghi `docs/TECH-DEBT.md` #343.
- `contracts.partner_settings` (reviewer nêu) đã bị gỡ ở pack-contracts 0111 (CR-146b): người phụ trách HĐ nhận nay là `hub.process_defs.trigger.params.owner_user_id` ⇒ đếm ở đó.
- Không đếm các cột «người làm» thuần ghi vết (updated_by…): người chưa đăng nhập không thể là người làm.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-05 (đợt cr201)

### MODIFIED company/cho-nghi-viec.md
#### Yêu cầu: Xoá tài khoản tạo nhầm (ngoại lệ hẹp của «Không xoá tài khoản», BR-NG-4)
Tài khoản không bao giờ bị xoá, trừ một ngoại lệ: Nhân viên: Quản trị xoá «tạo nhầm» một người chưa từng đăng nhập, không phải quản trị, không quản lý ai và không còn dữ liệu nào (hợp đồng, việc, bước duyệt, uỷ quyền, tin nhắn, bài… kể cả đã xong). Còn dính một trong các điều kiện đó thì dùng Cho nghỉ việc. Xoá xong tên đăng nhập dùng lại được; nhật ký ghi việc xoá.
- Kịch bản: người chưa đăng nhập và không dữ liệu thì cờ xoá bật, xoá được, nhật ký ghi, tên đăng nhập tạo lại được [test: apps/admin-api/src/modules/company/staff.delete.int.test.ts » chưa đăng nhập, không dữ liệu ⇒ cờ can_delete = true, xoá được, nhật ký ghi, tên đăng nhập dùng lại được]
- Kịch bản: đã đăng nhập thì từ chối 409 và người còn nguyên [test: apps/admin-api/src/modules/company/staff.delete.int.test.ts » đã đăng nhập ⇒ cờ false, DELETE 409 logged_in, người vẫn còn]
- Kịch bản: còn dữ liệu hub (kể cả uỷ quyền đã thu hồi) thì từ chối 409 và không xoá gì [test: apps/admin-api/src/modules/company/staff.delete.int.test.ts » còn dữ liệu ở hub (uỷ quyền đã thu hồi vẫn tính) ⇒ cờ false, 409 has_data, không xoá gì]
- Kịch bản: còn việc hoặc tin nhắn ở gói Hợp đồng (đã xong cũng tính) thì từ chối [test: apps/admin-api/src/modules/company/staff.delete.int.test.ts » còn việc / tin nhắn ở gói Hợp đồng (đã xong cũng tính) ⇒ 409 has_data]
- Kịch bản: còn là người phụ trách HĐ nhận, người duyệt hoặc người ký của luồng duyệt, được cấp agent, hoặc có phiếu xin đổi chữ ký thì không xoá [test: apps/admin-api/src/modules/company/staff.delete.int.test.ts » từng loại tham chiếu còn lại đều chặn xoá: HĐ nhận (người phụ trách), luồng duyệt (người duyệt, người ký), agent, chữ ký xin đổi]
- Kịch bản: người Evolu xoá thay công ty: thiếu lý do thì bị từ chối, có lý do thì xoá được [test: apps/admin-api/src/modules/company/staff.delete.int.test.ts » người Evolu (platform_admin + ?tenant_id): thiếu lý do ⇒ từ chối, có lý do ⇒ xoá được]
- Kịch bản: đang quản lý người khác thì từ chối, hết quản lý thì xoá được [test: apps/admin-api/src/modules/company/staff.delete.int.test.ts » đang quản lý người khác ⇒ 409 has_org (xoá sẽ làm người khác mất quản lý)]
- Kịch bản: chỉ có quyền Xem, tự xoá mình, hoặc người công ty khác thì bị từ chối [test: apps/admin-api/src/modules/company/staff.delete.int.test.ts » quyền: chỉ có Xem ⇒ 403, không xoá chính mình, người công ty khác ⇒ 404 (RLS)]
- Kịch bản: người được giao quyền Nhân viên: Quản trị (không phải người tạo) xoá được người do quản lý khác tạo [test: apps/admin-api/src/modules/company/staff.delete.int.test.ts » N2: người được giao quyền Nhân viên: Quản trị (không phải người tạo) xoá được người do M1 tạo]
- Kịch bản: người đang hoặc từng là quản trị thì không xoá [test: apps/admin-api/src/modules/company/staff.delete.int.test.ts » người đang/từng là quản trị ⇒ 409 admin (kể cả chưa đăng nhập)]
- Kịch bản: hàm đếm tham chiếu chỉ đếm đúng công ty và chỉ cấp cho quản trị công ty [test: apps/admin-api/src/modules/company/staff.delete.int.test.ts » công ty khác không đếm lẫn, gọi sai công ty ⇒ từ chối, chỉ admin_rw gọi được]
- Kịch bản: menu hiện «Xoá (tạo nhầm)» theo cờ máy chủ, không cờ thì mục mờ kèm lý do [test: apps/workspace-web/src/features/company/staff/staff.lib.test.ts » CR-201: «Xoá (tạo nhầm)» theo cờ máy chủ, không cờ ⇒ mục mờ, không Nhân viên: Quản trị / dòng của mình ⇒ không có]
- Kịch bản: luật từ chối theo thứ tự cố định, người Evolu không cần mức Nhân viên [test: apps/admin-api/src/modules/company/staff.rules.test.ts » thứ tự lý do cố định]

## Việc còn lại
Chạy e2e `e2e/cr196/staff-delete.spec.ts` cuối đợt (điều phối). Gộp Delta vào `docs/current/company/cho-nghi-viec.md` khi đóng.
