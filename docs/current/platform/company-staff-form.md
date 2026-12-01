# Công ty · Form thêm nhân viên: email bắt buộc, báo lỗi, cấp quản lý (CR-197)

Cập nhật: 2026-12-01 · Nguồn: cr197-staff-form (đợt gop-2026-12-01-d9); cr199-staff-head, cr199-qc-fix (đợt gop-cr199).

#### Yêu cầu: Email bắt buộc khi thêm nhân viên ở CÔNG TY (nguồn: cr197-staff-form)
Thêm nhân viên ở CÔNG TY phải có email, cả ở form và máy chủ. Nhân viên cũ chưa có email và «Mở lại tài khoản» giữ nguyên.
- Kịch bản: khi POST thêm nhân viên thiếu email hoặc email null thì hợp đồng từ chối [test: packages/contracts/src/company.test.ts » Nhân viên: username không có '@', hạ chữ thường, email bắt buộc (CR-197 Q1)]
- Kịch bản: khi máy chủ nhận POST thiếu email thì trả 400 VALIDATION_ERROR có path email [test: apps/admin-api/src/modules/company/staff.service.int.test.ts » gán nhóm perm=admin cho người không có email, tạo nhân viên với nhóm đó không email, nâng perm của nhóm có người không email ⇒ EMAIL_REQUIRED]

#### Yêu cầu: Form thêm nhân viên báo mọi ô sai cùng lúc (nguồn: cr197-staff-form)
Bấm Tạo ⇒ mọi ô sai báo dưới từng ô, focus ô sai đầu tiên, sửa ô nào xoá lỗi ô đó. Lỗi máy chủ theo ô hiện dưới ô; lỗi khác hiện khối `role="alert"`, dữ liệu giữ nguyên.
- Kịch bản: khi nhiều ô sai thì mọi ô báo cùng lúc theo thứ tự form [test: apps/workspace-web/src/features/company/staff/staff.form.test.ts » nhiều ô sai cùng lúc ⇒ đủ mọi ô, theo thứ tự trên form]
- Kịch bản: khi VALIDATION_ERROR có issues thì lỗi nằm dưới đúng ô [test: apps/workspace-web/src/features/company/staff/staff.form.test.ts » VALIDATION_ERROR.issues có tên ô ⇒ dưới ô (display_name→name, role_id→roleId)]
- Kịch bản: khi VALIDATION_ERROR có reason thì lỗi nằm dưới ô quản lý hoặc phòng ban [test: apps/workspace-web/src/features/company/staff/staff.form.test.ts » VALIDATION_ERROR.reason: manager_cycle→manager, member_is_head→dept]
- Kịch bản: khi EMAIL_REQUIRED, EMAIL_TAKEN, USERNAME_TAKEN thì lỗi dưới ô [test: apps/workspace-web/src/features/company/staff/staff.form.test.ts » EMAIL_REQUIRED, EMAIL_TAKEN, USERNAME_TAKEN ⇒ dưới ô]
- Kịch bản: khi INVALID_REFERENCE, NOT_FOUND hoặc lỗi lạ thì ô nhóm quyền hoặc khối alert [test: apps/workspace-web/src/features/company/staff/staff.form.test.ts » INVALID_REFERENCE role_id ⇒ ô nhóm quyền, NOT_FOUND ⇒ alert riêng, lỗi lạ ⇒ alert]
- Kịch bản: khi người dùng bấm Tạo để trống thì mọi ô báo lỗi, focus ô đầu, sửa ô nào hết lỗi ô đó [test: e2e/cr196/add-staff.spec.ts » CR-197 mục 7 · bấm Tạo khi để trống: báo MỌI ô sai cùng lúc dưới từng ô, focus ô đầu tiên, sửa ô nào xoá lỗi ô đó]
- Kịch bản: khi email trùng người đang làm thì báo dưới ô Email và giữ dữ liệu [test: e2e/cr196/add-staff.spec.ts » CR-197 mục 7 · email trùng người đang làm: báo dưới ô Email, dữ liệu đã nhập giữ nguyên]

#### Yêu cầu: Lý do không cấp lại được mật khẩu (nguồn: cr197-staff-form)
Người có Phân quyền: Quản trị, ở dòng KHÁC mình, chưa nghỉ, mà máy chủ không cho cấp lại ⇒ mục «Cấp lại mật khẩu tạm» hiện mờ kèm lý do. Dòng của mình, người đã nghỉ, người không có Phân quyền: Quản trị: như cũ.
- Kịch bản: khi người xem có Phân quyền: Quản trị và dòng khác không cấp lại được thì có mục mờ [test: apps/workspace-web/src/features/company/staff/staff.form.test.ts » có Phân quyền: Quản trị, dòng khác, chưa nghỉ, máy chủ không cho ⇒ resetDenied]
- Kịch bản: khi dòng của mình, người đã nghỉ hoặc không có Phân quyền thì như cũ [test: apps/workspace-web/src/features/company/staff/staff.form.test.ts » không có Phân quyền, dòng của mình, người đã nghỉ, hoặc máy chủ cho ⇒ như cũ]
- Kịch bản: khi xem dòng quản trị khác trên trang thì mục mờ có lý do, dòng của mình không có mục [test: e2e/cr196/account-help.spec.ts » CR-197 mục 1 · BR-NV-8 · dòng của mình không có mục «Cấp lại mật khẩu tạm», dòng quản trị công ty khác: mục mờ kèm lý do «Nhờ đội Evolu»]

#### Yêu cầu: Cảnh báo và xác nhận nhóm có Phân quyền: Quản trị (nguồn: cr197-staff-form)
Hộp Thêm nhân viên cảnh báo khi nhóm đang chọn là nhóm quản trị. Đổi nhóm trong bảng sang nhóm quản trị (nhóm cũ chưa phải) ⇒ hỏi xác nhận; Huỷ ⇒ không gọi API. Thiếu email ⇒ nói rõ chưa vào được nhóm này.
- Kịch bản: khi nhóm mới là quản trị và nhóm cũ chưa phải thì hỏi xác nhận [test: apps/workspace-web/src/features/company/roles/roles-logic.test.ts » chỉ hỏi khi nhóm mới là quản trị và nhóm cũ chưa phải]
- Kịch bản: khi nhóm là quản trị thì nhận ra đúng [test: apps/workspace-web/src/features/company/staff/staff.form.test.ts » nhóm có Phân quyền: Quản trị]
- Kịch bản: khi API trả EMAIL_REQUIRED lúc đổi nhóm thì báo thiếu email [test: apps/workspace-web/src/features/company/roles/roles-logic.test.ts » CR-197: thiếu email ⇒ nói thiếu email, chưa vào được nhóm này]

#### Yêu cầu: Cấp quản lý chỉ gồm trưởng phòng (BR-189-5)
Ô «Cấp quản lý» ở hộp Thêm nhân viên và hộp Chuyển phòng chỉ liệt kê trưởng phòng, lấy từ dữ liệu sơ đồ đã tải (không thêm API), mỗi người một lần, tìm được khi gõ không dấu, loại người đang sửa và cấp dưới mọi tầng của họ (chịu được dữ liệu có vòng). Gợi ý: khi ô trống và phòng đang chọn có trưởng phòng hợp lệ thì hiện nút «Gợi ý: <tên>», bấm mới gán, đổi phòng thì gợi ý đổi theo, không tự đổi giá trị đã chọn. Người đang có quản lý cũ không phải trưởng phòng được giữ nguyên, kèm cảnh báo vàng dưới ô; quản lý cũ đó không nằm trong danh sách. Máy chủ từ chối `manager_not_head` ⇒ dưới ô (hộp Thêm) hoặc câu lỗi rõ (hộp Chuyển phòng).
- Kịch bản: khi lấy ứng viên thì chỉ trưởng phòng, không lặp [test: apps/workspace-web/src/features/company/staff/heads.test.ts » chỉ trưởng phòng, mỗi người một lần (trưởng nhiều phòng không lặp)]
- Kịch bản: khi gõ không dấu thì vẫn tìm được [test: apps/workspace-web/src/features/company/staff/heads.test.ts » tìm được khi gõ không dấu (tên và tên đăng nhập)]
- Kịch bản: khi chuyển phòng thì loại chính người đó [test: apps/workspace-web/src/features/company/staff/heads.test.ts » loại chính người đang được chuyển phòng]
- Kịch bản: khi máy chủ trả manager_not_head thì lỗi ở ô Cấp quản lý hoặc câu lỗi rõ [test: apps/workspace-web/src/features/company/staff/staff.form.test.ts » form Thêm ⇒ ô Cấp quản lý, hộp Chuyển phòng ⇒ câu lỗi rõ]
- Kịch bản: khi ô chọn huỷ signal lúc đang tải thì truy vấn chung không bị huỷ và dữ liệu vẫn về cache [test: apps/workspace-web/src/features/company/staff/heads.source.test.ts » huỷ signal của ô chọn khi đang tải ⇒ truy vấn chung không bị huỷ và dữ liệu vẫn về cache]
- Kịch bản: khi dữ liệu đã cũ thì tải lại, còn mới thì không [test: apps/workspace-web/src/features/company/staff/heads.source.test.ts » dữ liệu đã cũ (quá staleTime) ⇒ tải lại, còn mới ⇒ không tải lại]
- Kịch bản: khi hai lời gọi cùng lúc thì chỉ tải một lần [test: apps/workspace-web/src/features/company/staff/heads.source.test.ts » hai lời gọi cùng lúc ⇒ chỉ tải một lần]
- Kịch bản: khi mở ô Cấp quản lý trong hộp Thêm thì chỉ thấy trưởng phòng [test: e2e/cr196/staff-form.spec.ts » CR-197 BR-189-5 · Cấp quản lý trong hộp Thêm chỉ có trưởng phòng]
- Kịch bản: khi sửa một người thì cấp dưới nhiều tầng không nằm trong danh sách [test: apps/workspace-web/src/features/company/staff/heads.cr199.test.ts » loại chính họ và cấp dưới nhiều tầng]
- Kịch bản: khi dữ liệu có vòng thì không treo và vẫn loại cấp dưới [test: apps/workspace-web/src/features/company/staff/heads.cr199.test.ts » dữ liệu có vòng không treo, vẫn loại cấp dưới]
- Kịch bản: khi quản lý cũ không phải trưởng phòng thì không nằm trong danh sách [test: apps/workspace-web/src/features/company/staff/heads.cr199.test.ts » quản lý cũ không phải trưởng phòng không nằm trong danh sách]
- Kịch bản: khi đổi phòng thì gợi ý đổi theo [test: apps/workspace-web/src/features/company/staff/heads.cr199.test.ts » đổi phòng thì gợi ý đổi theo]
- Kịch bản: khi phòng chưa có trưởng phòng thì không gợi ý [test: apps/workspace-web/src/features/company/staff/heads.cr199.test.ts » phòng chưa có trưởng phòng hoặc chưa chọn phòng thì không gợi ý]
- Kịch bản: khi trưởng phòng là cấp dưới của người đó thì không gợi ý [test: apps/workspace-web/src/features/company/staff/heads.cr199.test.ts » trưởng phòng là cấp dưới của người đó (sẽ tạo vòng) thì không gợi ý]
- Kịch bản: khi quản lý không phải trưởng phòng thì cảnh báo [test: apps/workspace-web/src/features/company/staff/heads.cr199.test.ts » quản lý không phải trưởng phòng thì cảnh báo]
- Kịch bản: khi sơ đồ đang tải hoặc lỗi thì không cảnh báo sai [test: apps/workspace-web/src/features/company/staff/heads.cr199.test.ts » org đang tải hoặc lỗi thì không cảnh báo sai]
- Kịch bản: khi quản lý cũ không phải trưởng phòng thì hộp có cảnh báo và lưu đổi phòng vẫn giữ quản lý [test: e2e/cr196/cr199-staff-head.spec.ts » quản lý cũ không phải trưởng phòng: cảnh báo ở bảng và hộp, đổi phòng vẫn giữ quản lý]
- Kịch bản: khi ô trống thì gợi ý trưởng phòng, bấm mới gán [test: e2e/cr196/cr199-staff-head.spec.ts » ô trống: gợi ý trưởng phòng, bấm mới gán, lưu rồi kiểm bằng API]
- Kịch bản: khi cấp dưới là trưởng phòng thì không có trong danh sách và máy chủ chặn vòng [test: e2e/cr196/cr199-staff-head.spec.ts » cấp dưới không nằm trong danh sách và máy chủ chặn vòng]
- Kịch bản: khi gọi thẳng API gán người không phải trưởng phòng thì 400 và không ghi [test: e2e/cr196/cr199-staff-head.spec.ts » gọi thẳng API gán người không phải trưởng phòng: 400 và không ghi]
- Kịch bản: khi chọn phòng trong hộp Thêm thì có «Gợi ý», bấm thì ô hiện tên, Huỷ không tạo tài khoản [test: e2e/cr196/cr199-staff-head.spec.ts » hộp Thêm nhân viên: chọn phòng thì có «Gợi ý», bấm thì ô hiện tên, Huỷ không tạo tài khoản]
- Kịch bản: khi chữ «Gợi ý» ở nền sáng thì tương phản ≥ 4,5:1 [test: e2e/cr196/cr199-staff-head.spec.ts » chữ «Gợi ý» đủ tương phản (≥ 4,5:1) ở nền sáng]
- Kịch bản: khi chữ «Gợi ý» ở nền tối thì tương phản ≥ 4,5:1 [test: e2e/cr196/cr199-staff-head.spec.ts » chữ «Gợi ý» đủ tương phản (≥ 4,5:1) ở nền tối]
- Kịch bản: khi công ty màu cam và nền sáng thì chữ «Gợi ý» đạt 4,5:1 [test: e2e/cr196/cr199-staff-head.spec.ts » công ty màu cam: chữ «Gợi ý» đủ tương phản (≥ 4,5:1) ở nền sáng]
- Kịch bản: khi công ty màu cam và nền tối thì chữ «Gợi ý» đạt 4,5:1 [test: e2e/cr196/cr199-staff-head.spec.ts » công ty màu cam: chữ «Gợi ý» đủ tương phản (≥ 4,5:1) ở nền tối]
- Kịch bản: khi đổi màu công ty thì nút «Gợi ý» dùng chữ trung tính, có gạch chân và vòng focus [test: apps/workspace-web/src/features/company/staff/staff-style.test.ts » nút dùng chữ trung tính, không dùng text-act, giữ gạch chân và vòng focus]

#### Yêu cầu: Lỗi cũ được xoá, lỗi chung luôn nhìn thấy (nguồn: cr197-staff-form)
Bấm Tạo lại xoá lỗi và khối alert cũ; gợi ý tên đăng nhập đổi theo họ tên xoá lỗi ô tên đăng nhập; lời hỏi mở lại chỉ hết khi tên đăng nhập hoặc email đổi, hoặc form sai. Khối alert chung tự cuộn vào vùng nhìn thấy mỗi lần báo lỗi, kể cả cùng một câu; lỗi ở ô thì focus ô đó trước.
- Kịch bản: khi nhập họ tên sau khi báo lỗi thì lỗi tên đăng nhập biến mất [test: e2e/cr196/staff-form.spec.ts » CR-197 mục 7 · bấm Tạo để trống rồi nhập họ tên: lỗi tên đăng nhập tự biến mất khi gợi ý về]
- Kịch bản: khi máy chủ trả lỗi lạ thì alert nằm trong vùng nhìn thấy ở 1440px [test: e2e/cr196/staff-form.spec.ts » CR-197 mục 7 · lỗi lạ của máy chủ: khối alert nằm trong vùng nhìn thấy ở 1440px, dữ liệu giữ nguyên]
- Kịch bản: khi máy chủ trả lỗi lạ thì alert nằm trong vùng nhìn thấy ở 390px [test: e2e/cr196/staff-form.spec.ts » CR-197 mục 7 · lỗi lạ của máy chủ: khối alert nằm trong vùng nhìn thấy ở 390px, dữ liệu giữ nguyên]

#### Yêu cầu: Cảnh báo nhóm quản trị trong hộp Thêm và Huỷ khi đổi nhóm trong bảng (nguồn: cr197-staff-form)
- Kịch bản: khi tự chọn nhóm quản trị thì có cảnh báo, chọn lại nhóm thường thì hết [test: e2e/cr196/staff-form.spec.ts » CR-197 mục 2 · hộp Thêm: tự chọn nhóm quản trị ⇒ có cảnh báo, chọn lại nhóm thường ⇒ hết]
- Kịch bản: khi nhóm tự điền theo chức danh là nhóm quản trị thì cũng có cảnh báo [test: e2e/cr196/staff-form.spec.ts » CR-197 mục 2 · hộp Thêm: nhóm được điền tự động theo chức danh là nhóm quản trị ⇒ cũng có cảnh báo]
- Kịch bản: khi đổi nhóm trong bảng thì Huỷ không gọi PUT và Xác nhận gọi đúng một PUT [test: e2e/cr196/staff-form.spec.ts » CR-197 mục 2 · đổi nhóm trong bảng sang nhóm quản trị: Huỷ ⇒ 0 PUT và ô về nhóm cũ, Xác nhận ⇒ đúng 1 PUT]

#### Yêu cầu: Thiếu email khi đổi nhóm của cả nhóm (nguồn: cr197-staff-form)
- Kịch bản: khi EMAIL_REQUIRED có count thì báo còn N người chưa có email, không có count thì câu về một người [test: apps/workspace-web/src/features/company/roles/roles-logic.test.ts » RoleDialog: có count ⇒ khoá «còn N người chưa có email», một người (không count) ⇒ câu về một người]
