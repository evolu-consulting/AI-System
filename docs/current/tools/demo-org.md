# Công ty mẫu demo: cơ cấu doanh nghiệp (CR-139)

Cập nhật: 2026-12-01 · Nguồn: cr139c-demo-org (đợt gop-2026-12-01-d1).

#### Yêu cầu: Công ty mẫu demo có cấu trúc doanh nghiệp thật (nguồn: cr139c-demo-org)
`bun run demo:org` dựng lại công ty `demo`: phòng ban + trưởng phòng theo `deploy/tenants/demo.yaml` (nguồn duy nhất), mỗi người thuộc đúng một phòng, nhóm gói và nhóm vai suy từ sơ đồ; công ty demo không có nhóm trùng phòng ban; quy trình «Duyệt hợp đồng»/«Đề nghị mua hàng» giao «Trưởng phòng duyệt» theo trưởng phòng của người gửi; chạy lại không đổi gì; từ chối production.
- Kịch bản: nhóm mong muốn suy từ phòng ban, mỗi người đúng một phòng, Thủ quỹ chỉ xem [test: tools/scripts/src/seed-demo-org.data.test.ts » mọi người đúng một phòng ban, Thủ quỹ chỉ xem, Giám đốc toàn quyền]
- Kịch bản: chênh lệch thành viên chỉ đụng người trong danh sách quản lý [test: tools/scripts/src/seed-demo-org.data.test.ts » diff: thêm người thiếu, bớt người quản lý đứng sai chỗ, không đụng người ngoài danh sách]
- Kịch bản: seed hub không tạo nhóm trùng phòng ban cho demo, evolu giữ nguyên [test: apps/hub-api/src/modules/seed/seed.tenant-fixtures.int.test.ts » development + fixtures (chạy 2 lần)]
