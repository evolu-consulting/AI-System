# Giao diện · Hộp Cho nghỉ việc (CR-196)

Cập nhật: 2026-12-01 · Nguồn: cr196-a14-staff-ui (đợt gop-2026-12-01-d8).

#### Yêu cầu: Hộp Cho nghỉ việc (nguồn: cr196-a14-staff-ui)
Người có Nhân viên: Quản trị xem trước số hợp đồng, bước duyệt, việc đang làm sẽ chuyển và số uỷ quyền chỉ liệt kê; chọn người nhận (mặc định cấp quản lý trực tiếp) rồi bấm nút đỏ «Khoá đăng nhập & chuyển việc». Bị chặn thì liệt kê từng nhóm kèm lý do và cách xử lý; chưa có gì thay đổi.
- Kịch bản: khi mở hộp thì thấy số việc sẽ chuyển và người nhận mặc định là cấp quản lý [test: e2e/cr196/offboard.spec.ts » xem trước số việc]
- Kịch bản: khi cho nghỉ thành công thì người đó sang chip Đã nghỉ và hiện số việc đã chuyển [test: e2e/cr196/offboard.spec.ts » cho nghỉ thành công]
- Kịch bản: khi người nhận không nhận được hợp đồng thì hiện danh sách chặn kèm cách xử lý [test: e2e/cr196/offboard.spec.ts » bị chặn]
- Kịch bản: không cho nghỉ chính mình [test: e2e/cr196/offboard.spec.ts » không có Cho nghỉ việc ở dòng của mình]
- Kịch bản: mã chặn → vì sao và cách xử lý bằng tiếng Việt [test: apps/workspace-web/src/features/company/staff/staff.lib.test.ts » mã chặn nghỉ việc]
- Kịch bản: API cho nghỉ việc tới được hub ở dev proxy và nginx [test: apps/workspace-web/scripts/deploy-proxy.test.ts » CR-196 A17]
