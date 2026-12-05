# Giao diện · Tab Nhân viên (CR-196)

Cập nhật: 2026-12-05 · Nguồn: cr196-a14-staff-ui (đợt gop-2026-12-01-d8).

#### Yêu cầu: Tab Nhân viên (nguồn: cr196-a14-staff-ui)
Bảng nhân viên cuộn riêng, chip cùng hàng nút Thêm, email dưới tên hoặc cột riêng (`platform/company-staff-table.md`). Công ty xem danh sách nhân viên theo chip trạng thái, lọc theo phòng ban và nhóm quyền, tìm theo tên hoặc tên đăng nhập; điện thoại hiện thẻ.
- Kịch bản: khi quản trị mở tab Nhân viên thì thấy cột Email, chip Đang làm được chọn và menu ⋯ của người khác [test: e2e/cr196/staff.spec.ts » quản trị thấy cột Email]
- Kịch bản: khi người chỉ xem mở tab thì không có cột Email và không có menu ⋯ [test: e2e/cr196/staff.spec.ts » người chỉ xem `an`]
- Kịch bản: dòng của chính mình không có Cho nghỉ việc [test: e2e/cr196/staff.spec.ts » dòng của chính mình]
- Kịch bản: quản trị chuyển phòng ban cho một người [test: e2e/cr196/staff.spec.ts » chuyển phòng ban]
- Kịch bản: cấp lại mật khẩu tạm hiện một lần kèm nút Chép ⚠ Đã đổi tiếp (cr196-reset-admin-only, Q11): mục theo cờ `can_reset_password` của máy chủ, chỉ quản trị công ty [test: e2e/cr196/staff.spec.ts » cấp lại mật khẩu tạm]
- Kịch bản: chip Đã nghỉ chỉ có Mở lại tài khoản ⚠ Đã đổi tiếp (cr196-reopen-admin-only, Q12): mục «Mở lại tài khoản» theo cờ `can_reopen` của máy chủ (chỉ quản trị công ty), không theo Nhân viên: Quản trị [test: e2e/cr196/staff.spec.ts » chip Đã nghỉ]
- Kịch bản: menu theo quyền, trạng thái và dòng của mình [test: apps/workspace-web/src/features/company/staff/staff.lib.test.ts » quyền: cột email chỉ cho Nhân viên: Quản trị; apps/workspace-web/src/features/company/staff/staff.lib.test.ts » menu ⋯ theo cờ × trạng thái]
- Kịch bản (CR-201, nguồn: cr201-status-icon): ô Trạng thái ở bảng và thẻ điện thoại chỉ hiện biểu tượng màu (Đang làm xanh, Chưa đăng nhập vàng, Đã nghỉ xám), rê chuột thấy chữ, trình đọc màn hình đọc chữ; chip lọc giữ chữ [test: apps/workspace-web/src/features/company/staff/staff-table.test.tsx » CR-201]
