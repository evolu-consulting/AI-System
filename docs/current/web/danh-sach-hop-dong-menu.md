# Web · Menu «⋯» mỗi dòng danh sách hợp đồng (CR-197)

Cập nhật: 2026-12-01 · Nguồn: cr197-list-menu (đợt gop-2026-12-01-d9).

#### Yêu cầu: Menu «⋯» một nút mỗi dòng hợp đồng (nguồn: cr197-list-menu)
Vị trí cột «Thao tác» chứa nút ⋯ khi bảng tràn ngang (ghim mép phải): `web/danh-sach-hop-dong-ghim.md`. Dưới đây chỉ nói nội dung menu.
Mỗi dòng danh sách hợp đồng (máy tính và điện thoại) có một nút «⋯» mở menu: Xem, Kiểm tra tệp (nếu có), Xoá (cuối, màu cảnh báo, có đường ngăn).
- Kịch bản: khi mở danh sách thì mỗi dòng có một nút ⋯ và chưa có nút Xem/Xoá rời [test: e2e/contracts-web/cr197-row-menu.cw.ts » mỗi dòng đúng một nút ⋯, chưa mở thì không có nút Xem/Xoá rời]
- Kịch bản: khi mở menu thì Xem đứng đầu, Xoá đứng cuối, mở và đóng không điều hướng [test: e2e/contracts-web/cr197-row-menu.cw.ts » thứ tự mục: Xem rồi Xoá (cuối), mở và đóng menu không điều hướng]
- Kịch bản: khi chọn Xem thì mở đúng hợp đồng và link có href đúng [test: e2e/contracts-web/cr197-row-menu.cw.ts » Xem mở đúng hợp đồng, link có href đúng]
- Kịch bản: khi hợp đồng nhiều phiên bản thì mục Xoá khoá, đọc được lý do bằng bàn phím, không gọi DELETE [test: e2e/contracts-web/cr197-row-menu.cw.ts » nhiều phiên bản: bàn phím tới mục Xoá, đọc được lý do, Enter không gọi DELETE]
- Kịch bản: khi chọn Xoá thì mở đúng một hộp xác nhận, Huỷ thì không gọi DELETE [test: e2e/contracts-web/cr197-row-menu.cw.ts » Xoá mở đúng một hộp xác nhận, Huỷ thì không gọi DELETE]
- Kịch bản: khi nhấn Esc thì menu đóng và focus về nút ⋯ [test: e2e/contracts-web/cr197-row-menu.cw.ts » Esc đóng menu và trả focus về nút ⋯]
- Kịch bản: khi người dùng không có quyền xoá thì menu không có mục Xoá [test: e2e/contracts-web/cr197-row-menu.cw.ts » người không có quyền xoá: menu chỉ có Xem]
- Kịch bản: thứ tự, ẩn và khoá mục được chọn bằng hàm thuần [test: apps/workspace-web/src/features/contracts-list/lib/row-menu.test.ts » đủ quyền ⇒ Xem, Kiểm tra tệp, đường ngăn, Xoá (cuối)]
