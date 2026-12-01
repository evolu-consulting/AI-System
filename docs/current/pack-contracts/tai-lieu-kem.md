# Tài liệu kèm của hợp đồng (CR-133)

Nguồn: lát cr133-attach (gộp 2026-11-12). Code: `H/adapters/contract-files*`, migration `MG` 0106; web chi tiết HĐ. File chính vẫn theo luật PDF khi công ty bật ký số.

#### Yêu cầu: Một khối «Tài liệu kèm» cho mọi tệp ngoài file chính (nguồn: cr149-file-preview)
Hai nhóm trong một chỗ: tệp gắn thẳng vào HĐ (Word, Excel, ảnh… theo danh sách nhận được; thêm/gỡ/xem/tải) và tệp kèm các bước duyệt (chỉ đọc, ghi rõ khi nào được kèm). Không đem đi ký.
CR-149 · Mỗi dòng (tệp gắn vào HĐ và tệp kèm bước duyệt) có MỘT nút «Xem» mở hộp xem chung: tên tệp, cỡ, lúc tải lên, «Tải về»; ảnh hiện ảnh, PDF cuộn trang + phóng to/thu nhỏ, Word .docx hiện nội dung; loại khác (Excel, .doc cũ, SVG/HTML…) hiện tên + «Tải về». File hợp đồng chính («Xem hợp đồng gốc») và hồ sơ duyệt (CR-144) dùng cùng bộ hiển thị. pdf.js và docx-preview chỉ nạp khi mở hộp (chunk `viewer-*`); worker pdf.js đóng gói cục bộ, không CDN.
- Kịch bản: thêm .docx ⇒ hiện trong khối, có link tải, rồi gỡ [test: apps/hub-api/src/modules/packs/contracts/adapters/contract-files.int.test.ts » thêm → liệt kê hai nhóm → link tải → gỡ]
- Kịch bản: gom hai nhóm và tính quyền gỡ từng dòng [test: apps/hub-api/src/modules/packs/contracts/domain/contract-files.rules.test.ts » hai nhóm trong một khối]
- Kịch bản: e2e thêm .docx thấy trong khối và tải được [test: thủ công — e2e/contract-files/contract-files.spec.ts viết sẵn, chạy một lần cuối đợt]
- Kịch bản: khi chọn kiểu xem thì chỉ ảnh raster, PDF, .docx xem được; SVG/HTML/.doc/Excel là loại khác; mime chung chung thì dựa đuôi tên [test: apps/workspace-web/src/components/shared/file-viewer/viewer-kind.test.ts » chỉ ảnh raster, PDF và docx xem được] ⚠ Test: file không tồn tại
- Kịch bản: khi hồ sơ duyệt hiện tệp thì ảnh/PDF đi qua bộ hiển thị chung, tệp lạ chỉ có «Tải về» [test: apps/workspace-web/src/features/contract-approval/components/EvidenceView.test.tsx » hộp Xem hiện người duyệt và chữ ký ngay, ảnh, PDF và tệp lạ]
- Kịch bản: chunk viewer-* có trần riêng, bundle đầu không tăng [test: apps/workspace-web/scripts/check-bundle.test.ts » CR-149: chunk viewer-* (pdf.js/docx) được 520 KB]
- Kịch bản: e2e bấm «Xem» mở PDF (trang + phóng to) và DOCX (chữ trong tệp) [test: thủ công — e2e/cr149/file-preview.spec.ts viết sẵn, chạy một lần cuối đợt]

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
