---
id: cr196-reset-admin-only
lát: cr196-reset-admin-only
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: cr196-account-help
---
## Plan (ngắn)
Q11 (`docs/specs/CR-196/decisions.md`, BR-NV-8): «Cấp lại mật khẩu tạm» chỉ cho quản trị công ty (Phân quyền: Quản trị), không so mức hay quyền nào. Thay luật so mức của lát `cr196-account-help` (Q8, Q10). Làm ở cả `/admin/company/staff/:id/reset-password` và API cũ `/admin/users/:id/reset-password`.

## Làm
- [x] `accountDenial` (`staff.rules.ts`): thứ tự đối tác → chính mình → đã nghỉ → Evolu được → người gọi không có Phân quyền: Quản trị (hoặc không đang làm) `no_perm_admin` → (Q13: người TỪNG là quản trị ⇒ `was_admin`, `accountDenial` dùng chung `adminState`) đối tượng quản trị công ty `protected` → được. Xoá `higher`, `unknown_level`, `no_staff_admin`, `contracts`, `contractsReal`, `NOMINAL`, SQL grant/pack trong `accountFacts` (`levelRank` còn dùng ở `company.rules`, `roles.rules`, giữ).
- [x] `staff.account.ts`: người gọi đọc từ DB cùng câu `accountFacts` trong tx sau `lockAreaAdmins` + `lockStaff` (không tin JWT); cờ và POST dùng chung `accountDenial`; vẫn MỘT câu `accountFacts` mỗi trang.
- [x] `staff.routes.ts`: riêng `POST /:id/reset-password` gác `requireArea("perm","admin")`; các route khác giữ nguyên (kể cả `/reopen`: Nhân viên: Quản trị; Q12 sau đó đổi `/reopen` sang Phân quyền: Quản trị, xem `cr196-reopen-admin-only`).
- [x] API cũ `users.service.resetPassword`: sau `lockTarget`, người nội bộ + người gọi không phải Evolu ⇒ `assertReset` (`users.privilege.ts`) gọi `assertAccountAllowed` (`company/staff.denial.ts`, qua `company/public.ts`): MỘT luật `accountFacts` + `accountDenial` + `denyError` dùng chung với API công ty (đã nghỉ ⇒ `staff_left`, người gọi khoá/thiếu Phân quyền: Quản trị ⇒ FORBIDDEN, quản trị công ty ⇒ `protected`). Đối tác, Evolu, thao tác khác giữ nguyên; `isPermAdmin` giữ cho nơi khác.
- [x] Contract `ACCOUNT_DENY_REASONS` chỉ còn `protected` (Q12 thêm `was_admin`, Q13 dùng cho người TỪNG là quản trị); gỡ khoá i18n vi/en `higher_level`, `unknown_level`; sửa câu `ACCOUNT_ACTION_DENIED`; web: reason lạ ⇒ `company.errors.ACCOUNT_ACTION_DENIED`.
- [x] Web `menuActions`: người không có Nhân viên: Quản trị mà cờ bật ⇒ menu chỉ có «Cấp lại mật khẩu tạm»; không mục nào ⇒ `StaffMenu` không hiện nút ⋯ (đã có sẵn `actions.length === 0 → null`, dùng chung bản điện thoại).
- [x] Guide `admin-users-groups.md` sửa theo luật mới.

## Không làm / Chạm
Không migration, không đổi «Mở lại tài khoản»/«Cho nghỉ»/BR-NV-2/BR-NG-6, không 2FA, không e2e và test khoá (`e2e/cr196/account-help.spec.ts` đỏ cho tới khi qc sửa). Chạm: `company/staff.{rules,repo,account,routes}.ts`, `users/users.service.ts`, `contracts/company.ts`, i18n `company`, `workspace-web/features/company/staff/staff.lib.ts`, guide.

## Test tối thiểu
- unit: `staff.rules.test.ts`, `staff.lib.test.ts`.
- int: `staff.account.int.test.ts` (viết lại theo Q11), `users/users.reset.int.test.ts` (API cũ), `staff.service.int.test.ts` (không đổi, vẫn xanh: M2, M1, HR là quản trị/HR thật).

## Quyết định trong lúc làm
- Soát Opus (M1, M2): API cũ không giữ bản luật thứ hai; dùng `assertAccountAllowed` qua `company/public.ts` (`users` đã import `company/public`, không vòng mới).
- Web: `StaffTab` không ghi «Chỉ xem» khi người dùng có Phân quyền: Quản trị (`showViewOnly(canStaffAdmin || canPermAdmin, …)`), vì họ dùng được «Cấp lại mật khẩu». Chưa sửa rộng hơn.
- `AccountActor` có thêm `active`: người gọi đã nghỉ (JWT còn hạn) ⇒ `no_perm_admin`; thực tế `requireArea` đã trả 401 trước, đây là lớp phòng thủ cùng tx.
- Đối tượng chưa có nhóm quyền nhưng role member ⇒ được cấp lại (Q11 không so mức). `AccountRow` = `AccountFacts` (bỏ `contractsReal`).
- Người Evolu giữ luật cũ: chỉ bị chặn đối tác, chính mình, đã nghỉ; lý do hỗ trợ vẫn bắt buộc.
- Cờ `can_reset_password` lấy cùng `accountDenial` với POST ⇒ khớp theo cấu trúc; test đối chiếu cả ma trận.
- Perf: `staff.perf.int.test.ts` thêm ca `withAccountFlags` 5 và 100 dòng (đúng 1 câu) và p95.

## Việc còn lại
- [x] qc: sửa `e2e/cr196/account-help.spec.ts` theo Q11 (người chỉ Nhân viên: Quản trị không còn mục reset; quản trị công ty cấp lại được cho người mức cao; ca «mức cao hơn» bỏ), đổi tên ca khớp Delta của `cr196-account-help`, rồi `test:lock:write`.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d8)

### ADDED company/nhan-vien-tai-khoan.md
#### Yêu cầu: Chỉ quản trị công ty cấp lại mật khẩu tạm (Q11)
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

### ADDED company/nhan-vien-tai-khoan-ui.md
#### Yêu cầu: Menu cho người chỉ có quyền cấp lại mật khẩu
Người không có Nhân viên: Quản trị nhưng cờ máy chủ bật thấy menu ⋯ chỉ có «Cấp lại mật khẩu tạm»; không có mục nào thì không hiện nút ⋯; lý do lạ từ máy chủ ra câu chung.
- Kịch bản: khi chỉ có cờ reset thì menu chỉ có «reset», dòng của mình và người đã nghỉ không có menu [test: apps/workspace-web/src/features/company/staff/staff.lib.test.ts » menu ⋯ theo cờ × trạng thái]
- Kịch bản: khi lý do lạ hoặc mã cũ thì ra câu chung ACCOUNT_ACTION_DENIED [test: apps/workspace-web/src/features/company/staff/staff.lib.test.ts » lỗi cấp lại mật khẩu → khoá chữ nghiệp vụ]
