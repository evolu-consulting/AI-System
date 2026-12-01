# Admin · Xoá phòng chạy được khi chỉ có Hub giả (CR-189)

Cập nhật: 2026-12-01 · Nguồn: fix-cr189-delete-500 (đợt gop-2026-12-01-d7).

#### Yêu cầu: Xoá phòng chạy được khi chỉ có Hub giả (nguồn: fix-cr189-delete-500)
Môi trường chỉ-admin (Hub giả) không báo lỗi triển khai khi xoá phòng; Hub thật mà hàm tham chiếu không gọi được vẫn báo lỗi và không xoá.
- Kịch bản: khi DB chỉ có Hub giả thì xoá phòng rỗng trả 204, phòng còn agent theo nhóm trả 204 nhưng Group giữ [test: apps/admin-api/src/modules/org/org-dept.routes.int.test.ts » DB chỉ có Hub giả (môi trường chỉ-admin): xoá phòng rỗng ⇒ 204 (không 500), phòng còn agent theo nhóm ⇒ 204 nhưng Group giữ]
- Kịch bản: khi Hub thật mà hàm hub.org_group_refs không cấp cho admin_rw thì xoá phòng báo lỗi và Group còn nguyên [test: apps/admin-api/src/modules/org/org-dept.hub.int.test.ts » có bảng Hub nhưng hàm hub.org_group_refs không cấp cho admin_rw ⇒ xoá phòng báo lỗi, KHÔNG xoá Group, phòng còn nguyên]
