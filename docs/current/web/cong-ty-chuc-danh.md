# Web · Tab Chức danh (CR-196)

Cập nhật: 2026-12-01 · Nguồn: cr196-a15-titles-tab (đợt gop-2026-12-01-d8).

#### Yêu cầu: Quản lý chức danh trong tab «Chức danh» (nguồn: cr196-a15-titles-tab)
Người có Nhân viên: Quản trị thêm, đổi tên, xoá chức danh; xoá chức danh đang có người giữ phải chọn chức danh thay thế. Người chỉ xem thấy bảng, không có nút sửa.
- Kịch bản: khi thêm chức danh thì hiện trong bảng [test: e2e/cr196/titles.spec.ts » thêm chức danh: nhập tên]
- Kịch bản: khi đổi tên thì người đang giữ đổi theo [test: e2e/cr196/titles.spec.ts » đổi tên chức danh: người đang giữ đổi theo]
- Kịch bản: khi xoá chức danh đang dùng thì phải chọn chức danh thay thế [test: e2e/cr196/titles.spec.ts » xoá chức danh đang dùng]
- Kịch bản: khi người chỉ xem mở tab thì không có nút thêm sửa xoá [test: e2e/cr196/titles.spec.ts » người chỉ có quyền xem]
- Kịch bản: tên rỗng hoặc quá 80 ký tự bị chặn, tối đa 5 chức danh kiêm nhiệm [test: apps/workspace-web/src/features/company/titles/titles-logic.test.ts » checkTitleName]
