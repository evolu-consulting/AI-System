# Admin · Trang danh sách dùng khung chung

Cập nhật: 2026-11-09 · Gộp từ: cr121-c1b-list-drawer (đợt cr125-wave).

## Yêu cầu: Trang danh sách dùng khung chung (nguồn: cr121-c1b-list-drawer)
Bộ lọc là nút phễu chỉ icon; mỗi nhóm lọc là một control; giá trị đang lọc hiện thành chip có nút xoá; có dòng "n / tổng"; lọc không khớp hiện "Không có … khớp bộ lọc" kèm "Bỏ lọc".
- Kịch bản: khi chọn lọc Trạng thái "Tắt" ở /commands thì hiện chip và dòng "2 / 5" [test: apps/admin-web/src/components/shared/list/list-filter.test.ts » list-filter]
- Kịch bản: khi bấm hàng thì mở ngăn chi tiết và Esc đóng ngăn [test: e2e/cr121-list.spec.ts]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d2) — lát: cr151b-list-paging, fix-review-r2

#### Yêu cầu: Danh sách công ty phân trang ở máy chủ (nguồn: cr151b-list-paging)
- Kịch bản: khi xem trang 2 thì không trùng trang 1, tổng và số đếm không đổi theo trang [test: apps/admin-api/src/modules/tenants/tenants.list-app.int.test.ts » trang 2 đúng, không trùng trang 1, total không đổi theo trang, counts.all đủ]

#### Yêu cầu: Tìm thành viên theo tên có dấu gạch dưới hoặc phần trăm (nguồn: fix-review-r2)
Ô tìm thành viên trong Cơ cấu khớp đúng ký tự `_` và `%` người dùng gõ, không coi là ký tự đại diện.
- Kịch bản: khi tìm "a_b" thì chỉ thấy tên có đúng "a_b", không thấy "axb" [test: apps/admin-api/src/modules/org/org.service.int.test.ts » fix-review-r2 · tìm tên có `_` và `%` khớp ĐÚNG ký tự đó (không là ký tự đại diện)]
