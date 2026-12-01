# Tin nhắn · gửi mượt, giờ và thao tác khi rê chuột (CR-136)

Cập nhật: 2026-12-01 · Nguồn: cr136-msg-ux (đợt gop-2026-12-01-d1).

#### Yêu cầu: Gửi tin không nháy, giờ và thao tác hiện khi rê chuột, tin lỗi gửi lại được (nguồn: cr136-msg-ux)
Tin đang gửi, gửi lỗi và đã gửi là cùng một khung tin (không bị xoá rồi vẽ lại khi server xác nhận). Giờ và nút Thu hồi chỉ hiện khi rê chuột, khi bàn phím đặt vào tin hoặc khi chạm vào tin, và không làm chữ xê dịch. Tin gửi lỗi vẫn nằm đó kèm nút «Gửi lại».
- Kịch bản: khi server xác nhận tin thì tin giữ cùng khoá và cùng nhóm ngày nên không bị dựng lại [test: packages/messages-web/src/lib/rows.test.ts » tin đang gửi nằm cuối, CÙNG nhóm ngày hôm nay với tin thật; packages/messages-web/src/lib/rows.test.ts » khoá tin tạm]
- Kịch bản: khi tin thật đến trước kết quả gửi thì không hiện hai lần [test: packages/messages-web/src/lib/rows.test.ts » tin tạm đã có bản thật]
- Kịch bản: khi gửi lỗi thì tin ở trạng thái lỗi và giữ nguyên nội dung để gửi lại [test: packages/messages-web/src/lib/rows.test.ts » stateOf] ⚠ Thiếu test: giữ nguyên nội dung tin lỗi để gửi lại (`rows.test.ts` chỉ kiểm trạng thái sent/sending/failed)
