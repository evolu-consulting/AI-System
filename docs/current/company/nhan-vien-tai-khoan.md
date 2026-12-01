# Công ty · Cấp lại mật khẩu tạm cho nhân viên (CR-196, Q11-Q13)

Cập nhật: 2026-12-01 · Nguồn: cr196-account-help, cr196-reset-admin-only (đợt gop-2026-12-01-d8).

**Luật hiện hành (một chỗ):** cấp lại mật khẩu tạm chỉ do quản trị công ty (Phân quyền: Quản trị, đang làm) hoặc đội Evolu làm (Q11); người ĐANG hoặc TỪNG là quản trị công ty chỉ đội Evolu (Q13, lý do `protected` / `was_admin`, xem `company/nhan-vien-cap-lai-mat-khau-q13.md`); mở lại tài khoản theo `company/nhan-vien-mo-lai.md` (Q12). Q11-Q13 thay Q8 và Q10; người chỉ có Nhân viên: Quản trị không làm được.

#### Yêu cầu: Cấp lại mật khẩu tạm (nguồn: cr196-account-help)
Quản trị công ty (Phân quyền: Quản trị, Q11) cấp lại mật khẩu tạm cho cả người đã từng đăng nhập; người đó bị đăng xuất mọi nơi và phải đổi mật khẩu; nhật ký ghi người làm, người bị, không ghi bí mật.
- Kịch bản: khi người đã đăng nhập được cấp lại thì mật khẩu cũ hỏng, mật khẩu tạm dùng được và bắt đổi, mọi phiên bị thu hồi, đúng một dòng nhật ký không có bí mật [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » thành công cho người đã đăng nhập: mật khẩu cũ hỏng]
- Kịch bản: khi người Evolu cấp lại hộ thì cần lý do và nhật ký mang lý do [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » Evolu hộ cần lý do]
- Kịch bản: khi cấp lại cho người đã đăng nhập qua API công ty (người gọi là quản trị công ty) thì được, không còn bị chặn «already_logged_in» [test: apps/admin-api/src/modules/company/staff.service.int.test.ts » M7 (đổi theo Q5)]

#### Yêu cầu: Không có «Tắt 2FA» ở CÔNG TY (nguồn: cr196-account-help, Q6)
Người dùng chỉ đăng nhập bằng mật khẩu; quên thì cấp mật khẩu tạm. CÔNG TY không có việc tắt 2FA.
- Kịch bản: khi gọi POST /admin/company/staff/:id/disable-2fa thì 404 và dữ liệu không đổi [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » POST /staff/:id/disable-2fa ⇒ 404]
#### Yêu cầu: Ai được áp dụng (BR-NV-8)
Chỉ áp cho nhân viên nội bộ đang làm (kể cả chưa từng đăng nhập); không áp cho chính mình, quản trị công ty khác (tenant_admin / Phân quyền: Quản trị) hoặc người TỪNG là quản trị (Q13, lý do `was_admin`, chỉ Evolu), người đã nghỉ, đối tác, công ty khác. Không so mức hay quyền nào khác (Q11).
- Kịch bản: khi áp ma trận luật thuần thì đúng từng ca [test: apps/admin-api/src/modules/company/staff.rules.test.ts » accountDenial (BR-NV-8, Q7, Q11)]
- Kịch bản: khi gọi POST với từng ca bị từ chối thì đúng mã lỗi, dữ liệu và nhật ký không đổi [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » từ chối từng ca, dữ liệu không đổi]
#### Yêu cầu: Cờ trong danh sách
Danh sách nhân viên trả `can_reset_password` cho mỗi dòng do máy chủ tính cùng luật; người không phải quản trị công ty luôn nhận false (Q11).
- Kịch bản: khi so cờ với kết quả POST trên cùng ma trận thì khớp [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » cờ trong danh sách khớp POST]
- Kịch bản: khi lấy cờ cho trang 5 hay 100 dòng thì số câu SQL cố định [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » số câu SQL của cờ không phụ thuộc số hàng]

#### Yêu cầu: Ai được áp dụng (BR-NV-8) (nguồn: cr196-account-help)
Chỉ áp cho nhân viên nội bộ đang làm (kể cả chưa từng đăng nhập); không áp cho chính mình, quản trị công ty khác (tenant_admin / Phân quyền: Quản trị) hoặc người TỪNG là quản trị (Q13, lý do `was_admin`, chỉ Evolu), người đã nghỉ, đối tác, công ty khác. Không so mức hay quyền nào khác (Q11).
- Kịch bản: khi áp ma trận luật thuần thì đúng từng ca [test: apps/admin-api/src/modules/company/staff.rules.test.ts » accountDenial (BR-NV-8, Q7, Q11)]
- Kịch bản: khi gọi POST với từng ca bị từ chối thì đúng mã lỗi, dữ liệu và nhật ký không đổi [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » từ chối từng ca, dữ liệu không đổi]

#### Yêu cầu: Cờ trong danh sách (nguồn: cr196-account-help)
Danh sách nhân viên trả `can_reset_password` cho mỗi dòng do máy chủ tính cùng luật; người không phải quản trị công ty luôn nhận false (Q11).
- Kịch bản: khi so cờ với kết quả POST trên cùng ma trận thì khớp [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » cờ trong danh sách khớp POST]
- Kịch bản: khi lấy cờ cho trang 5 hay 100 dòng thì số câu SQL cố định [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » số câu SQL của cờ không phụ thuộc số hàng]

#### Yêu cầu: Chỉ quản trị công ty cấp lại mật khẩu tạm (Q11) (nguồn: cr196-reset-admin-only)
Chỉ người có Phân quyền: Quản trị cấp lại được, không cần Nhân viên: Quản trị và không bị so mức hay quyền với đối tượng; người chỉ có Nhân viên: Quản trị bị từ chối ở cả API công ty và API cũ. Quyền của người gọi đọc từ DB trong cùng giao dịch, không tin JWT.
- Kịch bản: khi quản trị công ty (chỉ Nhân viên: Xem, không tạo ra dữ liệu) cấp lại cho người chưa từng đăng nhập, người có quyền mà mình không có, hay người chưa có nhóm quyền thì được [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » quản trị công ty không tạo ra dữ liệu (chỉ Nhân viên: Xem) cấp lại được cho]
- Kịch bản: khi người chỉ có Nhân viên: Quản trị hoặc chỉ Nhân viên: Xem gọi thì 403 và mật khẩu, phiên, nhật ký không đổi [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » Nhân viên: Quản trị không có Phân quyền (HR)]
- Kịch bản: khi JWT còn ghi tenant_admin nhưng DB đã hạ quyền thì từ chối [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » JWT còn ghi tenant_admin nhưng DB đã hạ quyền]
- Kịch bản: khi áp luật thuần thì đúng từng ca (quản trị công ty cấp được, người gọi thiếu Phân quyền: Quản trị, đối tượng quản trị) [test: apps/admin-api/src/modules/company/staff.rules.test.ts » accountDenial (BR-NV-8, Q7, Q11)]
- Kịch bản: khi người gọi là Phân quyền: Quản trị + Nhân viên: Xem hoặc là HR thì cờ danh sách khớp kết quả POST [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » cùng ma trận: can_reset_password của OP khớp kết quả POST]
- Kịch bản: khi HR hoặc Nhân viên: Xem lấy danh sách thì mọi cờ false [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » HR (Nhân viên: Quản trị, không Phân quyền) và Nhân viên: Xem: mọi cờ false, POST 403]
- Kịch bản: khi đối tượng đã nghỉ/bị khoá gọi qua API cũ thì VALIDATION_ERROR staff_left, mật khẩu, phiên, nhật ký không đổi [test: apps/admin-api/src/modules/users/users.reset.int.test.ts » đối tượng đã nghỉ/bị khoá (active=false)]
- Kịch bản: khi người gọi bị khoá nhưng DB còn Phân quyền: Quản trị gọi thẳng service (API cũ hoặc API công ty) thì FORBIDDEN, dữ liệu không đổi [test: apps/admin-api/src/modules/users/users.reset.int.test.ts » người gọi active=false nhưng DB còn Phân quyền: Quản trị]
- Kịch bản: khi người gọi bị khoá gọi thẳng resetStaffPassword thì FORBIDDEN, dữ liệu không đổi [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » người gọi bị khoá/cho nghỉ (active=false)]
- Kịch bản: khi tính cờ cho trang 5 và 100 dòng thì cùng một câu SQL, p95 dưới ngưỡng [test: apps/admin-api/src/modules/company/staff.perf.int.test.ts » cờ cấp lại mật khẩu: withAccountFlags]
- Kịch bản: khi gọi API cũ thì quản trị công ty cấp được cho nhân viên, HR hoặc JWT cũ bị FORBIDDEN, quản trị khác và chính mình bị từ chối, người công ty khác 404, đối tác giữ hành vi cũ [test: apps/admin-api/src/modules/users/users.reset.int.test.ts » API cũ reset-password chỉ cho quản trị công ty (Q11)]
