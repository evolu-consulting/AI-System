---
id: cr196-a20-tenant-roles
lát: cr196-a20-tenant-roles
cr: CR-196
làn: nhanh
migration: 0046
phụ thuộc: cr196-a1-company-roles
---
## Plan (ngắn)
Trigger AFTER INSERT trên admin.tenants gọi seed_company_roles (SECURITY DEFINER, search_path cố định) cho công ty thường. Lỗi sản phẩm: tool seed e2e/niti tạo tenant không có nhóm.

## Làm
- [x] 0046_cr196_tenant_seed_roles.sql + journal
- [x] cr196-tenant-seed-roles.int.test.ts

## Không làm / Chạm
Không nối contracts app_roles (giữ ở enablePack A5).

## Test tối thiểu
int: cr196-tenant-seed-roles, cr196-company-roles, cr196-backfill, cr196-derive-role-default.

## Quyết định trong lúc làm
- SECURITY DEFINER vì đường tạo tenant có thể không ở scope platform của RLS company_roles.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d8)

### ADDED admin/cong-ty-nhom-quyen-mac-dinh.md
#### Yêu cầu: Công ty mới luôn có 3 nhóm mặc định
Mọi đường tạo công ty thường tự có Quản lý, Nhân viên, Chỉ xem; công ty nền tảng thì không.
- Kịch bản: khi thêm công ty bằng SQL thô thì có 3 nhóm mặc định [test: packages/db/src/cr196-tenant-seed-roles.int.test.ts » INSERT tenant thô]
- Kịch bản: khi công ty là nền tảng thì không có nhóm [test: packages/db/src/cr196-tenant-seed-roles.int.test.ts » tenant platform]
- Kịch bản: khi seed lại thì không nhân đôi [test: packages/db/src/cr196-tenant-seed-roles.int.test.ts » seed lại idempotent]
