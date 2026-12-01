# Sổ Hợp Tác · Soát UI CR-193 (thu hồi lời mời, khung chữ ký, sơ đồ tổ chức điện thoại)

Cập nhật: 2026-12-01 · Nguồn: cr193-sht-uat (đợt gop-2026-12-01-d7).

#### Yêu cầu: Thu hồi lời mời hỏi lại (nguồn: cr193-sht-uat)
- Kịch bản: khi bấm «Thu hồi» ở lời mời đã gửi thì hiện hộp xác nhận, «Giữ lời mời» không thu hồi [test: e2e/contracts-web/cr193-uat-partners.cw.ts » Thu hồi lời mời hỏi lại, Giữ lời mời thì không gọi API]

#### Yêu cầu: Khung chữ ký nền trắng (nguồn: cr193-sht-uat)
- Kịch bản: khi ở chế độ Tối thì khung hiển thị chữ ký vẫn nền trắng [test: thủ công — lớp CSS bg-white, ảnh lưu không đổi]

#### Yêu cầu: Sơ đồ tổ chức đọc được trên điện thoại (nguồn: cr193-sht-uat)
- Kịch bản: khi màn hình hẹp thì zoom tối thiểu 0.85 và bắt đầu ở nút gốc [test: packages/flow-canvas/src/org-chart/org-graph.test.ts » điện thoại: zoom tối thiểu đủ đọc, bắt đầu ở nút gốc]
