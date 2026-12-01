# Giao diện · Thêm nhân viên (CR-196)

Cập nhật: 2026-12-01 · Nguồn: cr196-a14-staff-ui (đợt gop-2026-12-01-d8).

#### Yêu cầu: Thêm nhân viên (nguồn: cr196-a14-staff-ui)
Quản trị nhập họ tên, hệ thống gợi ý tên đăng nhập (sửa được); nhóm quyền tự điền theo chức danh; tạo xong mật khẩu tạm hiện một lần kèm nút Chép. Email BẮT BUỘC (CR-197); bấm Tạo thì mọi ô sai báo cùng lúc; ô «Cấp quản lý» chỉ liệt kê trưởng phòng; nhóm quản trị có cảnh báo (`platform/company-staff-form.md`).
- Kịch bản: khi nhập họ tên thì tên đăng nhập tự gợi ý và tạo xong hiện mật khẩu tạm một lần [test: e2e/cr196/add-staff.spec.ts » thêm nhân viên: tên đăng nhập tự gợi ý]
- Kịch bản: khi trùng người đang làm thì báo ngay tại ô, trùng người đã nghỉ thì hỏi mở lại tài khoản ⚠ Đã đổi tiếp (cr196-reopen-admin-only, cr196-add-staff-ui): chỉ người có Phân quyền: Quản trị thấy lời hỏi và nút; người khác chỉ thấy lời nhắc nhờ quản trị công ty (`admin/co-quan-tri-cong-ty.md`) [test: e2e/cr196/add-staff.spec.ts » tên đăng nhập trùng người đang làm]
- Kịch bản: khi tên đăng nhập sai định dạng thì báo lỗi tiếng Việt [test: e2e/cr196/add-staff.spec.ts » sửa tên đăng nhập sai định dạng]
- Kịch bản: người chỉ xem không thấy nút Thêm nhân viên [test: e2e/cr196/add-staff.spec.ts » người chỉ xem]
- Kịch bản: tên đăng nhập hiển thị theo gợi ý hoặc chữ đã gõ [test: apps/workspace-web/src/features/company/staff/staff.lib.test.ts » tên đăng nhập: chưa sửa]
