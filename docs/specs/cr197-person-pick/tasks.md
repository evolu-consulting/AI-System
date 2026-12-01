---
id: cr197-person-pick
lát: cr197-person-pick
cr: CR-197
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Mục 6 + R1 của `docs/specs/CR-197/plan.md`: ô chọn người chung đổi sang component trình bày mới `PersonSelect` ở web-kit; `PersonPick` giữ props công khai, chỉ lo tìm ở máy chủ, tải dần, thẻ người theo lô.

## Làm
- [x] `packages/web-kit/src/ui/kit/person-select.tsx` (+ `person-select-logic.ts`): nút combobox cùng dáng ô chọn (viền `input`, mũi tên chuẩn), dòng không viền, ô tìm có biểu tượng một viền, ảnh + tên + chức danh, ✓ người đang chọn, dòng «bỏ chọn» riêng (icon X, chữ nghiêng), trạng thái tải / trống / lỗi + Thử lại, «Xem thêm» bằng bàn phím (Tab), ↑ ↓ Home End Enter, Esc, dòng sáng cuộn vào vùng nhìn thấy.
- [x] `apps/workspace-web/src/shared/ui/PersonPick.tsx`: dùng `PersonSelect`; nhận thêm `aria-describedby`/`aria-invalid` từ `Field`; `id` nằm trên nút mở (`st-manager` focus được).
- [x] i18n `contracts.paging.retry` (vi, en).
- [x] e2e: sửa vai trò button → combobox/option ở `_cr196-kit.ts`, `offboard.spec.ts` (dòng 35 `toHaveCount(0)` đã đổi đúng vai trò), `cr127/j03-uy-quyen.spec.ts`, `cr181/delegation-sign.spec.ts`; thêm `e2e/cr196/person-pick.spec.ts`.

## Không làm / Chạm
Không đổi `PersonSearchSelect`, 5 màn dùng `PersonPick`, API, migration. Chạm thêm ngoài danh sách plan: `e2e/cr181/delegation-sign.spec.ts` (dòng 33 bấm `button` theo tên người ⇒ `option`).

## Test tối thiểu
- unit `packages/web-kit/src/ui/kit/person-select-logic.test.ts` (phím, dòng sáng, trạng thái)
- render tĩnh `apps/workspace-web/src/shared/ui/PersonSelect.render.test.tsx` (react-dom chỉ có ở workspace-web)
- e2e `e2e/cr196/person-pick.spec.ts` (viết, KHÔNG chạy trên máy này)

## Quyết định trong lúc làm
- **L11 kết luận (điều phối, 2026-12-01, evotest `99d9ac826`, 88/88): không phải lỗi app.** `Input.synthesizeScrollGesture` không cuộn được cả trang thường (0 px); chuỗi `touchStart/Move/End` cuộn trang 116 px, thân hộp 119 px, danh sách 115 px; thân hộp và trang nền đứng yên. Không sửa code. Các ghi chú L11 cũ (chưa kết luận, điểm nghi ở react-remove-scroll) không còn hiệu lực. Chưa kiểm trên điện thoại thật.
- Ô tìm giữ `type="search"` (role searchbox) để các e2e cũ dùng `getByRole("searchbox")` vẫn đúng; nút mở mới là combobox, danh sách là listbox.
- Dòng sáng suy ra từ dữ liệu (`resolveActive`), chỉ lưu dòng người dùng đã tới; bỏ effect «đặt dòng đầu lúc mở»; mở/đóng/đổi chữ tìm ⇒ xoá dòng đã tới; Enter không chọn gì vẫn `preventDefault`; Enter bị chặn khi chữ gõ chưa áp dụng (chống chọn nhầm người của kết quả cũ).
- Danh sách tải khi mở (`enabled: open`), trễ gõ 250 ms giữ nguyên; đóng danh sách thì xoá chữ tìm.
- Trong Dialog: `onWheel`/`onTouchMove` của vùng cuộn chặn nổi lên để khoá cuộn của Dialog không nuốt cuộn chuột/cảm ứng (chưa thử bằng trình duyệt thật).
- Render test đặt ở workspace-web vì `react-dom` không là phụ thuộc của web-kit (không thêm thư viện).

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d9)

### ADDED web/o-chon-nguoi.md
#### Yêu cầu: Ô chọn người chung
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

#### Yêu cầu: Ô chọn người không tự đổi người (sửa sau soát)
Enter chỉ chọn dòng người dùng đã tới hoặc dòng suy ra từ dữ liệu; không có dòng sáng thì Enter không làm gì (và không gửi form bao ngoài).
- Kịch bản: khi danh sách không có người nào thì không có dòng sáng và Enter không bỏ chọn [test: packages/web-kit/src/ui/kit/person-select-logic.test.ts » lỗi 1: danh sách không có người nào thì không có dòng sáng, dù còn dòng «bỏ chọn»]
- Kịch bản: khi người dùng chủ động tới «bỏ chọn» thì Enter mới bỏ chọn [test: packages/web-kit/src/ui/kit/person-select-logic.test.ts » lỗi 1: người dùng chủ động tới «bỏ chọn» thì sáng nó và Enter bỏ chọn]
- Kịch bản: khi chưa chọn dòng nào thì ↑/↓ tính đúng vị trí, kể cả một dòng [test: packages/web-kit/src/ui/kit/person-select-logic.test.ts » lỗi 1: ↑/↓ từ «chưa có dòng sáng» tính đúng vị trí, kể cả khi chỉ có một dòng]
- Kịch bản: khi mở ô, chưa di chuyển, ô tìm trống thì dòng sáng là người đang chọn dù dữ liệu về sau (lúc đầu danh sách rỗng hoặc chỉ có «bỏ chọn») [test: packages/web-kit/src/ui/kit/person-select-logic.test.ts » lỗi 2: chưa di chuyển, ô tìm trống: sáng người đang chọn, kể cả khi dữ liệu về sau]
- Kịch bản: khi người đang chọn không nằm trong trang đã tải thì chưa có dòng sáng và Enter không làm gì [test: packages/web-kit/src/ui/kit/person-select-logic.test.ts » lỗi 2: người đang chọn không nằm trong trang đã tải, ô tìm trống: chưa có dòng sáng, Enter không làm gì]
- Kịch bản: khi tìm chuỗi không có ai rồi Enter thì người cũ vẫn được giữ [test: e2e/cr196/person-pick.spec.ts » tìm chuỗi không có ai rồi Enter: không bỏ chọn, người cũ vẫn còn sau khi đóng]

## Việc còn lại
- Chưa chạy e2e (máy thiếu RAM): `person-pick.spec.ts` và các e2e đã đổi vai trò cần điều phối chạy cuối đợt. Cuộn chuột/cảm ứng trong Dialog chưa kiểm bằng trình duyệt thật.
- L11 (vuốt cảm ứng không cuộn danh sách ở 390px): ca e2e `person-pick.spec.ts` » «390px cảm ứng: vuốt trong danh sách người cuộn danh sách, thân hộp và trang nền đứng yên» đã viết, CHƯA tái hiện được vì đối chứng chưa chạy được (3 lượt evotest: đối chứng lỗi do khối thêm bị flex co về 0; đã sửa ở commit cuối, chưa chạy lại). Chưa sửa code.
