---
id: cr201-qc2
lát: cr201-qc2
cr: CR-201
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Sửa 2 e2e đỏ trên staging: staff-delete bấm chip «Chưa đăng nhập» trước; ui-fixes đổi ca điện thoại sang khung «Thêm».

## Delta (so với docs/current)
Không thay đổi hành vi (lý do: chỉ sửa test)
Trạng thái gộp: đã gộp 2026-12-05 (đợt cr201)

## Việc
- [x] staff-delete.spec.ts:39 bấm chip «Chưa đăng nhập»; ui-fixes.spec.ts:6 đổi sang khung «Thêm»
- [x] test:lock:write, verify xanh
