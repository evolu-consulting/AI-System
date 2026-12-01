# Công ty · API nhân viên (CR-196)

Cập nhật: 2026-12-01 · Nguồn: cr196-a9-staff-api (đợt gop-2026-12-01-d8).

#### Yêu cầu: Danh sách nhân viên (nguồn: cr196-a9-staff-api)
Một lời gọi trả tên, tên đăng nhập, phòng ban, chức danh chính + kiêm nhiệm, quản lý, nhóm quyền, trạng thái, số theo trạng thái; email chỉ hiện cho người có Nhân viên: Quản trị.
- Kịch bản: khi người có Nhân viên: Xem mở danh sách thì thấy đủ người nhưng không có email, người Quản trị thấy email [test: apps/admin-api/src/modules/company/staff.service.int.test.ts » Nhân viên Xem thấy danh sách nhưng không có email]
- Kịch bản: khi 500 người thì danh sách vẫn đúng một câu SQL và p95 dưới 150 ms [test: apps/admin-api/src/modules/company/staff.perf.int.test.ts » 500 người: một câu SQL]

#### Yêu cầu: Quyền ghi (nguồn: cr196-a9-staff-api)
Thêm và đổi phòng/quản lý cần Nhân viên: Quản trị; người Evolu phải có lý do. ⚠ Đã đổi tiếp (cr196-reset-admin-only, cr196-reopen-admin-only): cấp lại mật khẩu và mở lại cần Phân quyền: Quản trị, không phải Nhân viên: Quản trị (`company/nhan-vien-tai-khoan.md`, `company/nhan-vien-mo-lai.md`).
- Kịch bản: khi người không có Nhân viên: Quản trị ghi thì bị 403 [test: apps/admin-api/src/modules/company/staff.service.int.test.ts » ⇒ 403 khi ghi]
- Kịch bản: khi người Evolu ghi không kèm lý do thì bị 422 REASON_REQUIRED [test: apps/admin-api/src/modules/company/staff.service.int.test.ts » người Evolu ghi mà không có lý do]

#### Yêu cầu: Thêm nhân viên (nguồn: cr196-a9-staff-api)
Tạo tài khoản mật khẩu tạm hiện một lần, kèm email (BẮT BUỘC từ CR-197, thiếu hoặc null ⇒ 400 VALIDATION_ERROR có path email; nhân viên cũ chưa có email giữ nguyên; `platform/company-staff-form.md`), phòng, chức danh, quản lý, nhóm quyền; vào group Hợp đồng theo mức. Trùng người đang làm ⇒ 409; trùng người đã nghỉ ⇒ 409 STAFF_LEFT_EXISTS kèm id.
- Kịch bản: khi thêm người mới thì đủ phòng, chức danh, quản lý, nhóm, group Hợp đồng và trùng bị chặn [test: apps/admin-api/src/modules/company/staff.service.int.test.ts » tạo: phòng + chức danh]
- Kịch bản: khi người thêm không có Phân quyền: Quản trị thì nhóm theo chức danh gợi ý hoặc Nhân viên [test: apps/admin-api/src/modules/company/staff.service.int.test.ts » lấy nhóm gợi ý của chức danh]
- Kịch bản: khi gõ họ tên có dấu thì gợi ý tên đăng nhập không dấu, trùng thì thêm số [test: apps/admin-api/src/modules/company/staff.service.int.test.ts » gợi ý tên đăng nhập]

#### Yêu cầu: Mở lại và cấp lại mật khẩu (nguồn: cr196-a9-staff-api)
- Kịch bản: (⚠ Đã đổi tiếp cr196-reopen-admin-only: chỉ Phân quyền: Quản trị) khi mở lại người đã nghỉ thì thành Nhân viên đang làm với mật khẩu tạm mới và group Hợp đồng trở lại [test: apps/admin-api/src/modules/company/staff.service.int.test.ts » mở lại: Nhân viên đang làm]
- Kịch bản: (⚠ Đã đổi tiếp cr196-reset-admin-only: chỉ Phân quyền: Quản trị) khi người khác người tạo cấp lại mật khẩu tạm thì mật khẩu cũ bị huỷ [test: apps/admin-api/src/modules/company/staff.service.int.test.ts » N2: người khác người tạo]

#### Yêu cầu: Đổi phòng ban và quản lý (nguồn: cr196-a9-staff-api)
⚠ Đã đổi tiếp (cr197-staff-form): «Cấp quản lý» chỉ gồm trưởng phòng; máy chủ từ chối `manager_not_head` (BR-189-5, `platform/company-staff-form.md`).
- Kịch bản: khi đổi phòng và quản lý thì danh sách hiện đúng; phòng lạ ⇒ 404 [test: apps/admin-api/src/modules/company/staff.service.int.test.ts » PATCH phòng ban + quản lý]
