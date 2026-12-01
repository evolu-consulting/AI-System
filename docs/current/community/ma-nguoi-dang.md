# Mã người đăng cho người xem nội bộ (CR-191)

Cập nhật: 2026-12-01 · Nguồn: cr191-cross-person-card (đợt gop-2026-12-01-d6).

#### Yêu cầu: Bài có mã người đăng cho người xem nội bộ để hiện ảnh thật (nguồn: cr191-cross-person-card)
Bài trên bảng tin có mã người đăng khi người xem là nhân viên chủ quản; đối tác cộng đồng không nhận mã này.
- Kịch bản: khi người xem nội bộ thì bài có mã người đăng, đối tác cộng đồng thì không [test: apps/hub-api/src/modules/packs/community/adapters/views.author-id.test.ts » người xem nội bộ nhận mã người đăng, đối tác cộng đồng không nhận]
