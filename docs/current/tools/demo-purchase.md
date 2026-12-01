# Công ty mẫu demo: quy trình mua hàng (CR-140)

Cập nhật: 2026-12-01 · Nguồn: cr140-purchase, cr140-payment-ledger (đợt gop-2026-12-01-d1).

#### Yêu cầu: Quy trình mua hàng mẫu cho công ty demo (nguồn: cr140-purchase)
`bun run demo:purchase` dựng cho công ty `demo` quy trình «Mua hàng» (1 cha + 3 con) bằng đường API admin nền tảng: Phiếu yêu cầu → A (trưởng phòng đề xuất, báo giá, so sánh, ngân sách, PO) → nếu dự toán từ 20 triệu thì B (hợp đồng) → C (nhận hàng, hoá đơn, thanh toán); trên 500 triệu thì Giám đốc duyệt ngân sách, còn lại trưởng phòng Mua hàng; người duyệt/làm theo phòng ban của công ty mẫu; chạy lại không đổi gì; từ chối production.
- Kịch bản: số bước, mã nhóm hợp lệ, ngưỡng 500 triệu / 20 triệu, duyệt song song, nối bước [test: tools/scripts/src/seed-purchase-flow.data.test.ts » mỗi con có đủ bước theo bảng 11 dòng (A 1–5, B 6–7, C 8–11)]
- Kịch bản: nhóm chỉ lấy từ phòng ban demo và nhóm vai, không nhóm trùng [test: tools/scripts/src/seed-purchase-flow.data.test.ts » mã nhóm chỉ lấy từ phòng ban của demo.yaml + nhóm vai (không nhóm trùng phòng ban)]
- Kịch bản: cha rẽ nhánh theo dự toán, tệp HĐ lấy từ bước soạn của chính lượt B [test: tools/scripts/src/seed-purchase-flow.data.test.ts » cha: phiếu → A → Nếu ≥ 20 triệu (B, không thì bỏ) → C → Đã xong / Không mua]

#### Yêu cầu: Khoản đã chi ở bước 11 vào sổ thanh toán của HĐ (nguồn: cr140-payment-ledger)
Khi thủ quỹ xác nhận «Đã chi» ở bước 11 của quy trình mua hàng mẫu và hợp đồng không có đợt thanh toán đang mở, hệ thống ghi một dòng «đã trả» vào sổ thanh toán của hợp đồng (số tiền ở bước đề nghị thanh toán, ngày chi, người xác nhận chi); chạy lại không ghi trùng; đơn không có hợp đồng thì bỏ qua; hợp đồng có đợt thanh toán đang mở thì để bước «Xác nhận mốc» lo.
- Kịch bản: luật số tiền / ngày / chọn hợp đồng [test: packages/contracts/src/modules/contracts/record-payment/config.test.ts » planRecordPayment]
- Kịch bản: bước 11 có stage ghi sổ [test: tools/scripts/src/seed-purchase-flow.data.test.ts » CR-140 · bước 11: sau «Đã chi» ghi khoản đã chi vào sổ thanh toán của HĐ (số tiền bước 10, ngày chi bước 11)]
- Kịch bản: ghi một dòng, người ghi là thủ quỹ khác người tạo HĐ, chạy lại / song song không trùng [test: apps/hub-api/src/modules/packs/record-payment.int.test.ts » HĐ không có đợt]
- Kịch bản: HĐ khác trong cùng công ty, công ty khác, gọi ngoài node đều bị từ chối [test: apps/hub-api/src/modules/packs/record-payment.int.test.ts » chặn]
