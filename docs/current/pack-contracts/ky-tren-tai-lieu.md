# Ký trên tài liệu: đặt chỗ ký, in chữ ký, lưu bản đã ký, xem bản (CR-181/182/184)

Cập nhật: 2026-12-01 · Nguồn: s11a-sign-geom, s7-sign-stamp, s6-sign-db, s11b-sign-canvas, s8-sign-api, s12-sign-modes, s14-sign-viewer, s9-sign-flow, fix-cr181-be, fix-cr181-save, fix-cr181-ui, cr184-deleg, cr182-fan, cr184-deleg2 (đợt gop-2026-12-01-d4).

#### Yêu cầu: Đặt chữ ký, giáp lai, ký nháy (nguồn: s11a-sign-geom)
Chữ ký đặt trên tài liệu quy ra các phần `SignPart` theo điểm PDF (gốc dưới-trái, trang đã xoay). Chữ ký vắt qua khe giữa hai trang ở chế độ «Từng trang» thành giáp lai (2..5 trang, mỗi trang giao ≥ 1px); tâm chữ ký cách khe < 16px thì hít vào khe. Ô chỗ ký tỉ lệ 2,4:1, rộng tối thiểu 30px, mũi tên nhích 4px. «Chép sang mọi trang» đặt bản cùng vị trí ở mọi trang trừ trang nguồn, cỡ 40% (hoặc 100% khi dùng chữ ký tắt riêng). «Tự đặt chỗ ký» tìm «ĐẠI DIỆN BÊN A/B» từ trang cuối ngược lên và đặt ô ngay dưới chữ.
- Kịch bản: quy đổi px↔điểm khứ hồi sai số < 0,5pt [test: apps/workspace-web/src/features/doc-sign/lib/doc-sign-lib.test.ts]
- Kịch bản: giáp lai qua khe hai trang ra 2 phần đúng [test: apps/workspace-web/src/features/doc-sign/lib/doc-sign-lib.test.ts]
- Kịch bản: vượt 5 trang báo lỗi `too_many_pages` [test: apps/workspace-web/src/features/doc-sign/lib/doc-sign-lib.test.ts]
- Kịch bản: hít khe trong 16px, ngoài 16px giữ nguyên [test: apps/workspace-web/src/features/doc-sign/lib/doc-sign-lib.test.ts]
- Kịch bản: chép sang mọi trang bỏ trang nguồn, cỡ 0,4 [test: apps/workspace-web/src/features/doc-sign/lib/doc-sign-lib.test.ts]
- Kịch bản: cụm bị tách item / không có cụm / trang cuối ưu tiên [test: apps/workspace-web/src/features/doc-sign/lib/doc-sign-lib.test.ts]

#### Yêu cầu: In chữ ký ở máy chủ (nguồn: s7-sign-stamp)
Máy chủ in ảnh chữ ký lên PDF theo các phần (trang, khung, vùng cắt) người dùng đặt: ảnh vừa khung giữ tỉ lệ, cắt theo từng trang, đổi nét đen sang màu mực của công ty lúc in, dòng chữ dưới (tên · ngày) bằng Be Vietnam Pro chỉ khi chữ ký nằm gọn một trang. Phần nằm ngoài trang bị cắt; không còn phần nào trong trang thì báo lỗi. Tệp có mật khẩu hoặc quá 50 trang bị từ chối. Chữ ký số (khi bật) chỉ được áp sau khi hình đã in.
- Kịch bản: khi trang bị xoay 90/180/270 thì hình vẫn nằm đúng chỗ người dùng thấy [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-stamp.pdf.test.ts » trang xoay 90/180/270: ma trận hiển thị → gốc đúng]
- Kịch bản: khi tệp có vùng xem lệch gốc thì vị trí được cộng độ lệch [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-stamp.pdf.test.ts » CropBox lệch gốc: ma trận cộng độ lệch]
- Kịch bản: khi chữ ký giáp lai hai trang thì mỗi trang có một vùng cắt và ghép lại đúng một hình [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-stamp.pdf.test.ts » giáp lai 2 trang: clip 100 + 90 = khung 190, ảnh embed MỘT lần, ghép đúng một hình]
- Kịch bản: khi chữ ký tràn mép trang thì phần ngoài bị cắt [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-stamp.pdf.test.ts » phần ngoài trang bị cắt: clip chỉ còn phần trong trang]
- Kịch bản: khi chữ ký hoàn toàn ngoài trang thì báo SIGN_OUTSIDE_PAGE [test: apps/hub-api/src/modules/packs/contracts/domain/sign-geometry.test.ts » không còn phần nào trong trang ⇒ SIGN_OUTSIDE_PAGE (kể cả chỉ chạm mép)]
- Kịch bản: khi ảnh nhỏ hơn khung thì ảnh vừa khung giữ tỉ lệ và căn giữa [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-stamp.pdf.test.ts » ảnh vừa khung giữ tỉ lệ: khung 100×100, ảnh 240×100 ⇒ rộng 100, cao 41,67, căn giữa]
- Kịch bản: khi in thì nét đen đổi sang màu mực, nền trong suốt giữ nguyên [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-stamp.pdf.test.ts » nét đen ⇒ màu mực, nền trong suốt giữ nguyên]
- Kịch bản: khi một chữ ký có tên người ký thì dòng chữ dưới in bằng Be Vietnam Pro, ảnh giống nhau chỉ nhúng một lần [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-stamp.pdf.test.ts » caption một phần: nhúng Be Vietnam Pro và ảnh giống nhau chỉ nhúng một lần]
- Kịch bản: khi PDF có mật khẩu thì báo SIGN_PDF_ENCRYPTED [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-stamp.pdf.test.ts » PDF có mật khẩu ⇒ SIGN_PDF_ENCRYPTED]
- Kịch bản: khi tệp quá 50 trang thì báo SIGN_TOO_MANY_PAGES [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-stamp.pdf.test.ts » quá 50 trang ⇒ SIGN_TOO_MANY_PAGES, rác ⇒ SignError]
- Kịch bản: khi tệp 50 trang có 60 dấu thì in xong dưới 3 giây [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-stamp.pdf.test.ts » perf: 50 trang + 60 dấu < 3 s]
- Kịch bản: khi ký bằng chữ ký số thì hình được in trước rồi bộ ký số mới chạy trên bản đã in [test: apps/hub-api/src/modules/packs/contracts/domain/digital-signer.test.ts » digital: bộ ký thấy bản ĐÃ in hình, kết quả là bytes bộ ký trả, sha256 trên bytes đó]
- Kịch bản: khi chữ ký số chưa bật thì báo DIGITAL_SIGN_NOT_ENABLED và không có tệp nào được trả [test: apps/hub-api/src/modules/packs/contracts/domain/digital-signer.test.ts » digital + noDigitalSigner ⇒ DIGITAL_SIGN_NOT_ENABLED, không có bytes]

#### Yêu cầu: Lưu trữ cờ «Cần ký», chỗ ký, bản đã ký và dấu theo từng tệp của hợp đồng (nguồn: s6-sign-db)
Mỗi tệp của HĐ (tệp chính hoặc tệp kèm) có thể được đánh dấu «Cần ký» (kèm số trang, tối đa 50). Chỗ ký, bản đã ký và dấu chữ ký lưu theo công ty,
chỉ người trong công ty đó đọc/ghi được. Tệp gốc không bị sửa: mỗi lần Lưu thêm một «Bản» mới (số thứ tự 1, 2, 3… không trùng, kể cả khi nhiều người Lưu cùng lúc).
Chỗ ký và dấu mang hình học `SignParts` (1–5 trang liên tiếp).
- Kịch bản: khi công ty khác đọc hoặc ghi cờ, chỗ ký, bản, dấu của HĐ này thì không thấy gì và không ghi được [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-on-doc.int.test.ts » công ty khác không đọc/ghi được cả bốn bảng]
- Kịch bản: khi người được giao (không phải người tạo) đặt cờ «Cần ký» thì đọc lại thấy cờ, số trang giữ khi đổi cờ không kèm số trang [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-on-doc.int.test.ts » đặt → đọc → đổi cờ giữ số trang khi pages null; apps/hub-api/src/modules/packs/contracts/adapters/sign-on-doc.int.test.ts » HĐ không có ⇒ null]
- Kịch bản: khi thay chỗ ký của tệp A thì tệp B giữ nguyên, hình học giáp lai lưu và đọc khớp [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-on-doc.int.test.ts » thay chỗ ký tệp A không đụng tệp B; apps/hub-api/src/modules/packs/contracts/adapters/sign-on-doc.int.test.ts » parts jsonb khớp SignPartsSchema]
- Kịch bản: khi thay chỗ ký mà có chỗ đã ký thì chỗ đã ký được giữ nguyên [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-on-doc.int.test.ts » chỗ đã ký là lịch sử: replace không xoá/sửa; apps/hub-api/src/modules/packs/contracts/adapters/sign-on-doc.int.test.ts » markSigned; apps/hub-api/src/modules/packs/contracts/adapters/sign-on-doc.int.test.ts » void mở lại]
- Kịch bản: khi lưu các bản liên tiếp thì số thứ tự tăng 1, 2, 3; bản mới nhất chưa bị huỷ là bản được dùng tiếp [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-on-doc.int.test.ts » seq tăng 1,2,3; apps/hub-api/src/modules/packs/contracts/adapters/sign-on-doc.int.test.ts » latest = bản mới nhất; apps/hub-api/src/modules/packs/contracts/adapters/sign-on-doc.int.test.ts » list kèm dấu; apps/hub-api/src/modules/packs/contracts/adapters/sign-on-doc.int.test.ts » parts khớp schema]
- Kịch bản: khi hai người Lưu cùng lúc thì mỗi người một số thứ tự khác nhau, không lỗi [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-on-doc.int.test.ts » thêm bản cho tệp chưa có sign_docs ⇒ null; apps/hub-api/src/modules/packs/contracts/adapters/sign-on-doc.int.test.ts » hai lần thêm ĐỒNG THỜI ⇒ seq khác nhau, không lỗi trùng]

#### Yêu cầu: Trả lại / Từ chối huỷ bản đã ký của lượt đó (không xoá) (nguồn: s6-sign-db)
Khi lượt duyệt bị trả lại hoặc từ chối, mọi bản đã ký của lượt đó được đánh dấu huỷ (vẫn xem được trong lịch sử) và các chỗ ký đã ký trong các bản đó mở lại để ký lại trên bản gốc. Bản của lượt khác và của công ty khác không bị đụng.
- Kịch bản: khi huỷ theo lượt A thì chỉ bản của lượt A bị huỷ, bản lượt B vẫn là bản mới nhất, số thứ tự vẫn tăng tiếp [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-on-doc.int.test.ts » void theo run_id chỉ đụng bản của lượt đó; apps/hub-api/src/modules/packs/contracts/adapters/sign-on-doc.int.test.ts » latest bỏ bản void; apps/hub-api/src/modules/packs/contracts/adapters/sign-on-doc.int.test.ts » seq vẫn tăng tiếp]

#### Yêu cầu: Ràng buộc dữ liệu chỗ ký (nguồn: s6-sign-db)
Bên chỉ là A hoặc B; người ký là người dùng, nhóm hoặc đối tác; chỗ ký có 1–5 phần; tệp ký phải là tệp của công ty.
- Kịch bản: khi ghi giá trị sai thì cơ sở dữ liệu từ chối [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-on-doc.int.test.ts » CHECK enum/parts và FK tệp: giá trị sai bị DB từ chối]

#### Yêu cầu: Màn ký toàn màn hình, đặt chữ ký trên tài liệu (nguồn: s11b-sign-canvas)
Người ký kéo chữ ký (hoặc ô chỗ ký) từ khay vào trang PDF, kéo/đổi cỡ/xoá, chép sang mọi trang; chữ ký đặt qua khe hai trang thành giáp lai (tối đa 5 trang).
- Kịch bản: khi thả chữ ký từ khay vào một trang thì mục mới có đúng một phần ở trang đó [test: apps/workspace-web/src/features/doc-sign/components/sign-workspace.test.tsx » thả từ khay vào một trang ⇒ item có 1 phần ở trang đó]
- Kịch bản: khi kéo chữ ký qua khe giữa hai trang thì mục có 2 phần [test: apps/workspace-web/src/features/doc-sign/components/sign-workspace.test.tsx » kéo qua khe giữa hai trang ⇒ 2 phần, kéo lại vào một trang ⇒ 1 phần]
- Kịch bản: khi bấm Delete trên chữ ký sửa được thì mục bị xoá, mục của người khác giữ nguyên [test: apps/workspace-web/src/features/doc-sign/components/sign-workspace.test.tsx » Delete ⇒ hành động xoá, xoá bỏ item sửa được và giữ item của người khác]

#### Yêu cầu: Bấm ô để ký (nguồn: s11b-sign-canvas)
Ở chế độ ký, ô của mình hiện nút «Bấm để ký»; ô của người khác chỉ hiện «Chờ <người> ký» và không bấm được.
- Kịch bản: khi ô thuộc người khác thì hiện «Chờ Bình ký» và không có nút [test: apps/workspace-web/src/features/doc-sign/components/sign-workspace.test.tsx » ô người khác: «Chờ Bình ký», không có nút bấm]
- Kịch bản: khi ô thuộc mình thì có nút «Bấm để ký» [test: apps/workspace-web/src/features/doc-sign/components/sign-workspace.test.tsx » ô của mình: nút «Bấm để ký»]

#### Yêu cầu: Chọn loại chữ ký, chữ ký số khoá kèm lý do (nguồn: s11b-sign-canvas)
«Ký bằng: Chữ ký nội bộ | Chữ ký số»; mục số khoá và hiện lý do khi công ty chưa bật hoặc người dùng chưa có chứng thư.
- Kịch bản: khi chữ ký số bị khoá thì mục có aria-disabled và kèm lý do [test: apps/workspace-web/src/features/doc-sign/components/sign-workspace.test.tsx » «Chữ ký số» khoá kèm lý do]

#### Yêu cầu: Rời màn ký khi còn chữ ký chưa lưu (nguồn: s11b-sign-canvas)
- Kịch bản: khi còn chữ ký chưa lưu và đóng màn thì hỏi «Rời màn ký?» trước, sạch thì đóng luôn [test: apps/workspace-web/src/features/doc-sign/components/sign-workspace.test.tsx » dirty ⇒ hỏi khi đóng, sạch ⇒ đóng luôn]

#### Yêu cầu: Chỉ người tải lên đánh dấu «Cần ký» và đặt chỗ ký, khi hợp đồng chưa khoá (nguồn: s8-sign-api)
Người tải lên tệp (tệp chính = người tạo hợp đồng, tệp kèm = người gắn tệp) bật/tắt «Cần ký» và đặt chỗ ký cho từng người ký, chỉ khi hợp đồng còn Nháp hoặc bị trả lại. Người khác, kể cả quản trị gói, không làm được. Công ty chưa bật «Ký trên tài liệu» thì không làm được.
- Kịch bản: khi người được giao (không phải người tải lên) bật «Cần ký» thì bị từ chối, còn người tải lên tệp kèm của mình bật được [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-doc.int.test.ts » T1: người được giao / không phải người tải lên ⇒ forbidden, tệp kèm của U2 thì CHỈ U2 (người tạo HĐ cũng không)]
- Kịch bản: khi hợp đồng đang duyệt hoặc công ty tắt tính năng thì bật «Cần ký» bị từ chối [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-doc.int.test.ts » HĐ đang duyệt ⇒ locked (409 CONTRACT_NOT_DRAFT), công ty tắt ⇒ off (409 SIGN_ON_DOC_OFF)]
- Kịch bản: khi người khác đặt chỗ ký thì bị từ chối, và chỗ ký gán cho người không thuộc danh sách người ký thì bị từ chối [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-doc.int.test.ts » C2: người khác (kể cả quản trị gói) ⇒ forbidden, C1: người ký lạ / trang ngoài tệp ⇒ 422]
- Kịch bản: khi công ty khác gọi thì thấy không có hợp đồng (404) [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-doc.int.test.ts » khác công ty ⇒ not_found (không lộ tồn tại)]

#### Yêu cầu: Tệp cần ký phải là PDF, không mật khẩu, tối đa 50 trang (nguồn: s8-sign-api)
Word, tệp có mật khẩu hoặc trên 50 trang không bật được «Cần ký» (báo lý do). Tệp chính của hợp đồng mặc định «Cần ký» khi công ty bật; tệp kèm mặc định tắt. Tắt «Cần ký» thì bỏ các chỗ ký chưa ký của tệp đó.
- Kịch bản: khi bật «Cần ký» cho PDF 3 trang thì lưu số trang; Word hoặc PDF 51 trang bị từ chối [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-doc.int.test.ts » PDF 3 trang bật được, số trang lưu, Word ⇒ SIGN_NOT_PDF, 51 trang ⇒ SIGN_TOO_MANY_PAGES, tệp lạ ⇒ not_found]
- Kịch bản: khi tắt «Cần ký» thì chỗ ký chưa ký của tệp bị xoá [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-doc.int.test.ts » tắt «Cần ký» ⇒ xoá chỗ ký chưa ký của tệp đó]
- Kịch bản: khi tệp chính chưa đặt cờ thì mặc định cần ký và đặt chỗ ký được ngay; tệp kèm chưa bật thì không đặt được [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-doc.int.test.ts » đặt chỗ ký: nhóm ⇒ nhãn «Đại diện …», id lạ bị bỏ (máy chủ sinh), thay toàn bộ, tệp chính mặc định bật nên đặt được ngay; apps/hub-api/src/modules/packs/contracts/adapters/sign-doc.int.test.ts » tệp kèm chưa bật «Cần ký» ⇒ not_needed]

#### Yêu cầu: Người ký lấy từ bước Ký của quy trình và liên hệ đối tác (nguồn: s8-sign-api)
Người ký Bên A là từng người của bước Ký; nhóm thì một mục «Đại diện <nhóm>». Người ký Bên B là liên hệ đầu tiên của đối tác có email.
- Kịch bản: khi xem danh sách người ký thì thấy từng người và «Đại diện <nhóm>», người gọi được đánh dấu là «của tôi» [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-doc.int.test.ts » signers: Bên A theo company_signers (người ⇒ một, nhóm ⇒ «Đại diện …»), có Bên B khi đối tác có liên hệ email, khác công ty ⇒ null]

#### Yêu cầu: Màn ký có đúng chế độ chuẩn bị, ký hoặc xem (nguồn: s8-sign-api)
Người tải lên khi hợp đồng chưa khoá vào chế độ chuẩn bị; người đang có lượt ký vào chế độ ký; còn lại chỉ xem. Còn thiếu gì để gửi duyệt hiện sẵn. Công ty tắt thì không có màn ký.
- Kịch bản: khi người tải lên, người có lượt và người xem mở thì mỗi người vào đúng chế độ, kèm danh sách còn thiếu [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-doc.int.test.ts » session: người tải lên ⇒ prep (readiness nói thiếu), người có lượt (cổng giả) ⇒ sign, người xem ⇒ view, khác công ty ⇒ null]
- Kịch bản: khi công ty tắt «Ký trên tài liệu» thì phiên báo tắt và không có tệp [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-doc.int.test.ts » công ty tắt ⇒ session enabled=false, mode view, không tệp]
- Kịch bản: khi xét ai được chuẩn bị, tệp nào cần ký, chỗ ký nào hợp lệ, còn thiếu gì thì luật thuần cho đúng kết quả [test: apps/hub-api/src/modules/packs/contracts/domain/sign.rules.test.ts » BR-C3 signReadiness]

#### Yêu cầu: Lưu chữ ký — máy chủ in chữ ký của chính người ký, không nhận ảnh từ trình duyệt (nguồn: s8-sign-api)
Người đang có lượt ký (không cần là người tạo hợp đồng) bấm Lưu: máy chủ lấy chữ ký đang dùng của người đó, in lên bản mới nhất của tệp, tạo một bản mới (số thứ tự tăng, bản gốc giữ nguyên), đánh dấu các ô đã ký và ghi nhật ký «document_signed». Trình duyệt chỉ gửi vị trí; gửi kèm ảnh bị từ chối. Còn ô chưa ký vẫn cho Lưu và báo số ô còn lại. Không có lượt, chữ ký số chưa bật, ô của người khác, hoặc chưa có chữ ký thì không Lưu được và không sinh bản.
- Kịch bản: khi gửi kèm ảnh hoặc trường lạ thì bị từ chối (400) [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-save.int.test.ts » body có trường ảnh ⇒ schema từ chối (400), digital/placement lạ cũng bị từ chối]
- Kịch bản: khi người được giao (không phải người tạo) Lưu thì thành công, dấu mang đúng chữ ký đang dùng, dòng dưới có họ tên chức vụ ngày giờ VN, còn ô thì báo số ô còn lại [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-save.int.test.ts » N2: người có lượt KHÁC người tạo HĐ Lưu được, dấu mang user_signature_id = chữ ký đang dùng (K3), ô đã ký, còn ô ⇒ my_open_fields_left > 0]
- Kịch bản: khi Lưu hai lần thì được bản 1 rồi bản 2 (ký trên bản 1), tệp gốc không đổi, ô đã ký không ký lại [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-save.int.test.ts » L1: hai lần Lưu ⇒ seq 1, 2 (lần 2 ký trên bản 1), bản gốc không đổi, ô đã ký không ký lại]
- Kịch bản: khi chọn chữ ký số mà công ty chưa bật thì báo ngay và không in, không sinh bản [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-save.int.test.ts » Q12: digital ⇒ 409 NGAY, không in, không bản mới, kho tệp không đổi]
- Kịch bản: khi ô của người khác hoặc không có lượt thì bị từ chối (403), kể cả người tạo hợp đồng [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-save.int.test.ts » C1: ô của người khác ⇒ 403, ô lệch kiểu dấu ⇒ 422, cổng lượt từ chối ⇒ 403 (kể cả người tạo HĐ)]
- Kịch bản: khi chưa có chữ ký thì báo thiếu chữ ký, trang ngoài tệp thì báo lỗi, đều không sinh bản [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-save.int.test.ts » K5: chưa có chữ ký ⇒ signature_missing, không bản mới, trang ngoài tệp ⇒ 422 SIGN_PAGE_NOT_FOUND]
- Kịch bản: khi công ty khác gọi thì thấy không có hợp đồng [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-save.int.test.ts » khác công ty ⇒ not_found]
- Kịch bản: khi lấy chữ ký để in thì đúng bản đang dùng của đúng người, và nhật ký document_signed được ghi [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-save.int.test.ts » signature_for_stamp trả chữ ký ĐANG DÙNG của đúng người, audit document_signed ghi vào hub.audit_log]
- Kịch bản: khi xét dấu vào ô và dòng dưới chữ ký thì luật thuần cho đúng kết quả [test: apps/hub-api/src/modules/packs/contracts/domain/sign.rules.test.ts » marksIssue (BR-C1)] [test: apps/hub-api/src/modules/packs/contracts/domain/sign.rules.test.ts » marksIssue (BR-C1); apps/hub-api/src/modules/packs/contracts/domain/sign.rules.test.ts » signedOnLine (BR-188-2)] ⚠ Thiếu test: nội dung dòng dưới chữ ký (họ tên, chức danh) chỉ có test giao diện my-signature.test.tsx, không có test luật thuần
- Kịch bản: khi Lưu tệp 50 trang thì dưới 3 giây và số câu SQL không đổi theo số dấu [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-save.int.test.ts » Lưu tệp 50 trang: thời gian + số câu SQL mỗi lần Lưu (cố định)]

#### Yêu cầu: Xem mọi bản đã ký (nguồn: s8-sign-api)
Người xem được hợp đồng liệt kê và tải được bản gốc và mọi bản (kể cả bản đã huỷ), kèm người ký, giờ, loại chữ ký, các dấu và chỗ ký còn chờ. Người ngoài công ty không thấy gì. Email liên hệ của đối tác chỉ hiện cho người đang chuẩn bị chỗ ký.
- Kịch bản: khi người xem (không có lượt) mở thì thấy bản gốc, bản 1 (đã huỷ), bản 2 và tải được từng bản, người ngoài thì không thấy [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-save.int.test.ts » người xem HĐ (không có lượt) liệt kê và tải được mọi bản (kể cả đã huỷ), người ngoài ⇒ null]
- Kịch bản: khi người không chuẩn bị chỗ ký xem người ký đối tác thì chỉ thấy tên [test: apps/hub-api/src/modules/packs/contracts/domain/sign.rules.test.ts » X2 che email đối tác]

#### Yêu cầu: Ký trên tài liệu nối API (nguồn: s12-sign-modes)
Màn ký mở từ phiên ký; chế độ do máy chủ quyết; Lưu gửi vị trí chữ ký, không gửi ảnh.
- Kịch bản: khi lưu chữ ký thì body POST có placement field/free/seam/initials và không chứa ảnh [test: apps/workspace-web/src/features/doc-sign/doc-sign-api.test.tsx » body POST: field / free / seam / initials, không gửi ảnh]
- Kịch bản: khi bấm ô của mình thì ô thành chữ ký, giữ vị trí [test: apps/workspace-web/src/features/doc-sign/doc-sign-api.test.tsx » bấm ô của mình ⇒ thành chữ ký, giữ parts và fieldId]
- Kịch bản: khi tự đặt theo «ĐẠI DIỆN BÊN A/B» thì ô được đặt đúng trang và gắn đúng người ký [test: apps/workspace-web/src/features/doc-sign/doc-sign-api.test.tsx » tự đặt dùng anchors: ô cho mỗi bên tìm thấy, PUT gắn người ký đúng]
- Kịch bản: khi còn ô chưa ký thì nút ghi «Lưu (còn n chỗ chưa ký)» [test: apps/workspace-web/src/features/doc-sign/doc-sign-api.test.tsx » «Lưu (còn n chỗ)»: đếm ô của mình chưa ký, bấm ô thì giảm]
- Kịch bản: khi Lưu thì hộp xác nhận ghi số chữ ký, giáp lai, số trang [test: apps/workspace-web/src/features/doc-sign/doc-sign-api.test.tsx » tổng hợp hộp xác nhận: n chữ ký, m giáp lai, số trang]
- Kịch bản: khi chữ ký số chưa bật thì mục khoá kèm lý do từ phiên [test: apps/workspace-web/src/features/doc-sign/doc-sign-api.test.tsx » mục «Chữ ký số» khoá kèm lý do từ phiên]
- Kịch bản: khi lưu xong chỗ ký thì hiện danh sách thiếu chỗ ký theo từng tệp [test: apps/workspace-web/src/features/doc-sign/doc-sign-api.test.tsx » readiness ⇒ dòng kiểm tra]
- Kịch bản: hành trình soạn đặt chỗ ký rồi người khác ký [test: e2e/cr181/sign-prep-and-sign.spec.ts » người ký (khác người soạn): bấm ô «Bấm để ký», xác nhận, Lưu]

#### Yêu cầu: Xem bản đã ký (chỉ đọc) (nguồn: s14-sign-viewer)
Màn toàn màn hình `/contracts/signed/:id?file=&v=`: chọn bản, xem PDF của bản, liệt kê chữ ký và chỗ ký còn chờ; không sửa được gì (BR-X1, Q7, Q12).
- Kịch bản: khi mở màn không có v thì xem bản mới nhất chưa bị bỏ [test: apps/workspace-web/src/features/doc-sign/components/signed-viewer.test.tsx » mặc định bản mới nhất, v không có thật ⇒ cũng bản mới nhất, v có thật ⇒ bản đó]
- Kịch bản: khi bản bị Trả lại thì không là mặc định [test: apps/workspace-web/src/features/doc-sign/components/signed-viewer.test.tsx » bản bị bỏ (Trả lại) không là mặc định]
- Kịch bản: khi xem nhãn bản thì là Bản gốc hoặc Sau khi người ký · giờ, ghi (đã bỏ) nếu bị bỏ, không dùng chữ Phiên bản [test: apps/workspace-web/src/features/doc-sign/components/signed-viewer.test.tsx » nhãn bản: gốc / sau khi <người> ký · <giờ>]
- Kịch bản: khi chọn một bản thì khung phải chỉ liệt kê chữ ký của bản đó với kiểu và loại chữ ký nội bộ [test: apps/workspace-web/src/features/doc-sign/components/signed-viewer.test.tsx » liệt kê đúng chữ ký của bản đang chọn, kèm kiểu và loại nội bộ]
- Kịch bản: khi bấm chữ ký giáp lai thì nhảy tới trang đầu và viền vàng mọi trang của chữ ký [test: apps/workspace-web/src/features/doc-sign/components/signed-viewer.test.tsx » giáp lai: bấm ⇒ nhảy tới trang đầu và viền mọi trang của chữ ký]
- Kịch bản: khi bấm Tải về thì tải đúng PDF của bản đang xem [test: apps/workspace-web/src/features/doc-sign/components/signed-viewer.test.tsx » Tải về trỏ đúng URL của bản đang xem]
- Kịch bản: khi mở màn thì chỉ có Quay lại và Tải về, không có nút sửa [test: apps/workspace-web/src/features/doc-sign/components/signed-viewer.test.tsx » chỉ xem: có Quay lại và Tải về, không nút Lưu/Xoá/Ký, không chữ «Phiên bản»]
- Kịch bản: khi xem trên điện thoại thì ẩn khung phải và có nút mở danh sách chữ ký [test: e2e/cr181/signed-viewer.spec.ts » điện thoại 390px: ẩn khung phải, nút mở danh sách chữ ký]

#### Yêu cầu: Lượt ký theo bước đang mở (BR-D1) (nguồn: s9-sign-flow)
Chỉ người được giao / đã nhận / thuộc Group của bước duyệt có bằng chứng (hoặc Toàn quyền) hoặc người ký công ty của bước Ký `ondoc` có lượt ký.
- Kịch bản: khi người được giao khác người tạo HĐ mở màn ký thì có lượt [test: apps/hub-api/src/modules/packs/sign-flow.int.test.ts » D1 · người được giao khác người tạo có lượt, người ngoài nhóm bị từ chối]
- Kịch bản: khi người ngoài nhóm bước mở màn ký thì không có lượt [test: apps/hub-api/src/modules/packs/contracts/domain/sign-turn.rules.test.ts » thành viên Group duyệt ⇒ approve, người ngoài ⇒ không]
- Kịch bản: khi người ký công ty mở bước Ký trên tài liệu thì được ký [test: apps/hub-api/src/modules/packs/contracts/domain/sign-turn.rules.test.ts » bước Ký ondoc: người ký (user / thành viên Group) ⇒ sign]

#### Yêu cầu: Bước Ký trên tài liệu (BR-D3, BR-C4, Q6, Q8) (nguồn: s9-sign-flow)
Bước Ký `ondoc` không gửi phong bì; xong khi mọi chỗ ký Bên A của người ký công ty đã ký; Bên B không chặn; đã ký đủ từ bước duyệt ⇒ xong ngay.
- Kịch bản: khi người ký mở phiên ký lúc ô đã đủ thì bước Ký tự xong [test: thủ công — đường GET phiên gọi lại `onDocSigned` (cùng hàm của ca D3/C4)]
- Kịch bản: khi đủ ô Bên A thì bước Ký xong dù ô Bên B chưa ký [test: thủ công — luật đã được CR-182 thay (bước Ký xong khi đủ ô Bên A VÀ ô Bên B đã ký, sign-flow.int.test.ts:177)] ⚠ Đã đổi tiếp (CR-182)
- Kịch bản: khi người duyệt kiêm người ký đã ký ở bước duyệt thì bước Ký tự xong [test: apps/hub-api/src/modules/packs/sign-flow.int.test.ts » Q8 · người duyệt kiêm người ký đã ký ô ở bước duyệt thì bước Ký tự xong]
- Kịch bản: khi còn ô Bên A chưa ký thì bước chưa xong [test: apps/hub-api/src/modules/packs/contracts/domain/sign-turn.rules.test.ts » BR-D3/C4 · xong khi có ô Bên A và tất cả đã ký]

#### Yêu cầu: Chặn Gửi duyệt khi thiếu tệp hoặc chỗ ký (BR-T2, BR-C3) (nguồn: s9-sign-flow)
- Kịch bản: khi thiếu chỗ ký hoặc tệp cần ký thì Gửi duyệt bị chặn đúng lý do [test: apps/hub-api/src/modules/packs/sign-flow.int.test.ts » T2/C3 · Gửi duyệt bị chặn đúng lý do]
- Kịch bản: khi quy trình có bước ký trên tài liệu mà thiếu tệp cần ký thì Gửi bị chặn với lý do sign_no_files [test: apps/hub-api/src/modules/packs/contracts/domain/sign-turn.rules.test.ts » BR-C3 · lý do chặn]
- Kịch bản: khi quy trình chỉ có bước chỉ ý kiến thì không bắt tệp cần ký [test: apps/hub-api/src/modules/packs/contracts/domain/sign-turn.rules.test.ts » BR-T2 · Q3: chỉ khi có bước Ký ondoc hoặc duyệt có bằng chứng]

#### Yêu cầu: Máy chủ in đọc được ảnh chữ ký của chính công ty (nguồn: fix-cr181-be)
Ảnh chữ ký đã in trong Hồ sơ duyệt (PDF, bản lưu tự động, ảnh xem) được đọc bằng hàm riêng chỉ trả ảnh của đúng công ty đang xử lý; công ty khác không thấy; chạy được với quyền thật của máy chủ.
- Kịch bản: khi lập PDF Hồ sơ duyệt cho HĐ có bản ký thật thì ảnh được đọc đúng và công ty khác không thấy [test: apps/hub-api/src/modules/packs/contracts/adapters/approval-record-sign.int.test.ts » stampPngOf THẬT (role hub_api): đọc đúng ảnh của tenant, tenant khác không thấy, PDF Hồ sơ duyệt lập được với bản ký thật]

#### Yêu cầu: Ảnh chữ ký khai khuôn khổ quá lớn không làm máy chủ in cấp bộ nhớ (nguồn: fix-cr181-be)
Trước khi tô màu mực, máy chủ in kiểm lại khuôn khổ ảnh; vượt 2000×1000 ⇒ lỗi rõ `SIGN_IMAGE_TOO_LARGE`, không tạo canvas.
- Kịch bản: khi ảnh khai 20000×20000 thì in báo ảnh quá lớn trước khi cấp canvas [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-stamp.pdf.test.ts » PNG khai kích thước vượt 2000×1000 (IHDR) ⇒ SIGN_IMAGE_TOO_LARGE trước khi cấp canvas]

#### Yêu cầu: Bước Ký qua «ký trên tài liệu» bị chặn khi công ty đang tắt (nguồn: fix-cr181-be)
Công ty tắt «ký trên tài liệu» thì không lưu hay kích hoạt được quy trình có bước Ký qua ký trên tài liệu (lỗi `ONDOC_NOT_ENABLED` ở trường nhà cung cấp). Lượt đang chạy tới bước đó mà công ty đã tắt thì bước dừng với mã `ONDOC_NOT_ENABLED` trên thẻ HĐ, không chờ im lặng.
- Kịch bản: khi công ty tắt ký trên tài liệu thì lưu quy trình Ký qua ký trên tài liệu bị chặn, bật thì qua [test: apps/hub-api/src/modules/packs/sign-flow.int.test.ts » Q1 · lưu quy trình có Ký qua ondoc không đòi nhà cung cấp ký số, nhưng công ty TẮT ký trên tài liệu thì chặn bằng ONDOC_NOT_ENABLED]
- Kịch bản: khi lượt chạy tới bước ký trên tài liệu mà công ty đã tắt thì bước dừng với mã lỗi, không gửi ký và không giao người [test: apps/hub-api/src/modules/packs/contracts/adapters/intake.tools.esign-node.test.ts » tắt ⇒ lỗi nghiệp vụ ONDOC_NOT_ENABLED (không treo câm, không ghi người được giao, không gửi ký), bật ⇒ chờ ký trên tài liệu]

#### Yêu cầu: Vị trí ký đối tác dài tối đa 300 ký tự (nguồn: fix-cr181-be)
- Kịch bản: khi đặt chỗ ký có người ký dài 301 ký tự thì bị từ chối ở biên [test: packages/contracts/src/pack-contracts/doc-sign.test.ts » đúng 300 ký tự ⇒ hợp lệ, 301 ⇒ bị từ chối ở biên]

#### Yêu cầu: Lưu chữ ký không gửi danh sách rỗng (nguồn: fix-cr181-save)
Chữ ký đã đặt (kéo từ khay, bấm ô, chép sang mọi trang) luôn có trong body Lưu; chưa có chữ ký thì nút Lưu khoá.
- Kịch bản: khi kéo chữ ký từ khay rồi Lưu thì body có một dấu free [test: apps/workspace-web/src/features/doc-sign/sign-save-flow.test.ts » kéo từ khay ⇒ body có 1 mark free]
- Kịch bản: khi bấm ô của mình rồi Lưu thì body có dấu field kèm field_id [test: apps/workspace-web/src/features/doc-sign/sign-save-flow.test.ts » «Bấm để ký» ⇒ body có mark field, giữ field_id]
- Kịch bản: khi chép sang mọi trang rồi Lưu thì body có dấu initials [test: apps/workspace-web/src/features/doc-sign/sign-save-flow.test.ts » «Chép sang mọi trang» ⇒ body có initials ngoài chữ ký gốc]
- Kịch bản: khi chưa đặt chữ ký thì không có dấu nào để gửi [test: apps/workspace-web/src/features/doc-sign/sign-save-flow.test.ts » chưa đặt gì ⇒ không có mark (nút Lưu phải khoá, không gửi)]

#### Yêu cầu: Tình trạng ký của tệp và nút xem bản đã ký (nguồn: fix-cr181-ui)
Tệp có bản ký mà còn ô chưa ký hiện «Đang ký (x/y)»; nút «Xem bản đã ký» hiện khi tệp có ít nhất một bản ký chưa bị bỏ.
- Kịch bản: khi tệp có bản ký nhưng còn ô chưa ký thì hiện đang ký x/y [test: apps/workspace-web/src/features/doc-sign/lib/contract-view.test.ts » có bản ký nhưng còn ô chưa ký ⇒ Đang ký (x/y)]
- Kịch bản: khi chữ ký tự do đã lưu mà ô còn trống thì không còn là Chưa ký [test: apps/workspace-web/src/features/doc-sign/lib/contract-view.test.ts » có bản ký mà chữ ký không thuộc ô nào (tự do), còn ô chưa ký ⇒ Đang ký (0/1), không phải Chưa ký]
- Kịch bản: khi chưa có bản nào thì vẫn Chưa ký [test: apps/workspace-web/src/features/doc-sign/lib/contract-view.test.ts » chưa có bản nào ⇒ vẫn Chưa ký]

#### Yêu cầu: Chọn «Bản gốc» khi xem bản đã ký (nguồn: fix-cr181-ui)
- Kịch bản: khi chọn Bản gốc thì xem đúng bản gốc, không chữ ký [test: apps/workspace-web/src/features/doc-sign/components/signed-viewer.test.tsx » chọn «Bản gốc»: khoá bản gốc là «original», chọn ra đúng bản gốc (không rơi về bản mới nhất)]

#### Yêu cầu: Chuột phải đặt chữ ký (nguồn: fix-cr181-ui)
- Kịch bản: chuột phải rồi chọn «Thêm chữ ký của tôi ở đây» đặt chữ ký tại điểm đã chuột phải [test: thủ công — chưa có DOM trong bun test, e2e cuối đợt]

#### Yêu cầu: Người được uỷ quyền có lượt ký thay người vắng (CR-184) (nguồn: cr184-deleg)
Uỷ quyền còn hiệu lực loại `approve` (bước duyệt có chữ ký) hoặc `esign` (bước Ký `ondoc`) cho người làm thay lượt ký của người vắng; người làm thay Lưu bằng chữ ký của chính mình, bản ký ghi «thay <người vắng>» (Xem bản đã ký, Hồ sơ duyệt JSON + PDF). Hết hạn / thu hồi / không có loại phù hợp / người khác ⇒ không có lượt.
- Kịch bản: khi A uỷ quyền «Ký hợp đồng» cho B thì B ký bằng chữ ký của B và bản ký ghi thay A [test: apps/hub-api/src/modules/packs/sign-delegation.int.test.ts » A uỷ quyền esign cho B]
- Kịch bản: khi A chỉ uỷ quyền «Duyệt» thì B không ký được bước Ký [test: apps/hub-api/src/modules/packs/sign-delegation.int.test.ts » A chỉ uỷ quyền approve]
- Kịch bản: khi uỷ quyền hết hạn hoặc đã thu hồi thì không có lượt [test: apps/hub-api/src/modules/packs/sign-delegation.int.test.ts » uỷ quyền hết hạn hoặc đã thu hồi]
- Kịch bản: khi người bất kỳ mở màn ký thì không có lượt [test: apps/hub-api/src/modules/packs/sign-delegation.int.test.ts » người C bất kỳ]
- Kịch bản: khi A uỷ quyền «Duyệt» cho người ngoài nhóm thì người đó ký bước duyệt bằng chữ ký của mình [test: apps/hub-api/src/modules/packs/sign-delegation.int.test.ts » A uỷ quyền approve cho X]
- Kịch bản: luật thuần lượt ký + «thay ai» của bản ký [test: apps/hub-api/src/modules/packs/contracts/domain/sign-turn.rules.test.ts » bước Ký: A uỷ quyền esign cho B]

#### Yêu cầu: Kiểu xem khi ký — Từng trang và Xoè quạt (nguồn: cr182-fan)
Màn ký có hai kiểu xem. Từng trang: có công tắc «Liền mép» (bỏ khe giữa các trang, kéo qua mép vẫn hít khe). Xoè quạt: xấp tối đa 5 trang, mỗi trang dưới lộ một dải 40px ở Mép phải hoặc Mép dưới, nút ‹ Trang 1–5 › sang nhóm kế. Điện thoại (≤ 640px) chỉ có Từng trang. Lưu vẫn chỉ gửi parts như cũ.
- Kịch bản: khi chọn Từng trang thì có «Liền mép» và khi chọn Xoè quạt thì có Mép phải, Mép dưới và nút nhóm trang [test: apps/workspace-web/src/features/doc-sign/components/view-bar.test.tsx » Xoè quạt: Mép phải | Mép dưới và ‹ Trang 1–5 ›, không còn «Liền mép»]
- Kịch bản: khi ở điện thoại thì cụm nút kiểu xem bị ẩn [test: apps/workspace-web/src/features/doc-sign/components/view-bar.test.tsx » Từng trang: có «Liền mép», không có Mép phải hay Mép dưới, cụm ẩn ở điện thoại]
- Kịch bản: khi bật Liền mép thì khe giữa các trang bằng 0 [test: apps/workspace-web/src/features/doc-sign/lib/fan.test.ts » «Liền mép» bỏ khe giữa các trang, «Từng trang» vẫn có khe 16px]

#### Yêu cầu: Giáp lai xoè quạt cắt theo phần đang lộ (nguồn: cr182-fan)
Mỗi trang dưới chỉ lộ một dải 40px; chữ ký cắt theo phần lộ, toạ độ vẫn quy về điểm PDF của trang đầy đủ; một chữ ký đè lên các dải giáp lai cả nhóm, tối đa 5 trang (BR-L4).
- Kịch bản: khi chữ ký đè lên dải của 4 trang dưới thì có 5 phần, mỗi phần cắt theo dải [test: apps/workspace-web/src/features/doc-sign/lib/fan.test.ts » chữ ký đè lên dải của 4 trang dưới + trang đầu ⇒ giáp lai 5 phần, mỗi phần cắt theo dải]
- Kịch bản: khi chữ ký chỉ nằm ở vùng bị trang đầu che thì không có phần của trang dưới [test: apps/workspace-web/src/features/doc-sign/lib/fan.test.ts » vùng bị trang đầu che (không phải dải lộ) không tạo phần của trang dưới]
- Kịch bản: khi xoè mép dưới thì chữ ký đè các dải đáy cũng giáp lai nhiều trang [test: apps/workspace-web/src/features/doc-sign/lib/fan.test.ts » mép dưới: đè lên các dải đáy ⇒ giáp lai nhiều trang]
- Kịch bản: khi ký giáp lai xoè quạt mép phải trên 5 trang rồi Lưu thì bản ký có 5 phần [test: e2e/cr181/fan-seam-sign.spec.ts » giám đốc: Xoè quạt mép phải, chữ ký đè 5 trang ⇒ Lưu ⇒ POST /sign có 1 giáp lai 5 phần]

#### Yêu cầu: Chữ ký thuộc kiểu xem đã đặt nó (nguồn: cr182-fan)
Sang kiểu xem khác thì chữ ký vẫn hiện trên trang nhưng không kéo được, để giáp lai không bị cắt sai.
- Kịch bản: khi chữ ký đặt ở kiểu xem này thì kéo được [test: apps/workspace-web/src/features/doc-sign/components/view-bar.test.tsx » đặt ở kiểu xem này ⇒ khung kéo được]
- Kịch bản: khi chữ ký đặt ở kiểu xem khác thì vẫn hiện nhưng không kéo được [test: apps/workspace-web/src/features/doc-sign/components/view-bar.test.tsx » đặt ở kiểu xem khác (Từng trang) ⇒ vẫn hiện theo từng lát nhưng không có khung kéo]
- Kịch bản: khi chỉ đổi Liền mép thì phần cắt của chữ ký Từng trang được tính lại, chữ ký kiểu xem khác giữ nguyên [test: apps/workspace-web/src/features/doc-sign/lib/fan.test.ts » đổi «Liền mép»: tính lại phần cắt của chữ ký «page», chữ ký kiểu xem khác giữ nguyên]

#### Yêu cầu: Màn ký nói rõ khi ký thay người vắng (CR-184) (nguồn: cr184-deleg2)
Khi lượt ký có người vắng (`turn.behalf`), thanh trên màn ký hiện «Bạn đang ký thay <A> (uỷ quyền)». Quản trị đặt uỷ quyền thay vẫn cho người được giao có lượt.
- Kịch bản: khi quản trị đặt uỷ quyền thay A thì B vẫn có lượt và bản ký ghi thay A [test: apps/hub-api/src/modules/packs/sign-delegation.int.test.ts » quản trị đặt uỷ quyền THAY A]
- Kịch bản: khi B ký thay A thì màn ký hiện dòng «Bạn đang ký thay» [test: e2e/cr181/delegation-sign.spec.ts » kế toán được uỷ quyền: có lượt ký]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d5) — lát: cr182-annex-verify, cr182-partner-api, cr182-partner-web, fix-cr182-final, fix-cr182-fan2, fix-cr182-invite, fix-cr182-resend, fix-cr182-partner-mobile

#### Yêu cầu: Phụ lục ký sau (nguồn: cr182-annex-verify)
HĐ đã duyệt có nút «Thêm phụ lục cần ký»: tải PDF ⇒ tạo phụ lục dưới HĐ gốc (cùng đối tác, hướng, loại) với tệp chính «Cần ký», rồi chạy duyệt và ký riêng; HĐ gốc giữ nguyên và liệt kê phụ lục kèm trạng thái.
- Kịch bản: khi người dùng tải phụ lục cho HĐ đã duyệt thì phụ lục có hướng và đối tác của HĐ gốc [test: e2e/cr181/journey-dot2.spec.ts » phụ lục cần ký: sale thêm phụ lục trên HĐ đã ký ⇒ phụ lục dưới HĐ gốc, Gửi duyệt ⇒ trưởng phòng có việc]

#### Yêu cầu: Kiểm tra tệp (nguồn: cr182-annex-verify)
Người dùng tải một tệp lên màn «Kiểm tra tệp»; máy chủ băm sha256 (không lưu tệp) và so với bản đã ký, tệp gốc cần ký của công ty mình, chỉ trong HĐ người đó thấy.
⚠ Đã đổi tiếp (cr188-verify-file-all, đã gộp): tệp được so với MỌI giấy tờ đã ký (HĐ, phụ lục, giấy tờ khác, mọi phiên bản đã ký); tệp gốc chưa ký KHÔNG tính (`verify-file.rules.ts:2`); xem [kiem-tra-tep.md](kiem-tra-tep.md).
- Kịch bản: khi tệp trùng bản đã ký thì báo khớp kèm mã kiểm tra và người ký [test: apps/hub-api/src/modules/packs/contracts/adapters/verify-file.int.test.ts » khớp bản đã ký ⇒ HĐ, loại, mã kiểm tra, người ký, bản để mở]
- Kịch bản: khi tệp trùng tệp gốc thì báo «Bản gốc» [test: thủ công — luật đã được cr188-verify-file-all thay (tệp gốc chưa ký ⇒ không khớp, Q3)] ⚠ Đã đổi tiếp (cr188-verify-file-all): tệp gốc chưa ký không khớp, không còn «Bản gốc»
- Kịch bản: khi tệp bị sửa một byte thì không khớp [test: apps/hub-api/src/modules/packs/contracts/adapters/verify-file.int.test.ts » tệp sửa 1 byte ⇒ không khớp]
- Kịch bản: khi người gọi không thấy HĐ thì không khớp và không lộ [test: thủ công — luật đã được cr188-verify-file-all thay (không quyền xem ⇒ chỉ «khớp», che chi tiết)] ⚠ Đã đổi tiếp (cr188-verify-file-all)
- Kịch bản: khi tệp thuộc công ty khác thì không khớp [test: apps/hub-api/src/modules/packs/contracts/adapters/verify-file.int.test.ts » khác công ty ⇒ không khớp (cả hai chiều)]
- Kịch bản: khi chọn mã kiểm tra thì lấy 8 ký tự đầu viết hoa [test: apps/hub-api/src/modules/packs/contracts/domain/approval-record.sign.test.ts » mã kiểm tra = 8 ký tự đầu của sha256, viết hoa]
- Kịch bản: khi khớp thì màn hiện nút Xem bản đã ký [test: thủ công — luật đã được cr188-verify-file-all thay (màn kiểm tra tệp hiện nút «Mở hợp đồng», e2e/contracts-web/cr188-verify.cw.ts)] ⚠ Đã đổi tiếp (cr188-verify-file-all)

#### Yêu cầu: Mời đối tác ký bằng link riêng khi công ty ký xong (nguồn: cr182-partner-api, fix-cr182-invite)
Khi bên A đã ký đủ và hợp đồng còn chỗ ký của Bên B, hệ thống tạo link riêng có hạn (mặc định 7 ngày) và gửi email «Mời ký» tới liên hệ đầu tiên của đối tác có email: tên công ty bên A, tên hợp đồng, số tệp, số chỗ ký, hạn, link `<APP_URL>/ky/<token>`. Link chỉ lưu dạng băm. Gọi lại không gửi trùng. Khi thông báo tắt (`HUB_NOTIFY_MODE=off`) link được ghi ra log để kiểm.
Bổ sung (fix-cr182-invite): Khi thư mời không gửi được (địa chỉ không nhận được, miền dành riêng, SMTP từ chối) hệ thống vẫn giữ link, ghi log lý do và báo người tải lên bằng chuông «Chưa gửi được thư mời ký» để sửa email rồi gửi lại.
- Kịch bản: khi bên A ký đủ thì tạo link và gửi thư mời có đủ thông tin, DB chỉ giữ băm, gọi lại không gửi trùng [test: apps/hub-api/src/modules/packs/contracts/adapters/partner-sign.int.test.ts » mời ký: mail có tên công ty, tên HĐ, số tệp, số chỗ, hạn, link /ky/<token>, DB chỉ giữ băm, gọi lại không gửi trùng]
- Kịch bản: khi thông báo tắt thì vẫn tạo link và không lỗi [test: apps/hub-api/src/modules/packs/contracts/adapters/partner-sign.int.test.ts » HUB_NOTIFY_MODE=off: không có transport ⇒ vẫn tạo link (ghi ra log), không ném]
- Kịch bản: khi tính hạn, trạng thái và token thì luật thuần cho đúng kết quả [test: apps/hub-api/src/modules/packs/contracts/domain/partner-sign.rules.test.ts » hạn = hạn của bước nếu còn ở tương lai, ngược lại mặc định 7 ngày]
- Kịch bản: khi dựng thư mời thì có tên công ty, số tệp, số chỗ, hạn và link, không chèn được dòng tiêu đề [test: apps/hub-api/src/modules/packs/contracts/domain/partner-sign.rules.test.ts » ghi tên công ty A, tên HĐ, số tệp, số chỗ ký, hạn (giờ VN) và link, chặn xuống dòng trong tiêu đề]
- Kịch bản: khi thư mời bị bỏ qua thì ghi log lý do, báo người tải lên và gửi lại được [test: apps/hub-api/src/modules/packs/contracts/adapters/partner-sign.int.test.ts » thư mời không đi được (miền dành riêng) ⇒ link vẫn được tạo nhưng KHÔNG im lặng: ghi log lý do + link, chuông cho người tải lên, gửi lại được]

#### Yêu cầu: Link ký của đối tác chỉ mở được đúng hợp đồng và tệp được gửi (nguồn: cr182-partner-api)
Link sai hoặc sai dạng trả 404; hết hạn hoặc đã thu hồi trả 410. Trang chỉ cho xem các tệp cần ký và chỗ ký của Bên B; tệp khác của hợp đồng không mở được (404). Vượt số lần mở trên một link trả 429. POST cần CSRF kép và cùng nguồn.
- Kịch bản: khi dùng token sai, hết hạn hoặc đã thu hồi thì được 404 hoặc 410 [test: apps/hub-api/src/modules/packs/contracts/adapters/partner-sign.int.test.ts » token sai / sai dạng ⇒ 404, hết hạn ⇒ 410, đã thu hồi ⇒ 410]
- Kịch bản: khi mở tệp kèm không được gửi thì 404, chỉ thấy ô của Bên B [test: apps/hub-api/src/modules/packs/contracts/adapters/partner-sign.int.test.ts » link chỉ đọc đúng HĐ và tệp được gửi (tệp kèm không gửi ⇒ 404), không mở được bản huỷ]
- Kịch bản: khi mở quá số lần cho phép thì 429 kèm Retry-After [test: apps/hub-api/src/modules/packs/contracts/adapters/partner-sign.int.test.ts » giới hạn tần suất: vượt số lần mở trên một token ⇒ 429 + Retry-After]
- Kịch bản: khi POST thiếu CSRF hoặc khác nguồn thì 403 [test: apps/hub-api/src/modules/packs/contracts/adapters/partner-sign.int.test.ts » POST không có CSRF / khác nguồn ⇒ 403]

#### Yêu cầu: Đối tác ký bằng chữ ký nhanh, máy chủ in, không nhận ảnh lúc Lưu (nguồn: cr182-partner-api)
Lần đầu đối tác tạo chữ ký nhanh (gõ tên hoặc vẽ, PNG ≤ 200 KB, kiểm magic và kích thước ảnh). Lưu chỉ gửi vị trí: máy chủ in chữ ký nhanh của link, ghi bản mới với người ký là liên hệ đối tác («Đối tác: <tên liên hệ>»), không có tài khoản. Ô của Bên A bị từ chối (403); gửi kèm ảnh bị từ chối (400); chưa có chữ ký nhanh thì 400. Được tự đặt thêm dấu. Ký đủ ô Bên B thì chốt link, hợp đồng «Đã ký», báo người tải lên (chuông) và gửi thư cho đối tác. Ký lại sau khi xong trả 409, xem vẫn được.
- Kịch bản: khi đối tác ký đủ thì hợp đồng hoàn tất, bản ký ghi đúng người, ký lại bị 409 và vẫn xem được [test: apps/hub-api/src/modules/packs/contracts/adapters/partner-sign.int.test.ts » ký: chưa có chữ ký nhanh ⇒ 400, ô Bên A ⇒ 403, có ảnh ⇒ 400, PNG hỏng ⇒ 422, rồi ký ô Bên B + tự đặt thêm ⇒ HĐ hoàn tất, ký lại ⇒ 409, GET vẫn xem được]
- Kịch bản: khi chọn dấu của đối tác thì chỉ ô Bên B chưa ký của đúng tệp được vào ô, dấu tự đặt thêm được [test: apps/hub-api/src/modules/packs/contracts/domain/partner-sign.rules.test.ts » ô Bên A / ô tệp khác / ô đã ký ⇒ forbidden, ô Bên B chưa ký của đúng tệp + tự đặt thêm ⇒ ok]
- Kịch bản: khi bước Ký xét xong thì cần cả Bên A và Bên B ký đủ, Bên A đủ mà còn ô Bên B thì mời đối tác và chưa thả bước [test: apps/hub-api/src/modules/packs/sign-flow.int.test.ts » D3/C4 + CR-182 · bước Ký ondoc xong khi đủ ô Bên A VÀ ô Bên B đã ký: Bên A đủ mà còn ô Bên B ⇒ mời đối tác ký, chưa thả bước]

#### Yêu cầu: Đối tác từ chối ký và công ty gửi lại link (nguồn: cr182-partner-api)
Đối tác từ chối phải ghi lý do; link chốt «từ chối», người tải lên nhận chuông kèm lý do; từ chối hoặc ký lại sau đó trả 409. Người tải lên hoặc quản trị bấm «Gửi lại link ký»: link cũ bị thu hồi (410), link mới được gửi; người khác bị từ chối. Phiên ký và trang hợp đồng thấy trạng thái link: đã gửi lúc, mở lúc, hạn, đã ký hoặc từ chối.
- Kịch bản: khi đối tác từ chối thì ghi lý do và báo người tải lên [test: apps/hub-api/src/modules/packs/contracts/adapters/partner-sign.int.test.ts » từ chối: ghi lý do, báo người tải lên kèm lý do, từ chối/ký lại ⇒ 409, thiếu lý do ⇒ 400]
- Kịch bản: khi gửi lại thì link cũ hết dùng, người không phải người tải lên hay quản trị bị từ chối, trạng thái link hiện đủ [test: apps/hub-api/src/modules/packs/contracts/adapters/partner-sign.int.test.ts » gửi lại: chỉ người tải lên/quản trị, link cũ ⇒ 410, link mới mở được, trạng thái link hiện đã gửi/mở/hạn]
- Kịch bản: khi xét ai được gửi lại thì chỉ người tải lên hoặc quản trị [test: apps/hub-api/src/modules/packs/contracts/domain/partner-sign.rules.test.ts » gửi lại: người tải lên hoặc quản trị, người khác không]

#### Yêu cầu: Trả lại làm bản ký của đối tác mất hiệu lực, Lưu hỏng không để lại dữ liệu (nguồn: cr182-partner-api)
Bản ký của đối tác thuộc cùng lượt chạy với bản của bên A: Trả lại làm void bản, mở lại ô và thu hồi link (410). Lần Lưu bị huỷ giữa chừng (link bị thu hồi lúc đang in) không ghi hàng nào và xoá tệp ra. Hai tệp Lưu song song chỉ chốt link một lần.
- Kịch bản: khi link bị thu hồi giữa lúc in và lúc ghi thì không còn hàng nào được ghi [test: apps/hub-api/src/modules/packs/contracts/adapters/partner-sign.int.test.ts » thu hồi link giữa lúc in và lúc ghi ⇒ 410, không còn hàng nào được ghi, tệp ra bị xoá]
- Kịch bản: khi Trả lại sau khi đối tác đã ký một tệp thì bản bị void, ô mở lại, link bị thu hồi [test: apps/hub-api/src/modules/packs/contracts/adapters/partner-sign.int.test.ts » Trả lại sau khi đối tác đã ký một tệp ⇒ bản bị void, ô mở lại, link 410, bản ký có run_id của lượt]
- Kịch bản: khi hai tệp Lưu song song thì link chốt đúng một lần [test: apps/hub-api/src/modules/packs/contracts/adapters/partner-sign.int.test.ts » hai tệp Lưu song song ⇒ link được chốt đúng một lần, hợp đồng hoàn tất một lần]
- Kịch bản: khi thả bước lỗi ở lần Lưu cuối thì xem trạng thái sẽ thả lại đúng lượt, không thả lặp, không thả nhầm lượt khác [test: apps/hub-api/src/modules/packs/contracts/adapters/partner-sign.int.test.ts » tự phục hồi: thả bước lỗi ở lần Lưu cuối ⇒ GET trạng thái thả bước, GET lần nữa không thả lặp, lượt khác không bị thả nhầm]

#### Yêu cầu: Trang ký công khai của đối tác không cần tài khoản (nguồn: cr182-partner-web)
Đường dẫn `/ky/<token>` mở được khi chưa đăng nhập và không có khung ứng dụng; trang không gửi Referer. Trang mời ký nói công ty nào mời ký hợp đồng nào, số tệp cần ký, số chỗ ký của đối tác và hạn ký, có «Xem và ký» và «Từ chối ký» (bắt buộc nhập lý do). Đã ký thì hiện «Bạn đã ký xong» kèm «Xem bản đã ký» và «Tải về»; đã từ chối thì ghi rõ; hết hạn hoặc thu hồi thì nói liên hệ công ty để được gửi lại; link sai thì «Không tìm thấy trang ký này».
- Kịch bản: khi mở link thì trạng thái trang theo dữ liệu và mã lỗi của máy chủ [test: apps/workspace-web/src/features/partner-sign/partner-sign.test.tsx » link mở ⇒ mời ký, đã ký / từ chối theo state]
- Kịch bản: khi máy chủ trả 410, 404, 429 thì trang hiện đúng trạng thái [test: apps/workspace-web/src/features/partner-sign/partner-sign.test.tsx » 410 ⇒ hết hạn/thu hồi, 404 ⇒ sai link, 429 ⇒ quá nhiều lần, khác ⇒ lỗi]
- Kịch bản: khi thao tác lỗi thì báo bằng câu nghiệp vụ, không lộ mã kỹ thuật [test: apps/workspace-web/src/features/partner-sign/partner-sign.test.tsx » mã lỗi thao tác ⇒ khoá i18n nghiệp vụ, mã lạ ⇒ câu chung]
- Kịch bản: khi mở trang mời ký thì thấy công ty, tên hợp đồng, số chỗ ký, hạn và hai nút [test: apps/workspace-web/src/features/partner-sign/partner-sign.test.tsx » trang mời ký: ai mời, ký gì, số tệp cần ký, chỗ ký của bạn, hạn, hai nút]
- Kịch bản: khi đã ký thì có «Xem bản đã ký» và «Tải về» cho từng tệp [test: apps/workspace-web/src/features/partner-sign/partner-sign.test.tsx » đã ký: «Bạn đã ký xong» + «Xem bản đã ký» / «Tải về» cho từng tệp có bản]
- Kịch bản: khi bị từ chối hoặc hết hạn thì nói rõ và chỉ cách liên hệ [test: apps/workspace-web/src/features/partner-sign/partner-sign.test.tsx » từ chối: ghi rõ + lý do, hết hạn: nói liên hệ công ty để được gửi lại]
- Kịch bản: khi hết hạn hoặc sai link thì câu báo rõ ràng và không có nút ký [test: e2e/cr181/partner-sign-link.spec.ts » link hết hạn ⇒ câu báo rõ ràng, không có nút ký, link sai ⇒ không tìm thấy]
- Kịch bản: khi dùng điện thoại 390px thì trang mời ký không tràn ngang [test: e2e/cr181/partner-sign-link.spec.ts » điện thoại 390px: trang mời ký dùng được, nút ≥ 44px]

#### Yêu cầu: Đối tác tạo chữ ký nhanh và ký ô Bên B trên màn ký dùng chung (nguồn: cr182-partner-web)
Lần đầu bấm «Xem và ký», đối tác tạo chữ ký của mình (gõ họ tên hoặc vẽ) rồi mới vào màn ký. Màn ký là màn ký chung của công ty ở chế độ ký: chỉ các tệp còn chỗ ký của đối tác, ô Bên B «Bấm để ký», tự đặt thêm chữ ký từ khay (cả giáp lai). Lưu chỉ gửi vị trí, không gửi ảnh; ký hết các tệp thì hiện «Bạn đã ký xong».
- Kịch bản: khi dựng màn ký thì chỉ tệp còn chỗ ký và chỉ ô Bên B chưa ký vào màn [test: apps/workspace-web/src/features/partner-sign/partner-sign.test.tsx » đếm chỗ chưa ký và chỉ lấy tệp còn chỗ ký]
- Kịch bản: khi dựng mục ban đầu thì ô Bên B chưa ký là ô của đối tác [test: apps/workspace-web/src/features/partner-sign/partner-sign.test.tsx » mục ban đầu: mỗi ô chưa ký là ô «mine» Bên B giữ id chỗ ký, ô đã ký không vào]
- Kịch bản: khi bấm Lưu thì thân gửi chỉ có vị trí, không có ảnh [test: apps/workspace-web/src/features/partner-sign/partner-sign.test.tsx » body Lưu chỉ có vị trí + file_id, không ảnh, chưa ký ô nào ⇒ null]
- Kịch bản: khi gọi API link thì token được mã hoá trong đường dẫn [test: apps/workspace-web/src/features/partner-sign/partner-sign.test.tsx » đường dẫn mã hoá token và id]
- Kịch bản: khi hiện ngày thì theo giờ Việt Nam [test: apps/workspace-web/src/features/partner-sign/partner-sign.test.tsx » ngày theo giờ Việt Nam]
- Kịch bản: khi đối tác mở link, tạo chữ ký nhanh và ký ô Bên B thì thấy «Bạn đã ký xong», HĐ thành «Đã ký» [test: e2e/cr181/partner-sign-link.spec.ts » đối tác (không đăng nhập): mở link → tạo chữ ký nhanh → ký ô Bên B ⇒ «Bạn đã ký xong»]
- Kịch bản: khi đối tác ký xong thì công ty thấy HĐ «Đã ký» [test: e2e/cr181/partner-sign-link.spec.ts » công ty: HĐ «Đã ký» sau khi đối tác ký]

#### Yêu cầu: Trang hợp đồng thấy trạng thái link ký và gửi lại được (nguồn: cr182-partner-web)
Khối «Chờ đối tác ký» ở trang hợp đồng hiện đã gửi lúc, đã mở lúc (hoặc «Chưa mở»), hạn ký và, khi đối tác từ chối, cả lý do. Người tải lên hoặc quản trị bấm «Gửi lại link» để thu hồi link cũ và gửi link mới; thành công có thông báo, thất bại nói chỉ người tải lên hoặc quản trị gửi lại được. Link đã ký thì không còn nút gửi lại.
- Kịch bản: khi link đang chờ thì hiện đã gửi lúc, chưa mở, hạn [test: apps/workspace-web/src/features/doc-sign/lib/partner-link-view.test.ts » đang chờ: đã gửi lúc, chưa mở, hạn]
- Kịch bản: khi link đã mở hoặc không còn chờ thì hiện giờ mở và bỏ hạn [test: apps/workspace-web/src/features/doc-sign/lib/partner-link-view.test.ts » đã mở: có giờ mở, không còn chờ ⇒ không hiện hạn]
- Kịch bản: khi xét nút gửi lại thì mọi trạng thái trừ đã ký [test: apps/workspace-web/src/features/doc-sign/lib/partner-link-view.test.ts » gửi lại: mọi trạng thái trừ «đã ký», chưa gửi link ⇒ không có nút]
- Kịch bản: khi Bên A ký đủ thì trang HĐ chờ đối tác kèm trạng thái link và nút gửi lại [test: e2e/cr181/partner-sign-link.spec.ts » công ty: sale tạo → trưởng phòng duyệt → giám đốc ký ⇒ HĐ chờ đối tác (Bên A đủ), có link ký]

#### Yêu cầu: Link ký của đối tác không lộ ở log prod; người tải lên sao chép được link khi thư chưa gửi (nguồn: fix-cr182-final)
Khi thông báo tắt (`HUB_NOTIFY_MODE=off`) ở bản chạy thật chỉ ghi mã link, không ghi link hay email; bản dev/test vẫn ghi link để kiểm. Thư mời chưa gửi được thì trang hợp đồng báo «Chưa gửi được thư mời — sao chép link để gửi đối tác» kèm nút «Sao chép link» cho người tải lên hoặc quản trị; nút tạo link mới (cũ không còn dùng được) và chép link gốc.
- Kịch bản: khi tắt thông báo ở prod thì log không có link, người tải lên lấy được link dùng được, người khác không lấy được [test: apps/hub-api/src/modules/packs/contracts/adapters/partner-sign-safety.int.test.ts » soát #1 · tắt thông báo ở prod: log KHÔNG có link/token, chỉ link_id, «Sao chép link» (gửi lại) trả link gốc dùng được cho người tải lên]
- Kịch bản: khi bản chạy thật tắt thông báo thì không ghi link ra log [test: apps/hub-api/src/modules/packs/contracts/application/partner-sign-mail.test.ts » prod: chỉ ghi link_id, tuyệt không có token/link/email]
- Kịch bản: khi link còn chờ mà chưa gửi được thì hiện nút sao chép [test: apps/workspace-web/src/features/doc-sign/lib/partner-link-view.test.ts » sao chép link: chỉ khi link còn chờ mà thư chưa gửi được]

#### Yêu cầu: Bên A chưa ký đủ thì đối tác không Lưu được (không in PDF) (nguồn: fix-cr182-final)
- Kịch bản: khi Bên A chưa ký đủ thì Lưu trả 409 ngay, không in, không ghi tệp [test: apps/hub-api/src/modules/packs/contracts/adapters/partner-sign-safety.int.test.ts » soát #7 · Bên A chưa ký đủ ⇒ 409 NGAY, không in PDF, không ghi tệp]

#### Yêu cầu: Link ký không nằm trong bộ nhớ phiên trình duyệt (nguồn: fix-cr182-final)
Ảnh chữ ký nhanh của đối tác nhớ theo băm SHA-256 của link, không theo link.
- Kịch bản: khi nhớ ảnh thì khoá là băm, không chứa token [test: apps/workspace-web/src/features/partner-sign/lib/quick-image.test.ts » SHA-256 hex, ổn định, không chứa token]

#### Yêu cầu: Kiểu xem đã chọn không mất khi đổi cỡ cửa sổ (nguồn: fix-cr182-fan2)
Điện thoại (≤ 640px) chỉ có Từng trang; rộng lại thì trở về kiểu xem người dùng đã chọn (Xoè quạt, cùng mép và nhóm trang).
- Kịch bản: khi cửa sổ hẹp rồi rộng lại thì Xoè quạt đã chọn được giữ nguyên [test: apps/workspace-web/src/features/doc-sign/lib/fan.test.ts » hẹp ≤ 640px ⇒ hiệu lực là «Từng trang», rộng lại ⇒ trở về Xoè quạt đã chọn, không mất mép/nhóm]
- Kịch bản: khi thả chữ ký vào Xoè quạt thì chữ ký mang đúng kiểu xem và sửa được [test: apps/workspace-web/src/features/doc-sign/lib/fan.test.ts » thả vào Xoè quạt: chữ ký mang đúng khoá kiểu xem, sửa được, 1 phần trên trang đầu]

#### Yêu cầu: Chỉ người tải lên hoặc quản trị thấy «Gửi lại link ký» kể cả khi hợp đồng đang duyệt (nguồn: fix-cr182-resend)
Trạng thái link ký của đối tác (phiên ký và trang hợp đồng) có cờ `can_resend` do máy chủ tính bằng đúng luật của lệnh gửi lại: người tải lên hợp đồng hoặc quản trị công ty; không phụ thuộc hợp đồng đã khoá để duyệt hay chưa. Người xem thường không có.
- Kịch bản: khi hợp đồng đang duyệt thì người tải lên và quản trị có can_resend, người xem thường không [test: apps/hub-api/src/modules/packs/contracts/adapters/partner-sign.int.test.ts » can_resend: người tải lên ⇒ true, quản trị ⇒ true, người xem thường ⇒ false, không phụ thuộc trạng thái khoá của HĐ]
- Kịch bản: khi dựng trạng thái link thì mang đúng cờ và không lộ email hay băm [test: apps/hub-api/src/modules/packs/contracts/domain/partner-sign.rules.test.ts » statusOut mang cờ can_resend của máy chủ, không lộ email/băm]
- Kịch bản: khi người tải lên mở thẻ chờ đối tác lúc tệp đã khoá thì vẫn thấy nút gửi lại [test: apps/workspace-web/src/features/doc-sign/lib/partner-link-view.test.ts » người tải lên lúc HĐ đã khoá (can_prep=false) vẫn thấy nút khi máy chủ báo can_resend]

#### Yêu cầu: Thanh trên màn ký gọn trên điện thoại (nguồn: fix-cr182-partner-mobile)
Ở màn hình ≤ 640px, khay chữ ký trên thanh trên của màn ký chỉ hiện ảnh chữ ký và chữ ngắn «Của tôi», không tràn khỏi ô; nút Lưu dùng nhãn gọn «Lưu · còn n» khi còn n chỗ chưa ký. Trên máy tính giữ nhãn đầy đủ «Chữ ký của tôi» và «Lưu (còn n chỗ chưa ký)».
- Kịch bản: khi còn chỗ chưa ký thì nút Lưu có nhãn gọn cho điện thoại [test: apps/workspace-web/src/features/doc-sign/lib/save-label.test.ts » ký còn chỗ chưa ký thì có nhãn gọn cho điện thoại]
- Kịch bản: khi ký đủ hoặc chuẩn bị chỗ ký thì giữ nhãn đã ngắn [test: apps/workspace-web/src/features/doc-sign/lib/save-label.test.ts » ký đủ hoặc chuẩn bị chỗ ký thì nhãn đã ngắn, không cần bản gọn]
