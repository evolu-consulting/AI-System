# Thẻ người của công ty đã kết nối (CR-191)

Cập nhật: 2026-12-01 · Nguồn: cr191-cross-person-card (đợt gop-2026-12-01-d6).

#### Yêu cầu: Thẻ người công ty đã kết nối chỉ gồm tên, chức vụ, ảnh, công ty (nguồn: cr191-cross-person-card)
Người nội bộ xem được họ tên, chức vụ, ảnh đại diện và tên công ty của nhân viên công ty ĐÃ KẾT NỐI (hai chiều, không chặn); không có email, điện thoại hay thông tin khác. Công ty chưa kết nối, đã ngắt, một chiều, bị chặn, người dùng ngoài của công ty đó hoặc mã lạ đều bị bỏ qua, không báo lỗi. Người gọi là người dùng ngoài không nhận thẻ chéo công ty.
- Kịch bản: khi công ty đã kết nối thì thẻ có ảnh, tên, chức vụ, tên công ty [test: apps/hub-api/src/modules/people/people-cross.int.test.ts » người công ty ĐÃ KẾT NỐI ⇒ có ảnh, họ tên, chức vụ, tên công ty (ưu tiên tên pháp lý), N2 · người xem không phải chủ ảnh]
- Kịch bản: khi công ty chưa kết nối, một chiều, người ngoài hoặc mã lạ thì bị bỏ qua [test: apps/hub-api/src/modules/people/people-cross.int.test.ts » công ty chưa kết nối / một chiều / người dùng ngoài của công ty kết nối / id lạ ⇒ bỏ qua, không lỗi, không lộ]
- Kịch bản: khi người cùng công ty thì giữ luật cũ, không có tên công ty [test: apps/hub-api/src/modules/people/people-cross.int.test.ts » người cùng công ty vẫn theo luật cũ (không có company_name), người ngoài của chính mình vẫn thấy]
- Kịch bản: khi ngắt hoặc chặn kết nối thì mất ngay, nối lại thì hiện lại [test: apps/hub-api/src/modules/people/people-cross.int.test.ts » ngắt kết nối hoặc bị chặn ⇒ mất ngay, nối lại ⇒ hiện lại (không cache)]
- Kịch bản: khi người gọi là người dùng ngoài thì không có thẻ chéo công ty [test: apps/hub-api/src/modules/people/people-cross.int.test.ts » người gọi là người dùng ngoài (token hoặc DB) ⇒ không có thẻ chéo công ty]
- Kịch bản: khi đọc thẻ chéo công ty thì không có email hoặc điện thoại [test: apps/hub-api/src/modules/people/people-cross.int.test.ts » chỉ trả họ tên, chức vụ, ảnh, tên công ty — KHÔNG email/điện thoại/cột khác]
- Kịch bản: khi người được tra hoặc người gọi bị khoá hay ngừng thì không có thẻ chéo [test: apps/hub-api/src/modules/people/people-cross.int.test.ts » người bị khoá hoặc ngừng không có trong kết quả, người gọi bị khoá cũng không nhận thẻ chéo]
- Kịch bản: khi đọc lô 50 người thì chỉ một câu SQL [test: apps/hub-api/src/modules/people/people-cross.int.test.ts » perf · MỘT câu SQL cho cả lô 50 id, p95 in số thật]
