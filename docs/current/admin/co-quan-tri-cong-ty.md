# Admin · Cờ «từng là quản trị công ty» (CR-196, Q13)

Cập nhật: 2026-12-01 · Nguồn: cr196-reopen-admin-only (đợt gop-2026-12-01-d8).

#### Yêu cầu: Cờ «từng là quản trị công ty» (nguồn: cr196-reopen-admin-only)
Cột `admin.users.was_company_admin` do trigger `users_derive_role` đặt khi người nội bộ có vai trò `tenant_admin` (lúc thêm, đổi nhóm, hoặc nhóm đổi mức Phân quyền), không tự tắt. Dữ liệu cũ điền từ vai trò hiện tại và nhật ký; id lạ hay JSON lạ không làm migration lỗi; chạy lại không đổi kết quả.
- Kịch bản: khi chạy migration trên dữ liệu cũ thì 3 nguồn đầu bật cờ, JSON lạ, tenant khác, đối tác và người chưa từng là quản trị không bật, version và config không đổi [test: packages/db/src/cr196-was-company-admin.int.test.ts » 3 nguồn bật cờ]
- Kịch bản: khi nhóm từng có Phân quyền: Quản trị đã bị hạ hoặc đã xoá thì người từng ở nhóm đó được bật cờ, không đánh dấu cả công ty [test: packages/db/src/cr196-was-company-admin.int.test.ts » vào nhóm sau khi bị hạ]
- Kịch bản: khi thêm người, đổi nhóm hoặc đổi mức Phân quyền của nhóm thì cờ bật và không tắt lại [test: packages/db/src/cr196-was-company-admin.int.test.ts » trigger users_derive_role đặt cờ]

#### Yêu cầu: Hộp Thêm nhân viên khi trùng người đã nghỉ (nguồn: cr196-reopen-admin-only)
Quản trị công ty (Phân quyền: Quản trị) được hỏi «Mở lại tài khoản người này?»; người khác thấy lời nhắc nhờ quản trị công ty mở lại.
- Kịch bản: khi người dùng không có Phân quyền: Quản trị thì không có nút mở lại, chỉ có lời nhắc [test: e2e/cr196/reopen.spec.ts » hộp Thêm nhân viên trùng người đã nghỉ: người chỉ có Nhân viên: Quản trị thấy lời nhắc nhờ quản trị công ty, không có nút mở lại]
