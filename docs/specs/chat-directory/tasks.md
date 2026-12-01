# chat-directory — CR-132b · «Tin nhắn» liệt kê Nhóm + Thành viên

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-link)

### MODIFIED pack-contracts/tin-nhan.md
#### Yêu cầu: Cột trái liệt kê «Nhóm» và «Thành viên»
Cột trái có hai mục: «Nhóm» (nhóm mình là thành viên) và «Thành viên» (đồng nghiệp còn dùng được cùng công ty; ô tìm lọc cả hai). Bấm thành viên chưa có hội thoại ⇒ mở/tạo 1-1 và vào khung chat; đã có 1-1 thì dòng đó mang xem trước/chưa đọc (1-1 không hiện lần hai). Danh bạ do `GET /pack/contracts/messages/people` (guard read, đối tác 403, chỉ công ty mình, trừ mình và người bị khoá); «Nhắn tin mới»/«Thêm người» dùng chung nguồn này (thay `/assignees`, vốn cần quyền write).
- Kịch bản: khi mở Tin nhắn thì nhóm riêng, thành viên có 1-1 lên trước, lọc không dấu [test: thủ công — phần thứ tự đã được cr190-msg-list-ui thay (pack-contracts/tin-nhan-giao-dien.md:18), phần lọc không dấu của danh bạ chưa có test tự động] ⚠ Đã đổi tiếp (cr190-msg-list-ui) ⚠ Thiếu test: lọc không dấu của danh bạ, chưa có test tự động
- Kịch bản: khi tải danh bạ thì đúng công ty, không lộ công ty khác/đối tác [test: apps/hub-api/src/modules/packs/contracts/messages/messages.int.test.ts » danh bạ «Thành viên»]
- Kịch bản: khi bấm thành viên thì nhắn ngay [test: thủ công — test gốc e2e/cr127/j20-tin-nhan-danh-ba.spec.ts với tiêu đề «Bấm thành viên» đã đổi ở CR-190, chưa có test cho bấm dòng người trong danh bạ] ⚠ Chưa rõ: luật «bấm thành viên thì nhắn ngay» còn áp ở danh bạ nhóm không ⚠ Thiếu test: bấm thành viên ở danh bạ thì nhắn ngay, chưa có test tự động

## Việc
- [x] internalDirectory + route /messages/people + int
- [x] directory.ts + ConversationList/Row/Pane + i18n
- [x] e2e j20 (chưa chạy)

## Quyết định trong lúc làm
- 1-1 là dòng của người đó (G2), không có mục «Hội thoại» riêng.
- Lỗi tải danh bạ ⇒ cả danh sách hiện lỗi + «Thử lại» (một trạng thái).
- Quyết định (review): `/messages/people` chỉ cần quyền read (nhân viên nội bộ thấy tên đồng nghiệp để nhắn tin), khác `/assignees` cần write — chấp nhận.
