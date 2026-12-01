# Sổ Hợp Tác · Trang Đối tác: yêu cầu chờ duyệt và thẻ tìm thấy (CR-193)

Cập nhật: 2026-12-01 · Nguồn: cr193-partners (đợt gop-2026-12-01-d7).

#### Yêu cầu: Thẻ «Yêu cầu chờ duyệt» gộp, tối đa 3 dòng (nguồn: cr193-partners)
Yêu cầu kết nối và yêu cầu vào Bảng tin nằm chung một thẻ, mỗi yêu cầu một dòng; quá 3 dòng thì «Xem thêm N yêu cầu» mở tại chỗ; không có gì thì ẩn thẻ.
- Kịch bản: khi có 5 yêu cầu chờ thì thấy 3 dòng và «Xem thêm 2 yêu cầu», bấm thì thấy 5 [test: e2e/contracts-web/cr193-pending.cw.ts » 5 yêu cầu chờ ⇒ thấy 3 + «Xem thêm 2 yêu cầu», bấm ⇒ thấy 5, «Thu gọn» ⇒ về 3]
- Kịch bản: khi không có yêu cầu nào thì thẻ ẩn [test: e2e/contracts-web/cr193-pending.cw.ts » không có yêu cầu nào ⇒ ẩn thẻ «Yêu cầu chờ duyệt»]
- Kịch bản: khi 2 yêu cầu kết nối + 3 yêu cầu vào Bảng tin thì vẽ 2 + 1 dòng, ẩn 2 [test: apps/workspace-web/src/features/partners/lib/pending.test.ts » 5 yêu cầu (2 kết nối + 3 vào Bảng tin) ⇒ 3 dòng, «Xem thêm 2»]

#### Yêu cầu: Thẻ một dòng «Tìm thấy + Đang kết nối» (nguồn: cr193-partners)
Công tắc tìm thấy và nút «Đang kết nối N công ty» ở một thẻ; bấm nút mở/đóng danh sách và cài đặt mời.
- Kịch bản: khi quản trị bật công tắc thì gửi một PUT listed=true [test: e2e/contracts-web/cr187-discover.cw.ts » quản trị Sổ Hợp Tác: bật công tắc ⇒ một PUT {listed:true}]
