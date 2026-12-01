---
id: cr196-a10-offboard
lát: cr196-a10-offboard
cr: CR-196
làn: nhanh
migration: admin 0043, hub 0175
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
- [x] unit `offboard.rules.test.ts`, `lib/support-reason.test.ts`; int `offboard.int.test.ts`, `offboard-links.int.test.ts`
- [x] Soát Opus (fix): lý do hỗ trợ, giao đích danh + chuyển cấp, khoá người nhận, đếm uỷ quyền, hub 0175 index, lọc HĐ

## Không làm / Chạm
Không frontend (A17), không API nhân viên admin-api (A9), không cổng Việc (đợt B).

## Test tối thiểu
`offboard.rules.test.ts` (unit) · `offboard.int.test.ts` (int, gồm perf 300 HĐ).

## Quyết định trong lúc làm
- Đường dẫn ở hub-api: `GET /company/staff/:user_id/offboard-preview`, `POST /company/staff/:user_id/offboard` (`?tenant_id` cho platform_admin); contract ghi `/admin/company/...` — sửa chú thích ở A17 khi nối FE.
- Mã HTTP theo `COMPANY_AREA_ERRORS` (contract đã chốt): OFFBOARD_BLOCKED 422 (brief ghi 409), RECEIVER_INVALID 422, SELF_OFFBOARD 403, LAST_* 409.
- Chuyển HĐ có status ∈ (draft, processing, done) và `superseded_at is null` (người phụ trách HĐ đã xong còn nhận nhắc hạn/quyền thấy; bị từ chối/bị thay là lịch sử); lịch sử HĐ ghi `owner_assigned` kèm `reason=offboard`.
- Bước duyệt: ba nguồn — đang giữ (`claimed_by`), giao đích danh (`review_task_assignees.user_id`), chuyển cấp (`escalate_user_id`); một câu quét + một câu chuyển. Chặn (không bỏ qua): `reassignBlock` + người nhận ngoài nhóm (đang giữ), RECEIVER_IS_STARTER (bước loại người gửi), ALL_VOTE_TASK (duyệt mọi người), RECEIVER_ALREADY_ASSIGNED.
- HĐ chặn khi người nhận có mức Hợp đồng = Không (`RECEIVER_NO_CONTRACTS`).
- `admin.offboard_lock` gọi CUỐI giao dịch (sau khi chuyển) để audit ghi đúng số đã chuyển; khoá tenant → người nghỉ → người nhận (FOR SHARE, kiểm lại). Khoá tenant sau ghi hàng HĐ/bước duyệt không tạo vòng chờ vì admin-api không khoá các hàng đó.
- Audit luôn một hàng (kể cả người nghỉ đã khoá trước), summary {offboard, receiver_id, moved}; người Evolu ở công ty khác ⇒ support + support_reason như `insertAuditRows`.
- Lý do hỗ trợ chỉ qua header `X-Support-Reason` (bỏ `reason` trong body — một nguồn); helper Hub `lib/support-reason.ts` mirror admin-api.
- Đổi contract trong CR chưa phát hành: `OffboardRequestSchema` bỏ trường `reason` (nay là header `X-Support-Reason`).
- Task «mọi người» người nghỉ đã bỏ phiếu: không chặn, không chuyển hàng giao (phiếu giữ nguyên). Hàng giao `via='delegated'` (uỷ quyền) không chuyển, không đếm.
- `offboard_lock` kiểm lại sau khoá tenant: có HĐ chuyển ⇒ người nhận phải có mức Hợp đồng ≠ Không, không thì RECEIVER_INVALID.
- Quyết định 21 (như A9 B2): người làm chỉ có Nhân viên: Quản trị (không Phân quyền: Quản trị, không platform) cho nghỉ người có Phân quyền: Quản trị ⇒ 403 FORBIDDEN; kiểm ở Hub (trước khoá) và trong `admin.offboard_lock` (mig 0045, sau khoá).
- Chuông gộp `dedup_key` kèm thời điểm ⇒ mở lại rồi cho nghỉ lần nữa vẫn báo.
- Giao dịch chạy scope `system` + tenant đích sau khi kiểm Nhân viên: Quản trị trong cùng giao dịch; hàm DEFINER kiểm lại.
- Access token còn hạn: auth Hub đã chặn qua `accountUsable` (snapshot nạp lại khi `config_changed`); hàm phát NOTIFY lúc COMMIT ⇒ không cần sửa middleware.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d8)

### ADDED company/cho-nghi-viec.md
#### Yêu cầu: Cho nghỉ việc một lần, đủ hoặc không gì cả
Quản trị Nhân viên cho một người nghỉ: khoá đăng nhập, đăng xuất mọi phiên, chuyển hợp đồng đang phụ trách và bước duyệt đang giữ sang người nhận, người nhận nhận một thông báo gộp.
- Kịch bản: cho nghỉ với người nhận hợp lệ thì hợp đồng và bước duyệt chuyển sang người nhận, người nghỉ bị khoá và mất phiên, người nhận có một thông báo gộp, nhật ký có dòng khoá [test: apps/hub-api/src/modules/staff-offboard/offboard.int.test.ts » đường chính (N2: HĐ do người khác tạo)]
- Kịch bản: có một bước duyệt người nhận không nhận được thì báo danh sách chặn và không đổi gì [test: apps/hub-api/src/modules/staff-offboard/offboard.int.test.ts » chặn giữa chừng]
- Kịch bản: người nhận đã nghỉ, ở công ty khác hoặc chính người nghỉ thì báo người nhận không hợp lệ [test: apps/hub-api/src/modules/staff-offboard/offboard.int.test.ts » người nhận đã nghỉ / công ty khác / chính người nghỉ]
- Kịch bản: cho nghỉ người cuối có Phân quyền hoặc Nhân viên: Quản trị thì bị từ chối [test: apps/hub-api/src/modules/staff-offboard/offboard.int.test.ts » người cuối có Phân quyền / Nhân viên: Quản trị]
- Kịch bản: người không có Nhân viên: Quản trị hoặc tự cho mình nghỉ thì bị từ chối [test: apps/hub-api/src/modules/staff-offboard/offboard.int.test.ts » người làm không có Nhân viên: Quản trị]
- Kịch bản: xem trước hiện số hợp đồng, bước duyệt, uỷ quyền đang hiệu lực và người nhận mặc định là quản lý trực tiếp [test: apps/hub-api/src/modules/staff-offboard/offboard.int.test.ts » xem trước: đếm HĐ + bước duyệt + uỷ quyền]
- Kịch bản: nhân viên hỗ trợ Evolu thiếu lý do thì bị từ chối, có lý do thì làm được và nhật ký ghi thao tác hỗ trợ kèm lý do [test: apps/hub-api/src/modules/staff-offboard/offboard-links.int.test.ts » platform_admin thiếu lý do]
- Kịch bản: người nhận không dùng Hợp đồng thì từng hợp đồng bị báo chặn [test: apps/hub-api/src/modules/staff-offboard/offboard.int.test.ts » người nhận không dùng Hợp đồng]
- Kịch bản: bước duyệt giao đích danh và chuyển cấp tới người nghỉ chuyển sang người nhận [test: apps/hub-api/src/modules/staff-offboard/offboard-links.int.test.ts » giao đích danh + chuyển cấp chuyển sang người nhận]
- Kịch bản: bước duyệt mọi người đã bỏ phiếu không chặn và hàng uỷ quyền không chuyển [test: apps/hub-api/src/modules/staff-offboard/offboard-links.int.test.ts » đã bỏ phiếu ở task «mọi người» không chặn]
- Kịch bản: bước duyệt mọi người giao đích danh cho người nghỉ thì báo chặn [test: apps/hub-api/src/modules/staff-offboard/offboard-links.int.test.ts » duyệt «mọi người» giao đích danh]
- Kịch bản: người chỉ có quyền quản trị nhân viên cho nghỉ người có quyền quản trị phân quyền thì bị từ chối, người có quyền quản trị phân quyền thì được [test: apps/hub-api/src/modules/staff-offboard/offboard-links.int.test.ts » người chỉ có Nhân viên: Quản trị ⇒ 403]
- Kịch bản: hai quản trị cho nghỉ chéo nhau cùng lúc thì chỉ một thành công [test: apps/hub-api/src/modules/staff-offboard/offboard-links.int.test.ts » A cho B nghỉ và B cho A nghỉ cùng lúc]

## Việc còn lại
- Không.
