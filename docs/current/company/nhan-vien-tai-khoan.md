# Công ty · Cấp lại mật khẩu tạm cho nhân viên (CR-196, Q11-Q13)

Cập nhật: 2026-12-01 · Nguồn: cr196-account-help, cr196-reset-admin-only (đợt gop-2026-12-01-d8); cr199-evolu-api (đợt gop-cr199).

**Luật hiện hành (một chỗ):** cấp lại mật khẩu tạm chỉ do quản trị công ty (Phân quyền: Quản trị, đang làm) hoặc đội Evolu làm (Q11); người ĐANG hoặc TỪNG là quản trị công ty chỉ đội Evolu (Q13, lý do `protected` / `was_admin`, xem `company/nhan-vien-cap-lai-mat-khau-q13.md`); mở lại tài khoản theo `company/nhan-vien-mo-lai.md` (Q12). Q11-Q13 thay Q8 và Q10; người chỉ có Nhân viên: Quản trị không làm được. Q14 (CR-199): người Evolu cấp lại cho nhân viên nội bộ của công ty khác phải kèm lý do, ở cả API công ty lẫn API cũ.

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
Chỉ người có Phân quyền: Quản trị cấp lại được, không cần Nhân viên: Quản trị và không bị so mức hay quyền với đối tượng; người chỉ có Nhân viên: Quản trị bị từ chối ở cả API công ty và API cũ. Quyền của người gọi đọc từ DB trong cùng giao dịch, không tin JWT. CR-199 Q14: người Evolu cấp lại cho nhân viên nội bộ của công ty khác qua API cũ cũng phải gửi lý do (`X-Support-Reason`, mã hoá URL, ≤ 500 ký tự sau khi cắt khoảng trắng); thiếu, rỗng, quá dài hay mã hoá hỏng ⇒ 422 `REASON_REQUIRED`, không đổi mật khẩu, phiên, nhật ký; hợp lệ ⇒ lý do vào nhật ký (không chứa mật khẩu). Không đòi lý do khi quản trị công ty cấp cho nhân viên, Evolu cấp cho đối tác hay cho nhân viên Evolu. Id không tồn tại, ngoài phạm vi hay chính mình giữ lỗi cũ (404, SELF_ACTION_FORBIDDEN) trước khi xét lý do.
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
- Kịch bản: khi gọi API cũ thì quản trị công ty cấp được cho nhân viên, HR hoặc JWT cũ bị FORBIDDEN, quản trị khác và chính mình bị từ chối, người công ty khác 404, đối tác giữ hành vi cũ (không cần lý do) [test: apps/admin-api/src/modules/users/users.reset.int.test.ts » API cũ reset-password chỉ cho quản trị công ty (Q11)]
- Kịch bản: khi người Evolu gọi API cũ thiếu, rỗng, toàn khoảng trắng hay quá 500 ký tự thì 422 REASON_REQUIRED và mật khẩu, phiên, nhật ký không đổi [test: apps/admin-api/src/modules/users/users.support.int.test.ts » 422 REASON_REQUIRED, mật khẩu, phiên, nhật ký không đổi]
- Kịch bản: khi lý do hợp lệ có dấu tiếng Việt thì 200, lý do (đã cắt khoảng trắng) vào nhật ký, nhật ký không chứa mật khẩu [test: apps/admin-api/src/modules/users/users.support.int.test.ts » lý do hợp lệ (có dấu tiếng Việt)]
- Kịch bản: khi Evolu cấp cho đối tác, cho nhân viên Evolu hay quản trị công ty cấp cho nhân viên thì không đòi lý do [test: apps/admin-api/src/modules/users/users.support.int.test.ts » không đòi lý do: Evolu cấp cho đối tác]
- Kịch bản: khi id không tồn tại, chính mình hay người công ty khác thì giữ lỗi cũ dù thiếu lý do [test: apps/admin-api/src/modules/users/users.support.int.test.ts » id không tồn tại ⇒ 404 dù thiếu lý do]
- Kịch bản: khi đọc header lý do thì chuẩn hoá chung với requireSupportReason, thiếu hay % hỏng ⇒ null [test: apps/admin-api/src/lib/support-reason.test.ts » trả lý do đã trim, thiếu hoặc rỗng hoặc quá dài hoặc % hỏng ⇒ null]

#### Yêu cầu: Mở lại hoặc cấp lại mật khẩu thì gỡ cả khoá tạm đăng nhập (CR-199)
Ba đường «Mở lại tài khoản» (`/staff/:id/reopen`), cấp lại mật khẩu ở công ty (`/staff/:id/reset-password`) và API cũ `/admin/users/:id/reset-password` gỡ khoá tạm đăng nhập của TÀI KHOẢN đó ở cả DB (`locked_until`, `failed_logins`) lẫn Redis, cho mọi đối tượng (nhân viên công ty, đối tác, nhân viên Evolu): có mật khẩu mới thì đăng nhập được ngay, không còn 423. Redis có hai khoá theo cách gõ (tên đăng nhập và email, BR-NV-5): `clearAccountLock` xoá cả hai. Chỉ gỡ khoá theo tài khoản, không đụng trần theo IP, người khác hay công ty khác. Việc gỡ chạy SAU mọi kiểm tra quyền, lý do, đối tượng và TRƯỚC khi ghi DB (như «mở khoá»); bị từ chối thì khoá còn nguyên; Redis lỗi ⇒ 503 và không ghi gì.
- Kịch bản: khi người khoá bằng tên đăng nhập hoặc email được quản trị công ty cấp lại ở API công ty thì đăng nhập được bằng cả hai [test: apps/admin-api/src/modules/auth/limit/limit.reopen.int.test.ts » API công ty /staff/:id/reset-password: quản trị công ty cấp cho S1 đang bị khoá]
- Kịch bản: khi quản trị công ty cấp lại qua API cũ thì đăng nhập được bằng cả tên và email [test: apps/admin-api/src/modules/auth/limit/limit.reopen.int.test.ts » API cũ /admin/users/:id/reset-password: quản trị công ty cấp cho S2 đang bị khoá]
- Kịch bản: khi Evolu cấp lại cho nhân viên công ty khách, đối tác hay nhân viên Evolu thì đều đăng nhập được [test: apps/admin-api/src/modules/auth/limit/limit.reopen.int.test.ts » API cũ: Evolu (có lý do) cấp cho S1]
- Kịch bản: khi Evolu mở lại người đã nghỉ từng bị khoá thì đăng nhập được bằng mật khẩu tạm [test: apps/admin-api/src/modules/auth/limit/limit.reopen.int.test.ts » /staff/:id/reopen: Evolu mở lại người đã nghỉ]
- Kịch bản: khi quản trị công ty mở lại người đã nghỉ từng bị khoá thì đăng nhập được [test: apps/admin-api/src/modules/auth/limit/limit.reopen.int.test.ts » /staff/:id/reopen: quản trị công ty mở lại người đã nghỉ]
- Kịch bản: khi thao tác bị từ chối (thiếu lý do, thiếu quyền, công ty khác) thì khoá còn nguyên [test: apps/admin-api/src/modules/auth/limit/limit.reopen.int.test.ts » Evolu thiếu lý do, người thiếu quyền, quản trị công ty khác]
- Kịch bản: khi mở lại bị từ chối vì thiếu lý do thì khoá còn nguyên [test: apps/admin-api/src/modules/auth/limit/limit.reopen.int.test.ts » mở lại bị từ chối (thiếu lý do)]
- Kịch bản: khi cấp lại cho một người thì khoá của người khác cùng công ty và người cùng tên ở công ty khác còn nguyên [test: apps/admin-api/src/modules/auth/limit/limit.reopen.int.test.ts » cấp lại cho S1 không gỡ khoá của S2]
- Kịch bản: khi IP đã chạm trần thì sau khi cấp lại vẫn 429 [test: apps/admin-api/src/modules/auth/limit/limit.reopen.int.test.ts » giới hạn theo IP giữ nguyên]
- Kịch bản: khi Redis clear lỗi ở reopen, cấp lại ở công ty hay cấp lại bằng API cũ thì 503 AUTH_UNAVAILABLE và DB không đổi (active, hash, nhóm, phiên, audit, config_version) [test: apps/admin-api/src/modules/auth/limit/limit.reopen.int.test.ts » Redis `clear` lỗi ⇒ 503 và DB không đổi]
- Kịch bản: khi người tự cấp lại cho chính mình thì SELF_ACTION_FORBIDDEN và không đổi gì [test: apps/admin-api/src/modules/users/users.support.int.test.ts » tự thao tác: quản trị công ty tự cấp lại cho chính mình]
- Kịch bản: khi người công ty gửi X-Support-Reason giả thì nhật ký không có support và support_reason [test: apps/admin-api/src/modules/users/users.support.int.test.ts » người công ty gửi X-Support-Reason giả]
- Kịch bản: khi Evolu gọi reopen sai cặp công ty và người thì 404 và không ghi gì [test: apps/admin-api/src/modules/users/users.support.int.test.ts » Evolu /reopen với tenant_id của công ty B cho người công ty A]
- Kịch bản: khi quản trị công ty A gửi tenant_id của công ty B thì 404 NOT_FOUND (tenant_id bị bỏ qua, người của B không có trong A) và dữ liệu của B không đổi [test: apps/admin-api/src/modules/users/users.support.int.test.ts » quản trị công ty A gửi tenant_id của công ty B]
- Kịch bản: khi header lý do gửi rỗng thật hoặc mã hoá hỏng thì 422 REASON_REQUIRED và không đổi gì [test: apps/admin-api/src/modules/users/users.support.int.test.ts » mã hoá hỏng (% không hợp lệ)]
