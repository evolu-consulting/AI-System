# Web · Màn Nhóm quyền (CR-196)

Cập nhật: 2026-12-01 · Nguồn: cr196-a16-roles-ui (đợt gop-2026-12-01-d8).

#### Yêu cầu: Màn Nhóm quyền (nguồn: cr196-a16-roles-ui)
Người có Phân quyền: Quản trị tạo, sửa mức, xoá nhóm; người khác chỉ xem kèm ghi chú.
- Kịch bản: khi tạo nhóm quyền thì hiện trong bảng với nhãn Công ty tạo [test: e2e/cr196/roles.spec.ts » tạo nhóm quyền: nhập tên]
- Kịch bản: khi sửa mức thì bảng hiện mức mới và nhóm mặc định khoá tên [test: e2e/cr196/roles.spec.ts » sửa mức nhóm: đổi Việc]
- Kịch bản: khi hạ mức làm hết người quản trị thì báo lỗi và không lưu [test: e2e/cr196/roles.spec.ts » hạ Phân quyền của nhóm Quản lý]
- Kịch bản: khi người chỉ xem mở màn thì không có nút tạo, sửa, xoá [test: e2e/cr196/roles.spec.ts » người chỉ có quyền xem]
- Kịch bản: mức Hợp đồng vượt trần Evolu bị khoá, lỗi API đổi sang câu chữ, đếm đang dùng/đã nghỉ [test: apps/workspace-web/src/features/company/roles/roles-logic.test.ts » levelDisabled]
