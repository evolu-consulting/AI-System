# Sổ Hợp Tác · Xem tệp văn bản thuần (CR-194)

Cập nhật: 2026-12-01 · Nguồn: cr194-txt-view (đợt gop-2026-12-01-d7).

#### Yêu cầu: Xem tệp văn bản thuần trong hộp «Xem» (nguồn: cr194-txt-view)
Tệp .txt/.csv/.md/.log mở được trong hộp «Xem»: hiện chữ, giữ xuống dòng, cuộn, phông đơn cách; chỉ 1 MB đầu, lớn hơn thì có ghi chú và nút «Tải về».
- Kịch bản: khi mở tệp .txt thì thấy chữ nguyên văn, thẻ HTML không được dựng [test: e2e/cr149/txt-preview.spec.ts » Xem tệp .txt trong hộp: hiện chữ, giữ xuống dòng, có Tải về]
- Kịch bản: khi tệp > 1 MB thì chỉ đọc 1 MB đầu và báo cắt [test: apps/workspace-web/src/components/shared/file-viewer/text-head.test.ts » tệp > 1 MB: chỉ lấy 1 MB đầu, truncated = true, không sinh ký tự lỗi ở đuôi] ⚠ Test: file không tồn tại
- Kịch bản: khi chọn kiểu xem theo mime/đuôi thì văn bản ⇒ text, HTML vẫn tải về [test: apps/workspace-web/src/components/shared/file-viewer/viewer-kind.test.ts » text/plain, csv, markdown và đuôi .txt/.csv/.md/.log ⇒ text, HTML vẫn là other] ⚠ Test: file không tồn tại
