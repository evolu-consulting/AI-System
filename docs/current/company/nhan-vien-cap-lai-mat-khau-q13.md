# Công ty · Người từng là quản trị chỉ Evolu cấp lại mật khẩu (CR-196, Q13)

Cập nhật: 2026-12-01 · Nguồn: cr196-reopen-admin-only (đợt gop-2026-12-01-d8); cr199-evolu-api (đợt gop-cr199).

#### Yêu cầu: Người từng là quản trị công ty chỉ Evolu cấp lại mật khẩu (nguồn: cr196-reopen-admin-only)
Người ĐANG hoặc TỪNG là quản trị công ty (cờ «từng là quản trị»), kể cả nay ở nhóm thường, chỉ đội Evolu cấp lại mật khẩu được, ở API công ty, API cũ `/admin/users/:id/reset-password` và cờ `can_reset_password`. Người đang là quản trị trả lý do `protected`; người chỉ từng là trả `was_admin` («Người này là hoặc từng là quản trị công ty. Nhờ đội Evolu.»). Đối tác, nhân viên Evolu và nhân viên chưa từng là quản trị giữ như cũ. CR-199 Q14 (đổi «API cũ giữ nguyên»): khi người Evolu cấp lại cho nhân viên nội bộ của công ty khác thì cả API công ty lẫn API cũ đều bắt lý do (`X-Support-Reason`).
- Kịch bản: khi quản trị A hạ quyền B qua API đổi nhóm rồi cấp lại mật khẩu bằng cả hai API thì bị từ chối, mật khẩu, phiên và nhật ký không đổi [test: apps/admin-api/src/modules/company/staff.reset-was-admin.int.test.ts » quản trị A hạ quyền B qua API đổi nhóm]
- Kịch bản: khi nhóm bị hạ perm_level thì thành viên cũ vẫn bị từ chối [test: apps/admin-api/src/modules/company/staff.reset-was-admin.int.test.ts » nhóm bị hạ perm_level qua API]
- Kịch bản: khi người đang là quản trị thì giữ lý do protected [test: apps/admin-api/src/modules/company/staff.reset-was-admin.int.test.ts » người ĐANG là quản trị giữ lý do protected]
- Kịch bản: khi người chưa từng là quản trị thì cả hai API cấp lại được [test: apps/admin-api/src/modules/company/staff.reset-was-admin.int.test.ts » người chưa từng là quản trị được cấp lại]
- Kịch bản: khi người Evolu cấp lại cho người từng là quản trị thì được, cả hai API đều cần lý do (API cũ thiếu lý do ⇒ 422) [test: apps/admin-api/src/modules/company/staff.reset-was-admin.int.test.ts » Evolu vẫn cấp lại được cho người từng là quản trị]
- Kịch bản: khi so cờ can_reset_password với POST thì khớp [test: apps/admin-api/src/modules/company/staff.reset-was-admin.int.test.ts » cờ can_reset_password khớp POST]
- Kịch bản: khi người đang làm từng là quản trị rồi bị hạ xuống nhóm thường thì quản trị công ty khác không thấy mục cấp lại, gọi thẳng cả hai API đều 403 was_admin và người đó vẫn đăng nhập được [test: e2e/cr196/reopen.spec.ts » người đang làm từng là quản trị, nay ở nhóm thường]
- Kịch bản: khi xét luật thuần thì người chỉ từng là quản trị trả was_admin, đang là trả protected [test: apps/admin-api/src/modules/company/staff.rules.test.ts » chỉ còn cờ wasAdmin]
