# Ảnh tác giả bài đối tác (CR-191)

Cập nhật: 2026-12-01 · Nguồn: cr191-cross-person-card (đợt gop-2026-12-01-d6).

#### Yêu cầu: Bài công ty đã kết nối có mã người đăng để hiện ảnh thật (nguồn: cr191-cross-person-card)
Bài «Đối tác» trên bảng tin có mã người đăng; hàm đọc chéo vẫn từ chối người dùng ngoài, nên đối tác cộng đồng không nhận mã này.
- Kịch bản: khi người xem nội bộ đọc bảng tin thì bài đối tác có mã người đăng [test: apps/hub-api/src/modules/packs/community/adapters/connected-posts.int.test.ts » API bảng tin (service): một dòng gộp bài công ty mình + đối tác, mới nhất trước, nhãn nguồn + công ty + chức vụ]
- Kịch bản: khi người dùng ngoài gọi thì bị từ chối [test: apps/hub-api/src/modules/packs/community/adapters/connected-posts.int.test.ts » người dùng ngoài ⇒ 42501, chưa đặt người xem ⇒ 42501, A tắt Bảng tin ⇒ rỗng]
