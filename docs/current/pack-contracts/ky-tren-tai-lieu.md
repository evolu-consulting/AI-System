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
- Kịch bản: khi xét dấu vào ô và dòng dưới chữ ký thì luật thuần cho đúng kết quả [test: apps/hub-api/src/modules/packs/contracts/domain/sign.rules.test.ts » marksIssue (BR-C1)] [test: apps/hub-api/src/modules/packs/contracts/domain/sign.rules.test.ts » captionText] ⚠ Test: tiêu đề không còn trong file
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
- Kịch bản: khi đủ ô Bên A thì bước Ký xong dù ô Bên B chưa ký [test: apps/hub-api/src/modules/packs/sign-flow.int.test.ts » D3/C4 · bước Ký ondoc xong khi đủ ô Bên A, ô Bên B không chặn] ⚠ Test: tiêu đề không còn trong file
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
