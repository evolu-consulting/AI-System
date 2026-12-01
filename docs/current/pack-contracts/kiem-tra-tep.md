# Kiểm tra tệp với mọi giấy tờ đã ký (CR-188)

Cập nhật: 2026-12-01 · Nguồn: cr188-verify-file-all (đợt gop-2026-12-01-d6).

#### Yêu cầu: Kiểm tra tệp (nguồn: cr188-verify-file-all)
Người dùng tải một tệp lên «Kiểm tra tệp» (nút trên danh sách HĐ hoặc «⋯» của một HĐ); máy chủ băm sha256 (không lưu tệp) và so với MỌI giấy tờ đã ký của công ty mình (HĐ, phụ lục, giấy tờ khác, mọi phiên bản đã ký); tệp gốc chưa ký không tính; không bao giờ so với công ty khác. Khớp giấy tờ người dùng không có quyền xem ⇒ chỉ báo «Khớp một giấy tờ đã ký của công ty», không chi tiết, không nút mở (cùng hình dạng phản hồi).
- Kịch bản: khi tệp trùng bản đã ký thì báo khớp kèm HĐ, loại, mã kiểm tra, người ký [test: apps/hub-api/src/modules/packs/contracts/adapters/verify-file.int.test.ts » khớp bản đã ký ⇒ HĐ, loại, mã kiểm tra, người ký, bản để mở]
- Kịch bản: khi tệp là phụ lục đã ký thì khớp với loại phụ lục [test: apps/hub-api/src/modules/packs/contracts/adapters/verify-file.int.test.ts » khớp phụ lục đã ký ⇒ loại «phụ lục»]
- Kịch bản: khi tệp là phiên bản cũ đã ký thì vẫn khớp [test: apps/hub-api/src/modules/packs/contracts/adapters/verify-file.int.test.ts » khớp phiên bản cũ đã ký (không phải bản mới nhất) ⇒ vẫn khớp]
- Kịch bản: khi tệp là bản gốc chưa ký thì không khớp [test: apps/hub-api/src/modules/packs/contracts/adapters/verify-file.int.test.ts » tệp gốc chưa ký ⇒ không khớp (Q3)]
- Kịch bản: khi tệp bị sửa một byte thì không khớp [test: apps/hub-api/src/modules/packs/contracts/adapters/verify-file.int.test.ts » tệp sửa 1 byte ⇒ không khớp]
- Kịch bản: khi khớp HĐ người gọi không có quyền xem thì chỉ báo khớp, không chi tiết [test: apps/hub-api/src/modules/packs/contracts/adapters/verify-file.int.test.ts » khớp HĐ không có quyền xem ⇒ chỉ «khớp», không chi tiết, cùng hình dạng]
- Kịch bản: khi HĐ được giao cho người khác người tạo thì người được giao thấy chi tiết, người tạo bị che [test: apps/hub-api/src/modules/packs/contracts/adapters/verify-file.int.test.ts » N2 · người được giao (≠ người tạo) thấy chi tiết, người tạo không còn là chủ ⇒ bị che]
- Kịch bản: khi mở từ một HĐ mà tệp khớp HĐ khác thì báo «bản đã ký của HĐ khác» [test: apps/hub-api/src/modules/packs/contracts/adapters/verify-file.int.test.ts » mở từ HĐ này mà khớp HĐ khác ⇒ other=true, khớp chính HĐ đó ⇒ other=false]
- Kịch bản: khi tệp thuộc công ty khác thì không khớp [test: apps/hub-api/src/modules/packs/contracts/adapters/verify-file.int.test.ts » khác công ty ⇒ không khớp (cả hai chiều)]
- Kịch bản: khi chọn kết quả thì (a)(a')(b)(c) đúng luật [test: apps/hub-api/src/modules/packs/contracts/domain/verify-file.rules.test.ts » (a') khớp mà không quyền ⇒ chỉ match, mọi chi tiết null, không rò id]
- Kịch bản: khi khớp thì màn hiện nút Mở hợp đồng; thanh bên không còn mục [test: e2e/contracts-web/cr188-verify.cw.ts » kiểm tra tệp: khớp + có quyền ⇒ HĐ, loại, đối tác, giờ ký, nút Mở hợp đồng]
