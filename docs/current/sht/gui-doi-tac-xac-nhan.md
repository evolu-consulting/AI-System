# Node «Gửi đối tác xác nhận» tạo lần gửi và tự chọn kênh

Cập nhật: 2026-11-08 · Nguồn: CR-124/125.

## CR-124/125 · Delta gộp 2026-11-08 (đợt cr124-cr125)

#### Yêu cầu: Node «Gửi đối tác xác nhận» tạo lần gửi và tự chọn kênh (nguồn: cr124-q3-partner-send)
Một node, tool gửi chạy trong tx của tenant gửi, tạo đúng một lần gửi mở cho mỗi HĐ; công ty nhận đã nối ⇒ kênh nền tảng, không thì email (có email) hoặc ghi nhận thủ công.
- Kịch bản: khi đối tác trên nền tảng đã nối thì lần gửi đi kênh nền tảng và gọi lại không gửi đôi [test: apps/hub-api/src/modules/packs/contracts/partner-mailbox.int.test.ts » đã nối ⇒ kênh nền tảng]
- Kịch bản: khi đối tác chưa trên nền tảng thì có email ⇒ email, không email ⇒ thủ công [test: apps/hub-api/src/modules/packs/contracts/partner-mailbox.int.test.ts » công ty chưa trên nền tảng + có email ⇒ email]
- Kịch bản: khi chọn kênh theo trạng thái nối thì luật thuần cho đúng kênh và lý do [test: apps/hub-api/src/modules/packs/contracts/domain/partner-send.rules.test.ts » đã nối ⇒ nền tảng]

#### Yêu cầu: Bên nhận có bản ghi riêng và mức quan trọng do bên nhận quyết (nguồn: cr124-q3-partner-send)
Bộ chuyển mở tx trong scope tenant nhận, tạo HĐ nhận `source='partner_inbox'` + `contract.received` cùng tx; mức cuối = max(gợi ý bên gửi, luật theo giá trị); chạy lại không đôi.
- Kịch bản: khi bộ chuyển chạy thì B có HĐ nhận riêng và sự kiện, A không có dòng nào của B, chạy lại không tạo thêm [test: apps/hub-api/src/modules/packs/contracts/partner-mailbox.int.test.ts » bộ chuyển tạo HĐ nhận riêng của B + contract.received]
- Kịch bản: khi nhận lô bất kỳ cỡ thì đúng 4 câu SQL [test: apps/hub-api/src/modules/packs/contracts/adapters/partner-inbox.repo.test.ts » 1 dòng và 100 dòng đều đúng 4 câu]

#### Yêu cầu: Kết thúc flow nhận tự thành câu trả lời; kết quả quay về node chờ (nguồn: cr124-q3-partner-send)
Kết thúc của flow nhận (Đồng ý / Trả lại / Từ chối) gọi `hub.partner_reply`; bộ chuyển đóng lần gửi và bắn `partner.<kết quả>` cho node chờ đúng một lần.
- Kịch bản: khi flow nhận kết thúc Trả lại thì lần gửi đóng và node chờ nhận `partner.returned` một lần [test: apps/hub-api/src/modules/packs/contracts/partner-mailbox.int.test.ts » Kết thúc flow nhận = Trả lại ⇒ lần gửi đóng + tín hiệu partner.returned đúng một lần]
- Kịch bản: khi A gửi lại sau Trả lại thì vòng 2 mang lý do lần trước và không tạo lời mời nối mới [test: apps/hub-api/src/modules/packs/contracts/partner-mailbox.int.test.ts » gửi lại sau Trả lại ⇒ vòng 2]

#### Yêu cầu: Khai báo node và sổ module đủ binding (nguồn: cr124-q3-partner-send)
Node có 4 đầu ra khớp stage chờ; sổ module không báo thiếu binding/tool/cổng/sự kiện.
- Kịch bản: khi đọc khai báo node thì 4 đầu ra khớp stage chờ và cổng cấu hình hợp lệ [test: packages/contracts/src/modules/contracts/partner-send/node.test.ts » đầu ra: mỗi khoá `on` là sự kiện của stage chờ hoặc timeout]
- Kịch bản: khi đủ binding thì sổ module không lỗi, thiếu thì báo đúng mã [test: apps/hub-api/src/modules/packs/contracts/partner-mailbox.mount.test.ts » đủ binding (tool + node + facts/outcome) ⇒ 0 lỗi module cho node gửi đối tác]

#### Yêu cầu: Cách ly tenant cho bảng mới (nguồn: cr124-q3-partner-send)
`contracts.partner_sends` và `contracts.partner_inbox` chỉ thấy trong tenant của mình; gói không đọc thẳng hộp thư.
- Kịch bản: khi tenant B đọc `partner_sends` của A thì 0 dòng [test: apps/hub-api/src/modules/packs/contracts/partner-mailbox.int.test.ts » partner_sends: tenant B không thấy lần gửi của A]
- Kịch bản: khi tenant A đọc `partner_inbox` của B hoặc lấy thư của B thì 0 dòng [test: apps/hub-api/src/modules/packs/contracts/partner-mailbox.int.test.ts » partner_inbox: tenant A không thấy HĐ nhận của B]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d1) — lát: cr126-partner-pick-engine, cr126-partner-pick-perm, cr126-partner-pick-fix2, cr126-partner-pick-fix3, cr126-partner-pick-fix4, cr126-partner-notice

#### Yêu cầu: Chọn đối tác & người nhận trước khi gửi (nguồn: cr126-partner-pick-engine)
Node «Gửi đối tác xác nhận» có bước người làm «Chọn đối tác & người nhận» trước khi gửi; nhóm làm là «Nhóm phụ trách gửi đối tác» chọn ở cấu hình
node; form điền sẵn đối tác + email liên hệ của HĐ, danh sách chọn là đối tác của chính công ty; gửi dùng người nhận đã chọn.
- Kịch bản: khi cấu hình node có nhóm phụ trách thì bước chọn người nhận giao cho đúng nhóm đó [test: packages/contracts/src/modules/node-assignee.test.ts » (a) nhóm cấu hình ở node]
- Kịch bản: khi chưa chọn nhóm phụ trách thì quy trình chưa sẵn sàng với lý do chọn nhóm phụ trách gửi đối tác [test: packages/contracts/src/modules/node-assignee.test.ts » (d) chưa chọn nhóm]
- Kịch bản: khi mở bước chọn thì máy chủ điền sẵn MST và email của HĐ, danh sách chỉ gồm đối tác của công ty [test: apps/hub-api/src/modules/packs/contracts/partner-pick.int.test.ts » điền sẵn]
- Kịch bản: khi người làm chọn người nhận khác thì lần gửi dùng email đã chọn [test: apps/hub-api/src/modules/packs/contracts/partner-pick.int.test.ts » (b) gửi dùng người nhận ĐÃ CHỌN]
- Kịch bản: khi chọn đối tác không thuộc công ty hoặc email sai dạng thì bước gửi lỗi nghiệp vụ và không gửi gì [test: apps/hub-api/src/modules/packs/contracts/partner-pick.int.test.ts » (c) chọn đối tác của công ty khác]

#### Yêu cầu: Điền sẵn và nhóm phụ trách của bước chọn người nhận (nguồn: cr126-partner-pick-perm)
Danh sách đối tác + email điền sẵn chỉ gửi cho người quyết được bước; quy trình đang bật phải có nhóm phụ trách cho bước chọn người nhận.
- Kịch bản: khi người xem lượt không quyết được bước thì không nhận điền sẵn [test: apps/hub-api/src/modules/processes/runs/form-prefill-perm.test.ts » người xem không quyết được]
- Kịch bản: khi người được giao mở bước thì nhận điền sẵn [test: apps/hub-api/src/modules/processes/runs/form-prefill-perm.test.ts » người được giao]
- Kịch bản: khi lưu quy trình đang bật mà chưa chọn nhóm phụ trách thì bị chặn với câu chọn nhóm phụ trách gửi đối tác [test: apps/hub-api/src/modules/processes/runs/form-prefill-perm.test.ts » quy trình BẬT, chưa chọn nhóm]

#### Yêu cầu: Bước chọn người nhận hiện form cho người được giao (nguồn: cr126-partner-pick-fix2)
Khi bước «Chọn đối tác & người nhận» của node Gửi đối tác đang mở, thẻ hiện bước đó như bước điền form (không phải bước tự động).
- Kịch bản: khi form trong node đang mở thì dòng thẻ là bước form có việc, không mang trạng thái node [test: apps/hub-api/src/modules/processes/runs/pack-runs-modules.test.ts » form đang mở]

#### Yêu cầu: Gửi bước chọn đối tác & người nhận (nguồn: cr126-partner-pick-fix3)
Người được giao gửi được đối tác chọn từ danh sách máy chủ cấp; email sai dạng bị từ chối ở máy chủ như ở giao diện.
- Kịch bản: khi chọn đối tác từ danh sách máy chủ cấp và email đúng dạng thì giá trị form hợp lệ [test: apps/hub-api/src/modules/processes/domain/form/form.rules.test.ts » select `options_from`]
- Kịch bản: khi email sai dạng hoặc giá trị chọn rỗng/quá dài thì máy chủ báo lỗi đúng ô [test: apps/hub-api/src/modules/processes/domain/form/form.rules.test.ts » chuỗi rỗng / quá 200 ký tự]

#### Yêu cầu: Kiểm đối tác chọn theo sổ đối tác của công ty (nguồn: cr126-partner-pick-fix4)
Đối tác chọn ở bước chọn người nhận được kiểm theo sổ đối tác của cả công ty, không theo quyền xem của người gửi.
- Kịch bản: khi chế độ xem theo tổ chức và người gửi không phải người thêm đối tác thì vẫn gửi được cho đối tác của công ty [test: apps/hub-api/src/modules/packs/contracts/partner-pick.int.test.ts » (a) chế độ 'org']
- Kịch bản: khi chọn MST đối tác của công ty khác thì bước gửi lỗi và không ghi lần gửi [test: apps/hub-api/src/modules/packs/contracts/partner-pick.int.test.ts » (b) MST đối tác của công ty khác]

#### Yêu cầu: Bên nhận đã trên nền tảng vẫn nhận trong Hộp thư đối tác và được báo bằng một email (nguồn: cr126-partner-notice)
Khi công ty nhận đã trên nền tảng, lần gửi vẫn vào «Hộp thư đối tác» của họ; email người nhận đã chọn được lưu cùng lần gửi và hệ thống gửi đúng MỘT thư báo («<Công ty gửi> gửi hợp đồng <tên> cần anh/chị xác nhận») có nút vào hộp thư đối tác trong app (đăng nhập mới xem và trả lời; không đính hợp đồng, không link trả lời không cần đăng nhập). Gửi lại sau Trả lại (vòng 2) báo thêm đúng một thư. Công ty nhận chưa trên nền tảng vẫn đi kênh email như cũ.
- Kịch bản: khi gửi cho công ty đã nối thì dòng hộp thư có email người chọn và tên công ty gửi [test: apps/hub-api/src/modules/packs/contracts/partner-notice.int.test.ts » nền tảng ⇒ dòng tới B có to_email = người nhận đã chọn và tên công ty gửi, gửi lại không thêm dòng]
- Kịch bản: khi gửi lại sau Trả lại thì vòng 2 mang email người nhận [test: apps/hub-api/src/modules/packs/contracts/partner-notice.int.test.ts » trả lại rồi gửi lại cùng người nhận ⇒ vòng 2 nối với lần trước và mang to_email]
- Kịch bản: khi bên nhận chưa trên nền tảng thì kênh email giữ nguyên [test: apps/hub-api/src/modules/packs/contracts/partner-notice.int.test.ts » kênh email (bên nhận chưa trên nền tảng) giữ nguyên: to_email = người chọn, không có tên công ty gửi thêm]
- Kịch bản: khi có dòng nền tảng kèm email thì đúng một thư báo link vào app, chạy lại không gửi đôi, vòng 2 thêm đúng một thư [test: apps/hub-api/src/modules/partners/notice.int.test.ts » nền tảng + email đã chọn ⇒ đúng MỘT thư báo link vào app, chạy lại không gửi đôi, vòng 2 thêm đúng một thư]
- Kịch bản: khi dòng không email, kênh email hoặc đang giữ thì không có thư báo nền tảng [test: apps/hub-api/src/modules/partners/notice.int.test.ts » không email / kênh email / lần gửi GIỮ ⇒ không thư báo nền tảng]
- Kịch bản: khi chọn kênh nền tảng thì luật thuần giữ email đã chọn, kênh email không đổi [test: apps/hub-api/src/modules/packs/contracts/domain/partner-send.rules.test.ts » nền tảng ⇒ giữ email người nhận đã chọn (để báo vào app), không email ⇒ toEmail null, khoá gồm cả email]
- Kịch bản: khi dựng thư báo thì chủ đề nghiệp vụ và chỉ một nút vào app [test: apps/hub-api/src/modules/packs/contracts/domain/partner-notice-mail.rules.test.ts » chủ đề «<Công ty A> gửi hợp đồng <tên> cần anh/chị xác nhận», nút dẫn vào hộp thư đối tác, không kèm hợp đồng]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d3) — lát: diag-s12-s18

#### Yêu cầu: Công ty đã kết nối chọn được ở bước «Chọn đối tác & người nhận» (nguồn: diag-s12-s18)
Danh sách đối tác của bước «Chọn đối tác & người nhận» gồm đối tác có MST trong sổ đối tác của công ty và mọi công ty đã kết nối có MST (kể cả chưa có hợp đồng). Gửi tới công ty đã kết nối không bị chặn «không phải đối tác của công ty». Công ty mới được mời, chưa đồng ý, không có trong danh sách.
- Kịch bản: khi hai công ty đã kết nối mà chưa có hợp đồng thì công ty kia có trong danh sách chọn, công ty mới mời thì không [test: apps/hub-api/src/modules/packs/contracts/partner-pick-connected.int.test.ts » lựa chọn `company_partners` có công ty đã kết nối]
- Kịch bản: khi gửi tới MST công ty đã kết nối thì được coi là đối tác của công ty, MST công ty mới mời thì không [test: apps/hub-api/src/modules/packs/contracts/partner-pick-connected.int.test.ts » gửi: MST công ty đã kết nối là đối tác của công ty]
