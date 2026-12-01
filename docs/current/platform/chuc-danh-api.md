# Nền tảng · Quản trị chức danh qua API (CR-196)

Cập nhật: 2026-12-01 · Nguồn: cr196-a8-titles-api (đợt gop-2026-12-01-d8).

#### Yêu cầu: Quản trị chức danh công ty qua API (nguồn: cr196-a8-titles-api)
Người có Nhân viên: Quản trị tạo, đổi tên, xoá chức danh và gán chức danh chính + kiêm nhiệm (≤ 5) cho người nội bộ đang làm; người chỉ có Nhân viên: Xem chỉ đọc danh sách. Xoá chức danh đang có người giữ phải chọn chức danh thay thế. Chức vụ cũ (`PUT /admin/org/members/:id/title`) đi qua cùng danh sách; `job_title` chỉ do trigger ghi.
- Kịch bản: tên trùng hoa/thường bị chặn khi tạo và đổi tên [test: apps/admin-api/src/modules/company/titles.service.int.test.ts » BR-CD-1]
- Kịch bản: một chính, kiêm nhiệm tối đa 5, không trùng chính [test: apps/admin-api/src/modules/company/titles.service.int.test.ts » BR-CD-2]
- Kịch bản: đổi tên thì chức vụ người giữ đổi theo [test: apps/admin-api/src/modules/company/titles.service.int.test.ts » BR-CD-3]
- Kịch bản: xoá đang dùng cần chức danh thay thế, người giữ được chuyển [test: apps/admin-api/src/modules/company/titles.service.int.test.ts » BR-CD-4]
- Kịch bản: chỉ có quyền Xem thì đọc được, ghi bị 403 [test: apps/admin-api/src/modules/company/titles.service.int.test.ts » chỉ có Xem thì đọc được danh sách]
- Kịch bản: người khác tạo, người khác gán, người thứ ba đổi tên [test: apps/admin-api/src/modules/company/titles.service.int.test.ts » N2]
- Kịch bản: người sai công ty, người ngoài, người đã nghỉ bị 404 [test: apps/admin-api/src/modules/company/titles.service.int.test.ts » người sai công ty, người ngoài, người đã nghỉ]
- Kịch bản: chức vụ cũ đi qua danh sách chức danh [test: apps/admin-api/src/modules/company/titles.service.int.test.ts » setJobTitle cũ đi qua person_titles]
- Kịch bản: tối đa 500 chức danh, xoá chéo song song không deadlock [test: apps/admin-api/src/modules/company/titles.service.int.test.ts » tối đa 500 chức danh]
- Kịch bản: Admin không còn ghi trực tiếp chức vụ [test: apps/admin-api/src/modules/company/titles.service.int.test.ts » admin_rw không còn UPDATE]
