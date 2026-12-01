---
id: cr197-messages
lát: cr197-messages
cr: CR-197
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Mục 12 («Ảnh & tệp»), 13 (thẻ người sau 600 ms), 14 (vòng tải khi mở cuộc) của `docs/specs/CR-197/plan.md`. Chỉ `packages/messages-web`, chữ Tin nhắn, e2e.
Phần thời gian và vị trí là hàm thuần ở `lib/timing.ts` (đồng hồ truyền vào, test không ngủ thật).

## Làm
- [x] Mục 12: `AttachSheet.tsx` — hai tab rộng bằng nhau có icon, tab chọn đậm + gạch chân `act`; tệp: icon loại, tên cắt giữa, ba nút icon có tooltip + aria-label kèm tên, ≥ 44px ở điện thoại.
- [x] Mục 13: `PersonTip.tsx` + `ConversationRow.tsx` — 600 ms, ẩn ngay khi rời/cuộn/bấm/Esc, chỉ focus-visible, bỏ khi chạm, portal `fixed` tự lật, `aria-describedby` chỉ khi hiện, scroll chỉ nghe khi đang chờ/hiện.
- [x] Mục 14: `use-open-gate.ts` + `ChatLoading.tsx` + `ChatView.tsx` — vòng tải giữa, ≥ 400 ms, cache ⇒ mở ngay, lỗi ⇒ bỏ qua chờ, chưa hiện tin thì chưa đánh dấu đã đọc.
- [x] e2e `e2e/cr179/cr197-tin-nhan.spec.ts` (1280 + 390), chưa chạy.

## Không làm / Chạm
Không máy chủ, API, contract, web-kit, company, community. Khung chờ ở danh sách và «Ảnh & tệp» giữ nguyên.

## Test tối thiểu
`bun test src/lib/timing.test.ts` (messages-web); tsc messages-web, workspace-web, chat-web; e2e viết, điều phối chạy cuối đợt.

## Quyết định trong lúc làm
- Dòng người: tên là chữ cắt thường, KHÔNG dùng `TruncText` (tooltip của nó và thẻ người không hiện cùng lúc; thẻ cho đọc đủ tên, xuống tối đa 2 dòng). Dòng nhóm giữ `TruncText`.
- Vị trí thẻ: neo là CẢ DÒNG (`closest("[data-row-key]")`), đo lại lúc hết 600 ms; phía chọn bằng hàm thuần `tipSide` (phải → trái → dưới → trên; không phía nào vừa ⇒ phía nhiều chỗ nhất). Thẻ rộng 240px, cao ước tính 96px (chưa đo được lúc chọn). Radix lo lật/dịch tiếp; Popover của kit vì `messages-web` không có `react-dom`.
- Icon tệp: `KindIcon` (web-kit dùng chung hình cho PDF/Word và Excel/CSV) kèm nhãn chữ `fileTag` (PDF, DOC, XLS, CSV, PPT, ZIP…; ưu tiên đuôi tên, rồi MIME, không biết ⇒ chỉ icon); cả khối `aria-hidden`, cao không quá hai dòng chữ. Gốc: của `@ai/web-kit/ui/attach-parts` (đã export, `aria-hidden`), hình khác nhau theo loại.
- Lỗi tải: màn đã có `ChatError` + «Thử lại» (ChatView), giữ nguyên; cổng chỉ bỏ qua thời gian chờ khi lỗi.
- Hiện nội dung: chỉ đổi độ mờ (không dịch chuyển) nên không làm sai vị trí cuộn; bỏ khi `prefers-reduced-motion`. Chỉ chạy khi trước đó có vòng tải.
- `Tooltip` lấy thẳng từ `@ai/web-kit` như `EmojiButton`; icon vẽ thêm trong `icons.tsx` của gói (không đổi web-kit).
- Chữ mới: `chatLoading`, `attachUi.viewNamed|downloadNamed|gotoNamed` trong `messages.{vi,en}.json`.
- Test e2e cũ (`j18`, `cr179/khung-tep-co-dinh`) dùng `data-testid` nên giữ nguyên; không có e2e nào dùng `person-tip` hay chữ nút cũ.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d9)

### MODIFIED pack-contracts/tin-nhan-giao-dien.md
#### Yêu cầu: Ảnh & tệp của cuộc
Hai tab «Ảnh» và «Tệp» rộng bằng nhau, có icon; tab đang chọn đậm và gạch chân màu chính. Mỗi tệp có icon theo loại kèm nhãn chữ ngắn (PDF, DOC, XLS, CSV, PPT, ZIP…; không biết loại thì chỉ icon), tên, dung lượng · người gửi · ngày; Xem, Tải về, Đến tin nhắn là nút icon có tooltip và nhãn kèm tên tệp, ≥ 44px ở điện thoại; tên dài không đẩy nút ra ngoài.
- Kịch bản: khi mở «Ảnh & tệp» và chọn tab Tệp thì hai tab rộng bằng nhau, tab chọn có `aria-selected`, ba nút nằm trong khung ở 1280 và 390 [test: e2e/cr179/cr197-tin-nhan.spec.ts » Tin nhắn CR-197: thẻ người, vòng tải và «Ảnh & tệp»]

#### Yêu cầu: Khung chat — theo ngày, gửi, thu hồi, «Đã xem», quyền theo vai
Mở cuộc chưa có đủ dữ liệu ⇒ vòng tải ở giữa (không khung xám), giữ ít nhất 400 ms rồi nội dung hiện nhẹ; đã có đủ trong cache ⇒ mở ngay; lỗi ⇒ hiện lỗi và «Thử lại» như cũ; chưa hiện tin thì chưa đánh dấu đã đọc.
- Kịch bản: khi tải tin chậm thì thấy vòng tải rồi mới thấy danh sách tin [test: e2e/cr179/cr197-tin-nhan.spec.ts » Tin nhắn CR-197: thẻ người, vòng tải và «Ảnh & tệp»]
- Kịch bản: khi có đủ cache lúc mở, lỗi một query, tải nhanh hơn hoặc lâu hơn 400 ms thì cổng hiện nội dung đúng [test: packages/messages-web/src/lib/timing.test.ts » đã có đủ cache lúc mở ⇒ hiện ngay, không vòng tải]

#### Yêu cầu: Màn «Tin nhắn» toàn màn, menu có số chưa đọc
Thẻ người (ảnh, tên, phòng ban, chức vụ) chỉ hiện sau khi rê chuột hoặc focus bàn phím đủ 600 ms; rời chuột, cuộn, bấm, Esc thì ẩn ngay; chạm trên điện thoại không hiện; thẻ đặt cạnh cả dòng (phải, trái, dưới, trên theo chỗ trống) nên không che dòng đang xem, không đổi bố cục, nằm trong màn hình.
- Kịch bản: khi rê vào ảnh người thì chưa có thẻ ở 200 ms, sau đó có thẻ, rời chuột thì ẩn [test: e2e/cr179/cr197-tin-nhan.spec.ts » Tin nhắn CR-197: thẻ người, vòng tải và «Ảnh & tệp»]
- Kịch bản: khi chọn phía đặt thẻ thì phải, trái, dưới, trên theo chỗ trống, không vừa thì chọn phía nhiều chỗ nhất [test: packages/messages-web/src/lib/timing.test.ts » không phía nào vừa ⇒ chọn phía còn nhiều chỗ nhất]
- Kịch bản: khi focus bằng Tab thì thẻ hiện, `aria-describedby` trỏ thẻ, Esc ẩn, focus giữ nguyên [test: e2e/cr179/cr197-tin-nhan.spec.ts » Tin nhắn CR-197: bàn phím hiện thẻ người, Esc ẩn, focus ở nguyên dòng]
- Kịch bản: khi rê chuột lúc đang gõ thì focus và nội dung giữ nguyên [test: e2e/cr179/cr197-tin-nhan.spec.ts » Tin nhắn CR-197: rê chuột lên danh sách khi đang gõ không đổi focus và nội dung đang gõ]
- Kịch bản: khi đổi nhanh A rồi B rồi A thì không lúc nào hiện tin của cuộc này dưới tiêu đề cuộc kia, kết thúc ở A, không vòng tải, response muộn của B không đổi nội dung [test: e2e/cr179/cr197-tin-nhan.spec.ts » Tin nhắn CR-197: đổi nhanh A rồi B rồi A không lẫn nội dung và không rò response muộn]
- Kịch bản: khi tệp có đuôi hoặc MIME thì nhãn chữ là PDF, DOC, XLS…, không biết thì rỗng [test: packages/messages-web/src/lib/files.test.ts » ưu tiên đuôi tên, không phân biệt hoa thường]
- Kịch bản: khi hẹn 600 ms thì chưa tới chưa hiện, tới thì hiện [test: packages/messages-web/src/lib/timing.test.ts » chưa tới 600 ms chưa hiện, tới 600 ms hiện]
- Kịch bản: khi rời chuột, cuộn hoặc bấm thì ẩn ngay và huỷ hẹn giờ [test: packages/messages-web/src/lib/timing.test.ts » ẩn ngay huỷ hẹn giờ, không còn timer chờ]

- Ca A→B→A (sửa test): mở nhóm «Nội bộ» bằng `peerRow` trước khi gắn observer; `lateB` tạo ngay trước khi bấm, hai promise có `.catch`; đo thời gian ba lần bấm (< 400 ms, báo rõ nếu chậm); kiểm observer ghi được khung có tiêu đề B.
- `e2e/cr190/danh-sach-trai.spec.ts:112` (đỏ cả trước CR-197, 21/11): đọc trace, KHÔNG sửa code. Bằng chứng: `.data/evotest/20261201-122641-20208-e2e` trace trang B. Menu lần 1 chọn «đã đọc» lúc 692643 (ms trace), nội dung menu đóng còn trong DOM tới ~692719; lần bấm «⋯» lần 2 lúc 692773-692790 (sau 130 ms) xảy ra khi `body[data-scroll-locked]` và `aria-hidden` của gốc vẫn còn (692772), tức lớp modal của Radix chưa gỡ xong (gỡ lúc ~692799); nút «⋯» giữ nguyên `id` (`radix-_r_u_`) trước/sau nên dòng KHÔNG bị gỡ-gắn lại; khung 692814 và 707891 không có menu. Không có `person-tip` trong DOM nào của trace; `RowMenu`/`useRowMenu` không đổi trong CR-197 ⇒ CR-197 không làm lỗi dễ hơn. Kết luận: khả năng cao là đua đóng-mở của DropdownMenu modal khi bấm lại trong ~100 ms; trace không cho biết menu "chưa từng mở" hay "mở rồi đóng ngay".

## Việc còn lại
- Ca e2e A→B→A đã viết, chưa chạy (điều phối chạy trên evotest); tên hiển thị kế toán giả định chứa «Kế toán». Chưa chạy e2e, chưa soát UI bằng mắt (sáng/tối, 390px); điều phối chạy cuối đợt.
