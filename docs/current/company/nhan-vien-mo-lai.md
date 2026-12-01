# Công ty · Mở lại tài khoản (CR-196, Q12)

Cập nhật: 2026-12-01 · Nguồn: cr196-reopen-admin-only (đợt gop-2026-12-01-d8).

#### Yêu cầu: «Mở lại tài khoản» chỉ cho quản trị công ty (nguồn: cr196-reopen-admin-only)
Chỉ người có Phân quyền: Quản trị (đang làm) mở lại được tài khoản đã nghỉ hay bị khoá; Nhân viên: Quản trị không đủ. Người từng hoặc đang là quản trị công ty (kể cả đã bị hạ quyền trước khi khoá hay cho nghỉ) chỉ đội Evolu mở lại, cần lý do hỗ trợ. API cũ `/admin/users/:id/unlock` theo cùng luật khi bật lại tài khoản nội bộ đang khoá; gỡ khoá tạm của người đang làm, đối tác và Evolu giữ nguyên.
- Kịch bản: khi người chỉ có Nhân viên: Quản trị khoá một người rồi mở lại bằng reopen thì bị từ chối và người vẫn bị khoá [test: apps/admin-api/src/modules/company/staff.reopen.int.test.ts » HR khoá một người rồi mở lại bằng reopen]
- Kịch bản: khi người chỉ có Nhân viên: Quản trị mở lại bằng unlock thì bị từ chối [test: apps/admin-api/src/modules/company/staff.reopen.int.test.ts » HR khoá một người rồi mở lại bằng unlock]
- Kịch bản: khi người chỉ có Nhân viên: Quản trị bật lại người đã nghỉ thì bị từ chối [test: apps/admin-api/src/modules/company/staff.reopen.int.test.ts » HR unlock người đã nghỉ việc]
- Kịch bản: khi người chỉ Xem, JWT cũ đã hạ quyền hay người gọi bị khoá thì bị từ chối và dữ liệu không đổi [test: apps/admin-api/src/modules/company/staff.reopen.int.test.ts » JWT cũ đã bị hạ quyền]
- Kịch bản: khi quản trị công ty mở lại người thường đã nghỉ hoặc vừa bị khoá thì được [test: apps/admin-api/src/modules/company/staff.reopen.int.test.ts » quản trị công ty mở lại được người thường]
- Kịch bản: khi quản trị A khoá quản trị B thì A không mở lại được bằng reopen lẫn unlock [test: apps/admin-api/src/modules/company/staff.reopen.int.test.ts » quản trị A khoá quản trị B]
- Kịch bản: khi người đã bị hạ xuống nhóm thường trước khi khoá hay nghỉ thì vẫn bị từ chối [test: apps/admin-api/src/modules/company/staff.reopen.int.test.ts » hạ xuống nhóm thường TRƯỚC khi bị khoá]
- Kịch bản: khi nhóm bị hạ mức Phân quyền thì thành viên vẫn bị coi là từng là quản trị [test: apps/admin-api/src/modules/company/staff.reopen.int.test.ts » nhóm bị hạ perm_level]
- Kịch bản: khi người Evolu mở lại người từng là quản trị thì cần lý do, nhật ký có lý do và cờ vẫn bật [test: apps/admin-api/src/modules/company/staff.reopen.int.test.ts » Evolu mở lại được người từng là quản trị]
- Kịch bản: khi đối tác hoặc công ty khác thì như trước [test: apps/admin-api/src/modules/company/staff.reopen.int.test.ts » đối tác và công ty khác qua reopen]
- Kịch bản: khi gỡ khoá tạm của người đang làm thì người chỉ có Nhân viên: Quản trị vẫn làm được [test: apps/admin-api/src/modules/company/staff.reopen.int.test.ts » unlock gỡ khoá tạm của người đang làm]
- Kịch bản: khi so cờ can_reopen với kết quả POST trên cùng ma trận thì khớp [test: apps/admin-api/src/modules/company/staff.reopen.int.test.ts » cờ can_reopen khớp POST trên cùng ma trận]
- Kịch bản: khi xét luật thuần thì đúng thứ tự và đủ ca [test: apps/admin-api/src/modules/company/staff.rules.test.ts » thứ tự: không phải nội bộ → đang làm → người gọi không phải quản trị công ty → từng/đang là quản trị]
- Kịch bản: khi cờ máy chủ bật thì menu dòng đã nghỉ có «Mở lại tài khoản» dù người dùng không có Nhân viên: Quản trị, tắt thì không có mục nào [test: apps/workspace-web/src/features/company/staff/staff.lib.test.ts » menu ⋯ theo cờ × trạng thái]
- Kịch bản: khi máy chủ từ chối người từng là quản trị thì ra câu nhờ đội Evolu [test: apps/workspace-web/src/features/company/staff/staff.lib.test.ts » lỗi cấp lại mật khẩu → khoá chữ nghiệp vụ]
