# Hồ sơ file của hợp đồng (CR-135)

Cập nhật: 2026-12-01 · Nguồn: cr135c-file-record (đợt gop-2026-12-01-d1).

#### Yêu cầu: Mỗi file của hợp đồng có «Hồ sơ» cho biết ai đã duyệt và đã ký chưa (nguồn: cr135c-file-record)
File chính (HĐ và từng phiên bản), tệp gắn vào hợp đồng và tệp kèm bước duyệt đều có nút «Hồ sơ» mở ngăn bên phải gồm: thông tin file (tên, loại, người tải, lúc tải, phiên bản hợp đồng), các bước duyệt của phiên bản đó (ai, lúc nào, quyết định, ý kiến, chữ ký/tệp bằng chứng — dùng lại «Hồ sơ duyệt»), trạng thái ký của từng bên kèm nút tải bản đã ký, và tệp kèm là bằng chứng của bước nào. Hợp đồng không ký số ghi «Không ký số — xác nhận bằng bằng chứng duyệt ở trên».
- Kịch bản: gom tệp là bằng chứng của bước nào, khối ký và loại tệp từ dữ liệu có sẵn [test: apps/workspace-web/src/features/contract-file-record/lib/file-record.test.ts » hồ sơ file]
- Kịch bản: bấm «Hồ sơ» ở file chính của hợp đồng đã duyệt thấy người duyệt và trạng thái ký; bấm ở tệp kèm thấy cùng hồ sơ kèm bước mà tệp làm bằng chứng [test: thủ công — chụp ảnh UAT out6 (Hồ sơ file chính, Hồ sơ tệp kèm), e2e chạy một lần cuối đợt]
