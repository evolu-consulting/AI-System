# Admin · Gác /admin/users và /admin/org theo khu vực Nhân viên (CR-196)

Cập nhật: 2026-12-01 · Nguồn: cr196-a9-staff-api (đợt gop-2026-12-01-d8).

#### Yêu cầu: Gác `/admin/users*` và `/admin/org*` theo khu vực Nhân viên (nguồn: cr196-a9-staff-api)
Đọc cần Nhân viên ≥ Xem, ghi cần Nhân viên: Quản trị; người Evolu qua. Đổi `role` của người nội bộ ⇒ 422 ROLE_DERIVED.
- Kịch bản: khi PATCH role người nội bộ thì 422 ROLE_DERIVED và không đổi gì [test: apps/admin-api/src/modules/users/users.service.int.test.ts » PATCH role trên người nội bộ]
