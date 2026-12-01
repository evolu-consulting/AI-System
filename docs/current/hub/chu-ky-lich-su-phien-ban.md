# Chữ ký của tôi: lịch sử phiên bản (CR-188)

Cập nhật: 2026-12-01 · Nguồn: cr188-sig-docs-history (đợt gop-2026-12-01-d6).

#### Yêu cầu: Phiên bản chữ ký và giấy tờ đã ký (nguồn: cr188-sig-docs-history)
Trong «Chữ ký của tôi», lịch sử hiện từng phiên bản (số bản, ngày tạo, «Đang dùng»); bấm một bản mở ngăn giấy tờ đã ký bằng nó, có lọc loại + ngày và nút «Mở».
- Kịch bản: khi có nhiều phiên bản thì đánh số cũ nhất là 1 và dán nhãn bản đang dùng [test: apps/workspace-web/src/features/my-signature/sig-docs.test.tsx » đánh số cũ nhất = 1, mỗi loại đếm riêng, đánh dấu bản đang dùng]
- Kịch bản: khi hiện danh sách phiên bản thì có ngày tạo và «Đang dùng» [test: apps/workspace-web/src/features/my-signature/sig-docs.test.tsx » danh sách có số bản, ngày tạo, «Đang dùng», bản được chọn aria-pressed]
- Kịch bản: khi mở ngăn giấy tờ thì có ba ô lọc và câu «rỗng» nói rõ lý do [test: apps/workspace-web/src/features/my-signature/sig-docs.test.tsx » có ô lọc loại + từ ngày + đến ngày, rỗng thì câu nói rõ lý do]
- Kịch bản: khi đang tải, lỗi hoặc còn trang thì hiện đúng trạng thái [test: apps/workspace-web/src/features/my-signature/sig-docs.test.tsx » đang tải thì không hiện «rỗng», lỗi thì báo lỗi, còn trang thì «Xem thêm»]
- Kịch bản: khi chủ chữ ký chọn một bản thì thấy ngăn giấy tờ và lọc [test: e2e/cr181/cr188-sig-docs.spec.ts » Chủ chữ ký chọn một bản ⇒ ngăn «Giấy tờ đã ký bằng chữ ký này» + lọc]
