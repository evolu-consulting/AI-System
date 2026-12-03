---
id: cr196-b11-tasks-ui
lát: cr196-b11-tasks-ui
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: cr196-b10-tasks-api
---
## Plan (ngắn)
«Việc của tôi» (`/contracts/approvals`) thêm tab «Việc được giao», «Tôi đã giao» (ô số + tick nhiều việc ⇒ Nhắc), nút «+ Giao việc» + hộp Giao việc (≤ 5 tệp ≤ 20 MB). Tab «Chờ tôi duyệt / ký» giữ nguyên nội dung. Làm đúng bản mẫu `docs/specs/CR-196/prototype.html`.

## Làm
- [x] Máy chủ: `POST /pack/contracts/work-items/files` (multipart, ≤ 20 MB, đuôi như tệp kèm HĐ, `created_by` = người tải; đối tác 403) — `adapters/work-files.routes.ts`, `work-files.mount.ts`.
- [x] Máy chủ: `GET /pack/contracts/work-items/assignees` (danh sách Người làm được phép: mức «Việc của mình» chỉ chính mình) — thêm vào `work.routes.ts` + `kit workAssigneesOf`.
- [x] Giao diện `features/work-items/` (api, use-work, lib/work-view, WorkTabPanel/WorkRow/WorkStats/AssignDialog/AssignFiles) + gắn vào `ApprovalsInboxPage`.
- [x] i18n VI/EN `contracts.workItems.*` (work.vi.json / work.en.json).
- [x] e2e viết (chưa chạy): `e2e/contracts-web/cr196-work-ui.cw.ts` (B1, B2, Tôi đã giao + Nhắc, 390px).

## Không làm / Chạm
Không: chi tiết/sửa/lịch sử việc, tab «Việc của phòng»/«Việc cả công ty», email, migration. Dòng việc chưa bấm mở được (chi tiết ở lát 12). Chạm contracts: `WORK_FILE_MAX_BYTES`, `WorkAssigneesSchema` (thêm, không đổi cái cũ).

## Test tối thiểu
- unit `apps/workspace-web/src/features/work-items/lib/work-view.test.ts`
- int `apps/hub-api/src/modules/packs/contracts/work-files.int.test.ts` (evotest)
- e2e `e2e/contracts-web/cr196-work-ui.cw.ts` (chạy cuối đợt)

## Quyết định trong lúc làm
1. Lát 10 thiếu API danh sách Người làm ⇒ thêm `GET /work-items/assignees` (nhỏ, bắt buộc cho B2); máy chủ lọc theo mức, không để giao diện tự đoán.
2. Ô số + tick Nhắc chỉ ở «Tôi đã giao» (như bản mẫu); «Việc được giao» không ô số/tick.
3. Ô số theo API (Đang chờ / Trễ hạn / Xong tuần này) theo brief, khác bản mẫu 4 ô.
4. Ô Người làm: nhiều người ⇒ bắt chọn rõ (không đoán «người khác mình»); một người ⇒ chọn sẵn.
5. Tệp tải lên ngay khi chọn; tệp mồ côi (bỏ chọn / huỷ hộp) để lại trong kho, chưa có dọn (ghi nợ).
6. Tab chỉ hiện «Chờ tôi duyệt / ký» cho tới khi `viewer` tải xong; tab mặc định vẫn là duyệt (không đổi hành vi cũ).

7. Soát Opus: upload kiểm người đang làm TRƯỚC khi nhận byte (đã nghỉ ⇒ 403 WORK_FORBIDDEN); dọn byte lỗi không che lỗi gốc; luật «đang làm» một đoạn SQL chung.
8. Trần 1000 người ở danh sách Người làm (`ASSIGNEES_MAX`): công ty lớn hơn bị cắt A→Z, thêm tìm kiếm khi cần.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-03 (đợt cr196b)

### ADDED sht/viec-giao-ui.md
#### Yêu cầu: Tab «Việc được giao» và «Tôi đã giao» trong «Việc của tôi»
Danh sách 20 việc/lần, nút «Tải thêm» theo con trỏ; «Tôi đã giao» có ô số Đang chờ / Trễ hạn / Xong tuần này và chọn nhiều việc để Nhắc.
- Kịch bản: khi Quân giao việc cho Khoa thì việc hiện ở «Tôi đã giao» của Quân với hạn mặc định +3 ngày [test: e2e/contracts-web/cr196-work-ui.cw.ts » B1 · Quân giao việc cho Khoa: hạn mặc định +3 ngày, tệp đính kèm, việc hiện ở «Tôi đã giao»]
- Kịch bản: khi tick 2 việc rồi bấm «Nhắc (2)» thì gọi nhắc đúng 2 việc và báo «Đã nhắc 2 việc» [test: e2e/contracts-web/cr196-work-ui.cw.ts » Tôi đã giao · ô số, tick nhiều việc ⇒ Nhắc, việc Xong không tick được]
- Kịch bản: khi nhắc lại ngay thì báo không nhắc được [test: e2e/contracts-web/cr196-work-ui.cw.ts » Tôi đã giao · nhắc lại ngay ⇒ báo không nhắc được]
#### Yêu cầu: Hộp «Giao việc» theo quyền
- Kịch bản: khi người dùng chỉ có mức «Việc của mình» mở hộp thì ô Người làm chỉ có chính mình [test: e2e/contracts-web/cr196-work-ui.cw.ts » B2 · người không có quyền giao người khác: ô Người làm chỉ có chính mình]
- Kịch bản: khi thiếu việc cần làm hoặc người làm thì báo lỗi, không gửi [test: e2e/contracts-web/cr196-work-ui.cw.ts » B1 · thiếu việc cần làm hoặc chưa chọn người ⇒ báo lỗi, không gửi]
- Kịch bản: khi chọn tệp > 20 MB hoặc quá 5 tệp thì chặn ngay [test: apps/workspace-web/src/features/work-items/lib/work-view.test.ts » ≤ 5 tệp, mỗi tệp ≤ 20 MB]
#### Yêu cầu: Tải tệp đính kèm việc
- Kịch bản: khi nhân viên tải tệp thì lưu với người tải là chính họ; đối tác 403; > 20 MB 413; tệp người khác/công ty khác không gắn được [test: apps/hub-api/src/modules/packs/contracts/work-files.int.test.ts » CR-196 · việc · tải tệp đính kèm]
- Kịch bản: khi người dùng 390px mở «Tôi đã giao» thì không tràn ngang, vùng bấm ≥ 44px [test: e2e/contracts-web/cr196-work-ui.cw.ts » Tôi đã giao: không tràn ngang, ô tick và nút đủ 44px]

## Việc còn lại
- Lát 12: chi tiết việc, sửa, lịch sử, tab phòng/công ty, bấm dòng để mở.
- Nợ TECH-DEBT (điều phối gom): «dọn tệp việc mồ côi» — tệp tải lên mà việc không được tạo / bị bỏ chọn còn trong `contracts.files` + FileBox.
- Chưa chạy e2e (theo brief). Tệp mồ côi chưa có vòng dọn.
