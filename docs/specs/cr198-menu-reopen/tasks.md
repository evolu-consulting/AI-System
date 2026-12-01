---
id: cr198-menu-reopen
lát: cr198-menu-reopen
cr: CR-198
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
CR-198 ý 3 (nợ #323): ở Tin nhắn, bấm «⋯» → chọn một mục → bấm «⋯» lại sau ~130 ms thì có lúc menu không mở (`conv-more` `data-state="closed"`; `danh-sach-trai.spec.ts:109-112` lúc đạt lúc hỏng). Lát này ĐO trước (ca e2e tất định theo độ trễ), chỉ sửa khi số đo chỉ rõ nguyên nhân.

## Làm
- [x] Ca đo `e2e/cr190/menu-bam-lai.spec.ts` (nhóm `cr127`, `testMatch` đã có `**/cr190/*.spec.ts`): chuỗi chuột thật `page.mouse`; độ trễ giữa «thả chuột chọn mục» và «bấm lại ⋯» = 0/30/60/100/150/250 ms × 6 lần; ghi sự kiện chuột (target, defaultPrevented), `body.style.pointerEvents`, `data-scroll-locked`, số `aria-hidden` ở gốc, số `[role=menu]` + `data-state`, `data-state` của `conv-more` (đổi `data-state` của nút = `onOpenChange` vì `open` do `useRowMenu` điều khiển từ ngoài). In bảng `CR198-MENU-TABLE` + một lượt hỏng/một lượt đạt.
- [x] Sửa app: `RowMenu.tsx` + `lib/row-menu.ts` (+ unit), theo nguyên nhân đã đo (xem «Số đo»).

## Không làm / Chạm
- Không đổi `RowMenu.tsx`, `ConversationRow.tsx`, `web-kit`. Không sửa `danh-sach-trai.spec.ts`. Chỉ thêm 1 file e2e.

## Test tối thiểu
- `e2e/cr190/menu-bam-lai.spec.ts` (đo; đang kỳ vọng 0 lần hỏng ở mọi độ trễ — sẽ đỏ nếu lỗi thật).

## Quyết định trong lúc làm
- Đọc mã Radix đang cài (`dismissable-layer@1.1.19`, `menu@2.1.24`, `dropdown-menu@2.1.24`) để DỰ ĐOÁN (chưa phải kết luận): trong lúc menu đang đóng dần (`open=false` nhưng nội dung còn gắn vì hoạt ảnh `animate-out`), lớp `DismissableLayer` vẫn nghe `pointerdown` ở `document` và `isPointerEventsEnabled` đã đúng lại (body hết `pointer-events:none` ngay khi `open=false`). Bấm `⋯` lúc đó: `Trigger.onPointerDown` → `onOpenToggle` (open=true, React xử lý trước) rồi `document pointerdown` của lớp cũ coi là «bấm ra ngoài» → `onDismiss` → `onOpenChange(false)` ⇒ mở rồi đóng ngay. Nếu đúng thì cũng xảy ra với `modal={false}` (lớp vẫn còn trong cửa sổ hoạt ảnh), nên `modal={false}` KHÔNG chắc sửa được; ứng viên sửa tại `packages/messages-web`: `onInteractOutside` của `DropdownMenuContent` gọi `preventDefault()` khi `event.detail.originalEvent.target` nằm trong nút `⋯`. Cần số đo xác nhận (bảng + nhật ký sự kiện: pointerdown đích `conv-more`, `prevented=true`, `data-state` open rồi closed trong vài ms).
- Lượt đo bị chặn: `run-tests.ps1 -Step e2e -Filter "e2e/cr127/playwright.cr127.config.ts"` không phải tên việc (e2e nhận tên việc); với `-Filter cr127` thì `evotest-scope.ts` (luật 5d/D4: worktree lát `evolu-wt\` không chạy rộng) từ chối «123 spec e2e > 60», exit 6, trước khi upload. Lối thoát duy nhất là `-Wave`/`EVOTEST_WAVE=1`, ghi rõ «cho điều phối» ⇒ lát không tự dùng, không tìm đường vòng.
- Không dựng ca đo bằng DOM giả ở unit (không có happy-dom/jsdom trong repo; thêm thư viện là điểm dừng cứng).

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d9)

### MODIFIED pack-contracts/tin-nhan-giao-dien.md
#### Yêu cầu: Màn «Tin nhắn» toàn màn, menu có số chưa đọc
«Tin nhắn» (sau «Yêu cầu») có số đỏ tổng chưa đọc. Danh sách là danh bạ nhóm (CR-190, xem các dòng «CR-190» bên dưới). Mỗi dòng có 3 dòng chữ (CR-179): (1) tên người/nhóm + giờ; (2) «công ty · chức vụ» (công ty chỉ cuộc `partner`, chức vụ của người kia ở 1-1; thiếu cả hai ⇒ không vẽ dòng) chữ phụ không nền; (3) xem trước tin cuối (có icon tệp nếu là tệp). Avatar luôn theo tên người/nhóm (không theo tên công ty), cuộc partner avatar vuông; chưa đọc in đậm kèm số (đến 99, «99+»). Mỗi phần tự cắt «…» có tooltip đủ chữ ([../web/chu-cat-tooltip.md](../web/chu-cat-tooltip.md)). Ô tìm lọc người/nhóm theo tên không dấu. Danh bạ theo phòng ban và «Bảng tin» không còn ở danh sách.
CR-190 (nguồn: cr190-msg-list-ui): Cột trái là danh bạ nhóm, không còn danh sách «cuộc gần đây» một kiểu và tab «Đối tác ▾». Ô tìm (người, nhóm, công ty; không dấu) · «Tất cả» / «Chưa đọc (n)». Nhóm theo thứ tự cố định: từng công ty đối tác A→Z, «Nhóm chat», «Nội bộ»; đầu nhóm có tên (cắt «…» + tooltip), tổng người, số chưa đọc. Nhóm có chưa đọc mở sẵn, còn lại thu; mở/thu nhớ trên máy (localStorage). Mỗi nhóm 15 dòng + «Xem thêm (n)». Dòng: avatar, tên, chức vụ, tin cuối hoặc «Chưa có tin nhắn» (người chưa từng nhắn, không giờ), số chưa đọc, biểu tượng ghim; sắp ghim → tin mới nhất → chưa nhắn A→Z. «⋯» trên dòng (máy tính khi rê chuột; điện thoại giữ lâu): Ghim/Bỏ ghim, Đánh dấu chưa đọc/đã đọc. Bấm người chưa nhắn ⇒ mở cuộc, khung chat hiện màn chào. Tin gửi/nhận ⇒ dòng lên đầu nhóm, chỉ dòng đó chuyển động (không chuyển động khi người dùng chọn giảm chuyển động). Đổi sang «Chưa đọc» mà dữ liệu mới chưa về ⇒ giữ dữ liệu cũ, làm mờ. Cột trái tự cuộn; trang toàn màn không cuộn.
CR-190 (nguồn: fix-cr190-group-open): Nhóm chứa cuộc đang mở luôn mở. Nhóm có chưa đọc mở sẵn chỉ áp lúc tải đầu, không tự thu khi hết chưa đọc.
CR-190 (nguồn: fix-cr190-recipient): Nhóm chưa chọn mở/thu: có chưa đọc (lúc tải đầu hoặc tin tới sau đó) ⇒ mở, hết chưa đọc không tự thu.
- Kịch bản: dòng 2 là «công ty · chức vụ»; avatar theo tên người [test: packages/messages-web/src/lib/row-view.test.ts]
- Kịch bản: người được giao (không phải người tạo) thấy cuộc ở «Chưa đọc», mở thì hết [test: e2e/cr127/j18-tin-nhan.spec.ts » A nhắn B: B thấy chưa đọc, mở thì hết, A thấy «Đã xem»]
- Kịch bản: cuộc đối tác ⇒ nhãn công ty ở hàng riêng, KHÔNG có nút «Bảng tin <Công ty>» [test: e2e/cr169/tin-nhan-cong-ty.spec.ts » CR169-J1]
- Kịch bản: công ty (+ chức vụ) hiện ở dòng danh sách và đầu khung chat [test: e2e/cr169/tin-nhan-cong-ty.spec.ts » CR169-J2]
- Kịch bản: lọc đối tác + tìm theo tên không dấu [test: e2e/cr169/tin-nhan-cong-ty.spec.ts » CR169-J3] ⚠ Đã đổi tiếp (cr190-msg-list-ui): không còn tab «Đối tác»; e2e còn dùng `tab-partner` cần viết lại theo nhóm đối tác
- Kịch bản: khi sắp xếp dòng thì ghim, tin mới nhất, chưa nhắn theo tên [test: packages/messages-web/src/lib/directory.test.ts » ghim → tin mới nhất → chưa từng nhắn theo tên A→Z, ghim vẫn theo tin mới nhất]
- Kịch bản: khi người khác gửi tin thì dòng lên đầu nhóm và chỉ nhóm đó đổi [test: packages/messages-web/src/lib/directory.test.ts » người khác gửi: lên đầu, chưa đọc +1, xem trước mới, tổng nhóm +1]
- Kịch bản: khi ghim hoặc bỏ ghim thì dòng lên đầu nhóm hoặc về chỗ theo tin [test: packages/messages-web/src/lib/directory.test.ts » ghim ⇒ lên đầu nhóm, bỏ ghim ⇒ về chỗ theo tin]
- Kịch bản: khi đánh dấu chưa đọc cuộc đã đọc thì hiện 1 và nhóm cộng 1 [test: packages/messages-web/src/lib/directory.test.ts » đánh dấu chưa đọc cuộc đã đọc ⇒ hiện 1 và nhóm +1 (max(thật, cờ))]
- Kịch bản: khi bấm «Xem thêm (n)» thì n là số còn lại và trang kế nối vào đúng nhóm [test: packages/messages-web/src/lib/directory.test.ts » nối trang kế vào cuối nhóm, bỏ dòng trùng, đổi con trỏ, nhóm khác giữ nguyên]
- Kịch bản: khi đổi tab mà dữ liệu mới chưa về thì giữ dữ liệu cũ [test: packages/messages-web/src/lib/directory.test.ts » chưa có danh bạ: chờ hoặc lỗi, có danh bạ cũ ⇒ vẫn hiện (làm mờ), lỗi chỉ khi tab Chưa đọc lỗi]
- Kịch bản: khi chưa chọn mở/thu thì nhóm có chưa đọc mở sẵn, còn lại thu [test: packages/messages-web/src/lib/collapse.test.ts » chưa chọn: mặc định đầu có chưa đọc ⇒ mở, không ⇒ thu]
- Kịch bản: khi người dùng mở/thu thì nhớ trên máy, không nhớ được cũng không lỗi [test: packages/messages-web/src/lib/collapse.test.ts » ghi rồi đọc lại, setOpen không sửa bản cũ]
- Kịch bản: khi bộ nhớ trình duyệt bị chặn thì không ném lỗi [test: packages/messages-web/src/lib/collapse.test.ts » không truy cập được (chế độ riêng tư) ⇒ không ném lỗi]
- Kịch bản: khi người chưa từng nhắn thì dòng không giờ, không chưa đọc, không «⋯» [test: packages/messages-web/src/lib/rows.test.ts » người chưa từng nhắn: không giờ, không chưa đọc, không «⋯»]
- Kịch bản: khi đã nhắn thì dòng có giờ, ghim, chưa đọc «99+» [test: packages/messages-web/src/lib/rows.test.ts » đã nhắn: giờ, ghim, chưa đọc kẹp «99+», công ty chỉ hiện khi được yêu cầu]
- Kịch bản: khi người được giao (không phải người tạo) nhận tin thì dòng người gửi đứng đầu nhóm «Nội bộ» có số chưa đọc, «⋯» đánh dấu và ghim [test: e2e/cr190/danh-sach-trai.spec.ts » tin tới ⇒ dòng của người gửi lên đầu nhóm, «Chưa đọc» có số, «⋯» đánh dấu đã đọc/chưa đọc và Ghim]
- Kịch bản: khi tải lại trang thì nhóm mở/thu giữ nguyên, tìm lọc đúng, người chưa nhắn bấm là mở cuộc có màn chào [test: e2e/cr190/danh-sach-trai.spec.ts » nhóm mở/thu nhớ sau khi tải lại, tìm lọc đúng, người chưa nhắn bấm là mở cuộc có màn chào]
- Kịch bản: khi người được giao nhận tin thì thấy chưa đọc ở nhóm, mở thì hết, nhóm «Nội bộ» cuối [test: e2e/cr127/j18-tin-nhan.spec.ts » A nhắn B: B thấy chưa đọc, mở thì hết, A thấy «Đã xem»]
- Kịch bản: khi nhân viên mở trang thì «Nội bộ» là nhóm cuối, không còn tab «Đối tác» [test: e2e/cr127/j20-tin-nhan-danh-ba.spec.ts » Danh sách một kiểu]
- Kịch bản: khi cuộc đang mở thì nhóm chứa nó luôn mở [test: packages/messages-web/src/lib/collapse.test.ts » nhóm chứa cuộc đang mở luôn mở, kể cả đã thu hay hết chưa đọc]
- Kịch bản: khi hết chưa đọc thì nhóm không tự thu [test: packages/messages-web/src/lib/collapse.test.ts » mặc định chỉ mở thêm, không tự thu: hết chưa đọc vẫn mở, nhóm thu có chưa đọc mới thì mở]
- Kịch bản: khi nhóm đang thu nhận tin mới thì mở ra, hết chưa đọc không tự thu [test: packages/messages-web/src/lib/collapse.test.ts » mặc định chỉ mở thêm, không tự thu: hết chưa đọc vẫn mở, nhóm thu có chưa đọc mới thì mở]
- Kịch bản: khi bấm lại «⋯» của chính dòng đó ngay sau khi chọn một mục, lúc menu cũ còn đang đóng dần, thì menu mở và ở lại mở [test: e2e/cr190/menu-bam-lai.spec.ts » «⋯» bấm lại sau khi chọn một mục: menu luôn mở, ở mọi độ trễ]
- Kịch bản: khi bấm «⋯» của dòng khác lúc menu dòng này đang đóng dần thì chỉ menu dòng kia mở, không có hai menu cùng mở [test: e2e/cr190/menu-bam-lai.spec.ts » «⋯» của dòng A rồi dòng B lúc menu A đang đóng: menu B mở, A đóng, không có hai menu]
- Kịch bản: khi menu đang mở ổn định thì bấm lại «⋯» đóng menu, bấm ra ngoài đóng mà không đổi cuộc đang mở, Esc đóng và trả focus về «⋯», mũi tên + Enter chọn được mục [test: e2e/cr190/menu-bam-lai.spec.ts » «⋯» hành vi giữ nguyên: bấm lại khi đang mở thì đóng, bấm ngoài đóng, Esc trả focus, mũi tên + Enter chọn mục]
- Kịch bản: khi pointerdown bắt đầu trong chính nút «⋯» của dòng (nút hoặc con của nút) thì không coi là bấm ra ngoài, còn «⋯» dòng khác hoặc không có đích thì có [test: packages/messages-web/src/lib/row-menu.test.ts » target là chính nút ⋯ ⇒ trong]

## Số đo
Ca đo `e2e/cr190/menu-bam-lai.spec.ts` (bấm lại «⋯» bằng chuột thật; «độ trễ» = thời gian test CHỜ sau khi thả chuột chọn mục, thời gian thật dài hơn). Lượt đo của điều phối trên `e2225b5ca`, log `.data/evotest/20261201-145820-17300-e2e/e2e/e2e/cr127/out.log`.

| Độ trễ (ms) | 0 | 30 | 60 | 100 | 150 | 250 | Tổng |
|---|---|---|---|---|---|---|---|
| Hỏng / 6 trước sửa | 6 | 6 | 5 | 3 | 4 | 2 | 26/36 |
| Hỏng / 6 sau sửa | 0 | 0 | 0 | 0 | 0 | 0 | 0/36 |
| Bấm lúc menu cũ còn gắn / 6 (sau sửa) | 6 | 6 | 6 | 4 | 3 | 2 | 27/36 |

Nguyên nhân (nhật ký lượt hỏng): menu cũ còn mount vì hoạt ảnh đóng; `pointerdown` trên `conv-more` bật `open` (199 ms) rồi menu đóng ở 208 ms, trước `pointerup`. Listener «bấm ra ngoài» của lớp cũ coi `conv-more` là bên ngoài và gọi `onDismiss` (`@radix-ui/react-dismissable-layer/dist/index.mjs:54-58`; trigger bật/tắt ở `@radix-ui/react-dropdown-menu/dist/index.mjs:77-80`). Lượt đạt: menu đã unmount (679 ms) trước khi bấm lại (695 ms). `modal={false}` không gỡ listener này nên không dùng.

Sửa: `RowMenu.tsx` — `onPointerDownOutside` của `DropdownMenuContent` gọi `preventDefault()` khi đích pointerdown nằm trong chính nút «⋯» của dòng (`isInsideTrigger`, `lib/row-menu.ts`). Không đụng `web-kit`, hoạt ảnh, `modal`, `useRowMenu`.

CR-197: cơ chế nằm ở Radix + hoạt ảnh `animate-out` của kit; `RowMenu` không đổi trong CR-197. Chưa đo tần suất trước/sau CR-197 ⇒ «làm dễ gặp hơn hay không»: chưa xác định.

Rủi ro ngoài lát: 36 file dùng `DropdownMenuContent` (web-kit) có thể gặp cùng lỗi; chưa đo, không sửa trong lát này.

## Việc còn lại
- Đã đo sau sửa (điều phối, `ef0d31584`, log `20261201-152519-2524-e2e`): 0/36 hỏng, 27 lần bấm lúc menu cũ còn gắn; ca hai dòng xanh; cả nhóm 62 đạt, 1 đỏ. Ca đỏ («hành vi giữ nguyên») là lỗi test: tính toạ độ ⋯ khi danh sách tìm chưa đổi sang danh sách đầy đủ nên bấm vào tiêu đề «Nội bộ» (xem khung hình trong trace). Đã sửa cách chờ.
- Bốn lượt sau sửa (code app không đổi): `ef0d31584`, `0ed7aadbb`, `198a3148e`, `d1f0be799` ⇒ 0/144 hỏng, 108 lần bấm lúc menu cũ còn gắn (27 + 29 + 27 + 25). Lượt cuối `d1f0be799` (log `20261201-162216-24812-e2e`): cả nhóm cr127 63/63. Ba lượt trước đỏ ở ca «hành vi giữ nguyên» vì lỗi test: toạ độ lấy sớm, chờ hoạt ảnh cả trang, chữ tin trùng giữa các ca.
- Hoạt ảnh lặp ngoài menu (`CR198-MENU-ANIM`): `attach-frame-spin` ở `post-image`, tức vòng tải ảnh của `FramedImage` (`packages/web-kit/src/ui/attach-frame.tsx`, CR-179, ảnh `loading="lazy"`). Khả năng cao là ảnh ngoài vùng nhìn chưa tải; chưa xác nhận. Không thuộc lát này.
- Ca B của ca ba (dòng thứ hai) tự ghi chú «chưa kiểm» và thoát nếu không tìm được người thứ hai khớp «e2e» ngoài giám đốc/nhân viên; unit chỉ phủ hàm thuần.
- Chưa kiểm: giữ lâu trên màn cảm ứng (code `useRowMenu` không đổi; chỉ chạy các ca sẵn có).
