---
id: cr196-a3-email-login
lát: cr196-a3-email-login
cr: CR-196
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Đăng nhập nhận tên đăng nhập hoặc email (BR-NV-5). Có "@" → tra `lower(email)` trong công ty; không → tên đăng nhập.

## Làm
- [x] auth.rules.ts `loginIdentifierKind`; auth.repo.ts `findUserByEmail`; auth.service.ts `findLoginUser`
- [x] contracts LoginRequest.username ≤ 254; nhãn LoginForm vi/en
- [x] unit + int (int chưa chạy được, xem Việc còn lại)

## Không làm / Chạm
Không đổi admin-web, tạo người dùng, schema.

## Test tối thiểu
auth.rules.test.ts; auth.service.int.test.ts; packages/contracts/src/auth.test.ts

## Quyết định trong lúc làm
- Khoá giới hạn tốc độ dùng định danh đã chữ thường (email hoặc username), không đổi hàm `accountId`.
- Giữ tên trường `username` trong contract; khoá i18n `contracts.login.email` đổi nội dung, giữ tên khoá.

## Delta (so với docs/current)
Trạng thái gộp: chưa gộp

### MODIFIED auth/dang-nhap.md
#### Yêu cầu: Đăng nhập bằng tên đăng nhập hoặc email
Ô đăng nhập nhận tên đăng nhập hoặc email; sai email, sai tên, sai mật khẩu cùng một thông báo.
- Kịch bản: khi nhập email (hoa thường lẫn lộn) đúng mật khẩu thì vào được [test: apps/admin-api/src/modules/auth/auth.service.int.test.ts » email viết hoa thường lẫn lộn → vào được; username vẫn như cũ]
- Kịch bản: khi email thuộc công ty khác hoặc không tồn tại thì INVALID_CREDENTIALS [test: apps/admin-api/src/modules/auth/auth.service.int.test.ts » email của người công ty khác → INVALID_CREDENTIALS; email lạ cũng cùng mã]
- Kịch bản: khi tài khoản đang khoá tạm đăng nhập bằng email thì TEMP_LOCKED [test: apps/admin-api/src/modules/auth/auth.service.int.test.ts » user bị khoá tạm đăng nhập bằng email → TEMP_LOCKED]
- Kịch bản: khi người dùng không có email thì đăng nhập bằng tên như cũ [test: apps/admin-api/src/modules/auth/auth.service.int.test.ts » user không có email: username không đổi, '@' không khớp ai]
- Kịch bản: có "@" → email, không → tên [test: apps/admin-api/src/modules/auth/auth.rules.test.ts » có @ → email; không → username]

## Việc còn lại
Chạy int auth.service.int.test.ts trên evotest (run-tests.ps1 từ worktree này báo XANH giả 0 test: đẩy mirror lỗi 128, tgz dự phòng hỏng).
