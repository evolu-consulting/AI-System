# Luồng thời gian thực `/me/stream` của workspace-web

Nguồn: fix-msg-web (gộp 2026-11-12). Code: `W/platform/stream/me-stream.ts`. Sự kiện tin nhắn: [pack-contracts/tin-nhan.md](../pack-contracts/tin-nhan.md) mục 3.

#### Yêu cầu: Một kết nối mỗi tab, tự nối lại, báo để tải lại phần đã lỡ
Khi kết nối dừng do 4xx rồi người nghe mới mở lại, mọi người nghe cũ được báo «đã nối lại» để tải lại dữ liệu đã lỡ.
- Kịch bản: dừng do 403 rồi người nghe mới mở lại ⇒ người nghe cũ nhận một lần báo nối lại [test: apps/workspace-web/src/platform/stream/me-stream.test.ts » dừng do 4xx rồi người nghe mới mở lại]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d3) — lát: cr172-ui-align

#### Yêu cầu: Tin nhắn — mặc định lọc theo công ty mình, ô soạn căn giữa (CR-172) (nguồn: cr172-ui-align)
Vào «Tin nhắn» (Sổ Hợp Tác và Chat AI) chip lọc mặc định = công ty mình; «Tất cả» chọn tay hoặc `?company=all`. Nút Đính kèm và Gửi căn giữa theo chiều dọc với ô soạn.
- Kịch bản: rỗng/sai ⇒ công ty mình; `all` rõ ràng ⇒ tất cả [test: packages/messages-web/src/lib/partner-web.test.ts » CR-169 · bộ lọc công ty]
- Kịch bản: mặc định chip công ty mình, «Tất cả» hiện cuộc với đối tác [test: thủ công — luật đã được cr190-msg-list-ui thay (danh bạ nhóm thay chip lọc công ty, commit aafd63ee4)] ⚠ Đã đổi tiếp (cr190-msg-list-ui)
- Kịch bản: Gửi và Đính kèm căn giữa với ô soạn [test: thủ công — luật đã được CR-178 thay (nút Gửi và Đính kèm cùng một hàng cố định ở đáy ô soạn, e2e/cr169/tin-nhan-cong-ty.spec.ts CR172-J1)] ⚠ Đã đổi tiếp (CR-178)
