# Web · Hành trình nghiệm thu đợt A (CR-196)

Cập nhật: 2026-12-01 · Nguồn: cr196-a18-e2e (đợt gop-2026-12-01-d8).

#### Yêu cầu: Hành trình nghiệm thu đợt A (mỗi bước do đúng vai làm) (nguồn: cr196-a18-e2e)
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
