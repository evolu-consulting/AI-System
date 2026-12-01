# gui doi tac xoa cong ty

Cập nhật: 2026-11-08 · Nguồn: CR-125.

## CR-125 · Delta gộp 2026-11-08 (đợt cr125-docs-sync)

#### Yêu cầu: Xoá công ty giữ lịch sử của công ty còn lại, ẩn danh bên bị xoá (nguồn: cr125-fix-int-db)
Khi `tenant-purge` xoá một công ty, hộp thư/liên kết/nhật ký email đối tác (hub.partner_mailbox, partner_links, partner_email_events) mà công ty là MỘT bên KHÔNG bị xoá: id của bên bị xoá đổi thành id giả (tombstone), tên/MST/bản chia sẻ/tệp/lý do/bằng chứng/email của nó bị xoá sạch; bản sao phía công ty còn lại (contracts.partner_inbox, partner_sends) đổi tên thành «Công ty đã xoá» (màn hình dịch qua khoá i18n `contracts.partner.deletedCompany`). Dòng chỉ bị xoá khi không còn bên nào giữ lịch sử: bên kia cũng đã xoá, kênh email/ghi tay (bên kia không phải công ty), lần gửi chưa tới tay bên kia (held, sent), lời mời nối chưa chấp nhận. Tên bên bị xoá còn trong dữ liệu khác của công ty còn lại (tiêu đề HĐ nhận, lịch sử HĐ, chuông) cũng được thay; admin.audit_log không sửa. Lần gửi chưa giao mà bên kia đã có bản sao thì giữ (ẩn danh) để bản sao còn hộp thư hợp lệ. Id tombstone bị chặn làm tenant thật bằng CHECK admin 0040. Không đổi cấu trúc bảng đối tác.
- Kịch bản: khi xoá A thì B vẫn thấy luồng thư với tên «Công ty đã xoá» và không còn dữ liệu của A; xoá nốt B thì hết dòng [test: tools/scripts/src/tenant-purge.partner.int.test.ts » xoá A giữ lịch sử của B và ẩn danh A thành «Công ty đã xoá»]
- Kịch bản: khi xoá A thì dữ liệu khác của B (tiêu đề, lịch sử HĐ, chuông, audit) không còn tên A và mọi bản sao của B còn trỏ hộp thư tồn tại [test: tools/scripts/src/tenant-purge.partner.int.test.ts » xoá A giữ lịch sử của B và ẩn danh A thành «Công ty đã xoá»]
- Kịch bản: khi chèn tenant mang id tombstone thì bị CHECK chặn [test: tools/scripts/src/tenant-purge.partner.int.test.ts » id tombstone không dùng được làm tenant thật (CHECK admin 0040)]
- Kịch bản: khi bên gửi/nhận đã bị xoá thì thẻ hiện khoá i18n thay vì chuỗi lưu [test: apps/workspace-web/src/features/partner-inbox/lib/partner-view.test.ts » bên gửi đã bị xoá ⇒ tên hiện bằng khoá i18n «Công ty đã xoá», không phải chuỗi lưu]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d3) — lát: fix-int-batch

#### Yêu cầu: Xoá công ty giữ trò chuyện của công ty còn lại, ẩn danh bên bị xoá (nguồn: fix-int-batch)
Công cụ xoá công ty không xoá luồng trò chuyện hai công ty (CR-161) của công ty còn lại: tin của bên bị xoá ở lại với tên «Công ty đã xoá», không còn id người/công ty, không còn tệp đính kèm; đã-đọc và tệp (cả ở FileBox) của bên bị xoá bị xoá; chuông của bên kia nhắc tên bên bị xoá đổi thành «Công ty đã xoá». Bên kia đã có luồng (tombstone, bên kia) từ lần xoá trước thì luồng được gộp vào đó, không mất tin. Bên kia cũng đã xoá thì luồng bị xoá hẳn.
- Kịch bản: khi xoá công ty A đang có luồng với B thì luồng còn cho B, tin của A ẩn danh, tin của B và đã-đọc của B y nguyên [test: tools/scripts/src/tenant-purge.partner.int.test.ts » CR-161 · trò chuyện] ⚠ Test: tiêu đề không còn trong file
- Kịch bản: khi xoá nốt B (A đã xoá) thì không còn luồng, tin, đã-đọc [test: tools/scripts/src/tenant-purge.partner.int.test.ts » xoá nốt B]
- Kịch bản: khi bên kia đã có luồng với công ty đã xoá khác thì luồng mới gộp vào đó, tin/tệp/đã-đọc của bên kia còn đủ, seq nối tiếp [test: tools/scripts/src/tenant-purge.partner.int.test.ts » GỘP luồng] ⚠ Test: tiêu đề không còn trong file
- Kịch bản: khi xoá công ty thì id FileBox của tệp trò chuyện của nó bị xoá ở kho, tệp của công ty khác không [test: tools/scripts/src/tenant-purge.partner.int.test.ts » tệp trò chuyện của A] ⚠ Test: tiêu đề không còn trong file
- Kịch bản: khi xoá công ty thì chuông cc.* của bên kia nhắc tên nó thành «Công ty đã xoá» [test: tools/scripts/src/tenant-purge.partner.int.test.ts » chuông cc.*]
