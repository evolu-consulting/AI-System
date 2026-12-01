# Admin · Công ty mới luôn có 3 nhóm mặc định (CR-196)

Cập nhật: 2026-12-01 · Nguồn: cr196-a20-tenant-roles (đợt gop-2026-12-01-d8).

#### Yêu cầu: Công ty mới luôn có 3 nhóm mặc định (nguồn: cr196-a20-tenant-roles)
Mọi đường tạo công ty thường tự có Quản lý, Nhân viên, Chỉ xem; công ty nền tảng thì không.
- Kịch bản: khi thêm công ty bằng SQL thô thì có 3 nhóm mặc định [test: packages/db/src/cr196-tenant-seed-roles.int.test.ts » INSERT tenant thô]
- Kịch bản: khi công ty là nền tảng thì không có nhóm [test: packages/db/src/cr196-tenant-seed-roles.int.test.ts » tenant platform]
- Kịch bản: khi seed lại thì không nhân đôi [test: packages/db/src/cr196-tenant-seed-roles.int.test.ts » seed lại idempotent]
