# Admin · Thẻ phòng bấm được (CR-189)

Cập nhật: 2026-12-01 · Nguồn: fix-cr189-orgchart-click (đợt gop-2026-12-01-d6).

#### Yêu cầu: Phần tử trong thẻ phòng nhận chuột (nguồn: fix-cr189-orgchart-click)
Nút tên, hàng avatar, «+», «⋯» trong thẻ phòng bấm được ở cả chế độ xem và sửa; kéo nền và phóng to vẫn hoạt động; thẻ không bị chọn/kéo.
- Kịch bản: khi bấm trong thẻ thì thẻ nhận chuột và không chọn/kéo/nối thẻ [test: packages/flow-canvas/src/org-chart/org-flow-props.test.ts » thẻ nhận chuột (có onNodeClick) nhưng không chọn/kéo/nối thẻ]
- Kịch bản: khi kéo nền hoặc phóng to thì vẫn hoạt động [test: packages/flow-canvas/src/org-chart/org-flow-props.test.ts » vẫn kéo nền và phóng to bằng lăn chuột/chụm]

#### Yêu cầu: Nhãn sơ đồ sửa không lộ ký tự nội suy (nguồn: fix-cr189-orgchart-click)
- Kịch bản: khi hiển thị nhãn tiếng Việt thì không còn {{name}} nguyên văn [test: apps/admin-web/src/features/org/lib/org-i18n.test.ts » vi: không có nội suy hai ngoặc {{x}}]
- Kịch bản: khi hiển thị nhãn tiếng Anh thì không còn {{name}} nguyên văn [test: apps/admin-web/src/features/org/lib/org-i18n.test.ts » en: không có nội suy hai ngoặc {{x}}]
