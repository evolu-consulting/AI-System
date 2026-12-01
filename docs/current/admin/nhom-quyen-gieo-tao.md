# Admin · Công ty mới, người mới, bật Hợp đồng giữ nhóm quyền nhất quán (CR-196)

Cập nhật: 2026-12-01 · Nguồn: cr196-a5-seed-hooks (đợt gop-2026-12-01-d8).

#### Yêu cầu: Công ty mới, người mới và bật Hợp đồng giữ nhóm quyền nhất quán (nguồn: cr196-a5-seed-hooks)
Công ty mới có 3 nhóm mặc định; người đầu tiên là «Quản lý»; người mới mặc định «Nhân viên» (hoặc nhóm chọn); bật Hợp đồng đưa mọi người vào group theo mức Hợp đồng của nhóm.
- Kịch bản: khi tạo công ty mới thì có 3 nhóm mặc định và người đầu tiên là Quản lý, tenant_admin [test: apps/admin-api/src/modules/packs/packs.first-admin.int.test.ts » công ty mới ⇒ 3 nhóm quyền mặc định]
- Kịch bản: khi onboarding tạo công ty thì có 3 nhóm mặc định [test: apps/admin-api/src/modules/packs/packs.first-admin.int.test.ts » onboarding insertTenant ⇒ công ty có 3 nhóm quyền mặc định]
- Kịch bản: khi bật Hợp đồng thì mọi người vào group đúng nhóm, nhóm mức Không không có group, bật lại không nhân đôi [test: apps/admin-api/src/modules/packs/packs.first-admin.int.test.ts » bật contracts ⇒ mọi người nội bộ vào group đúng nhóm quyền]
- Kịch bản: khi tạo người mới không chọn nhóm thì là Nhân viên và vào group editor [test: apps/admin-api/src/modules/users/users.service.int.test.ts » createUser mặc định ⇒ nhóm Nhân viên]
- Kịch bản: khi tạo người mới ở công ty chưa bật Hợp đồng thì có nhóm Nhân viên nhưng không group [test: apps/admin-api/src/modules/users/users.service.int.test.ts » công ty chưa bật contracts ⇒ có nhóm Nhân viên]
- Kịch bản: khi chọn nhóm Chỉ xem thì vào group viewer, nhóm mức Không thì không group [test: apps/admin-api/src/modules/users/users.service.int.test.ts » company_role_id Chỉ xem ⇒ group viewer]
- Kịch bản: khi chọn nhóm của công ty khác thì bị từ chối và không tạo người [test: apps/admin-api/src/modules/users/users.service.int.test.ts » company_role_id của công ty khác ⇒ INVALID_REFERENCE]
- Kịch bản: khi gọi kiểu cũ role=tenant_admin thì là Quản lý, role=member thì là Nhân viên [test: apps/admin-api/src/modules/users/users.service.int.test.ts » tham số role kiểu cũ]
- Kịch bản: khi PATCH role kiểu cũ lên tenant_admin thì người đó chuyển sang nhóm Quản lý [test: thủ công — luật đã được cr196-a9-staff-api thay (PATCH role trên người nội bộ ⇒ 422 ROLE_DERIVED, users.service.int.test.ts)] ⚠ Đã đổi tiếp (cr196-a9-staff-api)
- Kịch bản: khi import công ty mới thì owner/editor/viewer vào nhóm Quản lý/Nhân viên/Chỉ xem, nhóm nối vai app, đúng group, import lại không nhân đôi [test: apps/admin-api/src/modules/identity-import/import.roles.int.test.ts » import ⇒ owner→Quản lý]
- Kịch bản: khi PATCH role cũ hạ người Quản lý duy nhất có Nhân viên: Quản trị thì bị 409 và không đổi gì [test: apps/admin-api/src/modules/users/users.service.int.test.ts » hạ người Quản lý duy nhất]
- Kịch bản: khi tạo người ngoài kèm company_role_id thì bị từ chối [test: apps/admin-api/src/modules/users/users.service.int.test.ts » người ngoài kèm company_role_id]
