# Tin nhắn: giao diện hiện hành (CR-178/179)

Thắng các mục §5 của [tin-nhan.md](tin-nhan.md) khi mâu thuẫn. Nguồn: cr178-m1-ui, m2-composer, m3-find, cr179-msg-text, cr179-files, fix-e2e-msg-1116. Code: `packages/messages-web/src/` (`lib/*.ts` thuần có test, `components/`). API: [tin-nhan-tim-kiem.md](tin-nhan-tim-kiem.md). Khung chung điện thoại: [../web/mobile.md](../web/mobile.md).

## Danh sách
#### Yêu cầu: Màn «Tin nhắn» toàn màn, menu có số chưa đọc
«Tin nhắn» (sau «Yêu cầu») có số đỏ tổng chưa đọc. Danh sách là danh bạ nhóm (CR-190, xem các dòng «CR-190» bên dưới). Mỗi dòng có 3 dòng chữ (CR-179): (1) tên người/nhóm + giờ; (2) «công ty · chức vụ» (công ty chỉ cuộc `partner`, chức vụ của người kia ở 1-1; thiếu cả hai ⇒ không vẽ dòng) chữ phụ không nền; (3) xem trước tin cuối (có icon tệp nếu là tệp). Avatar luôn theo tên người/nhóm (không theo tên công ty), cuộc partner avatar vuông; chưa đọc in đậm kèm số (đến 99, «99+»). Mỗi phần tự cắt «…» có tooltip đủ chữ ([../web/chu-cat-tooltip.md](../web/chu-cat-tooltip.md)). Ô tìm lọc người/nhóm theo tên không dấu. Danh bạ theo phòng ban và «Bảng tin» không còn ở danh sách.
CR-190 (nguồn: cr190-msg-list-ui): Cột trái là danh bạ nhóm, không còn danh sách «cuộc gần đây» một kiểu và tab «Đối tác ▾». Ô tìm (người, nhóm, công ty; không dấu) · «Tất cả» / «Chưa đọc (n)». Nhóm theo thứ tự cố định: từng công ty đối tác A→Z, «Nhóm chat», «Nội bộ»; đầu nhóm có tên (cắt «…» + tooltip), tổng người, số chưa đọc. Nhóm có chưa đọc mở sẵn, còn lại thu; mở/thu nhớ trên máy (localStorage). Mỗi nhóm 15 dòng + «Xem thêm (n)». Dòng: avatar, tên, chức vụ, tin cuối hoặc «Chưa có tin nhắn» (người chưa từng nhắn, không giờ), số chưa đọc, biểu tượng ghim; sắp ghim → tin mới nhất → chưa nhắn A→Z. «⋯» trên dòng (máy tính khi rê chuột; điện thoại giữ lâu): Ghim/Bỏ ghim, Đánh dấu chưa đọc/đã đọc. Bấm người chưa nhắn ⇒ mở cuộc, khung chat hiện màn chào. Tin gửi/nhận ⇒ dòng lên đầu nhóm, chỉ dòng đó chuyển động (không chuyển động khi người dùng chọn giảm chuyển động). Đổi sang «Chưa đọc» mà dữ liệu mới chưa về ⇒ giữ dữ liệu cũ, làm mờ. Cột trái tự cuộn; trang toàn màn không cuộn.
CR-190 (nguồn: fix-cr190-group-open): Nhóm chứa cuộc đang mở luôn mở. Nhóm có chưa đọc mở sẵn chỉ áp lúc tải đầu, không tự thu khi hết chưa đọc.
CR-190 (nguồn: fix-cr190-recipient): Nhóm chưa chọn mở/thu: có chưa đọc (lúc tải đầu hoặc tin tới sau đó) ⇒ mở, hết chưa đọc không tự thu.
CR-197 (nguồn: cr197-messages): Thẻ người (ảnh, tên, phòng ban, chức vụ) chỉ hiện sau khi rê chuột hoặc focus bàn phím đủ 600 ms; rời chuột, cuộn, bấm, Esc thì ẩn ngay; chạm trên điện thoại không hiện; thẻ đặt cạnh cả dòng (phải, trái, dưới, trên theo chỗ trống) nên không che dòng đang xem, không đổi bố cục, nằm trong màn hình.
CR-198 (nguồn: cr198-menu-reopen): bấm lại «⋯» của chính dòng ngay sau khi chọn một mục, lúc menu cũ còn đóng dần, thì menu mở và ở lại mở; bấm «⋯» của dòng khác lúc đó thì chỉ menu dòng kia mở (không có hai menu); pointerdown bắt đầu trong chính nút «⋯» của dòng không tính là bấm ra ngoài. Hành vi khi menu đang mở ổn định (bấm lại đóng, bấm ngoài đóng không đổi cuộc, Esc trả focus về «⋯», mũi tên + Enter chọn mục) giữ nguyên. Mô tả danh sách ở trên giữ bản của CR-190/CR-197; mô tả cũ hơn trong Delta cr198-menu-reopen không thay nó.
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
- Kịch bản: khi chưa chọn mở/thu thì nhóm có chưa đọc mở sẵn, còn lại thu [test: packages/messages-web/src/lib/collapse.test.ts » chưa chọn: có chưa đọc ⇒ mở, không ⇒ thu] ⚠ Test: tiêu đề không còn trong file
- Kịch bản: khi người dùng mở/thu thì nhớ trên máy, không nhớ được cũng không lỗi [test: packages/messages-web/src/lib/collapse.test.ts » ghi rồi đọc lại, setOpen không sửa bản cũ]
- Kịch bản: khi bộ nhớ trình duyệt bị chặn thì không ném lỗi [test: packages/messages-web/src/lib/collapse.test.ts » không truy cập được (chế độ riêng tư) ⇒ không ném lỗi]
- Kịch bản: khi người chưa từng nhắn thì dòng không giờ, không chưa đọc, không «⋯» [test: packages/messages-web/src/lib/rows.test.ts » người chưa từng nhắn: không giờ, không chưa đọc, không «⋯»]
- Kịch bản: khi đã nhắn thì dòng có giờ, ghim, chưa đọc «99+» [test: packages/messages-web/src/lib/rows.test.ts » đã nhắn: giờ, ghim, chưa đọc kẹp «99+», công ty chỉ hiện khi được yêu cầu]
- Kịch bản: khi người được giao (không phải người tạo) nhận tin thì dòng người gửi đứng đầu nhóm «Nội bộ» có số chưa đọc, «⋯» đánh dấu và ghim [test: e2e/cr190/danh-sach-trai.spec.ts » tin tới ⇒ dòng của người gửi lên đầu nhóm, «Chưa đọc» có số, «⋯» đánh dấu đã đọc/chưa đọc và Ghim]
- Kịch bản: khi tải lại trang thì nhóm mở/thu giữ nguyên, tìm lọc đúng, người chưa nhắn bấm là mở cuộc có màn chào [test: e2e/cr190/danh-sach-trai.spec.ts » nhóm mở/thu nhớ sau khi tải lại, tìm lọc đúng, người chưa nhắn bấm là mở cuộc có màn chào]
- Kịch bản: khi người được giao nhận tin thì thấy chưa đọc ở nhóm, mở thì hết, nhóm «Nội bộ» cuối [test: e2e/cr127/j18-tin-nhan.spec.ts » A nhắn B: B thấy chưa đọc, mở thì hết, A thấy «Đã xem»]
- Kịch bản: khi nhân viên mở trang thì «Nội bộ» là nhóm cuối, không còn tab «Đối tác» [test: e2e/cr127/j20-tin-nhan-danh-ba.spec.ts » Danh sách một kiểu]
- Kịch bản: khi cuộc đang mở thì nhóm chứa nó luôn mở [test: packages/messages-web/src/lib/collapse.test.ts » nhóm chứa cuộc đang mở luôn mở, kể cả đã thu hay hết chưa đọc]
- Kịch bản: khi hết chưa đọc thì nhóm không tự thu [test: packages/messages-web/src/lib/collapse.test.ts » mặc định chỉ tính một lần: hết chưa đọc không tự thu, nhóm thu vẫn thu khi có chưa đọc mới] ⚠ Test: tiêu đề không còn trong file
- Kịch bản: khi nhóm đang thu nhận tin mới thì mở ra, hết chưa đọc không tự thu [test: packages/messages-web/src/lib/collapse.test.ts » mặc định chỉ mở thêm, không tự thu: hết chưa đọc vẫn mở, nhóm thu có chưa đọc mới thì mở]
- Kịch bản: khi rê vào ảnh người thì chưa có thẻ ở 200 ms, sau đó có thẻ, rời chuột thì ẩn [test: e2e/cr179/cr197-tin-nhan.spec.ts » Tin nhắn CR-197: thẻ người, vòng tải và «Ảnh & tệp»]
- Kịch bản: khi chọn phía đặt thẻ thì phải, trái, dưới, trên theo chỗ trống, không vừa thì chọn phía nhiều chỗ nhất [test: packages/messages-web/src/lib/timing.test.ts » không phía nào vừa ⇒ chọn phía còn nhiều chỗ nhất]
- Kịch bản: khi focus bằng Tab thì thẻ hiện, `aria-describedby` trỏ thẻ, Esc ẩn, focus giữ nguyên [test: e2e/cr179/cr197-tin-nhan.spec.ts » Tin nhắn CR-197: bàn phím hiện thẻ người, Esc ẩn, focus ở nguyên dòng]
- Kịch bản: khi rê chuột lúc đang gõ thì focus và nội dung giữ nguyên [test: e2e/cr179/cr197-tin-nhan.spec.ts » Tin nhắn CR-197: rê chuột lên danh sách khi đang gõ không đổi focus và nội dung đang gõ]
- Kịch bản: khi đổi nhanh A rồi B rồi A thì không lúc nào hiện tin của cuộc này dưới tiêu đề cuộc kia, kết thúc ở A, không vòng tải, response muộn của B không đổi nội dung [test: e2e/cr179/cr197-tin-nhan.spec.ts » Tin nhắn CR-197: đổi nhanh A rồi B rồi A không lẫn nội dung và không rò response muộn]
- Kịch bản: khi tệp có đuôi hoặc MIME thì nhãn chữ là PDF, DOC, XLS…, không biết thì rỗng [test: packages/messages-web/src/lib/files.test.ts » ưu tiên đuôi tên, không phân biệt hoa thường]
- Kịch bản: khi hẹn 600 ms thì chưa tới chưa hiện, tới thì hiện [test: packages/messages-web/src/lib/timing.test.ts » chưa tới 600 ms chưa hiện, tới 600 ms hiện]
- Kịch bản: khi rời chuột, cuộn hoặc bấm thì ẩn ngay và huỷ hẹn giờ [test: packages/messages-web/src/lib/timing.test.ts » ẩn ngay huỷ hẹn giờ, không còn timer chờ]
- Kịch bản: khi bấm lại «⋯» của chính dòng đó ngay sau khi chọn một mục, lúc menu cũ còn đang đóng dần, thì menu mở và ở lại mở [test: e2e/cr190/menu-bam-lai.spec.ts » «⋯» bấm lại sau khi chọn một mục: menu luôn mở, ở mọi độ trễ]
- Kịch bản: khi bấm «⋯» của dòng khác lúc menu dòng này đang đóng dần thì chỉ menu dòng kia mở, không có hai menu cùng mở [test: e2e/cr190/menu-bam-lai.spec.ts » «⋯» của dòng A rồi dòng B lúc menu A đang đóng: menu B mở, A đóng, không có hai menu]
- Kịch bản: khi menu đang mở ổn định thì bấm lại «⋯» đóng menu, bấm ra ngoài đóng mà không đổi cuộc đang mở, Esc đóng và trả focus về «⋯», mũi tên + Enter chọn được mục [test: e2e/cr190/menu-bam-lai.spec.ts » «⋯» hành vi giữ nguyên: bấm lại khi đang mở thì đóng, bấm ngoài đóng, Esc trả focus, mũi tên + Enter chọn mục]
- Kịch bản: khi pointerdown bắt đầu trong chính nút «⋯» của dòng (nút hoặc con của nút) thì không coi là bấm ra ngoài, còn «⋯» dòng khác hoặc không có đích thì có [test: packages/messages-web/src/lib/row-menu.test.ts » target là chính nút ⋯ ⇒ trong]

#### Yêu cầu: «Nhắn tin mới» tạo 1-1 hoặc nhóm
Hộp 2 tab. «Công ty mình»: danh bạ theo phòng ban («Chưa có phòng» cuối), 1 người ⇒ nhắn riêng, từ 2 ⇒ «Tên nhóm» bắt buộc + «Tạo nhóm», tối đa 50 người (quá ⇒ báo nhóm đầy). «Đối tác»: chọn công ty đã kết nối rồi 1 người ⇒ nhắn riêng; nhóm chỉ nội bộ. Người chọn hiện chip ở ô «Tới:» (× để bỏ); đổi tab ⇒ bỏ chọn. Lỗi API hiện câu theo mã.
- Kịch bản: chọn nhiều/bấm lại bỏ/tối đa 49; đối tác chỉ một người [test: packages/messages-web/src/lib/cr178.test.ts » CR-178 · hộp «Nhắn tin mới»]
- Kịch bản: kế hoạch tạo direct/group/partner/none; gom phòng ban A→Z [test: packages/messages-web/src/lib/cr178.test.ts » kế hoạch tạo: 1 người ⇒ direct, ≥ 2 ⇒ group, đối tác ⇒ partner, chưa chọn ⇒ none]
- Kịch bản: nhân viên chọn theo phòng ban, chip «Tới:», chọn 2 ⇒ «Tên nhóm»; tab Đối tác không có nhóm [test: e2e/cr127/j20-tin-nhan-danh-ba.spec.ts » «Nhắn tin mới»: chọn ≥ 2 người ⇒ «Tên nhóm» bắt buộc]

## Khung chat
#### Yêu cầu: Khung chat — theo ngày, gửi, thu hồi, «Đã xem», quyền theo vai
Tin theo ngày, tải thêm theo trang; tin đang gửi mờ, lỗi bấm gửi lại. Tin liên tiếp cùng người (cách ≤ 5 phút) gộp nhóm: avatar + tên một lần (nhóm chat), giờ dưới tin cuối nhóm. Vạch «Tin chưa đọc» ở tin đầu của người khác sau mốc đọc lúc mở; mở cuộc có tin chưa đọc ⇒ cuộn tới vạch. Đang cuộn lên mà có tin mới của người khác ⇒ không kéo xuống, hiện «↓ n tin mới». «Đã xem» = avatar nhỏ người đã đọc tới tin cuối của mình (nhóm tối đa 3 + «+N»). Nút «⋯» trên tin: «Sao chép» (toast «Đã sao chép») cho tin còn chữ; «Thu hồi» chỉ tin của mình, vẫn hỏi lại. Cuộc `partner`: đầu khung chat dòng 1 tên người, dòng 2 công ty + chức vụ (cắt «…», tooltip); KHÔNG có nút «Bảng tin <Công ty>» (thay CR-169 P11 phía UI; API bài công khai giữ nguyên); cuộc chỉ đọc thay ô soạn bằng câu giải thích. Chỉ chủ nhóm đổi tên/thêm/bớt, mọi thành viên rời. Ô soạn: chữ ở trên, hàng nút cố định ở đáy (đính kèm + emoji trái, Gửi phải), cao tối đa ~6 dòng rồi cuộn.
CR-197 (nguồn: cr197-messages): Mở cuộc chưa có đủ dữ liệu ⇒ vòng tải ở giữa (không khung xám), giữ ít nhất 400 ms rồi nội dung hiện nhẹ; đã có đủ trong cache ⇒ mở ngay; lỗi ⇒ hiện lỗi và «Thử lại» như cũ; chưa hiện tin thì chưa đánh dấu đã đọc.
- Kịch bản: gộp tin liên tiếp cùng người [test: packages/messages-web/src/lib/cr178.test.ts » CR-178 · gộp tin liên tiếp cùng người]
- Kịch bản: vạch «Tin chưa đọc» đúng mốc [test: packages/messages-web/src/lib/cr178.test.ts » CR-178 · vạch «Tin chưa đọc» và «n tin mới»]
- Kịch bản: đếm «n tin mới» chỉ tin người khác chưa thu hồi [test: packages/messages-web/src/lib/cr178.test.ts » đếm tin mới của người khác sau mốc đã thấy (bỏ tin mình, tin thu hồi)]
- Kịch bản: «Đã xem» chỉ người khác đã đọc tới tin cuối của mình [test: packages/messages-web/src/lib/cr178.test.ts » CR-178 · «Đã xem» bằng avatar]
- Kịch bản: người nhận chỉ có «Sao chép», người gửi thêm «Thu hồi» [test: packages/messages-web/src/lib/cr178.test.ts » CR-178 · «⋯» trên tin: quyền hiện Sao chép / Thu hồi]
- Kịch bản: Hà (người nhận) chỉ «Sao chép», Vy thu hồi ⇒ hai bên chỉ còn «Tin nhắn đã được thu hồi» [test: e2e/cr169/tin-nhan-cong-ty.spec.ts » CR169-J4]
- Kịch bản: nút Gửi và Đính kèm cùng một hàng ở đáy ô soạn [test: e2e/cr169/tin-nhan-cong-ty.spec.ts » CR172-J1]
- Kịch bản: khi tải tin chậm thì thấy vòng tải rồi mới thấy danh sách tin [test: e2e/cr179/cr197-tin-nhan.spec.ts » Tin nhắn CR-197: thẻ người, vòng tải và «Ảnh & tệp»]
- Kịch bản: khi có đủ cache lúc mở, lỗi một query, tải nhanh hơn hoặc lâu hơn 400 ms thì cổng hiện nội dung đúng [test: packages/messages-web/src/lib/timing.test.ts » đã có đủ cache lúc mở ⇒ hiện ngay, không vòng tải]

#### Yêu cầu: Ô soạn: emoji, dán ảnh, kéo thả
Nút emoji (Frimousse) cạnh «Đính kèm»: bảng chọn (tìm, nhóm, «Dùng gần đây», màu da), chọn ⇒ chèn tại con trỏ, đóng bảng, focus về ô soạn; Esc đóng. Dán ảnh/tệp (không kèm chữ) vào ô soạn hoặc thả tệp vào khung chat ⇒ vào danh sách đính kèm như chọn tệp (cùng kiểm loại/dung lượng, cùng câu lỗi); kéo tệp ⇒ lớp phủ «Thả tệp để gửi kèm». Ô khoá không nhận tệp.
- Kịch bản: chèn emoji thay vùng chọn/tại con trỏ, quá giới hạn thì không chèn [test: packages/messages-web/src/lib/composer.test.ts » insertAtCursor]
- Kịch bản: dán ảnh không chữ ⇒ lấy tệp; dán chữ thường ⇒ không đổi [test: packages/messages-web/src/lib/composer.test.ts » tệp từ dán / kéo thả]
- Kịch bản: «Dùng gần đây» lên đầu, bỏ trùng, tối đa N [test: packages/messages-web/src/lib/composer.test.ts » dùng gần đây]
- Kịch bản: A chèn emoji + dán ảnh rồi gửi; B (người nhận) thấy tin [test: e2e/cr127/j18-tin-nhan.spec.ts » A chèn emoji và dán ảnh rồi gửi, B thấy]

## Tìm và Ảnh & tệp
#### Yêu cầu: Tìm tin nhắn
Ô tìm đầu danh sách gõ ≥ 2 ký tự ⇒ chế độ tìm với tab «Tin nhắn» (tin khớp ở mọi cuộc người dùng thấy: tên cuộc, người gửi, thời gian, đoạn trích tô sáng; mới nhất trước, tải dần) và «Người». Bấm kết quả ⇒ mở cuộc, cuộn tới tin, tin nháy viền ~2 giây (giảm chuyển động: chỉ viền); cuộn xuống tải tiếp tin mới hơn. ‹ hoặc Esc thoát. Không khớp ⇒ «Không có tin nào khớp «…»»; lỗi ⇒ «Thử lại».
- Kịch bản: tô sáng cắt đúng 3 phần theo `match` [test: packages/messages-web/src/lib/find.test.ts » tô sáng theo match]
- Kịch bản: gộp trang kết quả bỏ trùng [test: packages/messages-web/src/lib/find.test.ts » gộp trang]
- Kịch bản: ghép trang quanh `around_seq` [test: packages/messages-web/src/lib/find.test.ts » trang tin quanh around_seq]
- Kịch bản: B (người nhận) tìm «bao gia» thấy tin «báo giá» của A, bấm ⇒ mở đúng tin; người ngoài cuộc không ra [test: e2e/cr127/j18-tim-tin-nhan.spec.ts » B tìm «bao gia» ra tin của A]

#### Yêu cầu: Tìm trong một cuộc
Kính lúp ở đầu khung chat ⇒ ô tìm thay đầu khung, «2/5», ↑ (cũ hơn) ↓ (mới hơn), Enter / Shift+Enter; mỗi lần nhảy tới tin khớp của cuộc đó.
- Kịch bản: ↑↓ vòng quanh các kết quả [test: packages/messages-web/src/lib/find.test.ts » chuyển ‹ › và ↑↓]
- Kịch bản: tìm trong cuộc ra «1/1» [test: e2e/cr127/j18-tim-tin-nhan.spec.ts » B tìm «bao gia» ra tin của A]

#### Yêu cầu: Ảnh & tệp của cuộc
Nút «Ảnh & tệp» ở đầu khung chat ⇒ Sheet bên phải (điện thoại: toàn màn) có tab «Ảnh» (lưới 3 cột chia theo tháng, tải dần) và «Tệp» (tên cắt giữa, dung lượng, người gửi, ngày; ô lọc tên trên phần đã tải). Mỗi mục có «Đến tin nhắn»; tệp có «Xem trước» (ảnh, PDF) và «Tải về».
CR-197 (nguồn: cr197-messages): Hai tab «Ảnh» và «Tệp» rộng bằng nhau, có icon; tab đang chọn đậm và gạch chân màu chính. Mỗi tệp có icon theo loại kèm nhãn chữ ngắn (PDF, DOC, XLS, CSV, PPT, ZIP…; không biết loại thì chỉ icon), tên, dung lượng · người gửi · ngày; Xem, Tải về, Đến tin nhắn là nút icon có tooltip và nhãn kèm tên tệp, ≥ 44px ở điện thoại; tên dài không đẩy nút ra ngoài.
- Kịch bản: ảnh chia theo tháng [test: packages/messages-web/src/lib/find.test.ts » chia ảnh theo tháng]
- Kịch bản: lọc tên không phân biệt hoa/dấu; tên dài cắt giữa giữ đuôi [test: packages/messages-web/src/lib/find.test.ts » lọc tên tệp]
- Kịch bản: B mở «Ảnh & tệp» thấy PDF của A, «Đến tin nhắn» về đúng tin [test: e2e/cr127/j18-tim-tin-nhan.spec.ts » B tìm «bao gia» ra tin của A]
- Kịch bản: khi mở «Ảnh & tệp» và chọn tab Tệp thì hai tab rộng bằng nhau, tab chọn có `aria-selected`, ba nút nằm trong khung ở 1280 và 390 [test: e2e/cr179/cr197-tin-nhan.spec.ts » Tin nhắn CR-197: thẻ người, vòng tải và «Ảnh & tệp»]

## Xem tệp
#### Yêu cầu: Xem trước tệp toàn màn, khung cố định
Hộp lớn nền đen kín, cách mép màn hình 5px (không lộ giao diện dưới): ảnh (png/jpg/gif/webp) và PDF xem trong trang; Word/Excel/ZIP… chỉ «Tải về». Byte lấy qua hub-api ([tin-nhan-tim-kiem.md](tin-nhan-tim-kiem.md)), xem qua `blob:` (PDF trong iframe sandbox), thu hồi khi đóng; svg/html không bao giờ hiển thị. Có ‹ ›, «Đến tin nhắn», «Tải về», Esc đóng. Ảnh, thẻ tệp, chip tải lên và hộp xem có kích thước cố định từ đầu: lúc tải nền tối + vòng xoay (hộp xem ghi «Đang tải…» giữa hộp), tải xong ảnh hiện dần, khung không đổi cỡ; ảnh lỗi hiện ô lỗi cùng cỡ kèm «Tải về». Ảnh trong khung chat bấm vào mở trình xem của web-kit (`AttachGallery`; cũng cách mép 5px, nền đen).
- Kịch bản: chỉ ảnh raster và PDF xem được; svg, html, Word, Excel, ZIP ⇒ chỉ tải về [test: packages/messages-web/src/lib/find.test.ts » kiểu xem trước theo mime]
- Kịch bản: ‹ › không vòng [test: packages/messages-web/src/lib/find.test.ts » chuyển ‹ › và ↑↓]
- Kịch bản: trạng thái «đang tải»/«lỗi»/«sẵn sàng» theo URL và onLoad [test: packages/web-kit/src/attach-layout.test.ts » loadPhase đổi theo URL, onLoad và lỗi]
- Kịch bản: một ảnh có khung tỉ lệ và rộng tối đa cố định [test: packages/web-kit/src/attach-layout.test.ts » thumbFrame ảnh đơn có tỉ lệ và rộng tối đa cố định]
- Kịch bản: B bấm «Xem trước» PDF ⇒ hộp nền đen giữ nguyên kích thước trước và sau khi tải xong [test: e2e/cr179/khung-tep-co-dinh.spec.ts » xem trước tệp: hộp nền đen giữ nguyên kích thước trước và sau khi tải xong]

Nợ: tin realtime tới khi đang xem vùng cũ (còn `has_newer`) hiện ngay sau khoảng trống, tải tiếp khi cuộn tới đáy; code chết `lib/directory.ts`, `lib/collapse.ts`, `lib/company-filter.ts`; kit thiếu ô chọn riêng (dùng `<select>` thường trong «Nhắn tin mới») và Sheet cho «⋯» trên cảm ứng.

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d6) — lát: cr190-msg-chat-ui, cr190-msg-list-ui, fix-cr190-group-open, fix-cr190-recipient

#### Yêu cầu: Khung chat trống và nhãn ngày (nguồn: cr190-msg-chat-ui)
Chưa chọn cuộc thì giữa khung chat có hình minh hoạ và câu mời chọn người; mở người chưa từng nhắn thì thấy avatar to, tên, chức vụ, công ty và 3 câu chào gợi ý bấm là gửi; nhãn ngày dính đầu khung khi cuộn.
- Kịch bản: khi cuộc chưa có tin và đã tải xong thì hiện màn «Gửi lời chào đầu tiên», có tin đang gửi thì không [test: packages/messages-web/src/lib/first-hello.test.ts » chỉ hiện khi đã tải xong và chưa có tin nào, kể cả tin đang gửi]
- Kịch bản: khi cuộn thì nhãn ngày là Hôm nay / Hôm qua / ngày đầy đủ [test: packages/messages-web/src/lib/first-hello.test.ts » hôm nay / hôm qua / ngày đầy đủ]
- Kịch bản: khi đang đọc tin cũ mà có tin mới thì nút «↓ n tin mới» đếm đúng tin người khác [test: packages/messages-web/src/lib/first-hello.test.ts » đếm tin người khác sau mốc đã thấy và bỏ tin mình và tin thu hồi]
- Kịch bản: khi người nhận (khác người tạo) mở cuộc mới thì thấy câu chào, bấm là gửi, ô nhập dính đáy, trang không cuộn [test: e2e/cr190/khung-chat.spec.ts » chưa chọn cuộc có hình và câu mời, mở người chưa nhắn thì câu chào bấm là gửi, ô nhập dính đáy và trang không cuộn]
- Kịch bản: khi người nhận đang đọc tin cũ và người gửi thêm tin thì thấy «↓ 1 tin mới» [test: e2e/cr190/khung-chat.spec.ts » B đang đọc tin cũ, A gửi thêm ⇒ B thấy «↓ 1 tin mới», bấm thì về cuối]
