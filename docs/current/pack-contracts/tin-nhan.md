# Tin nhắn trong Sổ Hợp Tác (CR-132)

Tin nhắn là khái niệm riêng của gói Sổ Hợp Tác, tách hẳn chat-web (không dùng chung dữ liệu/phòng X2a). Schema + RLS: `MG` 0107/0108; code: `H/messages/`, web `W/features/messages/`. Nguồn: lát cr132-m1/m3/m4/m5/w2/w3, fix-msg-web, sec-fix-1112 (gộp 2026-11-12, đợt cr132). Thông báo tin nhắn **không** vào chuông chung, không email/push.

## 1. Cách ly (RLS) — m1
#### Yêu cầu: Chỉ công ty và thành viên của hội thoại thấy tin
Hội thoại, thành viên, tin, tệp chỉ đọc/ghi được bởi nhân viên nội bộ đúng công ty và đúng thành viên. Công ty khác, đồng nghiệp ngoài hội thoại, user đối tác (external) không thấy/ghi gì, kể cả khi có hàng thành viên. Quản trị công ty không có quyền đọc tin người khác.
- Kịch bản: công ty khác không thấy/ghi [test: apps/hub-api/src/modules/packs/contracts/messages/messages-rls.int.test.ts » chặn đọc/ghi chéo công ty]
- Kịch bản: đồng nghiệp ngoài hội thoại không thấy, không tự thêm, không thu hồi/xoá tin người khác [test: apps/hub-api/src/modules/packs/contracts/messages/messages-rls.int.test.ts » NGOÀI hội thoại]
- Kịch bản: user ngoài không thấy và không gửi được [test: apps/hub-api/src/modules/packs/contracts/messages/messages-rls.int.test.ts » user ngoài (external)]

#### Yêu cầu: Tạo/rời/xoá theo luật thành viên
Mỗi cặp nhân viên một 1-1 duy nhất; nhóm có tên 1–80 ký tự, tối đa 50 người; tin ≤ 4000 ký tự. Người tạo chèn lô thành viên đầu; đã rời/bị bớt thì không tự vào lại. Người cuối rời ⇒ hội thoại và tệp bị xoá.
- Kịch bản: tạo, chèn lô đầu, gửi; người tạo đã rời không tự chèn lại [test: apps/hub-api/src/modules/packs/contracts/messages/messages-rls.int.test.ts » tạo hội thoại]
- Kịch bản: người cuối rời ⇒ xoá, tệp đánh dấu xoá [test: apps/hub-api/src/modules/packs/contracts/messages/messages-rls.int.test.ts » người cuối rời]
- Kịch bản: ràng buộc dạng (khoá cặp 1-1, tên nhóm, trùng cặp, tin quá dài) [test: apps/hub-api/src/modules/packs/contracts/messages/messages-rls.int.test.ts » ràng buộc dạng]

#### Yêu cầu: Chủ nhóm, rời nhóm, đã đọc, đã xem
Chỉ chủ nhóm đổi tên/thêm/bớt; ai cũng tự rời; 1-1 cố định. Chủ rời ⇒ người vào sớm nhất thành chủ. Mốc đã đọc chỉ tiến, không vượt tin cuối; «Đã xem» theo mốc đọc của thành viên khác.
- Kịch bản: nextOwner, quyền nhóm, clampRead [test: apps/hub-api/src/modules/packs/contracts/messages/domain/messages.rules.test.ts » nextOwner; apps/hub-api/src/modules/packs/contracts/messages/domain/messages.rules.test.ts » quyền nhóm; apps/hub-api/src/modules/packs/contracts/messages/domain/messages.rules.test.ts » clampRead]
- Kịch bản: contract zod kiểm chặt ở biên [test: packages/contracts/src/pack-contracts/messages.test.ts » CreateConversationRequest; packages/contracts/src/pack-contracts/messages.test.ts » MeStreamMsgEvent]

## 2. API — m3
#### Yêu cầu: Nhắn 1-1 và nhóm qua API riêng của công ty
Tạo 1-1 (mở lại ra cùng hội thoại) hoặc nhóm (người tạo là chủ), gửi tin (gửi lặp cùng mã chỉ một tin), xem tin theo trang, đánh dấu đã đọc, tổng chưa đọc. Lỗi trả mã để UI dịch; người ngoài/công ty khác chỉ thấy «không tìm thấy».
- Kịch bản: hai nhân viên mở 1-1 ra cùng hội thoại [test: apps/hub-api/src/modules/packs/contracts/messages/messages.int.test.ts » 1-1: tạo]
- Kịch bản: tạo nhóm, người tạo là chủ, thành viên không hợp lệ bị từ chối [test: apps/hub-api/src/modules/packs/contracts/messages/messages.int.test.ts » nhóm: người tạo là chủ]
- Kịch bản: gửi lặp cùng mã không tăng seq; danh sách có chưa đọc và tin cuối [test: apps/hub-api/src/modules/packs/contracts/messages/messages.int.test.ts » gửi tin: tăng seq]
- Kịch bản: đã đọc ⇒ chưa đọc về 0, mốc không lùi/vượt [test: apps/hub-api/src/modules/packs/contracts/messages/messages.int.test.ts » danh sách tin theo seq]
- Kịch bản: người kia của 1-1 bị khoá ⇒ gửi bị chặn `MSG_PEER_INACTIVE` [test: apps/hub-api/src/modules/packs/contracts/messages/messages.int.test.ts » MSG_PEER_INACTIVE]
- Kịch bản: người ngoài/công ty khác nhận cùng mã không tìm thấy [test: apps/hub-api/src/modules/packs/contracts/messages/messages.int.test.ts » mọi thao tác trên hội thoại của người khác]

#### Yêu cầu: Thu hồi, đổi tên, thêm/bớt thành viên, rời nhóm
Người gửi thu hồi tin mình mọi lúc (nội dung và tệp biến mất, không tính chưa đọc). Chỉ chủ nhóm đổi tên/thêm/bớt; người mới không đỏ cả lịch sử cũ.
- Kịch bản: thu hồi [test: apps/hub-api/src/modules/packs/contracts/messages/messages.int.test.ts » thu hồi]
- Kịch bản: đổi tên / thêm người [test: apps/hub-api/src/modules/packs/contracts/messages/messages.int.test.ts » đổi tên / thêm người]
- Kịch bản: bớt người, chủ rời, người cuối rời [test: apps/hub-api/src/modules/packs/contracts/messages/messages.int.test.ts » bớt người]

#### Yêu cầu: Nhanh với 200 hội thoại, 100.000 tin
Danh sách 30 hội thoại ≤ 50 ms (một câu SQL), tổng chưa đọc ≤ 20 ms; số câu SQL cố định.
- Kịch bản: chưa đọc tổng [test: apps/hub-api/src/modules/packs/contracts/messages/messages.perf.int.test.ts » chưa đọc tổng]
- Kịch bản: danh sách 30 hội thoại [test: apps/hub-api/src/modules/packs/contracts/messages/messages.perf.int.test.ts » danh sách 30 hội thoại]
- Kịch bản: con trỏ và xem trước [test: apps/hub-api/src/modules/packs/contracts/messages/application/messages.view.test.ts » con trỏ danh sách hội thoại]

## 3. Realtime — m4
#### Yêu cầu: Tin tới tức thì cho đúng thành viên
Tin mới, thu hồi, đã đọc, đổi thành viên/tên nhóm đẩy qua `/me/stream` tới thành viên (cả tab khác của người gửi); người ngoài không nhận; công ty tắt Chat AI vẫn nhận; gửi lặp không phát lại; đã đọc không tiến thì không phát. Phía web: [web/luong-thoi-gian-thuc.md](../web/luong-thoi-gian-thuc.md).
- Kịch bản: A gửi ⇒ B và tab khác của A nhận, người ngoài không [test: apps/hub-api/src/modules/packs/contracts/messages/messages-stream.int.test.ts » A gửi]
- Kịch bản: đọc ⇒ msg.read; thu hồi; thêm rồi bớt C [test: apps/hub-api/src/modules/packs/contracts/messages/messages-stream.int.test.ts » đọc ⇒ msg.read]
- Kịch bản: chọn người nhận khử trùng, đúng contract [test: apps/hub-api/src/modules/packs/contracts/messages/domain/messages.events.test.ts » mọi thành viên]
- Kịch bản: tắt Chat AI vẫn nhận [test: apps/hub-api/src/modules/chat-gate/chat-gate.rules.test.ts » stream]

## 4. Tệp — m5, sec-fix-1112
#### Yêu cầu: Tệp trong tin nhắn chỉ thành viên tải được
Tải tệp (danh sách chung, ≤ 20 MB) vào hội thoại rồi gửi kèm (≤ 10 tệp). Chỉ thành viên xem/tải; ngoài hội thoại và công ty khác không tải được, kể cả qua đường tải chung của SHT. Tệp hợp đồng tải như cũ.
- Kịch bản: thành viên tải lên, đuôi lạ/quá dung lượng bị từ chối trước khi lưu [test: apps/hub-api/src/modules/packs/contracts/messages/messages-files.int.test.ts » thành viên tải lên]
- Kịch bản: ngoài hội thoại/công ty khác qua đường chung ⇒ không link, không thấy hàng [test: apps/hub-api/src/modules/packs/contracts/messages/messages-files.int.test.ts » đường tải CHUNG]
- Kịch bản: tệp HĐ vẫn tải được trong công ty [test: apps/hub-api/src/modules/packs/contracts/messages/messages-files.int.test.ts » tệp HĐ]

#### Yêu cầu: Thu hồi tin hoặc xoá hội thoại thì gỡ tệp khỏi kho
- Kịch bản: thu hồi tin có tệp ⇒ đánh dấu xoá và gỡ byte; người cuối rời ⇒ gỡ byte còn lại [test: apps/hub-api/src/modules/packs/contracts/messages/messages-files.int.test.ts » thu hồi tin có tệp]

#### Yêu cầu: Không gắn tệp hợp đồng vào tin nhắn
Tệp gắn vào hội thoại phải do chính người gửi tải lên và chưa là tệp hợp đồng (chính/phiên bản, tệp kèm HĐ, bản đã ký).
- Kịch bản: gắn tệp chính/tệp kèm HĐ ⇒ 42501; tệp mới tải qua tin nhắn gắn được [test: apps/hub-api/src/modules/packs/contracts/messages/messages-attach-guard.int.test.ts » tệp chính HĐ / tệp kèm HĐ]

## 5. Giao diện — w2, w3, fix-msg-web
> Giao diện hiện hành (CR-178/179: danh sách 3 dòng, lọc, tìm, Ảnh & tệp, emoji, xem tệp) ở [tin-nhan-giao-dien.md](tin-nhan-giao-dien.md) và API mới ở [tin-nhan-tim-kiem.md](tin-nhan-tim-kiem.md); mâu thuẫn thì hai file đó thắng (vd không còn nút «Bảng tin <Công ty>»).
#### Yêu cầu: Màn «Tin nhắn» toàn màn, menu có số chưa đọc
«Tin nhắn» (sau «Yêu cầu») có số đỏ tổng chưa đọc; hội thoại chưa đọc in đậm kèm số (hiện đúng đến 99, «99+» khi nhiều hơn; server đếm tối đa 100), lên đầu khi có tin mới; tìm theo tên không phân biệt hoa/dấu; nói rõ đang tải/lỗi («Thử lại»)/rỗng. Xem trước một dòng ≤ 120 ký tự Unicode (không cắt đôi emoji), giống server và khi nhận tin mới. Thu hồi tin chưa đọc thì số cập nhật.
- Kịch bản: tin mới của người khác ⇒ lên đầu, tăng chưa đọc (kẹp 99), tin mình/đang xem không tăng [test: apps/workspace-web/src/features/messages/lib/messages-lib.test.ts » msg.new của người khác]
- Kịch bản: lọc theo tên [test: apps/workspace-web/src/features/messages/lib/messages-lib.test.ts » lọc theo tên]
- Kịch bản: menu «Tin nhắn» sau «Yêu cầu» [test: apps/workspace-web/src/shell/nav.test.ts » đủ 8 + 2 mục] ⚠ Lệch spec: CR-167 (cr167-drop-requests) gỡ mục «Yêu cầu» khỏi menu nên «sau «Yêu cầu»» đã lỗi thời; Delta cr167 không sửa mục này — chờ người dùng chốt câu chữ
- Kịch bản: A nhắn B ⇒ B thấy số, mở thì hết, A thấy «Đã xem» [test: e2e/cr127/j18-tin-nhan.spec.ts » A nhắn B]
- Kịch bản: nhãn 99+, thu hồi tin chưa đọc [test: apps/workspace-web/src/features/messages/lib/messages-fix.test.ts » thu hồi tin chưa đọc]
- Kịch bản: xem trước không cắt đôi emoji [test: apps/workspace-web/src/features/messages/lib/messages-fix.test.ts » xem trước dùng chung]
- Kịch bản: mở hội thoại khác trước khi cái cũ dọn vẫn không cộng nhầm [test: apps/workspace-web/src/features/messages/lib/messages-fix.test.ts » đang xem theo id]
- Kịch bản: tên người gửi có sẵn thì không tải lại danh sách [test: apps/workspace-web/src/features/messages/lib/messages-fix.test.ts » tên người gửi từ dữ liệu sẵn có]

#### Yêu cầu: «Nhắn tin mới» tạo 1-1 hoặc nhóm
Chọn 1 người ⇒ nhắn riêng; từ 2 ⇒ «Tên nhóm» bắt buộc + «Tạo nhóm»; tối đa 50 người. Lỗi API hiện câu theo mã, nói cách khắc phục.
- Kịch bản: chế độ chưa chọn/riêng/nhóm, vượt 49 ⇒ nhóm đầy [test: apps/workspace-web/src/features/messages/lib/messages-lib.test.ts » chọn người]

#### Yêu cầu: Khung chat — theo ngày, gửi, thu hồi, «Đã xem», quyền theo vai
Tin theo ngày (Hôm nay/Hôm qua/ngày), tải thêm theo trang; tin đang gửi mờ, lỗi bấm gửi lại; chỉ người gửi thu hồi; chỉ chủ nhóm đổi tên/thêm/bớt (người khác thấy lý do), mọi thành viên rời; 1-1 với người đã khoá ⇒ khoá ô gửi kèm lý do; bị bỏ khỏi nhóm ⇒ «Bạn không còn trong cuộc trò chuyện này.».
- Kịch bản: gộp trang tăng dần seq, không trùng [test: apps/workspace-web/src/features/messages/lib/messages-lib.test.ts » msg.new thêm vào trang mới nhất]
- Kịch bản: thu hồi ⇒ rỗng + đánh dấu [test: apps/workspace-web/src/features/messages/lib/messages-lib.test.ts » thu hồi ⇒ rỗng]
- Kịch bản: «Đã xem» [test: apps/workspace-web/src/features/messages/lib/messages-lib.test.ts » «Đã xem»]
- Kịch bản: quyền hiện nút [test: apps/workspace-web/src/features/messages/lib/messages-lib.test.ts » quyền hiện nút]

#### Yêu cầu: Tin nhắn trong khoang trợ lý
Khoang phải có tab «Trợ lý AI» và «Tin nhắn»; chọn hội thoại ⇒ khung chat thay chỗ, nút ‹ quay về danh sách không đóng khoang; khoang nhớ hội thoại đang mở. Nút mở khoang, tab Tin nhắn, mục «Tin nhắn» thanh dưới điện thoại cùng hiện số chưa đọc (>99 ⇒ 99+, 0 ⇒ ẩn).
- Kịch bản: DockTabs số/99+/0, nút thu gọn chỉ ở tab Tin nhắn [test: apps/workspace-web/src/features/shell/components/dock-tabs.test.tsx » DockTabs]
- Kịch bản: A gửi chữ + PDF ⇒ B thấy chấm «1», mở thì mất, A thấy «Đã xem» [test: e2e/cr127/j19-tin-nhan-khoang.spec.ts » Khoang: A gửi chữ + PDF]

#### Yêu cầu: Đính kèm tệp vào tin nhắn
Nút ghim chọn tệp (≤ 20 MB, ≤ 10 tệp/tin), tải lên ngay thành chip gỡ được; tin chỉ có tệp vẫn gửi được. Ảnh hiện thu nhỏ bấm mở lớn; tệp khác là thẻ tên + dung lượng. Sai định dạng/quá lớn báo câu nêu loại nhận được.
- Kịch bản: đuôi lạ, tệp rỗng, > 20 MB bị từ chối trước khi tải [test: apps/workspace-web/src/features/messages/lib/files.test.ts » tệp đính kèm]

## Còn lại
- Chiều ngược: gắn tệp tin nhắn làm tệp kèm HĐ (`contract_files`) — chưa kiểm luồng thêm tệp kèm có nhận `file_id` sẵn có không. TECH-DEBT #265: tệp tin nhắn mồ côi.

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d1) — lát: chat-directory

#### Yêu cầu: Cột trái liệt kê «Nhóm» và «Thành viên» (nguồn: chat-directory)
Cột trái có hai mục: «Nhóm» (nhóm mình là thành viên) và «Thành viên» (đồng nghiệp còn dùng được cùng công ty; ô tìm lọc cả hai). Bấm thành viên chưa có hội thoại ⇒ mở/tạo 1-1 và vào khung chat; đã có 1-1 thì dòng đó mang xem trước/chưa đọc (1-1 không hiện lần hai). Danh bạ do `GET /pack/contracts/messages/people` (guard read, đối tác 403, chỉ công ty mình, trừ mình và người bị khoá); «Nhắn tin mới»/«Thêm người» dùng chung nguồn này (thay `/assignees`, vốn cần quyền write).
⚠ Chờ gộp: cr190-msg-directory-api, cr148-messages (danh bạ/tin nhắn), cr190-msg-list-ui (giao diện danh sách).
- Kịch bản: khi mở Tin nhắn thì nhóm riêng, thành viên có 1-1 lên trước, lọc không dấu [test: apps/workspace-web/src/features/messages/lib/directory.test.ts » buildDirectory] ⚠ Test: file không tồn tại
- Kịch bản: khi tải danh bạ thì đúng công ty, không lộ công ty khác/đối tác [test: apps/hub-api/src/modules/packs/contracts/messages/messages.int.test.ts » danh bạ «Thành viên»]
- Kịch bản: khi bấm thành viên thì nhắn ngay [test: e2e/cr127/j20-tin-nhan-danh-ba.spec.ts » Bấm thành viên] ⚠ Test: tiêu đề không còn trong file (nay «Danh sách một kiểu; «Nhắn tin mới» …»)

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d2) — lát: cr148-messages, fix-review-r1

#### Yêu cầu: Mọi danh sách tải dần 30 dòng mỗi lần (nguồn: cr148-messages)
Danh bạ (`GET /messages/people`: `cursor`, `q`, `limit` ≤ 50, mặc định 30), danh sách hội thoại và tin trong hội thoại đều tải 30 dòng/lần; cuộn tới cuối (hoặc bấm «Xem thêm») tải trang kế, cuộn lên gần đầu hội thoại tải tin cũ hơn và giữ nguyên vị trí đang đọc. Mỗi trang đúng MỘT câu SQL (danh bạ: lấy limit+1 dòng để biết còn trang sau). Con trỏ hỏng ⇒ 400; đối tác (external) ⇒ rỗng; không thấy người công ty khác.
⚠ Chờ gộp: cr190-msg-directory-api (danh bạ).
- Kịch bản: khi danh bạ có nhiều người thì mỗi trang trả đúng số dòng xin, con trỏ nối tiếp không trùng không sót, trang cuối hết con trỏ [test: apps/hub-api/src/modules/packs/contracts/messages/messages.int.test.ts » tải dần: trang 1 người, con trỏ nối tiếp không trùng không sót, trang cuối hết con trỏ]
- Kịch bản: khi con trỏ hỏng thì bị từ chối, ô tìm lọc tên không dấu [test: apps/hub-api/src/modules/packs/contracts/messages/messages.int.test.ts » con trỏ hỏng ⇒ BAD_CURSOR, q lọc tên không dấu]
- Kịch bản: khi người dùng công ty khác hoặc đối tác xin danh bạ thì không thấy người công ty này [test: apps/hub-api/src/modules/packs/contracts/messages/messages.int.test.ts » chặn chéo công ty và đối tác: không lộ người công ty khác, external ⇒ rỗng]
- Kịch bản: khi thẻ người cần đọc cho cả trang thì chia lô tối đa 50 id, bỏ trùng và người đã có [test: apps/workspace-web/src/features/messages/lib/directory.test.ts » chia lô ≤ 50, bỏ trùng và id đã có] ⚠ Test: file không tồn tại

#### Yêu cầu: Danh bạ chia nhóm theo phòng ban, thu gọn hoặc mở (nguồn: cr148-messages)
«Thành viên» chia nhóm theo phòng ban (sắp theo tên), người không thuộc phòng nào vào nhóm «Chưa có phòng» ở cuối. Bấm tiêu đề nhóm để thu gọn/mở; trạng thái nhớ trong phiên (đóng tab thì quên). Đang tìm thì mọi nhóm mở.
⚠ Chờ gộp: cr190-msg-directory-api, cr190-msg-list-ui.
- Kịch bản: khi có nhiều phòng thì nhóm theo tên phòng, «Chưa có phòng» cuối [test: apps/workspace-web/src/features/messages/lib/directory.test.ts » nhóm theo phòng (tên phòng), «Chưa có phòng» cuối, trong phòng theo tên] ⚠ Test: file không tồn tại
- Kịch bản: khi lọc tên thì nhóm rỗng biến mất [test: apps/workspace-web/src/features/messages/lib/directory.test.ts » lọc tên làm nhóm rỗng biến mất] ⚠ Test: file không tồn tại
- Kịch bản: khi thu gọn nhóm thì nhớ trong phiên [test: apps/workspace-web/src/features/messages/lib/directory.test.ts » bật/tắt rồi đọc lại, dữ liệu hỏng ⇒ rỗng] ⚠ Test: file không tồn tại
- Kịch bản: khi nhân viên mở Tin nhắn thì thấy danh bạ chia nhóm, thu gọn được, rê chuột lên tên hiện thẻ phòng ban + chức vụ [test: e2e/cr127/j20-tin-nhan-danh-ba.spec.ts » Danh bạ theo phòng ban: thu gọn, thẻ người] ⚠ Test: tiêu đề không còn trong file

#### Yêu cầu: Thẻ người khi rê chuột hoặc focus (nguồn: cr148-messages)
Rê chuột (hoặc focus bàn phím) lên ảnh đại diện hoặc tên ⇒ thẻ nhỏ gồm ảnh đại diện, tên, phòng ban, chức vụ; Esc đóng. Dữ liệu đọc theo lô cho cả trang (hub `GET /people?ids=`, ≤ 50 id mỗi lời gọi), không gọi từng người. Mọi avatar trong Tin nhắn dùng `PersonAvatar`.
- Kịch bản: khi người của 1-1 chưa tải ở trang danh bạ thì phòng lấy từ thẻ, thiếu thẻ ⇒ «Chưa có phòng» [test: apps/workspace-web/src/features/messages/lib/directory.test.ts » 1-1 với người chưa tải trang danh bạ: lấy phòng từ thẻ, thiếu thẻ ⇒ Chưa có phòng] ⚠ Test: file không tồn tại

#### Yêu cầu: Con trỏ danh bạ vừa tên phòng và tên người dài nhất (nguồn: fix-review-r1)
Con trỏ trang danh bạ chứa tên phòng + tên người nên trần 1024 ký tự (không còn 300).
- Kịch bản: khi tên phòng và tên người dài nhất (tiếng Việt 3 byte) thì con trỏ vẫn qua schema và giải mã đúng [test: apps/hub-api/src/modules/packs/kit/adapters/directory-page.test.ts » tên phòng + tên người dài nhất]

#### Yêu cầu: Thẻ người được lưu theo phiên (nguồn: fix-review-r1)
Cache thẻ người (avatar, phòng, chức vụ) gắn với tenant + người dùng; đổi phiên ⇒ xoá sạch, kết quả đang bay của phiên cũ bị bỏ; thẻ làm mới thì giao diện cập nhật.
- Kịch bản: khi đổi người dùng hoặc công ty thì thẻ của phiên trước không còn [test: apps/workspace-web/src/features/messages/lib/person-card-store.test.ts » đổi phiên (user/tenant)] ⚠ Test: file không tồn tại
- Kịch bản: khi thẻ hết hạn rồi tải lại thì phiên bản tăng để giao diện cập nhật [test: apps/workspace-web/src/features/messages/lib/person-card-store.test.ts » thẻ hết hạn rồi tải lại] ⚠ Test: file không tồn tại

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d3) — lát: cr166-ui-fix, CR-169

#### Yêu cầu: Dải «Mình giữ hẹn với đối tác này» (nguồn: cr166-ui-fix)
Dải nói rõ là mức công ty mình giữ hẹn (thanh toán, giao hàng…) trong 90 ngày qua.
- Kịch bản: khi mở trang Đối tác thì thấy vùng «Mình giữ hẹn với đối tác này» nhắc đến mốc [test: e2e/deployed/02-contracts-pages.deployed.ts » Đối tác: dải 'Mình giữ hẹn với đối tác này' (C10) trên danh sách] ⚠ Test: tiêu đề không còn trong file

#### Yêu cầu: Nhắn 1-1 với người của công ty đã kết nối (nguồn: CR-169)
Ngoài 1-1/nhóm trong công ty, nhân viên nội bộ có quyền Sổ Hợp Tác nhắn 1-1 với nhân viên của công ty đang kết nối (CR-161); cùng màn, cùng khung chat, đính kèm, thu hồi, «Đã xem», realtime như tin nội bộ. Không chuông, không email. Nhóm nhiều công ty không có.
- Kịch bản: khi Vy (NitiGroup) nhắn Hà (Preschool) kèm PDF thì Hà thấy số chưa đọc, mở thấy tin, tải được tệp và Vy thấy «Đã xem» [test: e2e/cr169/tin-nhan-cong-ty.spec.ts » CR169-J1; e2e/cr169/tin-nhan-cong-ty.spec.ts » CR169-J2]
- Kịch bản: khi mở lại 1-1 với cùng người thì ra đúng cuộc cũ, gửi lặp cùng mã chỉ một tin [test: apps/hub-api/src/modules/packs/contracts/messages/pmsg-db.int.test.ts » P2 mở 1–1; apps/hub-api/src/modules/packs/contracts/messages/pmsg-db.int.test.ts » P4 gửi]
- Kịch bản: khi người gửi thu hồi tin thì nội dung và tệp biến mất ở cả hai công ty [test: apps/hub-api/src/modules/packs/contracts/messages/pmsg-db.int.test.ts » P5 thu hồi]

#### Yêu cầu: Cách ly tin giữa công ty kết nối (nguồn: CR-169)
Chỉ hai người trong cuộc đọc được; đồng nghiệp khác, công ty thứ ba, user đối tác (external), người không có quyền Sổ Hợp Tác không thấy, không gửi, không tải tệp; người ngoài nhận «không tìm thấy».
- Kịch bản: khi người ngoài cuộc hoặc người không còn quyền Sổ Hợp Tác mở cuộc thì 404/403 và danh sách của họ không có cuộc đó [test: e2e/cr169/tin-nhan-cong-ty.spec.ts » CR169-J6]
- Kịch bản: khi công ty thứ ba hoặc đồng nghiệp ngoài cuộc gọi đọc/gửi/tải tệp thì 404 và không thấy dòng nào [test: apps/hub-api/src/modules/packs/contracts/messages/pmsg-db.int.test.ts » P3 chỉ hai đầu thấy]
- Kịch bản: khi gọi thẳng hàm cơ sở dữ liệu mà không có công ty/người dùng hoặc bằng vai không được cấp thì bị từ chối [test: apps/hub-api/src/modules/packs/contracts/messages/pmsg-db.int.test.ts » P1 chỉ người hợp lệ]

#### Yêu cầu: Ngắt kết nối thì cuộc trò chuyện chỉ đọc (nguồn: CR-169)
Hai công ty không còn kết nối (hoặc người kia không còn dùng Sổ Hợp Tác) ⇒ vẫn xem tin cũ và tệp, không gửi, không tải lên; màn nói lý do. Kết nối lại dùng đúng cuộc cũ.
- Kịch bản: khi Tiên ngắt kết nối thì Vy mở cuộc với Hà thấy tin cũ, câu chỉ đọc, gửi bị 409 `MSG_NOT_CONNECTED` [test: apps/hub-api/src/modules/packs/contracts/messages/pmsg-db.int.test.ts » P7 chỉ đọc sau ngắt; e2e/cr169/tin-nhan-cong-ty.spec.ts » CR169-J8]

#### Yêu cầu: Danh sách lọc theo công ty, tìm người, tải dần (nguồn: CR-169)
Danh sách cuộc gần đây trước; chip Tất cả / công ty mình / từng công ty đã kết nối; tìm người theo tên hoặc chức vụ (không phân biệt hoa/dấu), tải dần; người công ty kia hiện tên, chức vụ, tên công ty — không email, điện thoại, phòng ban.
- Kịch bản: khi chọn chip «Preschool» thì chỉ thấy cuộc với người Preschool và tìm «kế toán» ra người Preschool có chức vụ đó [test: e2e/cr169/tin-nhan-cong-ty.spec.ts » CR169-J1; e2e/cr169/tin-nhan-cong-ty.spec.ts » CR169-J3]
- Kịch bản: khi lọc theo công ty chưa kết nối thì danh sách rỗng, không lỗi [test: thủ công — chưa viết]
- Kịch bản: khi có 200 cuộc mỗi loại và 100.000 tin thì danh sách 30 cuộc p95 ≤ 50 ms một câu SQL, tổng chưa đọc ≤ 20 ms [test: thủ công — chưa viết]

#### Yêu cầu: Xem Bảng tin công ty kết nối trong Tin nhắn (nguồn: CR-169)
Khi lọc theo một công ty đã kết nối, nút «Bảng tin <Công ty>» mở bài công khai của công ty đó (bản đã che, chỉ đọc) cho mọi nhân viên nội bộ; ngắt kết nối ⇒ mất ngay.
⚠ Đã đổi: tin-nhan-giao-dien.md (CR-178/179, hiện hành) ghi «không còn nút «Bảng tin <Công ty>»» — file đó thắng mục này.
- Kịch bản: khi Vy bấm «Bảng tin Preschool» thì thấy bài công khai còn hạn, đã che liên hệ [test: e2e/cr169/tin-nhan-cong-ty.spec.ts » CR169-J5] ⚠ Test: tiêu đề không còn trong file

#### Yêu cầu: Tin nhắn trong ứng dụng Chat AI, trợ lý AI không truy cập (nguồn: CR-169)
Ứng dụng Chat AI có mục «Tin nhắn» (khi người dùng có quyền Sổ Hợp Tác) cùng dữ liệu và cùng màn với Sổ Hợp Tác. Trợ lý AI không đọc, không gửi, không tóm tắt tin nhắn ở bất kỳ app nào.
- Kịch bản: khi Hà gửi tin trong Chat AI thì Vy thấy ngay trong Sổ Hợp Tác [test: e2e/cr169/tin-nhan-cong-ty.spec.ts » CR169-J7]
- Kịch bản: khi hỏi trợ lý về tin nhắn thì trợ lý không có dữ liệu tin nhắn [test: e2e/cr169/tin-nhan-cong-ty.spec.ts » CR169-J7]
