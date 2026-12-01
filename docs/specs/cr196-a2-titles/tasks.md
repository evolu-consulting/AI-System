---
id: cr196-a2-titles
lát: cr196-a2-titles
cr: CR-196
làn: nhanh
migration: hub 0173
phụ thuộc:
---
## Plan (ngắn)
Plan CR-196 §1.4, §2 (hub 0173), §3 (A2). Bảng `hub.job_titles`, `hub.person_titles`, trigger bản sao `people_profiles.job_title`, backfill theo tập.

## Làm
- [x] `packages/db/migrations-hub/0173_cr196_job_titles.sql` + journal idx 152.
- [x] Test int `packages/db/src/hub-cr196-titles.int.test.ts`; thêm 2 bảng vào danh sách `migrate-hub.int.test.ts`.
- [x] Chạy int xanh (evotest 14 pass sau sửa soát Opus).

## Không làm / Chạm
Không đụng admin schema, API, frontend. Chưa thu hồi UPDATE(job_title) của admin_rw (xem Quyết định).

## Test tối thiểu
int `packages/db/src/hub-cr196-titles.int.test.ts` (+ `migrate-hub.int.test.ts` đếm bảng).

## Quyết định trong lúc làm
- Giữ GRANT UPDATE(job_title) cho admin_rw: `org.service.ts setJobTitle` (:247-264) còn upsert trực tiếp. Lát A8 nối lại sang danh sách chức danh rồi thu hồi (migration sau). `onboard.repo.ts` chỉ đọc; `tenant-onboard.run.ts:84` gọi setJobTitle.
- Backfill đánh dấu `-- BACKFILL n/3` để test chạy lại từng câu; chạy trước khi tạo trigger, một câu UPDATE theo tập chuẩn hoá bản sao (chuỗi trắng ⇒ NULL).
- Giới hạn kiêm nhiệm: khoá tư vấn theo (tenant,user) + đếm ⇒ lỗi 23514.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d8)

### ADDED platform/chuc-danh.md
#### Yêu cầu: Chức danh do công ty quản lý
Danh sách chức danh theo công ty (tên 1..80, đã trim, không trùng hoa/thường); mỗi người tối đa một chức danh chính và 5 kiêm nhiệm; đổi tên chức danh thì bản sao `job_title` của người giữ chức danh chính đổi theo; bỏ chức danh chính thì bản sao rỗng.
- Kịch bản: công ty khác không thấy chức danh của công ty này [test: packages/db/src/hub-cr196-titles.int.test.ts » hub_rw / admin_rw chỉ thấy công ty của mình]
- Kịch bản: tên trùng hoa/thường bị chặn [test: packages/db/src/hub-cr196-titles.int.test.ts » tên: trim, 1..80, không trùng hoa/thường]
- Kịch bản: chỉ một chính, kiêm nhiệm ≤ 5, không xoá chức danh đang giữ [test: packages/db/src/hub-cr196-titles.int.test.ts » một chính mỗi người]
- Kịch bản: đổi tên thì người giữ chính đổi theo [test: packages/db/src/hub-cr196-titles.int.test.ts » đổi tên ⇒ bản sao]
- Kịch bản: xoá dòng chính thì bản sao NULL [test: packages/db/src/hub-cr196-titles.int.test.ts » xoá/đổi dòng chính]
- Kịch bản: backfill gộp «Kế toán»/«kế toán », chạy lại an toàn, V5 = 0 [test: packages/db/src/hub-cr196-titles.int.test.ts » backfill + V5]

## Việc còn lại
- A8: chuyển setJobTitle sang danh sách chức danh rồi thu hồi UPDATE(job_title) của admin_rw (cần một số migration hub); A8 kiểm người dùng thuộc đúng công ty ở service (soát Opus #4).
