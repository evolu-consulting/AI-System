# Chữ ký của tôi: dòng dưới chữ ký và phông gõ họ tên (CR-188)

Cập nhật: 2026-12-01 · Nguồn: cr188-sign-caption-stamp (đợt gop-2026-12-01-d6).

#### Yêu cầu: Dòng dưới chữ ký (nguồn: cr188-sign-caption-stamp)
Màn tạo chữ ký có ô «Dòng dưới chữ ký» điền sẵn Họ tên · Chức vụ · Phòng ban từ hồ sơ, sửa được, lưu theo phiên bản; xem trước không còn ngày. Chỉ chính chủ đọc được dòng này.
- Kịch bản: khi tạo chữ ký có dòng dưới thì lưu và đọc lại đúng, bản cũ giữ dòng riêng [test: apps/hub-api/src/modules/signatures/signatures.int.test.ts » lưu rồi đọc lại ở getActive / getActiveAll / signature_for_stamp]
- Kịch bản: khi người khác đọc thì không thấy dòng dưới của mình [test: apps/hub-api/src/modules/signatures/signatures.int.test.ts » người KHÁC (cùng công ty, công ty khác) không đọc được caption của a1]
- Kịch bản: khi hồ sơ có chức vụ, phòng ban thì ô điền sẵn đủ ba phần [test: apps/hub-api/src/modules/signatures/domain/signature.rules.test.ts » profileCaption (BR-188-1)]
- Kịch bản: khi mở màn tạo thì ô dòng dưới điền sẵn và không có ngày [test: apps/workspace-web/src/features/my-signature/my-signature.test.tsx » CR-188 · dòng dưới chữ ký + phông (gõ họ tên)]

#### Yêu cầu: Sáu phông «Gõ họ tên» (nguồn: cr188-sign-caption-stamp)
«Gõ họ tên» cho chọn Dancing Script, Pacifico, Great Vibes, Allura, Lobster, Charm (tự host, OFL, đủ dấu tiếng Việt), nạp khi dùng.
- Kịch bản: khi kiểm từng phông thì đủ glyph «Nguyễn Thị Ánh Ngọc» [test: apps/workspace-web/src/features/my-signature/lib/signature-fonts.test.ts » sáu phông, khoá và họ phông không trùng]
- Kịch bản: khi người dùng chọn phông thì xem trước đổi theo [test: e2e/cr181/first-login-signature.spec.ts » Lần đầu đăng nhập ⇒ tạo chữ ký ⇒ vào app ⇒ «Chữ ký của tôi»]

#### Yêu cầu: Công ty không còn chọn dòng dưới chữ ký (nguồn: cr188-sign-caption-stamp)
Công ty không còn chọn Họ tên/Chức danh/Ngày/Giờ ở Cài đặt › Chữ ký (thay bằng dòng lưu theo phiên bản; cột `signature_settings.caption` ngừng đọc).
- Kịch bản: khi quản trị mở Cài đặt chữ ký thì không còn nhóm «Dòng dưới chữ ký» [test: e2e/cr181/first-login-signature.spec.ts » CR-188 · Cài đặt chữ ký không còn tuỳ chọn «Dòng dưới chữ ký» của công ty]
