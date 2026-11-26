---
id: cr196-a16-roles-ui
lát: cr196-a16-roles-ui
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: A13, A15, A7
---
## Plan (ngắn)
Màn «Nhóm quyền» (/company/roles): bảng/thẻ + hộp sửa, RoleSelect dùng lại cho dòng nhân viên (A14a).

## Làm
- [x] roles-logic.ts (+test): bảng mức, khoá trần Evolu, đổi lỗi API, đếm «đang dùng».
- [x] api.ts, use-roles.ts, LevelPicker, RoleRows, RoleDialog, RoleMembers, DeleteRoleDialog, RolesPage, RoleSelect.
- [x] Khoá chữ mới `company.roles.*` (vi/en); bỏ `company.roles.`, `company.levels.` khỏi i18n-pending.
- [x] e2e/cr196-roles.spec.ts (viết, chưa chạy).

## Không làm / Chạm
Không làm bảng nhân viên (A14a), backend. Chạm: ww/features/company/roles/*, packages/i18n/locales/company/*.json.

## Test tối thiểu
`bun test apps/workspace-web/src/features/company/roles`; tsc workspace-web; e2e viết sẵn.

## Quyết định trong lúc làm
- «Đang dùng» = số người chưa nghỉ đếm từ GET /admin/company/staff (limit 200); `member_count` trừ đi = «(+N đã nghỉ)». Lỗi/thiếu danh sách ⇒ rơi về `member_count`. Công ty > 200 người: đếm thiếu (ghi nhận, nên có đếm theo nhóm ở API).
- Tên nhóm công ty tạo gửi `{vi}`; nhóm mặc định chỉ gửi `levels` (BR-NQ-2).

## Delta (so với docs/current)
Trạng thái gộp: chưa gộp

### ADDED web/cong-ty-nhom-quyen.md
#### Yêu cầu: Màn Nhóm quyền
Người có Phân quyền: Quản trị tạo, sửa mức, xoá nhóm; người khác chỉ xem kèm ghi chú.
- Kịch bản: khi tạo nhóm quyền thì hiện trong bảng với nhãn Công ty tạo [test: e2e/cr196-roles.spec.ts » tạo nhóm quyền: nhập tên]
- Kịch bản: khi sửa mức thì bảng hiện mức mới và nhóm mặc định khoá tên [test: e2e/cr196-roles.spec.ts » sửa mức nhóm: đổi Việc]
- Kịch bản: khi hạ mức làm hết người quản trị thì báo lỗi và không lưu [test: e2e/cr196-roles.spec.ts » hạ Phân quyền của nhóm Quản lý]
- Kịch bản: khi người chỉ xem mở màn thì không có nút tạo, sửa, xoá [test: e2e/cr196-roles.spec.ts » người chỉ có quyền xem]
- Kịch bản: mức Hợp đồng vượt trần Evolu bị khoá, lỗi API đổi sang câu chữ, đếm đang dùng/đã nghỉ [test: apps/workspace-web/src/features/company/roles/roles-logic.test.ts » levelDisabled]

## Việc còn lại
A14a gắn `RoleSelect` (từ `features/company/roles`) vào dòng nhân viên; A18 chạy e2e.
