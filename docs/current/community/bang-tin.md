# Cộng đồng · Bài công ty đã kết nối hiện ảnh/tệp (CR-194)

Cập nhật: 2026-12-01 · Nguồn: cr194-partner-media (đợt gop-2026-12-01-d7).

#### Yêu cầu: Bài công ty đã kết nối hiện ảnh/tệp (nguồn: cr194-partner-media)
Người xem công ty đã kết nối, được bài cho thấy, xem ảnh/video/tệp của bài như người nội bộ; không còn dòng «n tệp đính kèm». Không thấy bài ⇒ tải tệp 404 giống hệt. Chỉ xem/tải, không sửa/gỡ.
- Kịch bản: khi Vy (công ty B, không phải người đăng) xem bảng tin thì bài A «Tất cả đối tác» có media và tải tệp 200 [test: apps/hub-api/src/modules/packs/community/adapters/connected-media.int.test.ts » (a) Vy (B, không phải người đăng) thấy media của bài được cho thấy, đúng khuôn MediaItem, và tải được tệp (200 + byte)]
- Kịch bản: khi bài không cho B thấy thì không có bài và tệp 404 [test: apps/hub-api/src/modules/packs/community/adapters/connected-media.int.test.ts » (b) B kết nối nhưng bài không cho thấy ⇒ không có bài, tải tệp 404]
- Kịch bản: khi ngắt kết nối hoặc A tắt Bảng tin thì tệp 404 ngay [test: apps/hub-api/src/modules/packs/community/adapters/connected-media.int.test.ts » (b2) ngắt kết nối hoặc A tắt Bảng tin ⇒ tệp mất ngay (kiểm lại mỗi lần)]
- Kịch bản: khi công ty không kết nối xin tệp thì 404 [test: apps/hub-api/src/modules/packs/community/adapters/connected-media.int.test.ts » (c) công ty không kết nối (C) ⇒ feed rỗng, mọi tệp 404 kể cả bài «Tất cả đối tác»]
- Kịch bản: khi đối tác chỉ xem thì không sửa/xoá được tệp, media [test: apps/hub-api/src/modules/packs/community/adapters/connected-media.int.test.ts » (d) đối tác chỉ xem: không sửa/xoá hàng tệp, không sửa/xoá media của A, không gắn tệp của A vào bài mình]
- Kịch bản: khi người xem mở bảng tin thì bài đối tác hiện ảnh/tệp thay dòng «n tệp đính kèm» [test: apps/hub-api/src/modules/packs/community/adapters/connected-media.int.test.ts » (a) Vy (B, không phải người đăng) thấy media của bài được cho thấy, đúng khuôn MediaItem, và tải được tệp (200 + byte)]
