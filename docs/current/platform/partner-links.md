# Nối đối tác một lần (CR-124 FLOW4-FR-06)

Cập nhật: 2026-11-08 · Nguồn: CR-124/125.

## CR-124/125 · Delta gộp 2026-11-08 (đợt cr124-cr125)

#### Yêu cầu: Nối đối tác một lần (CR-124 FLOW4-FR-06) (nguồn: cr124-q2-directory)
Lần gửi đầu từ A tới B tạo lời mời nối (`hub.partner_link_request`, B phải đang bật danh bạ); chỉ B chấp nhận (`partner_link_accept`) hoặc chặn (`partner_link_block`); sau khi chấp nhận, A gửi qua nền tảng không hỏi lại; B chặn thì A không gửi được và thấy trạng thái bị chặn (`partner_links_mine`).
- Kịch bản: khi A xin nối B chưa bật danh bạ hoặc chưa được chấp nhận thì không gửi được [test: apps/hub-api/src/modules/partners/links.int.test.ts » request: cần B bật danh bạ, gọi lại không đổi, chưa chấp nhận thì chưa gửi được]
- Kịch bản: khi công ty không phải bên nhận chấp nhận hoặc chặn thì lỗi 42501 và không đổi dữ liệu [test: apps/hub-api/src/modules/partners/links.int.test.ts » accept/block CHỈ bên nhận, sai bên hoặc không có lời mời ⇒ 42501 và không đổi gì]
- Kịch bản: khi B chặn A thì A thấy bị chặn và không gửi được, B bỏ chặn thì gửi lại được, mỗi bên chỉ thấy dòng của mình [test: apps/hub-api/src/modules/partners/links.int.test.ts » block: B chặn A ⇒ A không gửi được, request trả blocked, B bỏ chặn bằng accept, mine thấy đúng phía]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d3) — lát: CR-161, CR-169

#### Yêu cầu: Lời mời kết nối độc lập, không cần hợp đồng (nguồn: CR-161)
Ngoài đường cũ (gửi HĐ lần đầu tự kèm lời mời, một chiều), người Toàn quyền Sổ Hợp Tác tìm công ty đã bật Danh bạ và gửi lời mời kết nối kèm lời nhắn. Bên nhận đồng ý ⇒ hai công ty kết nối hai chiều (gửi HĐ đi thẳng cả hai phía); từ chối = chặn có sẵn, bên mời không gửi lại được. Kết nối = có quyền gửi cả hai chiều, không chặn.
- Kịch bản: khi Tiên mời Preschool đã bật Danh bạ thì Preschool có lời mời chờ và người Toàn quyền của Preschool nhận chuông, mời lại không tạo thêm [test: apps/hub-api/src/modules/partners/connect-links.int.test.ts; apps/hub-api/src/modules/packs/contracts/connect/connect.routes.int.test.ts » R2 tìm + R3 mời + R4 đồng ý; e2e/cr161/ket-noi-cong-ty.spec.ts » CR161-J1 · Tiên (NitiGroup) tìm Preschool, gửi lời mời kèm lời nhắn ⇒ thấy «Đã gửi lời mời — chờ trả lời»; e2e/cr161/ket-noi-cong-ty.spec.ts » CR161-J2 · Dung (Preschool, Toàn quyền, không phải người mời) thấy chuông + băng lời mời kèm lời nhắn, bấm Đồng ý]
- Kịch bản: khi công ty chưa bật Danh bạ thì mời bị từ chối 422 [test: apps/hub-api/src/modules/partners/connect-links.int.test.ts; apps/hub-api/src/modules/packs/contracts/connect/connect.routes.int.test.ts » R3/R5 mã lỗi, không lộ]
- Kịch bản: khi Dung đồng ý lời mời thì hai bên đều thấy «Đã kết nối» và gửi HĐ cho nhau không cần hỏi lại [test: apps/hub-api/src/modules/partners/connect-links.int.test.ts; apps/hub-api/src/modules/packs/contracts/connect/connect.routes.int.test.ts » R2 tìm + R3 mời + R4 đồng ý; e2e/cr161/ket-noi-cong-ty.spec.ts » CR161-J2 · Dung (Preschool, Toàn quyền, không phải người mời) thấy chuông + băng lời mời kèm lời nhắn, bấm Đồng ý]
- Kịch bản: khi Dung từ chối thì Tiên thấy «Preschool đã từ chối lời mời» và mời lại bị 409 [test: apps/hub-api/src/modules/partners/connect-links.int.test.ts; apps/hub-api/src/modules/packs/contracts/connect/connect.routes.int.test.ts » R3/R5 mã lỗi, không lộ]
- Kịch bản: khi hai công ty mời chéo nhau thì lời mời thứ hai thành đồng ý ngay [test: apps/hub-api/src/modules/packs/contracts/connect/domain/connect.rules.test.ts » có lời mời ngược chờ ⇒ accept_reverse; apps/hub-api/src/modules/partners/connect-links.int.test.ts]
- Kịch bản: khi lời mời tới từ đường gửi HĐ cũ thì đồng ý vẫn chỉ mở một chiều như trước [test: apps/hub-api/src/modules/partners/connect-links.int.test.ts]

#### Yêu cầu: Ngắt kết nối (nguồn: CR-161, CR-169)
Một trong hai bên ngắt ⇒ mất quyền gửi HĐ đi thẳng cả hai chiều, mất xem bài của nhau; tin nhắn cũ giữ, chỉ đọc; nối lại phải mời mới.
Ngắt kết nối như CR-161 (mất gửi HĐ đi thẳng, mất xem bài); mọi cuộc tin nhắn 1-1 giữa người hai công ty thành chỉ đọc. Danh sách «Công ty đã kết nối» không còn số chưa đọc; mỗi công ty có nút «Nhắn tin» mở Tin nhắn lọc theo công ty đó.
- Kịch bản: khi Tiên ngắt kết nối thì cả hai thấy «Chưa kết nối», trò chuyện chỉ đọc, gửi tin bị 409 [test: apps/hub-api/src/modules/partners/connect-links.int.test.ts; apps/hub-api/src/modules/partners/cc-chat-db.int.test.ts » sau ngắt chỉ đọc; apps/hub-api/src/modules/packs/contracts/connect/connect.routes.int.test.ts » R6 ngắt kết nối + audit; e2e/cr161/ket-noi-cong-ty.spec.ts » CR161-J7 · Tiên ngắt kết nối ⇒ Dung thấy tin cũ, không có ô soạn, tab «Bảng tin công ty» ẩn] ⚠ Test: file không tồn tại; tiêu đề không còn trong file
- Kịch bản: khi chưa kết nối mà gọi ngắt thì 409 không đổi dữ liệu [test: apps/hub-api/src/modules/partners/connect-links.int.test.ts; apps/hub-api/src/modules/packs/contracts/connect/connect.routes.int.test.ts » R6 ngắt kết nối + audit]
- Kịch bản: khi bấm «Nhắn tin» ở công ty đã kết nối thì mở Tin nhắn với chip công ty đó [test: e2e/cr161/ket-noi-cong-ty.spec.ts » CR161-J3]

#### Yêu cầu: Chỉ người Toàn quyền thao tác kết nối (nguồn: CR-161)
Tìm, mời, đồng ý, từ chối, ngắt chỉ cho người có việc `admin` gói Sổ Hợp Tác; nhân viên thấy tình trạng nhưng không có nút.
- Kịch bản: khi Vy (nhân viên) gọi API mời/đồng ý/ngắt thì 403 và không đổi dữ liệu [test: apps/hub-api/src/modules/partners/connect-links.int.test.ts; apps/hub-api/src/modules/packs/contracts/connect/connect.routes.int.test.ts » R1 cổng Toàn quyền ở route; e2e/cr161/ket-noi-cong-ty.spec.ts » CR161-J6 · Vy (nhân viên NitiGroup): không nút «Tìm công ty», không tab «Trò chuyện» / «Bảng tin công ty», chỉ băng giải thích] ⚠ Test: tiêu đề không còn trong file
- Kịch bản: khi người Toàn quyền không phải người tạo công ty đồng ý lời mời thì thành công [test: apps/hub-api/src/modules/partners/connect-links.int.test.ts; apps/hub-api/src/modules/packs/contracts/connect/connect.routes.int.test.ts » R2 tìm + R3 mời + R4 đồng ý; e2e/cr161/ket-noi-cong-ty.spec.ts » CR161-J5 · N2: Thanh (Toàn quyền khác của NitiGroup, không phải người mời) cũng thấy cuộc trò chuyện và câu trả lời của Dung] ⚠ Test: tiêu đề không còn trong file
