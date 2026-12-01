---
id: cr196-a19-role-bell
lát: cr196-a19-role-bell
cr: CR-196
làn: nhanh
migration: hub 0176
phụ thuộc: A7
---
## Plan (ngắn)
Hàm SECURITY DEFINER hẹp `hub.notify_company_role_changed` (admin_rw EXECUTE, không INSERT bảng); roles.service gọi sau commit.

## Làm
- [x] hub 0176 + journal · [x] `roles.bell.ts` + gọi ở assignRole / updateRole (đổi mức) · [x] int test

## Không làm / Chạm
Chuông khác; frontend. Chạm: migrations-hub/0176, company/roles.service.ts, roles.bell.ts.

## Test tối thiểu
packages/db/src/migrate-hub.int.test.ts, apps/admin-api/src/modules/company/roles.service.int.test.ts

## Quyết định trong lúc làm
- Chuông chỉ lưu một tiêu đề (cột title, tiếng Việt, tên nhóm bản vi); hub.notifications không có i18n theo kind.
- Chỉ đổi tên nhóm (không đổi mức) không báo; người đã nghỉ không nhận.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d8)

### MODIFIED admin/cong-ty-5-tab.md
#### Yêu cầu: Chuông khi nhóm quyền của mình đổi
Gán người sang nhóm khác, hoặc đổi mức của nhóm, tạo chuông «Nhóm quyền của bạn đã đổi thành {nhóm}» cho người bị ảnh hưởng, trừ người thực hiện.
- Kịch bản: khi gán nhóm cho một người thì người đó có đúng một chuông [test: apps/admin-api/src/modules/company/roles.service.int.test.ts » gán nhóm ⇒ đúng một chuông]
- Kịch bản: khi đổi mức nhóm thì thành viên trừ người làm có chuông [test: apps/admin-api/src/modules/company/roles.service.int.test.ts » đổi mức nhóm ⇒ chuông cho các thành viên]
- Kịch bản: admin_rw chỉ gọi được hàm, không INSERT trực tiếp và không ghi chuông cho tenant khác [test: packages/db/src/migrate-hub.int.test.ts » admin_rw EXECUTE được nhưng không INSERT]

## Việc còn lại
Không.
