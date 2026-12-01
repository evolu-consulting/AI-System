# Bảng tin: thẳng hàng và gọn (CR-179 · nguồn: cr179-community-avatar)

Avatar người dùng chung: [giao-dien-chung.md](giao-dien-chung.md). Hồ sơ cá nhân: [ho-so-ca-nhan.md](ho-so-ca-nhan.md).

#### Yêu cầu: Bảng tin thẳng hàng và gọn
Ô đăng bài cùng mép trên thẻ «Bộ lọc». Ô tìm «Nhắc tên» cách phần dưới ≥ 12px; nút mở nhắc tên có viền như nút cùng hàng. Màn «Yêu cầu tham gia» / «Báo cáo vi phạm» rỗng hiện trạng thái trống canh giữa vùng nội dung.
⚠ Đã đổi tiếp (cr191-feed-ui, đã gộp): thẻ «Bộ lọc» ở cột phải không còn (bảng tin một cột, nút «Lọc» mở sheet); các Kịch bản dưới nói về mép trên thẻ «Bộ lọc» không còn áp dụng nguyên văn.
- Kịch bản: mép trên ô đăng bài = mép trên thẻ «Bộ lọc» [test: e2e/community-web/cr147-feed.cm.ts » CR-179: mép trên ô đăng bài = mép trên thẻ «Bộ lọc» (lệch ≤ 1px)]
- Kịch bản: báo cáo rỗng ⇒ trạng thái trống canh giữa [test: e2e/community-web/cr147-feed.cm.ts » CR-179: «Báo cáo vi phạm» không có dữ liệu ⇒ trạng thái trống canh giữa vùng nội dung]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d6) — lát: cr187-avatar-rules

#### Yêu cầu: Màu avatar người khi không có ảnh (nguồn: cr187-avatar-rules)
Avatar người không ảnh có màu nền cố định theo mã người (10 màu, tương phản ≥ 4,5:1 sáng và tối); đổi tên không đổi màu; có ảnh thì dùng ảnh.
- Kịch bản: khi cùng mã người đổi tên thì màu giữ nguyên [test: apps/workspace-web/src/shared/ui/person-avatar.test.tsx » không ảnh + có id ⇒ nền/chữ là token avatar theo băm id] ⚠ Test: tiêu đề không còn trong file
- Kịch bản: khi có ảnh thì không dùng màu [test: apps/workspace-web/src/shared/ui/person-avatar.test.tsx » có ảnh ⇒ không dùng màu] ⚠ Test: tiêu đề không còn trong file
- Kịch bản: khi đo token thì mọi cặp ≥ 4,5:1 cả hai chế độ [test: packages/web-kit/src/ui/avatar-color.test.ts » đủ 10 cặp, tương phản ≥ 4,5:1]
