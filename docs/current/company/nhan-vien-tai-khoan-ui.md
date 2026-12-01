# Công ty · Menu cấp lại mật khẩu tạm (CR-196, Q11-Q13)

Cập nhật: 2026-12-01 · Nguồn: cr196-account-help, cr196-reset-admin-only (đợt gop-2026-12-01-d8); cr199-staff-head (đợt gop-cr199).

#### Yêu cầu: Menu và xác nhận trong tab Nhân viên (nguồn: cr196-account-help)
Menu ⋯ hiện «Cấp lại mật khẩu tạm» theo cờ máy chủ; hỏi xác nhận có tên người; huỷ không gọi API; lỗi bằng câu nghiệp vụ.
- Kịch bản: khi cờ máy chủ bật thì mục hiện, bất kể trạng thái; người đã nghỉ chỉ có «Mở lại» khi cờ `can_reopen` bật (Q12); dòng của mình chỉ có «Chuyển phòng ban» [test: apps/workspace-web/src/features/company/staff/staff.lib.test.ts » menu ⋯ theo cờ × trạng thái]
- Kịch bản: khi xác nhận thì gọi đúng một lần, bấm lặp bị bỏ, mật khẩu tạm chỉ đi vào hộp hiện một lần, không vào thông báo [test: apps/workspace-web/src/features/company/staff/account-action.test.ts » createAccountRunner]
- Kịch bản: khi máy chủ từ chối thì ra đúng khoá chữ theo lý do [test: apps/workspace-web/src/features/company/staff/staff.lib.test.ts » lỗi cấp lại mật khẩu → khoá chữ nghiệp vụ]
- Kịch bản: khi bấm Huỷ ở hộp xác nhận thì không gọi API [test: e2e/cr196/account-help.spec.ts » CR-196 Q5 · Huỷ ở hộp xác nhận ⇒ không có request POST cấp lại, hộp đóng, không hiện mật khẩu]
- Kịch bản: khi cấp lại cho người đã đăng nhập thì một POST, mật khẩu hiện một lần, phiên cũ mất, mật khẩu cũ hỏng, mật khẩu tạm bắt đổi [test: e2e/cr196/account-help.spec.ts » CR-196 Q5 · cấp lại mật khẩu tạm cho người ĐÃ đăng nhập: đúng một POST, hiện một lần, đóng rồi biến mất]
- Kịch bản: khi dòng của mình hay quản trị công ty thì không có mục «Cấp lại mật khẩu tạm» ⚠ Đã đổi tiếp (cr197-staff-form): người có Phân quyền: Quản trị thấy mục «Cấp lại mật khẩu tạm» hiện mờ kèm lý do ở dòng quản trị khác (không ẩn); dòng của mình, người đã nghỉ và người không có Phân quyền: Quản trị giữ như cũ (`platform/company-staff-form.md`); tiêu đề e2e mới ở `e2e/cr196/account-help.spec.ts:282` [test: thủ công — luật đã được cr197-staff-form thay (mục «Cấp lại mật khẩu tạm» hiện mờ kèm lý do, không ẩn, e2e/cr196/account-help.spec.ts)] ⚠ Đã đổi tiếp (cr197-staff-form): người có Phân quyền: Quản trị thấy mục «Cấp lại mật khẩu tạm» hiện mờ kèm lý do ở dòng quản trị khác (không ẩn); dòng của mình, người đã nghỉ và người không có Phân quyền: Quản trị giữ như cũ (`platform/company-staff-form.md`); tiêu đề e2e mới ở `e2e/cr196/account-help.spec.ts:282` [test: e2e/cr196/account-help.spec.ts » CR-196 Q11 · BR-NV-8 · quản trị công ty không thấy mục «Cấp lại mật khẩu tạm» ở dòng của mình và của quản trị công ty khác]
- Kịch bản: khi người không có Nhân viên: Quản trị và cờ tắt thì không có menu ⋯ [test: e2e/cr196/account-help.spec.ts » CR-196 Q11 · người chỉ xem (không có Nhân viên: Quản trị): không có menu ⋯]
- Kịch bản: khi cờ cũ rồi bấm thì hiện câu lỗi nghiệp vụ, không hiện mật khẩu, danh sách nạp lại [test: e2e/cr196/account-help.spec.ts » CR-196 Q11 · cờ cũ: đối tượng bị nâng lên quản trị công ty sau khi mở danh sách ⇒ câu lỗi nghiệp vụ, không hiện mật khẩu, danh sách nạp lại, mục biến mất]
- Kịch bản: khi người có mức Việc cao hơn thì có mục «Cấp lại mật khẩu tạm» [test: e2e/cr196/account-help.spec.ts » CR-196 Q11 · người có mức Việc cao hơn nay CÓ mục «Cấp lại mật khẩu tạm»]
- Kịch bản: khi người chỉ có Nhân viên: Quản trị thì menu không có mục cấp lại và cả hai API 403 [test: e2e/cr196/account-help.spec.ts » CR-196 Q11 · BR-NV-8 · người chỉ có Nhân viên: Quản trị: menu ⋯ có «Chuyển phòng ban», không có «Cấp lại mật khẩu tạm», gọi thẳng cả hai API đều 403]
- Kịch bản: khi điện thoại 390px thì nút ⋯, mục menu, nút xác nhận cao ≥ 44px và không tràn ngang [test: e2e/cr196/account-help.spec.ts » CR-196 Q5 · điện thoại 390px: nút ⋯, mục menu, nút xác nhận cao ≥ 44px, trang không tràn ngang]
- Kịch bản: khi menu ⋯ dựng thì không có mục «Tắt 2FA» với mọi cờ và trạng thái [test: apps/workspace-web/src/features/company/staff/staff.lib.test.ts » menu ⋯ theo cờ × trạng thái]

#### Yêu cầu: Menu cho người chỉ có quyền cấp lại mật khẩu (nguồn: cr196-reset-admin-only)
Người không có Nhân viên: Quản trị nhưng cờ máy chủ bật thấy menu ⋯ chỉ có «Cấp lại mật khẩu tạm»; không có mục nào thì không hiện nút ⋯; lý do lạ từ máy chủ ra câu chung.
- Kịch bản: khi chỉ có cờ reset thì menu chỉ có «reset», dòng của mình và người đã nghỉ không có menu [test: apps/workspace-web/src/features/company/staff/staff.lib.test.ts » menu ⋯ theo cờ × trạng thái]
- Kịch bản: khi lý do lạ hoặc mã cũ thì ra câu chung ACCOUNT_ACTION_DENIED [test: apps/workspace-web/src/features/company/staff/staff.lib.test.ts » lỗi cấp lại mật khẩu → khoá chữ nghiệp vụ]

#### Yêu cầu: Mật khẩu tạm không nằm trong dữ liệu của mutation (#322)
Khi Thêm nhân viên hoặc Mở lại thành công, mật khẩu tạm đi thẳng từ phản hồi vào hộp «hiện một lần»; dữ liệu mutation (cache) trả về không có mật khẩu. Đóng hộp thì mật khẩu bị xoá khỏi state. Không lưu vào cache, storage, log hay thông báo.
- Kịch bản: khi mutation thành công thì cache không chứa mật khẩu, hộp vẫn nhận được và đóng hộp thì state hết [test: apps/workspace-web/src/features/company/staff/temp-password.test.ts » mutation thành công: cache không chứa mật khẩu, hộp vẫn nhận được, đóng hộp thì state hết]
- Kịch bản: khi đối chứng cách cũ thì cache chứa mật khẩu [test: apps/workspace-web/src/features/company/staff/temp-password.test.ts » đối chứng: trả nguyên temp_password từ mutationFn thì cache CHỨA mật khẩu]
- Kịch bản: khi Thêm hoặc Mở lại thì mật khẩu đi qua passThroughTemp [test: apps/workspace-web/src/features/company/staff/temp-password.test.ts » AddStaffDialog đưa mật khẩu qua passThroughTemp cho cả create lẫn reopen]
