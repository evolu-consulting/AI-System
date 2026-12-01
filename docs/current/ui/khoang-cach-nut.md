# UI · Khoảng cách giữa các nút cùng hàng (CR-163)

Cập nhật: 2026-12-01 · Nguồn: cr163-button-gap (đợt gop-2026-12-01-d3).

#### Yêu cầu: Nút cùng hàng có khoảng cách (nguồn: cr163-button-gap)
- Kịch bản: khi hai nút nằm liền nhau trong một hàng flex không có gap thì kiểm check:button-gap báo lỗi [test: tools/scripts/src/check-button-gap.test.ts » đỏ: hai nút trong flex không gap]
- Kịch bản: khi hàng nút có gap-2 hoặc nút xếp dọc thì kiểm không báo lỗi [test: tools/scripts/src/check-button-gap.test.ts » xanh: có gap-2]
