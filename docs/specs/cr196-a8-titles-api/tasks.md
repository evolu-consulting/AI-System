---
id: cr196-a8-titles-api
lát: cr196-a8-titles-api
cr: CR-196
làn: nhanh
migration: hub 0174
phụ thuộc: cr196-a2-titles
---
## Plan (ngắn)
Plan CR-196 §1.4, §1.6, §3 (A8). API `/admin/company/titles*` + `PUT /admin/company/members/:user_id/titles`; `setJobTitle` cũ đi qua `hub.person_titles`; thu hồi UPDATE/INSERT(job_title) của admin_rw (hub 0174).

## Làm
- [x] `aa/modules/company/titles.{routes,service,repo}.ts` (list, tạo, đổi tên/nhóm gợi ý theo version, xoá có thay thế, đặt chức danh người).
- [x] `org.service.ts setJobTitle` → `setPrimaryTitleByName` (tìm-hoặc-tạo theo tên); tenant-onboard đã gọi setJobTitle.
- [x] `migrations-hub/0174_cr196_job_title_single_writer.sql` + journal idx 153.
- [x] Int `aa/modules/company/titles.service.int.test.ts`.

## Không làm / Chạm
Không frontend, không API nhóm quyền/nhân viên. Chạm `org.service.ts` chỉ ở `setJobTitle`.

## Test tối thiểu
int `apps/admin-api/src/modules/company/titles.service.int.test.ts`, `packages/db/src/hub-cr196-titles.int.test.ts`, `packages/db/src/migrate-hub.int.test.ts`, `apps/admin-api/src/modules/org/org.service.int.test.ts`.

## Quyết định trong lúc làm
- Đường PUT chức danh người theo DTO A1 `{primary, extras}` (không phải `primary_title_id`); gắn ở `/members/:user_id/titles` qua router `memberTitlesRoutes`.
- Chức danh ghi nhật ký với entity `config` (summary.kind=job_title); chức danh người ghi entity `user`; sự kiện cấu hình `user`.
- `setJobTitle(null)` bỏ cả chức danh chính lẫn kiêm nhiệm (kiêm nhiệm không đứng một mình, BR-CD-2).
- Đặt chức danh chính qua `setJobTitle` giữ kiêm nhiệm cũ, chính cũ bị thay (không hạ thành kiêm nhiệm).
- Người nhận chức danh phải nội bộ, đang hoạt động, đúng công ty (soát Opus A2 #4); khác ⇒ 404.
- Soát Opus: `setJobTitle` trả tên đã lưu (không phải cách viết của người gọi); onboard so chức danh không phân hoa/thường; xoá chức danh khoá cả hai hàng một câu theo id; `setJobTitle` cũ cũng chỉ nhận người nội bộ đang làm đúng công ty; tối đa 500 chức danh/công ty ⇒ 422 TITLES_INVALID.
- Ô nhập chức danh tự do cũ ở admin-web (MemberTitles → `org.routes.ts:83`) vẫn tạo chức danh ngầm; gỡ ở A12 (dọn Admin).

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d8)

### ADDED platform/chuc-danh-api.md
#### Yêu cầu: Quản trị chức danh công ty qua API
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
