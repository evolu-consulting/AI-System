# Giao diện · Sửa UI CÔNG TY đợt A (CR-196)

Cập nhật: 2026-12-01 · Nguồn: cr196-ui-ws (đợt gop-2026-12-01-d8).

#### Yêu cầu: Lối vào CÔNG TY trên điện thoại (nguồn: cr196-ui-ws)
Menu tài khoản trên điện thoại có «Nhân viên & sơ đồ» và «Nhóm quyền» (nhãn như thanh bên); đối tác không thấy.
- Kịch bản: khi nhân viên mở menu tài khoản ở 390px thì thấy hai mục và bấm «Nhóm quyền» sang `/company/roles` [test: e2e/cr196/ui-fixes.spec.ts » menu tài khoản có «Nhân viên & sơ đồ» và «Nhóm quyền»]
- Kịch bản: khi nhân viên nội bộ xem danh sách mục tài khoản thì có hai lối CÔNG TY, đối tác không có [test: apps/workspace-web/src/shell/nav.test.ts » nhân viên nội bộ có hai lối CÔNG TY]

#### Yêu cầu: Nút đóng hộp thoại đủ lớn trên điện thoại (nguồn: cr196-ui-ws)
- Kịch bản: khi mở hộp thoại ở 390px thì nút «×» cao và rộng từ 44px [test: e2e/cr196/ui-fixes.spec.ts » nút đóng hộp thoại cao và rộng ≥ 44px]

#### Yêu cầu: Cho nghỉ việc không bắt chọn người nhận khi không có việc (nguồn: cr196-ui-ws)
- Kịch bản: khi không có việc để chuyển thì không bắt chọn người nhận; có việc hoặc người Evolu thì phải chọn [test: apps/workspace-web/src/features/company/staff/staff.lib.test.ts » không có việc ⇒ không bắt chọn người nhận]

#### Yêu cầu: Không báo «Chỉ xem» khi chưa đọc xong quyền (nguồn: cr196-ui-ws)
- Kịch bản: khi quyền của người xem đang tải thì Nhân viên, Chức danh, Nhóm quyền chưa hiện câu «Chỉ xem»; đọc xong mà không có quyền mới hiện [test: apps/workspace-web/src/features/company/lib/company-levels.test.ts » đang đọc quyền ⇒ chưa kết luận «Chỉ xem»]
