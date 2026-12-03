---
id: cr196-b12-tasks-detail
lát: cr196-b12-tasks-detail
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: cr196-b11-tasks-ui
---
## Plan (ngắn)
Chi tiết việc (khung trượt phải, mở bằng `/contracts/approvals?task=<id>` hoặc bấm tên việc ở dòng), nút theo `detail.actions` của máy chủ, hộp Sửa, Lịch sử cũ → mới, tệp xem/tải; thêm tab «Việc của phòng», «Việc cả công ty» (dùng lại `WorkTabPanel`, tick nhiều ⇒ Nhắc). Đúng bản mẫu `docs/specs/CR-196/prototype.html`.

## Làm
- [x] `features/work-items/`: api (detail, sửa, đổi trạng thái, huỷ, nhắc một việc, link tệp), `use-work` (`useWorkDetail`), `lib/work-detail.ts` (diff khi sửa, kiểm form, câu cũ → mới, mã lỗi), `WorkDetailSheet` / `WorkActions` / `WorkEditDialog` / `WorkHistory`.
- [x] `WorkRow` tên việc là nút mở chi tiết (cao ≥ 44px ở 390px); `WorkTabPanel` nhận cả 4 tab; `ApprovalsInboxPage` 4 tab + `?task=`; route có `validateSearch`.
- [x] Máy chủ: `GET /work-items/:id/files/:fileId/link` (`work-files.routes.ts` + `work-files.mount.ts`), link tải ngắn hạn của tệp ĐÃ gắn vào việc.
- [x] i18n VI/EN: `contracts.workItems.{tabs.department|company, edit, history, detail}`.
- [x] e2e viết (chưa chạy): `e2e/contracts-web/cr196-work-detail.cw.ts` (B3, B4, B5, B6, B7, B8).

## Không làm / Chạm
Không: migration, email, đổi luật quyền, đổi contract. Chạm lát 11 chỉ để nối: `WorkRow` (`onOpen`), `WorkTabPanel` (`tab: WorkTab`, `onOpen`), `ApprovalsInboxPage`.

## Test tối thiểu
- unit `apps/workspace-web/src/features/work-items/lib/work-detail.test.ts`
- int `apps/hub-api/src/modules/packs/contracts/work-files.int.test.ts` (evotest, 7 pass)
- e2e `e2e/contracts-web/cr196-work-detail.cw.ts` (chạy cuối đợt)

## Quyết định trong lúc làm
1. Đường dẫn chi tiết chốt = `/contracts/approvals?task=<id>` (không tách route): link chuông lát 10 (`work.present.ts` `workLink`) đã đúng nên KHÔNG đổi; `work.bells.ts` không chứa link. Route thêm `validateSearch` trả `{task?: string}`.
2. Nút ở chân chi tiết = đúng `detail.actions` máy chủ trả; client không viết lại luật quyền. Rỗng ⇒ «Bạn chỉ xem…».
3. Đổi người làm đi qua hộp Sửa (cùng PATCH); ô ghi rõ «việc quay về Cần làm» khi đổi người.
4. Huỷ việc hỏi lại ngay trong chân chi tiết («Đúng, huỷ việc» / «Không huỷ»), tên nút khác «Huỷ việc» để không trùng nhãn e2e.
5. Thiếu API tải tệp việc ⇒ thêm `GET /work-items/:id/files/:fileId/link` (tối thiểu, bắt buộc cho «xem/tải»); mọi nhân viên xem được việc đều tải được (BR-GV-8), tệp chưa gắn / đã xoá / công ty khác ⇒ 404, đối tác 403.
6. Hạn khi Sửa chỉ bị chặn «trước hôm nay» khi người dùng ĐỔI hạn (việc Xong/trễ vẫn sửa tên/mô tả được).
7. Tệp đã gắn đưa nguyên `id` vào `file_ids` khi sửa (quyết định 15 lát 10: không kiểm lại tệp cũ).
8. Câu lỗi khác chữ gợi ý ô: lỗi API ở chi tiết dùng `detail.err.*`; lỗi ô dùng `err.*` như lát 11.
10. Soát Opus: link tệp cũng kiểm người còn ĐANG LÀM (`requireActive` dùng chung với upload; đã nghỉ ⇒ 403 `WORK_FORBIDDEN`). Việc đã huỷ/Xong vẫn xem và tải được tệp (BR-GV-8: ai xem được việc thì xem được tệp; huỷ không xoá dữ liệu). Link ký do FileBox cấp mỗi lần bấm (`getLink`, hạn do FileBox quyết, ta không đặt), trả `cache-control: no-store`.
9. evotest chạy qua Bash cần `PATH` có `C:\Windows\System32` (bsdtar) trước Git, nếu không ra «0 pass» giả.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-03 (đợt cr196b)

### ADDED sht/viec-giao-ui.md
#### Yêu cầu: Chi tiết việc, thao tác trạng thái, Lịch sử
- Kịch bản: khi Khoa bấm «Bắt đầu làm» rồi «Báo xong» thì việc Xong và lịch sử có 2 dòng đổi trạng thái [test: e2e/contracts-web/cr196-work-detail.cw.ts » B3 · Khoa mở link việc, Bắt đầu làm → Báo xong: lịch sử ghi 2 dòng đổi trạng thái]
- Kịch bản: khi người chỉ xem mở link việc thì không có nút sửa hay thao tác [test: e2e/contracts-web/cr196-work-detail.cw.ts » B5 · Tùng mở link việc của Quân: xem được, không có nút sửa hay thao tác]
- Kịch bản: khi hỏi huỷ việc rồi bấm «Không huỷ» thì không gửi gì [test: e2e/contracts-web/cr196-work-detail.cw.ts » Huỷ việc: hỏi lại, không huỷ khi bấm «Không huỷ»]
- Kịch bản: khi chỉ sửa chữ hoặc hạn thì chỉ gửi trường đổi, không đổi gì thì không gửi [test: apps/workspace-web/src/features/work-items/lib/work-detail.test.ts » editPatch]
- Kịch bản: lịch sử hiện cũ → mới (hạn dd/mm/yyyy, người làm theo tên, trạng thái theo nhãn, tệp thêm/bớt) [test: apps/workspace-web/src/features/work-items/lib/work-detail.test.ts » lịch sử cũ → mới]
- Kịch bản: khi bấm «Bắt đầu làm» rồi «Báo xong» ngay lúc chưa tải lại xong thì nút chờ tới khi có bản mới, không báo «người khác sửa» (sửa sau UAT 2026-12-03) [test: e2e/contracts-web/cr196-work-detail.cw.ts » B3 · bấm Bắt đầu làm rồi Báo xong ngay (mạng chậm): không báo «người khác sửa», gửi đúng phiên bản]
- Kịch bản: khi việc được chuyển do người làm nghỉ thì lịch sử ghi một dòng «Chuyển từ A sang B (nghỉ việc)» (BR-NG-2, sửa sau UAT 2026-12-03) [test: apps/workspace-web/src/features/work-items/lib/work-detail.test.ts » BR-NG-2: chuyển do nghỉ việc ⇒ một dòng «Chuyển từ A sang B (nghỉ việc)», không lặp dòng người làm]
#### Yêu cầu: Sửa việc (kể cả việc đã Xong) và đổi người làm
- Kịch bản: khi Quân sửa hạn việc đã Xong thì lưu được và lịch sử ghi hạn cũ → mới [test: e2e/contracts-web/cr196-work-detail.cw.ts » B4 · Quân sửa hạn việc đã Xong: lưu được, lịch sử ghi hạn cũ → mới]
- Kịch bản: khi sửa mà không đổi gì hoặc xoá tên thì báo, không gửi [test: e2e/contracts-web/cr196-work-detail.cw.ts » B4 · sửa mà không đổi gì ⇒ báo, không gửi]
- Kịch bản: khi đổi người làm thì việc về Cần làm và lịch sử ghi người cũ → mới [test: e2e/contracts-web/cr196-work-detail.cw.ts » B7 · An đổi người làm việc Bình giao: về Cần làm, lịch sử ghi người cũ → mới]
- Kịch bản: đổi hạn về quá khứ bị chặn, giữ hạn cũ đã qua thì vẫn sửa được [test: apps/workspace-web/src/features/work-items/lib/work-detail.test.ts » editErrors]
#### Yêu cầu: Tab «Việc của phòng» và «Việc cả công ty»
- Kịch bản: khi trưởng phòng tick 3 việc rồi Nhắc thì gọi nhắc 3 việc, nhắc lại ngay thì bỏ qua và báo rõ [test: e2e/contracts-web/cr196-work-detail.cw.ts » B6 · Bình ở «Việc của phòng»: tick 3 việc → Nhắc]
- Kịch bản: khi bấm tên việc ở «Việc cả công ty» thì mở chi tiết, URL có `?task=` [test: e2e/contracts-web/cr196-work-detail.cw.ts » B6 · «Việc cả công ty» chỉ hiện cho người có tab này]
- Kịch bản: khi máy chủ không trả tab thì không có hai tab này [test: e2e/contracts-web/cr196-work-detail.cw.ts » B6 · không có tab «Việc của phòng» / «Việc cả công ty» khi máy chủ không trả]
#### Yêu cầu: Tải tệp đính kèm của việc
- Kịch bản: khi người làm (khác người tải) bấm tệp thì nhận link; tệp không gắn / công ty khác 404; đối tác 403 [test: apps/hub-api/src/modules/packs/contracts/work-files.int.test.ts » link tải tệp đính kèm]
#### Yêu cầu: Điện thoại 390px
- Kịch bản: khi người dùng 390px mở chi tiết việc thì không tràn ngang, nút ≥ 44px [test: e2e/contracts-web/cr196-work-detail.cw.ts » B8 · B3 trên điện thoại: chi tiết không tràn ngang, nút đủ 44px]

## Việc còn lại
- Chưa chạy e2e (theo brief); B8 chỉ lặp B3 ở đây (B1 390px đã ở lát 11; A1, A4 thuộc lát khác).
- Lọc theo phòng (`department_id`) ở «Việc cả công ty»: API có, nhưng chưa có API liệt kê phòng cho ô lọc ⇒ chưa làm (lọc người làm + chip trạng thái đã có).
- Soát UI góc người dùng thật (G4) chưa làm; Opus nên soát `GET …/files/:fileId/link` (đọc tệp việc, RLS) vì chạm dữ liệu khách.
