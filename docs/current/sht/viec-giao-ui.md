# SHT · Giao việc: giao diện (CR-196 đợt B)

Cập nhật: 2026-12-03 · Nguồn: cr196-b11-tasks-ui, cr196-b12-tasks-detail (đợt cr196b).

#### Yêu cầu: Tab «Việc được giao» và «Tôi đã giao» trong «Việc của tôi»
Danh sách 20 việc/lần, nút «Tải thêm» theo con trỏ; «Tôi đã giao» có ô số Đang chờ / Trễ hạn / Xong tuần này và chọn nhiều việc để Nhắc.
- Kịch bản: khi Quân giao việc cho Khoa thì việc hiện ở «Tôi đã giao» của Quân với hạn mặc định +3 ngày [test: e2e/contracts-web/cr196-work-ui.cw.ts » B1 · Quân giao việc cho Khoa: hạn mặc định +3 ngày, tệp đính kèm, việc hiện ở «Tôi đã giao»]
- Kịch bản: khi tick 2 việc rồi bấm «Nhắc (2)» thì gọi nhắc đúng 2 việc và báo «Đã nhắc 2 việc» [test: e2e/contracts-web/cr196-work-ui.cw.ts » Tôi đã giao · ô số, tick nhiều việc ⇒ Nhắc, việc Xong không tick được]
- Kịch bản: khi nhắc lại ngay thì báo không nhắc được [test: e2e/contracts-web/cr196-work-ui.cw.ts » Tôi đã giao · nhắc lại ngay ⇒ báo không nhắc được]
#### Yêu cầu: Hộp «Giao việc» theo quyền
- Kịch bản: khi người dùng chỉ có mức «Việc của mình» mở hộp thì ô Người làm chỉ có chính mình [test: e2e/contracts-web/cr196-work-ui.cw.ts » B2 · người không có quyền giao người khác: ô Người làm chỉ có chính mình]
- Kịch bản: khi thiếu việc cần làm hoặc người làm thì báo lỗi, không gửi [test: e2e/contracts-web/cr196-work-ui.cw.ts » B1 · thiếu việc cần làm hoặc chưa chọn người ⇒ báo lỗi, không gửi]
- Kịch bản: khi chọn tệp > 40 MB hoặc quá 5 tệp thì chặn ngay [test: apps/workspace-web/src/features/work-items/lib/work-view.test.ts » ≤ 5 tệp, mỗi tệp ≤ 40 MB]
#### Yêu cầu: Tải tệp đính kèm việc
- Kịch bản: khi nhân viên tải tệp thì lưu với người tải là chính họ; đối tác 403; > 40 MB 413; tệp người khác/công ty khác không gắn được [test: apps/hub-api/src/modules/packs/contracts/work-files.int.test.ts » CR-196 · việc · tải tệp đính kèm]
- Kịch bản: khi người dùng 390px mở «Tôi đã giao» thì không tràn ngang, vùng bấm ≥ 44px [test: e2e/contracts-web/cr196-work-ui.cw.ts » Tôi đã giao: không tràn ngang, ô tick và nút đủ 44px]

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
- Kịch bản: khi bấm tên tệp trong chi tiết việc thì mở hộp «Xem» dùng chung (ảnh/PDF/Word/chữ xem ngay, loại khác chỉ tên) có «Tải về» đúng tên tệp; không mở tab mới (2026-12-07, lỗi tab tải ngầm bị Chrome chặn trên prod) [test: e2e/contracts-web/cr196-work-file.cw.ts » bấm tệp đính kèm của việc]
#### Yêu cầu: Điện thoại 390px
- Kịch bản: khi người dùng 390px mở chi tiết việc thì không tràn ngang, nút ≥ 44px [test: e2e/contracts-web/cr196-work-detail.cw.ts » B8 · B3 trên điện thoại: chi tiết không tràn ngang, nút đủ 44px]

