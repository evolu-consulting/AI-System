# Admin · Chức vụ nhân viên ở «Cơ cấu» (CR-147b)

Cập nhật: 2026-12-01 · Nguồn: cr147b-people-profile (đợt gop-2026-12-01-d2).

#### Yêu cầu: Quản trị công ty nhập chức vụ ở «Cơ cấu» (nguồn: cr147b-people-profile)
`PUT /admin/org/members/:id/title` (≤ 80 ký tự, rỗng = xoá); `GET /admin/org` trả `members[].job_title`; admin chỉ ghi được cột chức vụ, không đụng ảnh của người dùng.
- Kịch bản: khi quản trị đặt, sửa, xoá chức vụ thì đọc lại ở cơ cấu đúng và ảnh không đổi [test: apps/admin-api/src/modules/org/org.service.int.test.ts » đặt, đọc lại ở getOrg, sửa, rỗng/null ⇒ xoá]
- Kịch bản: khi quản trị công ty khác ghi chức vụ cho người không thuộc công ty mình thì NOT_FOUND và không ghi [test: apps/admin-api/src/modules/org/org.service.int.test.ts » chéo tenant: quản trị công ty khác ⇒ NOT_FOUND và không ghi]
- Kịch bản: khi người dùng ngoài (đối tác) gọi route chức vụ thì 403 [test: apps/admin-api/src/modules/external-orgs/external-deny.int.test.ts]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d8) — lát: cr196-a8-titles-api

⚠ Đã đổi tiếp (cr196-a8-titles-api): `PUT /admin/org/members/:id/title` nay đi qua danh sách chức danh công ty (`platform/chuc-danh-api.md`); `job_title` chỉ do trigger ghi, admin_rw không còn UPDATE.
