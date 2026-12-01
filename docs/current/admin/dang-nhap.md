# Admin · Đăng nhập bằng tên đăng nhập hoặc email (CR-196)

Cập nhật: 2026-12-01 · Nguồn: cr196-a3-email-login (đợt gop-2026-12-01-d8).

#### Yêu cầu: Đăng nhập bằng tên đăng nhập hoặc email (nguồn: cr196-a3-email-login)
Ô đăng nhập nhận tên đăng nhập hoặc email; sai email, sai tên, sai mật khẩu cùng một thông báo.
- Kịch bản: khi nhập email (hoa thường lẫn lộn) đúng mật khẩu thì vào được [test: apps/admin-api/src/modules/auth/auth.service.int.test.ts » email viết hoa thường lẫn lộn → vào được]
- Kịch bản: khi email thuộc công ty khác hoặc không tồn tại thì INVALID_CREDENTIALS [test: apps/admin-api/src/modules/auth/auth.service.int.test.ts » email của người công ty khác → INVALID_CREDENTIALS]
- Kịch bản: khi tài khoản đang khoá tạm đăng nhập bằng email thì TEMP_LOCKED [test: apps/admin-api/src/modules/auth/auth.service.int.test.ts » user bị khoá tạm đăng nhập bằng email → TEMP_LOCKED]
- Kịch bản: khi người dùng không có email thì đăng nhập bằng tên như cũ [test: apps/admin-api/src/modules/auth/auth.service.int.test.ts » user không có email: username không đổi, '@' không khớp ai]
- Kịch bản: có "@" → email, không → tên [test: apps/admin-api/src/modules/auth/auth.rules.test.ts » có @ → email]
