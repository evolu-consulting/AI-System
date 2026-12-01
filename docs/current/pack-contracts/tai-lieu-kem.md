# Tài liệu kèm của hợp đồng (CR-133)

Nguồn: lát cr133-attach (gộp 2026-11-12). Code: `H/adapters/contract-files*`, migration `MG` 0106; web chi tiết HĐ. File chính vẫn theo luật PDF khi công ty bật ký số.

#### Yêu cầu: Một khối «Tài liệu kèm» cho mọi tệp ngoài file chính (nguồn: cr149-file-preview, s13-sign-contract-ui)
Hai nhóm trong một chỗ: tệp gắn thẳng vào HĐ (Word, Excel, ảnh… theo danh sách nhận được; thêm/gỡ/xem/tải) và tệp kèm các bước duyệt (chỉ đọc, ghi rõ khi nào được kèm). Không đem đi ký.
CR-149 · Mỗi dòng (tệp gắn vào HĐ và tệp kèm bước duyệt) có MỘT nút «Xem» mở hộp xem chung: tên tệp, cỡ, lúc tải lên, «Tải về»; ảnh hiện ảnh, PDF cuộn trang + phóng to/thu nhỏ, Word .docx hiện nội dung; loại khác (Excel, .doc cũ, SVG/HTML…) hiện tên + «Tải về». File hợp đồng chính («Xem hợp đồng gốc») và hồ sơ duyệt (CR-144) dùng cùng bộ hiển thị. pdf.js và docx-preview chỉ nạp khi mở hộp (chunk `viewer-*`); worker pdf.js đóng gói cục bộ, không CDN.
Công ty bật ký trên tài liệu thì bảng có thêm tệp chính (dòng đầu «Hợp đồng chính») và các cột Cần ký, Chỗ ký, Tình trạng; công ty tắt thì giữ như cũ.
Khi Bên A đã ký đủ và còn chờ đối tác, mọi người xem HĐ thấy thẻ «Chờ đối tác <tên> ký» kèm trạng thái link; người ký đã ký hết ô thấy «Bạn đã ký xong» (nguồn: fix-cr182-wait).
Khi mọi tệp cần ký đã ký đủ (cả Bên B) thì đầu trang HĐ ghi «Đã ký» thay «Đã duyệt xong» (nguồn: fix-cr182-signed-label).
- Kịch bản: thêm .docx ⇒ hiện trong khối, có link tải, rồi gỡ [test: apps/hub-api/src/modules/packs/contracts/adapters/contract-files.int.test.ts » thêm → liệt kê hai nhóm → link tải → gỡ]
- Kịch bản: gom hai nhóm và tính quyền gỡ từng dòng [test: apps/hub-api/src/modules/packs/contracts/domain/contract-files.rules.test.ts » hai nhóm trong một khối]
- Kịch bản: e2e thêm .docx thấy trong khối và tải được [test: thủ công — e2e/contract-files/contract-files.spec.ts viết sẵn, chạy một lần cuối đợt]
- Kịch bản: khi chọn kiểu xem thì chỉ ảnh raster, PDF, .docx xem được; SVG/HTML/.doc/Excel là loại khác; mime chung chung thì dựa đuôi tên [test: apps/workspace-web/src/components/shared/file-viewer/viewer-kind.test.ts » chỉ ảnh raster, PDF và docx xem được] ⚠ Test: file không tồn tại ⚠ Đã đổi tiếp (cr194-txt-view, cr195-postcard-mobile): .txt/.csv/.md/.log cũng xem được ở hộp «Xem» (`TextPane.tsx`), HTML vẫn tải về; xem sht/xem-tep.md
- Kịch bản: khi hồ sơ duyệt hiện tệp thì ảnh/PDF đi qua bộ hiển thị chung, tệp lạ chỉ có «Tải về» [test: apps/workspace-web/src/features/contract-approval/components/EvidenceView.test.tsx » hộp Xem hiện người duyệt và chữ ký ngay, ảnh, PDF và tệp lạ]
- Kịch bản: chunk viewer-* có trần riêng, bundle đầu không tăng [test: apps/workspace-web/scripts/check-bundle.test.ts » CR-149: chunk viewer-* (pdf.js/docx) được 520 KB]
- Kịch bản: e2e bấm «Xem» mở PDF (trang + phóng to) và DOCX (chữ trong tệp) [test: thủ công — e2e/cr149/file-preview.spec.ts viết sẵn, chạy một lần cuối đợt]
- Kịch bản: khi bật ký thì tệp chính là dòng đầu «Hợp đồng chính» [test: apps/workspace-web/src/features/contract-files/components/sign-files.test.tsx » tệp chính là dòng đầu, nhãn «Hợp đồng chính»]
- Kịch bản: khi người dùng không phải người tải lên thì công tắc Cần ký khoá kèm lý do, chỗ ký hiện «Chưa đặt» [test: apps/workspace-web/src/features/contract-files/components/sign-files.test.tsx » công tắc khoá với người không tải lên, chỗ ký «Chưa đặt»]
- Kịch bản: khi tệp đã ký thì hiện «Xem bản đã ký» trỏ tới trang bản đã ký [test: apps/workspace-web/src/features/contract-files/components/sign-files.test.tsx » tệp đã ký ⇒ «Xem bản đã ký» trỏ /contracts/signed/…?file=]
- Kịch bản: tình trạng tệp đúng 5 trạng thái [test: apps/workspace-web/src/features/doc-sign/lib/contract-view.test.ts » Chưa ký (chưa đặt chỗ / chưa ai ký)]
- Kịch bản: khi bật ký, người tải lên bấm được công tắc, người khác thì không [test: apps/workspace-web/src/features/doc-sign/lib/contract-view.test.ts » khoá với người không tải lên]
- Kịch bản: dải người ký ghi Đã ký / n chỗ / Chưa có chỗ [test: apps/workspace-web/src/features/doc-sign/lib/contract-view.test.ts » chip: Đã ký / n chỗ / Chưa có chỗ]
- Kịch bản: Gửi duyệt khoá kèm lý do khi thiếu tệp cần ký hoặc chỗ ký [test: apps/workspace-web/src/features/contract-review/lib/head-rule.test.ts » nút chính khoá kèm câu lý do ký]
- Kịch bản: hành trình sale chuẩn bị chỗ ký, gửi, người khác ký rồi duyệt [test: e2e/cr181/contract-page-sign.spec.ts » người duyệt (khác người tạo): «Đạt» khoá tới khi ký đủ, không còn ô vẽ tay]
- Kịch bản: khi người xem không phải người ký và Bên A đã ký đủ thì không hiện «Chờ người ký A» [test: apps/workspace-web/src/features/doc-sign/lib/contract-view.test.ts » sale (NOT_SIGNER) khi Bên A đã ký đủ ⇒ KHÔNG là 'other' (không «Chờ Giám đốc ký»)]
- Kịch bản: khi Bên A chưa ký đủ thì vẫn chờ người ký A [test: apps/workspace-web/src/features/doc-sign/lib/contract-view.test.ts » A chưa ký đủ ⇒ vẫn 'other']
- Kịch bản: khi người ký đã ký hết ô mà lượt còn mở thì báo đã ký xong [test: apps/workspace-web/src/features/doc-sign/lib/contract-view.test.ts » giám đốc đã ký hết ô mà lượt còn allowed ⇒ myProgress ready, có ô ⇒ dùng để báo «đã ký xong»]
- Kịch bản: nhãn chờ nói đối tác khi Bên A xong, nói người ký A khi còn ô [test: apps/workspace-web/src/features/doc-sign/lib/contract-view.test.ts » nhãn chờ: có đối tác ⇒ «partner», còn người ký A ⇒ «signer»]
- Kịch bản: khi cả Bên A và Bên B đã ký thì HĐ là «Đã ký» [test: apps/workspace-web/src/features/doc-sign/lib/contract-view.test.ts » Bên A + Bên B đã ký ⇒ true]
- Kịch bản: khi còn chờ đối tác thì chưa là «Đã ký» [test: apps/workspace-web/src/features/doc-sign/lib/contract-view.test.ts » còn chờ đối tác ⇒ false, Bên A chưa ký ⇒ false]
- Kịch bản: khi không có tệp cần ký hoặc công ty tắt thì nhãn như cũ [test: apps/workspace-web/src/features/doc-sign/lib/contract-view.test.ts » không có tệp cần ký, hoặc công ty tắt ⇒ false (nhãn như cũ)]
- Kịch bản: chip trạng thái ghi «Đã ký» khi đã ký đủ, «Đã duyệt xong» khi không [test: apps/workspace-web/src/features/contract-shared/components/chips-signed.test.tsx » done + signed ⇒ «Đã ký»]

#### Yêu cầu: Ai thêm/gỡ; từ chối nói rõ định dạng và số lượng
Xem = xem được HĐ. Thêm = người có quyền sửa HĐ. Gỡ = người có quyền sửa hoặc chính người đã thêm. Định dạng ngoài danh sách bị từ chối bằng câu nêu định dạng nhận được; tối đa 20 tệp/HĐ.
- Kịch bản: đuôi lạ, không quyền sửa, đủ 20 tệp [test: apps/hub-api/src/modules/packs/contracts/adapters/contract-files.int.test.ts » đuôi lạ ⇒ file_type]
- Kịch bản: .doc bị từ chối, .docx nhận [test: apps/hub-api/src/modules/packs/contracts/domain/contract-files.rules.test.ts » mimeByName]

#### Yêu cầu: Không thấy được từ công ty khác
Bảng tệp kèm chặn đọc chéo công ty bằng RLS.
- Kịch bản: công ty khác không thấy/thêm/gỡ/lấy link [test: apps/hub-api/src/modules/packs/contracts/adapters/contract-files.int.test.ts » chặn đọc chéo công ty]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d2) — lát: cr149-file-preview, fix-review-r1, fix-review-r2, cr154-lock-attachments

#### Yêu cầu: Xem tệp Word không chạy được nội dung độc hại (nguồn: fix-review-r1)
Tệp .docx do người khác tải lên được dựng thành HTML trong khung `iframe sandbox` rỗng (không script, không cùng origin); liên kết chỉ giữ http(s), mailto, `#`.
- Kịch bản: khi tệp Word có liên kết javascript: thì liên kết bị gỡ, liên kết https giữ và mở tab mới an toàn [test: apps/workspace-web/src/components/shared/file-viewer/docx-safe.test.tsx » liên kết javascript: bị gỡ href]
- Kịch bản: khi mở tệp Word thì khung xem là iframe sandbox không allow-scripts và không allow-same-origin [test: apps/workspace-web/src/components/shared/file-viewer/docx-safe.test.tsx » iframe sandbox rỗng] ⚠ Test: tiêu đề không còn trong file

#### Yêu cầu: Xem tệp Word mở được liên kết https ở tab mới, phần kiểu dáng cũng sạch (nguồn: fix-review-r2)
Khung xem Word là iframe sandbox chỉ cho mở cửa sổ mới (không script, không cùng origin); liên kết https mở tab mới. Phần kiểu dáng của tài liệu chỉ lấy văn bản của thẻ style, ký tự `<` bị thoát nên không thể chèn HTML.
- Kịch bản: khi mở tệp Word thì khung có allow-popups, không allow-scripts, không allow-same-origin [test: apps/workspace-web/src/components/shared/file-viewer/docx-safe.test.tsx » iframe sandbox chỉ allow-popups (+ escape): không allow-scripts, không allow-same-origin]
- Kịch bản: khi kiểu dáng của tài liệu cố đóng thẻ style để chèn script thì bị thoát [test: apps/workspace-web/src/components/shared/file-viewer/docx-safe.test.tsx » CSS cố đóng thẻ để chèn HTML/script: mọi `<` bị thoát ⇒ không thể thoát khỏi <style>]

#### Yêu cầu: Tệp kèm chỉ thêm/gỡ được khi HĐ còn Nháp (nguồn: cr154-lock-attachments)
HĐ ở bất kỳ trạng thái khác Nháp (đang duyệt, đã ký, từ chối…) là đang khoá: thêm hoặc gỡ tệp kèm trả 409 `CONTRACT_NOT_DRAFT`, kể cả quản trị. Danh sách tệp trả `locked`, `can_add=false`, `can_remove=false`; xem và tải vẫn được. Màn «Tài liệu kèm» chỉ ẩn nút Thêm/Gỡ (không câu giải thích; trống thì một EmptyState duy nhất). CR-154b: khung «Diễn biến» của HĐ nguyên tắc không hiện khi trống và không thêm được; cột phải trống thì Thông tin full width. Luật ở MỘT chỗ (`isContractFilesLocked`); kiểm cùng giao dịch với ghi (câu ghi lọc `status='draft'`).
- Kịch bản: khi HĐ nháp thì người được giao (không phải người tạo) thêm/gỡ được; khi đang duyệt, đã ký, từ chối thì thêm/gỡ bị từ chối (locked → 409), xem/link vẫn được [test: apps/hub-api/src/modules/packs/contracts/adapters/contract-files.int.test.ts » nháp cho người được giao thêm gỡ, ngoài nháp thì khoá nhưng vẫn xem được]
- Kịch bản: khi HĐ rời Nháp giữa lúc đưa tệp lên thì câu ghi từ chối, byte vừa đưa lên bị gỡ [test: apps/hub-api/src/modules/packs/contracts/adapters/contract-files.int.test.ts » đua: HĐ rời Nháp]
- Kịch bản: khi trạng thái khác Nháp thì luật thuần không cho gắn/gỡ kể cả quản trị [test: apps/hub-api/src/modules/packs/contracts/domain/contract-files.rules.test.ts » CR-154 khoá tệp kèm]
- Kịch bản: khi HĐ đang duyệt thì UI chỉ ẩn nút Thêm tệp, không có câu giải thích khoá, và khi không có tệp chỉ hiện một trạng thái trống [test: e2e/contracts-web/cr154-lock-attachments.cw.ts » HĐ đang duyệt: ẩn nút Thêm tệp và chỉ một trạng thái trống]
- Kịch bản: khi HĐ không có mốc và không có lưu ý thì cột phải ẩn và khối Thông tin chiếm full chiều ngang trên desktop, mobile giữ nguyên [test: e2e/contracts-web/cr154-lock-attachments.cw.ts » HĐ không có mốc và không có lưu ý: khối Thông tin chiếm full chiều ngang (desktop)]
Không thuộc luật này: tệp bằng chứng duyệt / bước Ký (CR-141 tải bản đã ký) — đi đường khác (`approval.routes`, `cks/signed.routes`), giữ nguyên.

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d4) — lát: s13-sign-contract-ui, fix-cr181-uat, fix-cr181-uat2

#### Yêu cầu: Trang hợp đồng ở bước Ký trên tài liệu (nguồn: fix-cr181-uat)
Khi bước Ký đang mở dùng «Ký trên tài liệu», trang hợp đồng không hiện khối «Ký số / Tải lên bản đã ký» cũ. Người có lượt thấy thẻ «Ký hợp đồng» với «Mở và ký»; người ký công ty khác thấy «Chờ <tên người ký> ký».
- Kịch bản: khi người có lượt ký ở bước Ký thì thẻ Mở và ký hiện và khối ký cũ ẩn [test: apps/workspace-web/src/features/doc-sign/lib/contract-view.test.ts » signStepOf: có lượt ký ⇒ mine, không phải người ký ⇒ other, bước khác ⇒ null]
- Kịch bản: khi người ký còn chỗ chưa ký thì dòng chờ nói đích danh tên họ [test: apps/workspace-web/src/features/doc-sign/lib/contract-view.test.ts » nhóm không có thành viên ⇒ vẫn tên nhóm, người đã ký hết không còn trong «chờ»]

#### Yêu cầu: Người ký kiểu nhóm nói đích danh thành viên (nguồn: fix-cr181-uat)
Phiên ký trả thêm `members: [{id, name}]` cho người ký kiểu nhóm. Chip người ký, nhãn chỗ ký «Chờ … ký» và dòng «Người ký:» của bước Ký hiện tên thành viên (một người ⇒ tên đầy đủ; nhiều người ⇒ «Hùng, Mai»; dòng bước Ký thêm tên nhóm phía trước).
- Kịch bản: khi nhóm ký có hai thành viên thì nhãn chỗ ký là «Hùng, Mai» [test: apps/hub-api/src/modules/packs/contracts/application/sign-doc.members.test.ts » signer nhóm mang members, nhãn chỗ ký = tên người, không còn «Đại diện …»]
- Kịch bản: khi nhóm chưa có thành viên thì giữ nhãn đã lưu [test: apps/hub-api/src/modules/packs/contracts/application/sign-doc.members.test.ts » nhóm chưa có thành viên ⇒ giữ nhãn đã lưu]
- Kịch bản: khi bước Ký có người ký là nhóm thì dòng người ký ghi nhóm và tên thành viên từ dữ liệu thật [test: apps/hub-api/src/modules/processes/runs/pack-runs-members.int.test.ts » «<nhóm>: <tên thành viên>», nhóm không ai ⇒ chỉ tên nhóm, người ⇒ tên người]

#### Yêu cầu: Tự đặt chỗ ký theo ĐẠI DIỆN BÊN A/B (nguồn: fix-cr181-uat)
Ô ký đặt ngay dưới dòng «(Ký, ghi rõ họ tên)» của cùng cột nếu có, không đè chữ; không có dòng đó thì giữ vị trí mặc định. Bên B chỉ có khi đối tác có liên hệ có email (sổ đối tác).
- Kịch bản: khi trang cuối có hai cụm ĐẠI DIỆN BÊN A và BÊN B kèm dòng chú thích thì cả hai ô nằm dưới dòng chú thích [test: apps/workspace-web/src/features/doc-sign/lib/doc-sign-lib.test.ts » fix-cr181-uat · lỗi 3 · có dòng «(Ký, ghi rõ họ tên)» ⇒ ô nằm dưới dòng đó, cả Bên A lẫn Bên B]
- Kịch bản: khi dòng chú thích thuộc cột khác thì không dùng [test: apps/workspace-web/src/features/doc-sign/lib/doc-sign-lib.test.ts » dòng chú thích của cột khác (lệch ngang xa) không bị nhận nhầm]

#### Yêu cầu: Dữ liệu mẫu UAT ký trên tài liệu (nguồn: fix-cr181-uat)
Seed bảo đảm: giám đốc demo thuộc nhóm người ký; hợp đồng mẫu là tệp chính (mặc định «Cần ký»); đối tác có liên hệ có email (Bên B).
- Kịch bản: khi HĐ mẫu có hợp đồng là tệp kèm và đối tác chưa có liên hệ thì seed chỉ sửa hai chỗ đó [test: tools/scripts/src/seed-cr181-sign.data.test.ts » HĐ nháp đã có 2 tệp nhưng hợp đồng đang là tệp kèm, đối tác chưa có liên hệ ⇒ chỉ sửa hai chỗ đó]
- Kịch bản: khi giám đốc chưa thuộc nhóm người ký thì thêm vào [test: tools/scripts/src/seed-cr181-sign.data.test.ts » giám đốc demo chưa thuộc nhóm người ký ⇒ thêm, có rồi ⇒ bỏ qua]

#### Yêu cầu: Trang hợp đồng sau khi Bên A ký (nguồn: fix-cr181-uat2)
Công ty bật ký trên tài liệu và hợp đồng có tệp cần ký ⇒ trang hợp đồng không hiện khối «Ký số / Gửi ký» cũ ở mọi trạng thái. Bên A ký đủ mà Bên B chưa ký ⇒ thẻ «Bên A đã ký đủ. Chờ <tên liên hệ> (Bên B) ký …» kèm «Xem bản đã ký».
- Kịch bản: khi Bên A ký đủ và còn chỗ Bên B thì có tên liên hệ và bản đã ký [test: apps/workspace-web/src/features/doc-sign/lib/contract-view.test.ts » A ký đủ + còn chỗ Bên B ⇒ nói tên liên hệ và trỏ tới bản đã ký]
- Kịch bản: khi bật ký trên tài liệu và có tệp cần ký thì khối ký số cũ ẩn [test: apps/workspace-web/src/features/doc-sign/lib/contract-view.test.ts » khối ký số cũ ẩn khi công ty bật + có tệp cần ký (mọi trạng thái), tắt hoặc không tệp ⇒ hiện]
- Kịch bản: khi HĐ Nháp có thẻ Chuẩn bị chỗ ký thì không nói lý do chặn hai lần [test: apps/workspace-web/src/features/doc-sign/lib/contract-view.test.ts » thẻ Chuẩn bị chỗ ký (có danh sách kiểm tra) chỉ khi Nháp + chế độ chuẩn bị]

#### Yêu cầu: Người ký nói bằng họ tên đầy đủ (nguồn: fix-cr181-uat2)
Chip, nhãn chỗ ký và dòng «Người ký:» của bước Ký dùng họ tên đầy đủ, nhiều người cách dấu phẩy (thay cho tên gọi).
- Kịch bản: khi nhóm ký có hai thành viên thì nhãn là hai họ tên đầy đủ [test: apps/hub-api/src/modules/packs/contracts/application/sign-doc.members.test.ts » signer nhóm mang members, nhãn chỗ ký = tên người, không còn «Đại diện …»]

#### Yêu cầu: Tự đặt chỗ ký cách dòng chú thích (nguồn: fix-cr181-uat2)
Ô đặt cách dòng «(Ký, ghi rõ họ tên)» 10pt để nhãn ô không chạm dòng.
- Kịch bản: khi có dòng chú thích thì đỉnh ô thấp hơn dòng 10pt [test: apps/workspace-web/src/features/doc-sign/lib/doc-sign-lib.test.ts » fix-cr181-uat · lỗi 3 · có dòng «(Ký, ghi rõ họ tên)» ⇒ ô nằm dưới dòng đó, cả Bên A lẫn Bên B]
