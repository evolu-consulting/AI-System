# Hub · Chữ ký nội bộ của người dùng: lưu, API, màn tạo, cấu hình công ty (CR-181)

Cập nhật: 2026-12-01 · Nguồn: s3-sig-create, s1-sig-db, s2-sig-api, s4-sig-gate, s5-sig-settings, fix-cr181-be, fix-cr181-mysig, fix-cr181-menu (đợt gop-2026-12-01-d4).

#### Yêu cầu: Tạo chữ ký bằng vẽ, tải ảnh hoặc gõ họ tên (nguồn: s3-sig-create)
Màn tạo chữ ký chỉ hiện các cách công ty cho phép; ảnh lưu là PNG nét đen nền trong suốt, ≤ 200 KB; có khung xem trước theo màu mực và dòng dưới chữ ký.
- Kịch bản: khi công ty chỉ cho Vẽ và Gõ họ tên thì không hiện cách Tải ảnh [test: apps/workspace-web/src/features/my-signature/my-signature.test.tsx » chỉ hiện cách được phép]
- Kịch bản: khi chữ ký bắt buộc thì không có nút «Làm sau» [test: apps/workspace-web/src/features/my-signature/my-signature.test.tsx » «Làm sau» ẩn khi bắt buộc, hiện khi cho phép]
- Kịch bản: khi bấm Lưu mà chưa có chữ ký thì báo lỗi ngay tại chỗ [test: apps/workspace-web/src/features/my-signature/my-signature.test.tsx » báo lỗi theo cách đang chọn]
- Kịch bản: khi ảnh PNG vượt 200 KB thì thu nhỏ dần tới khi vừa [test: apps/workspace-web/src/features/my-signature/my-signature.test.tsx » ảnh vượt 200 KB được thu nhỏ dần]
- Kịch bản: khi tải ảnh chụp thì điểm sáng thành trong suốt [test: apps/workspace-web/src/features/my-signature/my-signature.test.tsx » xoá nền: điểm sáng thành trong suốt, điểm tối giữ nét]

#### Yêu cầu: Dòng dưới chữ ký theo định dạng (nguồn: s3-sig-create)
- Kịch bản: khi bật nhiều dòng thì thứ tự là Họ tên · Chức danh · Ngày · Giờ [test: apps/workspace-web/src/features/my-signature/my-signature.test.tsx » thứ tự Họ tên · Chức danh · Ngày · Giờ] ⚠ Test: tiêu đề không còn trong file ⚠ Đã đổi tiếp (cr188-sign-caption-stamp, đã gộp): dòng dưới chữ ký là MỘT ô điền sẵn «Họ tên · Chức vụ · Phòng ban», ngày in riêng «Ký ngày …» ở dấu ký; xem hub/chu-ky-dong-duoi-phong.md

#### Yêu cầu: Một chữ ký đang dùng mỗi loại, bản cũ giữ lịch sử (BR-K1) (nguồn: s1-sig-db)
Mỗi người có tối đa một chữ ký đang dùng cho mỗi loại (`main` chữ ký đầy đủ, `initials` chữ ký tắt). Tạo/đổi = bản cũ được đánh dấu thôi dùng + bản mới thêm vào trong cùng một thao tác; bản cũ không xoá và còn trong lịch sử. Ảnh PNG ≤ 200 KiB (nét đen, nền trong suốt); quá trần, rỗng, loại hoặc cách tạo lạ ⇒ từ chối, không ghi gì.
- Kịch bản: tạo lần đầu rồi đổi ⇒ chỉ một bản đang dùng, bản cũ còn trong lịch sử, bản mới là bản đọc ra [test: apps/hub-api/src/modules/signatures/signatures.int.test.ts » tạo lần đầu: không thay ai]
- Kịch bản: `initials` độc lập với `main` [test: apps/hub-api/src/modules/signatures/signatures.int.test.ts » loại `initials` độc lập]
- Kịch bản: hai lần tạo đồng thời cùng người vẫn một bản đang dùng [test: apps/hub-api/src/modules/signatures/signatures.int.test.ts » hai lần tạo đồng thời]
- Kịch bản: ảnh quá trần / rỗng / loại lạ bị từ chối, đúng trần thì được [test: apps/hub-api/src/modules/signatures/signatures.int.test.ts » đầu vào sai]

#### Yêu cầu: Chỉ đọc và ghi chữ ký của chính mình (BR-K2, BR-K3) (nguồn: s1-sig-db)
Người dùng chỉ đọc/ghi chữ ký của mình: người khác cùng công ty và công ty khác không thấy chữ ký hay lịch sử, không đọc/ghi bảng trực tiếp. Máy chủ in lấy ảnh từ DB theo đúng người ký trong ngữ cảnh (`signature_for_stamp`); hỏi hộ người khác hoặc tenant khác ⇒ bị chặn.
- Kịch bản: người khác cùng công ty (không phải người tạo) và công ty khác không thấy chữ ký của A [test: apps/hub-api/src/modules/signatures/signatures.int.test.ts » người B cùng công ty không thấy]
- Kịch bản: B tạo chữ ký thì chỉ vào hàng của B [test: apps/hub-api/src/modules/signatures/signatures.int.test.ts » B ghi: chữ ký mới chỉ vào hàng của B]
- Kịch bản: `signature_for_stamp` đúng người ⇒ ảnh; người/tenant khác ⇒ 42501 [test: apps/hub-api/src/modules/signatures/signatures.int.test.ts » signature_for_stamp: đúng người]
- Kịch bản: bảng không đọc/ghi trực tiếp ở scope người dùng; thiếu ngữ cảnh ⇒ 42501 [test: apps/hub-api/src/modules/signatures/signatures.int.test.ts » bảng không đọc/ghi trực tiếp]

#### Yêu cầu: Xin đổi chữ ký và quản trị cho phép, dùng một lần (Q10) (nguồn: s1-sig-db)
Người dùng xin đổi ⇒ có một yêu cầu mở (xin lặp không nhân đôi). Quản trị công ty cho phép (kể cả khi chưa ai xin) ⇒ người đó dùng được đúng MỘT lần; dùng xong, muốn đổi nữa phải xin lại. Chưa được cho phép ⇒ không dùng được; người khác không dùng hộ; công ty khác không lẫn. Người ngoài công ty không được cho phép.
- Kịch bản: xin → chờ → quản trị (người khác) cho phép → dùng đúng một lần (kể cả hai lần đồng thời) → xin lần mới [test: apps/hub-api/src/modules/signatures/signatures.int.test.ts » xin → chờ → quản trị cho phép]
- Kịch bản: cho phép khi chưa ai xin; người ngoài công ty bị từ chối [test: apps/hub-api/src/modules/signatures/signatures.int.test.ts » quản trị cho phép khi chưa ai xin]
- Kịch bản: quyền đổi của công ty khác không lẫn [test: apps/hub-api/src/modules/signatures/signatures.int.test.ts » quyền đổi của công ty khác không lẫn]

#### Yêu cầu: Thiết lập chữ ký theo công ty, mặc định khi chưa có (Q5) (nguồn: s1-sig-db)
Chưa có thiết lập ⇒ mặc định: ký trên tài liệu TẮT, 3 cách tạo (vẽ, tải ảnh, gõ tên), bắt buộc tạo, dòng chữ tên + ngày, mực xanh, chữ ký tắt thu nhỏ, người dùng tự đổi, chữ ký số tắt. Mọi thành viên đọc được; ghi là thao tác quản trị (kiểm ở API). Mỗi công ty một thiết lập; giá trị sai (0 cách tạo, mực lạ) bị chặn.
- Kịch bản: chưa có hàng ⇒ mặc định [test: apps/hub-api/src/modules/signatures/signatures.int.test.ts » chưa có hàng ⇒ mặc định]
- Kịch bản: ghi rồi đọc lại; công ty khác vẫn mặc định; ghi lần hai cập nhật cùng hàng [test: apps/hub-api/src/modules/signatures/signatures.int.test.ts » ghi rồi đọc lại]
- Kịch bản: người dùng thường gọi ghi thiết lập / cấp quyền đổi (không cờ quản trị) ⇒ 42501, không ghi; quản trị không tự cấp cho mình [test: apps/hub-api/src/modules/signatures/signatures.int.test.ts » hàm ghi của quản trị đòi cờ]
- Kịch bản: giá trị sai bị chặn [test: apps/hub-api/src/modules/signatures/signatures.int.test.ts » giá trị sai bị CHECK chặn]
- Kịch bản: mặc định và giới hạn của contract [test: packages/contracts/src/signature.test.ts » mặc định hợp lệ]

#### Yêu cầu: Audit chữ ký (nguồn: s1-sig-db)
Nhật ký audit chấp nhận các hành động `signature_created`, `signature_settings_changed`, `signature_change_requested`, `signature_change_granted`, `document_signed` (đối tượng `signature`); các hành động cũ giữ nguyên, hành động lạ vẫn bị chặn.
- Kịch bản: 5 hành động mới ghi được, hành động cũ còn dùng, hành động lạ bị chặn [test: apps/hub-api/src/modules/signatures/signatures.int.test.ts » 5 action chữ ký]

#### Yêu cầu: Chữ ký nội bộ của tôi (xem, tạo, đổi) chỉ cho chính mình (nguồn: s2-sig-api)
`GET /me/signature` trả chữ ký đang dùng, lịch sử, định dạng, `needs_create`, `can_change`, chữ ký số luôn khoá; `POST /me/signature` kiểm PNG thật ≤ 200 KiB và cách tạo theo định dạng công ty, mỗi người một bản đang dùng, bản cũ vào lịch sử, mọi lần ghi nhật ký trước/sau; người khác không thấy chữ ký của mình.
- Kịch bản: khi tạo chữ ký lần hai thì bản cũ vào lịch sử, chỉ một bản đang dùng và nhật ký ghi id trước/sau [test: apps/hub-api/src/modules/signatures/signatures.routes.int.test.ts » tạo lần đầu 201, đổi ⇒ bản cũ vào lịch sử, 1 bản đang dùng, audit trước/sau là id]
- Kịch bản: khi ảnh quá 200 KiB, không phải PNG hoặc cách tạo ngoài định dạng thì bị từ chối 413, 415, 422 [test: apps/hub-api/src/modules/signatures/signatures.routes.int.test.ts » PNG > 200 KiB ⇒ 413, không phải PNG ⇒ 415, base64 sai ⇒ 400, đúng 200 KiB ⇒ 201, có user_id ⇒ 400] [test: apps/hub-api/src/modules/signatures/signatures.routes.int.test.ts » BR-K4: cách tạo ngoài methods ⇒ 422, initials khi shrink ⇒ 422, own ⇒ 201] ⚠ Test: tiêu đề không còn trong file
- Kịch bản: khi người khác (cùng hoặc khác công ty) xem chữ ký của tôi thì không thấy [test: apps/hub-api/src/modules/signatures/signatures.routes.int.test.ts » BR-K2: người B không thấy chữ ký của A (cùng công ty và công ty khác)]
- Kịch bản: khi cần biết có phải tạo chữ ký ngay thì `needs_create` đúng bốn trường hợp (tắt; bật chưa có; bật đã có; cách tạo bị bỏ) [test: apps/hub-api/src/modules/signatures/signatures.routes.int.test.ts » (1) tắt ký trên tài liệu ⇒ false] [test: apps/hub-api/src/modules/signatures/signatures.routes.int.test.ts » (2) bật + chưa có chữ ký ⇒ true (required=false vẫn true, web dùng «Làm sau»)] [test: apps/hub-api/src/modules/signatures/signatures.routes.int.test.ts » (3) bật + có chữ ký theo cách còn cho phép ⇒ false] [test: apps/hub-api/src/modules/signatures/signatures.routes.int.test.ts » (4) cách tạo của bản đang dùng bị bỏ khỏi methods ⇒ true, tạo lại KHÔNG cần quyền đổi dù policy admin]
- Kịch bản: khi tính needs_create và quyền đổi thì luật thuần cho kết quả đúng [test: apps/hub-api/src/modules/signatures/domain/signature.rules.test.ts » PNG thật trong hạn ⇒ ok]

#### Yêu cầu: Định dạng chữ ký công ty chỉ quản trị công ty sửa (nguồn: s2-sig-api)
Mọi thành viên đọc được `GET /company/signature-settings`; `PUT` chỉ tenant admin hoặc người có quyền `admin` gói Sổ Hợp Tác; mỗi lần sửa ghi nhật ký trước/sau.
- Kịch bản: khi người thường sửa định dạng thì 403 và thiết lập không đổi [test: apps/hub-api/src/modules/signatures/signatures.routes.int.test.ts » người thường PUT ⇒ 403 SIGNATURE_FORBIDDEN, thiết lập không đổi]
- Kịch bản: khi tenant admin hoặc người được giao quyền admin gói (không phải tenant admin) sửa thì 200 [test: apps/hub-api/src/modules/signatures/signatures.routes.int.test.ts » tenant admin ⇒ 200, người được giao quyền admin gói (không phải tenant admin) ⇒ 200]
- Kịch bản: khi body sai, có trường lạ hoặc không đăng nhập thì 400 hoặc 401 [test: apps/hub-api/src/modules/signatures/signatures.routes.int.test.ts » body sai ⇒ 400, trường lạ ⇒ 400, không token ⇒ 401]
- Kịch bản: khi quản trị sửa định dạng thì nhật ký có hàng với người làm và trước/sau [test: apps/hub-api/src/modules/signatures/signatures.routes.int.test.ts » BR-G3: audit có hàng, người làm, trước/sau (không có ảnh)]

#### Yêu cầu: Đổi chữ ký khi quản trị công ty phải cho phép (nguồn: s2-sig-api)
Khi định dạng đặt «quản trị cho phép», lần tạo đầu luôn được; đổi cần xin, quản trị nhận chuông và cho phép một lần; không tự cấp cho mình.
- Kịch bản: khi chưa được phép thì 403; xin đổi báo chuông một lần; quản trị khác người xin cho phép thì đổi được đúng một lần [test: apps/hub-api/src/modules/signatures/signatures.routes.int.test.ts » không grant ⇒ 403, xin (201 + chuông, 200 lần hai không báo lại), quản trị gói (khác người xin, không phải tenant admin) cho phép ⇒ 201, đổi được đúng một lần]
- Kịch bản: khi ảnh hỏng thì bị chặn trước khi tiêu quyền đổi [test: apps/hub-api/src/modules/signatures/signatures.routes.int.test.ts » PNG hỏng bị chặn TRƯỚC khi tiêu quyền đổi (quyền còn nguyên)]
- Kịch bản: khi xin đổi lúc không cần, tự cấp cho mình hoặc cấp cho người công ty khác thì 409, 403, 404 [test: apps/hub-api/src/modules/signatures/signatures.routes.int.test.ts » xin đổi khi policy self ⇒ 409, tự cấp cho mình ⇒ 403, cấp cho người công ty khác ⇒ 404, cấp trước khi xin vẫn được]

#### Yêu cầu: Gói khác lấy chữ ký và định dạng qua cửa công khai (nguồn: s2-sig-api)
`getSignatureSettings(db, tenantId)` và `signatureForStamp(db, {tenantId,userId}, kind)` — máy chủ in lấy ảnh từ DB, đúng người ký (BR-K3).
- Kịch bản: khi lấy thiết lập thì mặc định nếu chưa lưu, đúng công ty khi đã lưu; khi lấy chữ ký để in thì đúng người, null nếu chưa có [test: apps/hub-api/src/modules/signatures/signatures.routes.int.test.ts » getSignatureSettings: mặc định khi chưa lưu, theo công ty khi đã lưu, signatureForStamp: đúng người, null khi chưa có]

#### Yêu cầu: Màn «Tạo chữ ký của bạn» sau đăng nhập (nguồn: s4-sig-gate)
Khi công ty bật ký trên tài liệu và người dùng cần tạo chữ ký, một màn toàn màn hình chắn trước khi vào app; lưu xong mới vào.
- Kịch bản: khi API báo cần tạo chữ ký thì hiện màn chặn [test: apps/workspace-web/src/features/my-signature/gate.test.tsx » needs_create ⇒ chặn và hiện màn]
- Kịch bản: khi công ty tắt hoặc API lỗi thì không chặn [test: apps/workspace-web/src/features/my-signature/gate.test.tsx » công ty tắt / chưa tải / API lỗi ⇒ không chặn]
- Kịch bản: khi bắt buộc thì không có «Làm sau», khi không bắt buộc thì có và nhớ trong phiên [test: apps/workspace-web/src/features/my-signature/gate.test.tsx » bắt buộc ⇒ không có «Làm sau», không bắt buộc ⇒ có, và nhớ thì không chặn]
- Kịch bản: khi chữ ký tắt tự tạo thì sau chữ ký chính có bước chữ ký tắt [test: apps/workspace-web/src/features/my-signature/gate.test.tsx » initials = own: đã có chữ ký chính ⇒ vào thẳng bước chữ ký tắt]
- Kịch bản: đăng nhập lần đầu, tạo chữ ký rồi vào app thấy chữ ký ở «Chữ ký của tôi» [test: e2e/cr181/first-login-signature.spec.ts » Lần đầu đăng nhập ⇒ tạo chữ ký ⇒ vào app ⇒ «Chữ ký của tôi»]

#### Yêu cầu: Trang «Chữ ký của tôi» (nguồn: s4-sig-gate)
Thẻ chữ ký đang dùng (ảnh, ngày dùng từ, cách tạo, lịch sử, chữ ký tắt), nút «Tạo chữ ký mới», thẻ «Chữ ký số» chưa được gán. Mục menu chỉ hiện khi công ty bật.
- Kịch bản: khi phải quản trị cho phép thì nút tạo mới khoá, có lý do và nút «Xin đổi chữ ký» [test: apps/workspace-web/src/features/my-signature/gate.test.tsx » can_change = false ⇒ nút khoá + lý do + «Xin đổi chữ ký»]
- Kịch bản: khi đã xin đổi thì báo chờ quản trị [test: apps/workspace-web/src/features/my-signature/gate.test.tsx » đã xin ⇒ báo chờ, không còn nút xin, can_change ⇒ không khoá]
- Kịch bản: thẻ chữ ký số hiện «Chưa được gán» [test: apps/workspace-web/src/features/my-signature/gate.test.tsx » thẻ chữ ký số: «Chưa được gán»]
- Kịch bản: mục menu chỉ hiện khi công ty bật [test: apps/workspace-web/src/features/my-signature/gate.test.tsx » menu chỉ hiện khi công ty bật]
- Kịch bản: ở điện thoại 390px các thẻ xếp một cột, nút ≥ 44px [test: e2e/cr181/first-login-signature.spec.ts » Điện thoại 390px: một cột, nút Tạo chữ ký mới ≥ 44px]

#### Yêu cầu: Định dạng chữ ký nội bộ do quản trị công ty cấu hình (nguồn: s5-sig-settings)
Sáu thiết lập: cách tạo được phép (ít nhất một), tạo lần đầu (bắt buộc / cho «Làm sau»), dòng dưới chữ ký, màu mực, chữ ký nháy, đổi chữ ký. Công tắc «Ký trên tài liệu» có hộp xác nhận khi bật. Đổi chỉ áp dụng cho lần ký sau.
- Kịch bản: khi bỏ hết cách tạo thì bị chặn và giữ nguyên [test: apps/workspace-web/src/features/settings/signature-settings.test.tsx » bỏ hết cách tạo ⇒ bị chặn, giữ nguyên]
- Kịch bản: khi lưu thì thân PUT đúng schema chữ ký [test: apps/workspace-web/src/features/settings/signature-settings.test.tsx » đúng schema strict, đủ khoá]
- Kịch bản: quản trị bật ký trên tài liệu, đổi màu mực rồi lưu [test: e2e/cr181/signature-settings.spec.ts » Quản trị bật ký trên tài liệu, đổi màu mực, lưu]

#### Yêu cầu: Chỉ quản trị sửa, mọi thành viên xem (nguồn: s5-sig-settings)
- Kịch bản: khi là người thường thì form khoá kèm câu «Chỉ quản trị công ty sửa» [test: apps/workspace-web/src/features/settings/signature-settings.test.tsx » form khoá + câu «Chỉ quản trị công ty sửa»]
- Kịch bản: nhân viên thấy form khoá ở màn thật [test: e2e/cr181/signature-settings.spec.ts » Nhân viên thấy form khoá «Chỉ quản trị công ty sửa»]

#### Yêu cầu: Chữ ký số chưa bật (nguồn: s5-sig-settings)
- Kịch bản: thẻ «Chữ ký số» có huy hiệu «Chưa bật» và nút «Bật chữ ký số» khoá [test: apps/workspace-web/src/features/settings/signature-settings.test.tsx » huy hiệu «Chưa bật» + nút khoá]

#### Yêu cầu: Yêu cầu đổi chữ ký (nguồn: s5-sig-settings)
Khối chỉ quản trị thấy, chỉ hiện khi có yêu cầu chưa cho phép: người, lúc, nút «Cho phép». URL `/settings/signature` mở thẳng mục này.
- Kịch bản: khi có yêu cầu thì quản trị thấy tên và nút «Cho phép» [test: apps/workspace-web/src/features/settings/signature-settings.test.tsx » quản trị thấy tên + nút «Cho phép»]
- Kịch bản: người thường không thấy khối yêu cầu [test: apps/workspace-web/src/features/settings/signature-settings.test.tsx » người thường không thấy khối]

#### Yêu cầu: Ảnh chữ ký tải lên có khuôn khổ tối đa 2000×1000 điểm ảnh (nguồn: fix-cr181-be)
Ngoài giới hạn 200 KiB, ảnh chữ ký phải khai rộng tối đa 2000 và cao tối đa 1000 điểm ảnh (đọc từ đầu tệp PNG, không giải mã). Vượt ⇒ 422 `SIGNATURE_IMAGE_TOO_LARGE`. Tệp PNG thiếu đầu tệp hợp lệ bị từ chối như không phải PNG (415).
- Kịch bản: khi tải PNG nhỏ nhưng khai 20000×20000 thì bị từ chối 422, đúng 2000×1000 thì nhận [test: apps/hub-api/src/modules/signatures/signatures.routes.int.test.ts » PNG > 200 KiB ⇒ 413, không phải PNG ⇒ 415, khai kích thước > 2000×1000 ⇒ 422, base64 sai ⇒ 400, đúng 200 KiB ⇒ 201, có user_id ⇒ 400]
- Kịch bản: khi kiểm PNG thì vượt rộng hoặc cao báo quá lớn, thiếu đầu tệp báo không phải PNG [test: apps/hub-api/src/modules/signatures/domain/signature.rules.test.ts » kích thước khai trong IHDR: ≤ 2000×1000 ⇒ ok, vượt rộng hoặc cao ⇒ dimensions_too_large (PNG 200 KiB khai 20000×20000)]
- Kịch bản: khi đọc đầu tệp PNG thì lấy đúng rộng và cao, sai thì không đọc được [test: packages/contracts/src/signature.test.ts » đọc rộng × cao khai, sai chữ ký / thiếu IHDR / 0 / quá ngắn ⇒ null]

#### Yêu cầu: Mở trang «Chữ ký của tôi» từ menu tài khoản (nguồn: fix-cr181-mysig)
Bấm mục «Chữ ký của tôi» đưa tới trang `/my-signature`, không bị chuyển về Tổng quan.
- Kịch bản: khi mở /my-signature thì guard không đẩy về home [test: apps/workspace-web/src/features/auth/lib/guard.test.ts » mở được với nhân viên lẫn đối tác, không bị đẩy về home]

#### Yêu cầu: API chữ ký chậm hoặc lỗi không che khung app (nguồn: fix-cr181-menu)
Khung app và menu tài khoản luôn dùng được dù API chữ ký lỗi hoặc treo.
- Kịch bản: khi lượt tải đầu đã xong thì tải lại không gỡ khung app [test: apps/workspace-web/src/features/my-signature/gate.test.tsx » đã chốt sẵn sàng thì lượt tải lại (pending quay lại) KHÔNG gỡ khung app]
