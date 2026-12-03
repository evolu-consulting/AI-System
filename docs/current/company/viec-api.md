# Công ty · API việc (CR-196 đợt B)

Cập nhật: 2026-12-03 · Nguồn: cr196-b10-tasks-api (đợt cr196b).

#### Yêu cầu: Quyền đọc mỗi request từ DB, có hiệu lực ngay (BR-NQ-7, BR-GV-3, BR-GV-8)
Mức Việc, trưởng phòng, người đang làm lấy từ DB mỗi request qua một câu của kit (`workDirectoryOf`), không từ token. Đổi nhóm có hiệu lực từ thao tác kế tiếp. Người đã nghỉ bị từ chối; việc công ty khác ⇒ 404; đối tác bị chặn.
- Kịch bản: đổi nhóm có hiệu lực ngay, token cũ vẫn dùng [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » đổi nhóm có hiệu lực ngay]
- Kịch bản: người đã nghỉ không xem, không ghi được, việc công ty khác ⇒ 404 [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » người đã nghỉ không xem, không ghi được (403)]
- Kịch bản: đối tác bị chặn ở route và tường lửa, nhân viên đi qua [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » đối tác (user ngoài) bị chặn ở route]

#### Yêu cầu: Tạo việc (Giao việc / Việc của mình)
Mức Giao việc giao cho bất kỳ nhân viên đang làm; mức Việc của mình chỉ cho chính mình. Lưu việc + lịch sử «giao» + chuông cho người làm (người tự giao không có chuông). Từ chối thì không ghi gì.
- Kịch bản: giao việc ghi lịch sử và gửi chuông đúng người [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » mức Giao việc giao người khác: lưu, lịch sử created]
- Kịch bản: tự giao cho mình không có chuông [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » tự giao cho mình: không có chuông của chính mình]
- Kịch bản: mức Việc của mình chỉ giao cho chính mình [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » mức Việc của mình chỉ giao cho chính mình]
- Kịch bản: người nghỉ, công ty khác, hạn quá khứ, tệp công ty khác bị từ chối, không ghi gì [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » người đã nghỉ, người công ty khác, hạn quá khứ]
- Kịch bản: tạo qua route trả 201 đúng kiểu, khoá lạ 400, không có 404, mức Việc của mình giao người khác 403 [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » tạo qua route: 201 đúng kiểu]

#### Yêu cầu: Đổi trạng thái việc (BR-GV-5, GV-6)
Người làm, người giao, mức Quản lý mọi việc đổi được; trưởng phòng và người chỉ xem thì không. Mỗi bước có một dòng lịch sử; Báo xong gửi chuông cho người giao; `version` cũ ⇒ `WORK_STALE`.
- Kịch bản: người làm không phải người giao đổi từng bước, chuông xong tới người giao [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » người làm (không phải người giao) Bắt đầu làm rồi Báo xong]
- Kịch bản: người không dính tới việc và trưởng phòng bị từ chối, Quản lý mọi việc đổi được, Mở lại xoá mốc xong [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » người không dính tới việc và trưởng phòng không đổi trạng thái]
- Kịch bản: version cũ bị từ chối, không ghi lịch sử [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » version cũ ⇒ WORK_STALE, không ghi lịch sử]

#### Yêu cầu: Sửa việc kiểu Jira có lịch sử cũ → mới (BR-QV-1, QV-2)
Người giao, người làm, trưởng phòng của người làm, mức Quản lý mọi việc sửa được (kể cả việc Xong). Lịch sử ghi từng trường cũ → mới; đổi người làm đưa việc về Cần làm, người mới và người cũ đều có chuông, người sửa không nhận; tệp gắn/gỡ tối đa 5, tệp công ty khác bị từ chối.
- Kịch bản: người giao sửa hạn việc đã Xong, lịch sử cũ → mới [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » người giao sửa hạn việc đã Xong]
- Kịch bản: đổi người làm về Cần làm, chuông người mới và cũ [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » đổi người làm ⇒ về Cần làm]
- Kịch bản: trưởng phòng sửa được, người ngoài không, mức Việc của mình chỉ chuyển cho mình [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » trưởng phòng của người làm sửa được]
- Kịch bản: không đổi gì, version cũ, hạn quá khứ bị từ chối và không ghi gì [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » không đổi gì ⇒ WORK_NO_CHANGE]
- Kịch bản: tệp hợp đồng mình không xem được (tệp của người khác tải) bị từ chối [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » tệp hợp đồng mình không xem được ⇒ bị từ chối]
- Kịch bản: tệp lấy ô trống nhỏ nhất, gỡ ghi tên, tệp công ty khác bị từ chối [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » tệp: gắn lấy ô trống nhỏ nhất]

#### Yêu cầu: Huỷ việc (BR-QV-5)
Người giao, trưởng phòng của người làm, mức Quản lý mọi việc huỷ Cần làm / Đang làm; người làm thì không. Ghi ai, lúc nào, lịch sử, chuông cho người làm; việc đã huỷ không đổi nữa.
- Kịch bản: người giao huỷ, người làm nhận chuông, việc đã huỷ không đổi nữa [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » người giao huỷ: ghi ai, lúc nào, lịch sử, chuông tới người làm]
- Kịch bản: trưởng phòng và Quản lý mọi việc huỷ được, việc Xong không huỷ [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » trưởng phòng và Quản lý mọi việc huỷ được]
- Kịch bản: việc đã huỷ ẩn mặc định, hiện khi chọn, chi tiết có người huỷ [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » việc đã huỷ ẩn mặc định]

#### Yêu cầu: Tab nào hiện cho ai, mở tab bị kiểm ở máy chủ (Màn 3)
- Kịch bản: Việc được giao cho mọi người, Tôi đã giao cho ai từng giao cho người khác, Việc của phòng cho trưởng phòng, Việc cả công ty cho Quản lý mọi việc [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » Việc được giao: mọi người]
- Kịch bản: mở tab không được phép và người đã nghỉ bị từ chối ở máy chủ [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » mở tab không được phép bị từ chối ở máy chủ]

#### Yêu cầu: Danh sách theo con trỏ, ô số khớp, lọc (BR-QV-6, CR-151)
Danh sách 20 dòng theo `(done, hạn, id)`, không trùng không sót; ô số toàn tab ở trang đầu; một câu danh sách + một câu ô số.
- Kịch bản: 45 việc chia 3 trang 20/20/5, không trùng, không sót, đúng thứ tự [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » 45 việc: 3 trang 20/20/5]
- Kịch bản: ô số trang đầu khớp SQL độc lập, trang sau không có ô số [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » ô số trang đầu khớp SQL độc lập]
- Kịch bản: số câu SQL cố định [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » số câu SQL cố định: trang đầu 4]
- Kịch bản: con trỏ hỏng bị từ chối [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » con trỏ hỏng ⇒ VALIDATION]
- Kịch bản: Tôi đã giao không gồm việc tự giao, ô số khớp, lọc người làm [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » Tôi đã giao KHÔNG gồm việc tự giao cho mình]
- Kịch bản: Việc của phòng chỉ có việc của thành viên các phòng mình làm trưởng [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » Việc của phòng: việc của thành viên]
- Kịch bản: Việc cả công ty, lọc phòng, trạng thái, Trễ hạn, tìm theo tiêu đề không dấu [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » Việc cả công ty (Quản lý mọi việc): mọi việc]

#### Yêu cầu: Nhắc một hoặc nhiều việc (BR-QV-3, QV-4)
Mỗi việc tối đa một lần mỗi 4 giờ (đúng 4 giờ thì được), tối đa 50 việc, bỏ Xong / đã huỷ / vừa nhắc / không đủ quyền; mỗi người làm một chuông gộp; số câu SQL cố định.
- Kịch bản: một việc, 4 giờ, người làm không tự nhắc, không có việc [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » một việc: người giao nhắc được]
- Kịch bản: trưởng phòng nhắc việc của hai người, mỗi người một chuông gộp, nhắc lại ngay bỏ qua hết [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » nhiều việc: trưởng phòng nhắc việc của K và L]
- Kịch bản: bỏ qua việc Xong, việc tự giao không có chuông [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » bỏ qua việc Xong và đã huỷ]
- Kịch bản: quá 50 việc bị từ chối, số câu SQL không đổi theo số việc [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » quá 50 việc một lần bị từ chối]

#### Yêu cầu: Cho nghỉ việc chuyển việc dở, đủ hoặc không gì cả (BR-NG-1, BR-NG-2)
Việc Cần làm / Đang làm của người nghỉ sang người nhận trong cùng giao dịch với hợp đồng và bước duyệt; giữ trạng thái và hạn; lịch sử «Chuyển từ A sang B (nghỉ việc)»; việc Xong / đã huỷ ở lại; việc người nghỉ đã giao vẫn chạy, hiện «A (đã nghỉ)»; một chuông gộp. Lỗi giữa chừng thì không chuyển gì.
- Kịch bản: xem trước đếm đúng việc dở [test: apps/hub-api/src/modules/staff-offboard/offboard-work.int.test.ts » xem trước đếm đúng việc dở]
- Kịch bản: lỗi ở phần khác sau khi đã chuyển việc thì không chuyển gì [test: apps/hub-api/src/modules/staff-offboard/offboard-work.int.test.ts » lỗi ở phần khác sau khi đã chuyển việc]
- Kịch bản: chuyển đủ, giữ trạng thái và hạn, lịch sử, một chuông gộp [test: apps/hub-api/src/modules/staff-offboard/offboard-work.int.test.ts » chuyển đủ: giữ trạng thái và hạn]
- Kịch bản: người nghỉ hiện cờ đã nghỉ với người trong công ty [test: apps/hub-api/src/modules/staff-offboard/offboard-work.int.test.ts » người nghỉ hiện cờ «đã nghỉ»]
- Kịch bản: cổng việc không phá các phần cũ của cho nghỉ việc [test: apps/hub-api/src/modules/staff-offboard/offboard.int.test.ts » xem trước: đếm HĐ + bước duyệt]

