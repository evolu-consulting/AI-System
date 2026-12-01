# Chi tiết hợp đồng: dòng thông tin, avatar người phụ trách và người ký (CR-184)

Cập nhật: 2026-12-01 · Nguồn: cr184-avatar (đợt gop-2026-12-01-d4).

#### Yêu cầu: Dòng thông tin đầu trang hợp đồng căn giữa dọc, «Phụ trách» là avatar (nguồn: cr184-avatar)
Nhãn, huy hiệu và ô «Phụ trách» cùng một đường giữa. Ô «Phụ trách» chỉ hiện avatar người phụ trách (thiếu ảnh ⇒ chữ cái đầu); rê chuột, focus bàn phím hoặc chạm giữ hiện «Phụ trách: <họ tên>». Mở ô chọn: mỗi dòng avatar + họ tên (+ chức vụ). Quyền đổi người và API giữ nguyên.
- Kịch bản: khi xem HĐ không có quyền ghi thì chỉ thấy avatar kèm tooltip «Phụ trách: <họ tên>» và không có nút chọn [test: apps/workspace-web/src/features/contract-review/components/OwnerRow.test.tsx » chỉ đọc: avatar + tooltip, không có nút chọn]
- Kịch bản: khi có quyền ghi thì nút mở danh sách có nhãn «Phụ trách: <họ tên>» và vùng bấm 44px trên điện thoại [test: apps/workspace-web/src/features/contract-review/components/OwnerRow.test.tsx » có quyền ghi: nút mở danh sách mang nhãn «Phụ trách: tên», vùng bấm 44px trên điện thoại] ⚠ Test: tiêu đề không còn trong file

#### Yêu cầu: Dải người ký là avatar có viền theo bên (nguồn: cr184-avatar)
Mỗi người ký một avatar viền tím (Bên A) / cam (Bên B); tooltip «<họ tên> · Bên A · n chỗ ký» hoặc «Đã ký»; đã ký có dấu ✓ nhỏ trên avatar. Người ký nhóm: một avatar mỗi thành viên, tooltip liệt kê tên.
- Kịch bản: khi người ký đã ký thì avatar có dấu ✓ và tooltip ghi «Đã ký» [test: apps/workspace-web/src/features/doc-sign/components/contract/SignersStrip.test.tsx » đã ký có dấu ✓, chưa ký không có]
- Kịch bản: khi người ký là nhóm thì hiện một avatar mỗi thành viên [test: apps/workspace-web/src/features/doc-sign/components/contract/SignersStrip.test.tsx » nhóm: một avatar mỗi thành viên, tooltip liệt kê tên] ⚠ Test: tiêu đề không còn trong file
