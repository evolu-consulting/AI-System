# Giao diện ổn định: cuộn, nháy, nút icon, tương phản (CR-187)

Cập nhật: 2026-12-01 · Nguồn: cr187-community-ui (đợt gop-2026-12-01-d6).

#### Yêu cầu: Giao diện ổn định (cuộn, nháy, nút icon, tương phản) (nguồn: cr187-community-ui)
Tin nhắn là trang toàn màn: trang đứng yên, chỉ khung con cuộn, tên công ty dài cắt «…». Đổi tab/lọc bảng tin giữ bài cũ làm mờ tới khi có dữ liệu mới, số đếm không về 0. Nút Sửa/Xoá/Ẩn bình luận chỉ icon có tooltip (28px máy tính, 44px điện thoại). Chữ/nền token đạt ≥ 4,5:1 cả sáng và tối.
- Kịch bản: khi đổi tab thì giữ dữ liệu cũ và đánh dấu stale [test: apps/workspace-web/src/modules/community/domain/feed-merge.test.ts » cùng người xem đổi tab ⇒ stale giữ bài cũ làm mờ, trang mới thay hẳn]
- Kịch bản: khi đổi người xem thì bỏ bài cũ [test: apps/workspace-web/src/modules/community/domain/feed-merge.test.ts » đổi người xem ⇒ reset (bỏ bài cũ, kể cả khi bộ lọc cũng đổi)]
- Kịch bản: khi xem sáng hoặc tối thì chữ/nền đạt 4,5 [test: packages/web-kit/src/styles/tokens.test.ts » chế độ tối: mọi cặp chữ/nền token đạt 4,5]
- Kịch bản: khi mở Tin nhắn thì là trang toàn màn [test: apps/workspace-web/src/features/shell/lib/shell-lib.test.ts » mặc định chỉ Tin nhắn toàn màn, khai báo đường dẫn ⇒ khớp chính nó và con]
- Kịch bản: khi bấm Tất cả/Cần bán thì khung tab không nhảy [test: e2e/community-web/cr187-ui.cm.ts » đổi lọc loại bài: cột bảng tin không đổi cỡ/vị trí] ⚠ Đã đổi tiếp (cr191-feed-ui): lọc loại bài nằm trong sheet, không còn hàng tab
- Kịch bản: khi xem bình luận thì nút icon 28px cách 2px [test: e2e/community-web/cr187-ui.cm.ts » nút icon của bình luận: 28px cách 2px trên máy tính]
- Kịch bản: khi mở Tin nhắn thì không có thanh cuộn trang [test: e2e/cr187/messages-fullscreen.spec.ts » Tin nhắn: không có thanh cuộn trang, dòng hội thoại không tràn sang khung phải]
