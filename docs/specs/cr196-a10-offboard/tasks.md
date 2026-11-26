---
id: cr196-a10-offboard
lát: cr196-a10-offboard
cr: CR-196
làn: nhanh
migration: admin 0043
phụ thuộc: A6
---
## Plan (ngắn)
Cho nghỉ việc một giao dịch trong hub-api (plan §1.7, §5 mục 9–10): `admin.offboard_lock` (DEFINER) + cổng đóng góp HĐ và bước duyệt + chuông gộp.

| Task | Rủi ro | Đọc |
|---|---|---|
| Migration 0043 `admin.offboard_lock` | cao | plan §1.7, §2; users.service lockUser |
| Module `ha/modules/staff-offboard` (xem trước, thực hiện, cổng) | cao | claim.rules reassignBlock, claim.repo assignClaim, manage.repo setOwner |
| int + perf | cao | processes/testing/claim-seed |

## Làm
- [x] `packages/db/migrations/0043_cr196_offboard_lock.sql` + journal
- [x] `apps/hub-api/src/modules/staff-offboard/*` + mount `/company` trong `app.ts`
- [x] unit `offboard.rules.test.ts`, int `offboard.int.test.ts`

## Không làm / Chạm
Không frontend (A17), không API nhân viên admin-api (A9), không cổng Việc (đợt B).

## Test tối thiểu
`offboard.rules.test.ts` (unit) · `offboard.int.test.ts` (int, gồm perf 300 HĐ).

## Quyết định trong lúc làm
- Đường dẫn ở hub-api: `GET /company/staff/:user_id/offboard-preview`, `POST /company/staff/:user_id/offboard` (`?tenant_id` cho platform_admin); contract ghi `/admin/company/...` — sửa chú thích ở A17 khi nối FE.
- Mã HTTP theo `COMPANY_AREA_ERRORS` (contract đã chốt): OFFBOARD_BLOCKED 422 (brief ghi 409), RECEIVER_INVALID 422, SELF_OFFBOARD 403, LAST_* 409.
- Chuyển MỌI HĐ người nghỉ phụ trách (kể cả đã xong — còn nhắc hạn/nghĩa vụ); lịch sử HĐ ghi `owner_assigned` kèm `reason=offboard`.
- Bước duyệt = task đang mở có `claimed_by` = người nghỉ; chặn theo `reassignBlock` (quyền hệ thống) + người nhận trong nhóm.
- HĐ chặn khi người nhận có mức Hợp đồng = Không (`RECEIVER_NO_CONTRACTS`).
- Giao dịch chạy scope `system` + tenant đích sau khi kiểm Nhân viên: Quản trị trong cùng giao dịch; hàm DEFINER kiểm lại.
- Uỷ quyền: `delegations` = 0 ở xem trước (chưa đếm) — xem Việc còn lại.
- Access token còn hạn: auth Hub đã chặn qua `accountUsable` (snapshot nạp lại khi `config_changed`); hàm phát NOTIFY lúc COMMIT ⇒ không cần sửa middleware.

## Delta (so với docs/current)
Trạng thái gộp: chưa gộp

### ADDED company/cho-nghi-viec.md
#### Yêu cầu: Cho nghỉ việc một lần, đủ hoặc không gì cả
Quản trị Nhân viên cho một người nghỉ: khoá đăng nhập, đăng xuất mọi phiên, chuyển hợp đồng đang phụ trách và bước duyệt đang giữ sang người nhận, người nhận nhận một thông báo gộp.
- Kịch bản: cho nghỉ với người nhận hợp lệ thì hợp đồng và bước duyệt chuyển sang người nhận, người nghỉ bị khoá và mất phiên, người nhận có một thông báo gộp, nhật ký có dòng khoá [test: apps/hub-api/src/modules/staff-offboard/offboard.int.test.ts » đường chính (N2: HĐ do người khác tạo)]
- Kịch bản: có một bước duyệt người nhận không nhận được thì báo danh sách chặn và không đổi gì [test: apps/hub-api/src/modules/staff-offboard/offboard.int.test.ts » chặn giữa chừng]
- Kịch bản: người nhận đã nghỉ, ở công ty khác hoặc chính người nghỉ thì báo người nhận không hợp lệ [test: apps/hub-api/src/modules/staff-offboard/offboard.int.test.ts » người nhận đã nghỉ / công ty khác / chính người nghỉ]
- Kịch bản: cho nghỉ người cuối có Phân quyền hoặc Nhân viên: Quản trị thì bị từ chối [test: apps/hub-api/src/modules/staff-offboard/offboard.int.test.ts » người cuối có Phân quyền / Nhân viên: Quản trị]
- Kịch bản: người không có Nhân viên: Quản trị hoặc tự cho mình nghỉ thì bị từ chối [test: apps/hub-api/src/modules/staff-offboard/offboard.int.test.ts » người làm không có Nhân viên: Quản trị]
- Kịch bản: xem trước hiện số hợp đồng, bước duyệt và người nhận mặc định là quản lý trực tiếp [test: apps/hub-api/src/modules/staff-offboard/offboard.int.test.ts » xem trước: đếm HĐ + bước duyệt]
- Kịch bản: nhân viên hỗ trợ Evolu cho nghỉ được ở công ty khách [test: apps/hub-api/src/modules/staff-offboard/offboard.int.test.ts » platform_admin được làm]

## Việc còn lại
- Đếm uỷ quyền đang có ở xem trước (`delegations`, hiện 0); task giao đích danh (ask/decision qua `review_task_assignees.user_id`) chưa xét.
- `hub.review_tasks` chưa có index theo `claimed_by` (quét theo tenant + status) — chấp nhận vì thao tác hiếm; thêm nếu đo chậm.
