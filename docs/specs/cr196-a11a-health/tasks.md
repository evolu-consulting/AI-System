---
id: cr196-a11a-health
lát: cr196-a11a-health
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: cr196-a4-backfill
---
## Plan (ngắn)
Health check `app_roles`: luật 1 chỉ gói contracts; thêm luật 6 (lỗi) và 7 (cảnh báo). Một câu SQL tập hợp, chỉ xuất số đếm + id công ty.

## Làm
- [x] Luật 1 chỉ contracts · [x] Luật 6 · [x] Luật 7 · [x] unit + int

## Không làm / Chạm
Không đổi check khác, migration, admin-api. Chạm `apps/hub-api/src/modules/ops/adapters/checks/app-roles.check.ts`.

## Test tối thiểu
unit `app-roles.check.test.ts`, int `ops.app-roles.int.test.ts`.

## Quyết định trong lúc làm
- Luật 7 bỏ qua kiểm "thiếu nhóm" khi Nhóm quyền chưa nối `contracts_role_id`.
- Mẫu của luật 6, 7 là id công ty (không tên/email).

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d8)

### MODIFIED admin/kiem-tra-vai-app.md
#### Yêu cầu: Ops phát hiện lệch giữa vai hub và vai theo ứng dụng
Luật 1 chỉ đòi tenant_admin có owner ở gói contracts. Luật 6 (lỗi) bắt người nội bộ thiếu Nhóm quyền hoặc vai lệch giá trị suy ra. Luật 7 (cảnh báo) bắt nhóm Sổ Hợp Tác lệch mức hợp đồng của Nhóm quyền.
- Kịch bản: khi tenant_admin chỉ thiếu owner knowledge thì luật 1 không báo [test: apps/hub-api/src/modules/ops/ops.app-roles.int.test.ts » R1 · chỉ gói contracts]
- Kịch bản: khi vai lệch hoặc thiếu Nhóm quyền thì luật 6 báo lỗi [test: apps/hub-api/src/modules/ops/ops.app-roles.int.test.ts » R6 · vai lệch giá trị suy ra]
- Kịch bản: khi nhóm Sổ Hợp Tác lệch thì luật 7 chỉ cảnh báo [test: apps/hub-api/src/modules/ops/ops.app-roles.int.test.ts » R7 · nhóm Sổ Hợp Tác lệch]

## Việc còn lại
