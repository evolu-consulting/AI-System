# Web · Ô chọn người chung (CR-197)

Cập nhật: 2026-12-01 · Nguồn: cr197-person-pick (đợt gop-2026-12-01-d9).

#### Yêu cầu: Ô chọn người chung (nguồn: cr197-person-pick)
Ô chọn người ở 5 màn (thêm nhân viên, chuyển phòng, cho nghỉ, uỷ quyền, gán người trong quy trình) có một dáng: nút combobox có mũi tên chuẩn, danh sách không viền từng dòng, ô tìm có biểu tượng, mỗi dòng ảnh + tên + chức danh, ✓ ở người đang chọn, dòng «bỏ chọn» khác người, có trạng thái đang tải / không có kết quả / lỗi + Thử lại.
- Kịch bản: khi bấm một người trong danh sách thì tên hiện trên ô, danh sách đóng và focus về ô [test: e2e/cr196/person-pick.spec.ts » chuột: mở danh sách, bấm một người ⇒ tên hiện trên ô, danh sách đóng, focus về ô]
- Kịch bản: khi gõ tên rồi bấm Enter sau khi kết quả về thì chọn đúng người đầu, mở lại thì người đó có dấu chọn và «Chưa có» bỏ chọn [test: e2e/cr196/person-pick.spec.ts » bàn phím: ↓ mở, gõ tên, chờ kết quả, Enter chọn, mở lại thì ✓ ở người đã chọn, «Chưa có» bỏ chọn]
- Kịch bản: khi bấm Esc trong hộp thì chỉ danh sách đóng, hộp vẫn mở và focus về ô [test: e2e/cr196/person-pick.spec.ts » Esc trong hộp: chỉ đóng danh sách, hộp vẫn mở, focus về ô]
- Kịch bản: khi màn hình 390px thì danh sách nằm trong màn hình, dòng cao từ 44px, trang không tràn ngang [test: e2e/cr196/person-pick.spec.ts » 390px: danh sách nằm trong màn hình, dòng cao ≥ 44px, trang không tràn ngang]
- Kịch bản: khi bấm mũi tên xuống, Home, End hoặc Enter thì dòng sáng đi vòng tròn và Enter chọn dòng đang sáng [test: packages/web-kit/src/ui/kit/person-select-logic.test.ts » ↓ ↑ đi vòng tròn]
- Kịch bản: khi chữ gõ chưa áp dụng cho danh sách thì Enter không chọn ai [test: packages/web-kit/src/ui/kit/person-select-logic.test.ts » Enter khi chữ gõ chưa áp dụng (stale) thì không chọn]
- Kịch bản: khi danh sách tải, lỗi, trống hoặc có dòng thì hiện đúng trạng thái [test: packages/web-kit/src/ui/kit/person-select-logic.test.ts » tải, lỗi, trống, có dòng]
- Kịch bản: khi ô nằm trong Field thì id, mô tả lỗi nằm trên đúng nút mở [test: apps/workspace-web/src/shared/ui/PersonSelect.render.test.tsx » là combobox, id và mô tả lỗi nằm trên đúng nút (Field gắn nhãn/lỗi vào đây)]
- Kịch bản: khi chưa chọn ai thì chữ gợi ý màu nhạt, không ảnh [test: apps/workspace-web/src/shared/ui/PersonSelect.render.test.tsx » chưa chọn: chữ gợi ý màu nhạt, không có avatar]

#### Yêu cầu: Ô chọn người không tự đổi người (sửa sau soát) (nguồn: cr197-person-pick)
Enter chỉ chọn dòng người dùng đã tới hoặc dòng suy ra từ dữ liệu; không có dòng sáng thì Enter không làm gì (và không gửi form bao ngoài).
- Kịch bản: khi danh sách không có người nào thì không có dòng sáng và Enter không bỏ chọn [test: packages/web-kit/src/ui/kit/person-select-logic.test.ts » lỗi 1: danh sách không có người nào thì không có dòng sáng, dù còn dòng «bỏ chọn»]
- Kịch bản: khi người dùng chủ động tới «bỏ chọn» thì Enter mới bỏ chọn [test: packages/web-kit/src/ui/kit/person-select-logic.test.ts » lỗi 1: người dùng chủ động tới «bỏ chọn» thì sáng nó và Enter bỏ chọn]
- Kịch bản: khi chưa chọn dòng nào thì ↑/↓ tính đúng vị trí, kể cả một dòng [test: packages/web-kit/src/ui/kit/person-select-logic.test.ts » lỗi 1: ↑/↓ từ «chưa có dòng sáng» tính đúng vị trí, kể cả khi chỉ có một dòng]
- Kịch bản: khi mở ô, chưa di chuyển, ô tìm trống thì dòng sáng là người đang chọn dù dữ liệu về sau (lúc đầu danh sách rỗng hoặc chỉ có «bỏ chọn») [test: packages/web-kit/src/ui/kit/person-select-logic.test.ts » lỗi 2: chưa di chuyển, ô tìm trống: sáng người đang chọn, kể cả khi dữ liệu về sau]
- Kịch bản: khi người đang chọn không nằm trong trang đã tải thì chưa có dòng sáng và Enter không làm gì [test: packages/web-kit/src/ui/kit/person-select-logic.test.ts » lỗi 2: người đang chọn không nằm trong trang đã tải, ô tìm trống: chưa có dòng sáng, Enter không làm gì]
- Kịch bản: khi tìm chuỗi không có ai rồi Enter thì người cũ vẫn được giữ [test: e2e/cr196/person-pick.spec.ts » tìm chuỗi không có ai rồi Enter: không bỏ chọn, người cũ vẫn còn sau khi đóng]
