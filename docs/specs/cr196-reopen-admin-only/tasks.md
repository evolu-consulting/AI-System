---
id: cr196-reopen-admin-only
lát: cr196-reopen-admin-only
cr: CR-196
làn: nhanh
migration: 0047
phụ thuộc: cr196-reset-admin-only
---
## Plan (ngắn)
Q12 (`docs/specs/CR-196/decisions.md`, BR-NV-2, BR-NV-4, BR-NG-6): «Mở lại tài khoản» chỉ cho quản trị công ty (Phân quyền: Quản trị); người từng hoặc đang là quản trị công ty chỉ đội Evolu mở lại. Bịt 3 đường: HR khoá rồi `reopen`, HR bật lại bằng `/admin/users/:id/unlock`, quản trị A khoá quản trị B rồi mở lại. Cờ «từng là quản trị» (`admin.users.was_company_admin`) do trigger đặt, không tự tắt, nên hạ quyền trước khi khoá hay cho nghỉ cũng không thoát.

## Làm
- [x] Migration `0047_cr196_was_company_admin.sql` (+ journal idx 47, schema Drizzle): cột cờ (không cấp quyền đọc cho hub); `users_derive_role()` từ bản 0044 + bước bật cờ; điền dữ liệu cũ MỘT câu theo tập từ role hiện tại, `audit_log.before/after.role`, `audit_log.summary.company_role.id` / `summary.before.company_role.id` trỏ nhóm hiện có Phân quyền: Quản trị. Không kích hoạt trigger suy vai trò, không tăng version, không bump config. Chạy lại an toàn.
- [x] `staff.rules.ts`: `reopenDenial` (thứ tự không phải nội bộ, đang làm, Evolu được, người gọi không phải quản trị công ty đang làm, đối tượng từng/đang là quản trị); `AccountFacts.wasAdmin`; `accountDenial` (Q11) giữ nguyên.
- [x] `staff.denial.ts`: `reopenDenyError` + `assertReopenAllowed` (cùng nguồn đọc `accountFacts` như Q11, không bản thứ hai); `staff.repo.ts accountFacts` thêm `was_company_admin` trong cùng MỘT câu.
- [x] `staff.routes.ts`: `POST /:id/reopen` gác `requireArea("perm","admin")`; `staff.service.ts reopenStaff` gọi `assertReopenAllowed` sau `lockAreaAdmins` + `lockStaff`, trong cùng tx.
- [x] API cũ `users.service.unlockUser`: người nội bộ + người gọi không phải Evolu ⇒ `lockAreaAdmins` trước `lockTarget` (cùng thứ tự khoá với reopen), rồi `guardUnlock` (`users.unlock.ts` → `company/public.ts`) khi đối tượng đang `active=false`. Gỡ khoá tạm của người đang làm, đối tác, Evolu giữ nguyên.
- [x] Contract: `StaffRow.can_reopen`; `ACCOUNT_DENY_REASONS` thêm `was_admin`. `staff.account.ts withAccountFlags` tính `can_reopen` bằng `reopenDenial` (cùng MỘT câu `accountFacts`).
- [x] Web: `menuActions` hiện «Mở lại tài khoản» theo `can_reopen`, không theo Nhân viên: Quản trị; hộp Thêm nhân viên: chỉ người có Phân quyền: Quản trị thấy nút mở lại, người khác thấy lời nhắc nhờ quản trị công ty (`company.staff.create.reopenAskOther`); `company.staff.err.denied.was_admin`. Không đổi `denied.protected`. Menu ⋯ không giữ mật khẩu tạm trong cache mutation; riêng `AddStaffDialog` còn giữ mật khẩu tạm trong `data` của mutation (có từ trước, lát này không đổi).
- [x] Đường khác bật lại `active` cho tài khoản nội bộ: chỉ `reopenStaff` và `unlockUser` (PATCH người dùng không nhận `active`; import chỉ tạo mới; `tenants/:id/unlock` là khoá cả công ty). Không còn đường nào ngoài hai chỗ trên.

## Không làm / Chạm
Không đổi Q11 (cấp lại mật khẩu), `lockUser`, «Cho nghỉ», thêm nhân viên (ngoài lời nhắc), xoá quyền cấp riêng khi mở lại, 2FA, `e2e/**` và test khoá (QC làm sau), STATE/TECH-DEBT/docs/uat. Chạm: `packages/db` (migration, schema), `packages/contracts/src/company.ts`, `apps/admin-api/src/modules/company/staff.*`, `users/users.{service,privilege}.ts`, `workspace-web/features/company/staff/*`, i18n company vi/en.

## Test tối thiểu
- unit: `staff.rules.test.ts` (ma trận `reopenDenial`), `staff.lib.test.ts` (`menuActions`, khoá câu lỗi).
- int: `company/staff.reopen.int.test.ts` (HTTP + DB thật, đủ ma trận), `packages/db/src/cr196-was-company-admin.int.test.ts` (backfill 4 nguồn + trigger); `company/staff.reset-was-admin.int.test.ts` (Q13, cả hai API), `staff.perf.int.test.ts` (vẫn MỘT câu `accountFacts`).

## Quyết định trong lúc làm
- Reason riêng `was_admin` cho mở lại (không tái dùng `protected`, để câu «Người này là hoặc từng là quản trị công ty. Nhờ đội Evolu.» đúng cả với người hiện không còn là quản trị; `company.staff.err.denied.protected` giữ nguyên vì e2e khoá đang dùng).
- Cờ `was_company_admin` chỉ bật cho người `kind='internal'` có role `tenant_admin` (không tính `platform_admin`). Trigger cũ chỉ chạy khi đổi `company_role_id`/`role`, nên UPDATE thẳng cột cờ bằng SQL thô vẫn tắt được; mọi đường của ứng dụng không ghi cột này.
- `unlockUser` lấy `lockAreaAdmins` trước `lockTarget` cho người nội bộ khi người gọi không phải Evolu (`guardUnlock`), cùng thứ tự khoá với «Mở lại tài khoản» (tenant, rồi hàng người); `lockTarget` vốn đã khoá cùng hàng, cùng mức, nên không thêm chờ đáng kể.
- Backfill 0047 có 4 nguồn (xem đầu file SQL): role hiện tại; nhật ký `user` before/after.role; nhật ký đổi nhóm trỏ nhóm TỪNG có perm=admin (nhóm hiện tại hoặc nhật ký `config` kind=company_role, kể cả nhóm đã bị hạ hay xoá); người đang ở nhóm đã bị hạ và được tạo trước giờ hạ. Có thể đánh dấu thừa: nguồn 3 không xét thời gian (tính cả người vào nhóm sau khi nhóm bị hạ); nguồn 4 tính cả người tạo trước giờ hạ nhưng vào nhóm sau. Có thể bỏ sót: ghi SQL thô không để lại dấu trong nhật ký; người ở nhóm bị hạ rồi được mở lại về «Nhân viên» mà không còn dấu quản trị nào khác. Chỉ sửa chú thích trong 0047 sau soát vòng 2, câu SQL không đổi.
- Q13: `adminState` (staff.rules.ts) là MỘT chỗ «đang/từng là quản trị»; `accountDenial` trả `protected` cho người ĐANG là quản trị, `was_admin` cho người chỉ TỪNG là; `reopenDenial` trả `was_admin` cho cả hai (Q12 giữ nguyên). Câu chung `company.errors.ACCOUNT_ACTION_DENIED` và guide sửa theo.
- Chưa có test đua cho unlock/reopen: `unlockUser` và `reopenStaff` không có hook chờ; `lock-order.int.test.ts` không kiểm hai hàm này. Thứ tự khoá (tenant trước, rồi tới người) mới được xác nhận bằng đọc code (soát Opus). Nợ: TECH-DEBT #320.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d8)

### ADDED company/nhan-vien-mo-lai.md
#### Yêu cầu: «Mở lại tài khoản» chỉ cho quản trị công ty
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

### ADDED company/nhan-vien-cap-lai-mat-khau-q13.md
#### Yêu cầu: Người từng là quản trị công ty chỉ Evolu cấp lại mật khẩu
Người ĐANG hoặc TỪNG là quản trị công ty (cờ «từng là quản trị»), kể cả nay ở nhóm thường, chỉ đội Evolu cấp lại mật khẩu được, ở API công ty, API cũ `/admin/users/:id/reset-password` và cờ `can_reset_password`. Người đang là quản trị trả lý do `protected`; người chỉ từng là trả `was_admin` («Người này là hoặc từng là quản trị công ty. Nhờ đội Evolu.»). Evolu, đối tác và nhân viên chưa từng là quản trị giữ như cũ.
- Kịch bản: khi quản trị A hạ quyền B qua API đổi nhóm rồi cấp lại mật khẩu bằng cả hai API thì bị từ chối, mật khẩu, phiên và nhật ký không đổi [test: apps/admin-api/src/modules/company/staff.reset-was-admin.int.test.ts » quản trị A hạ quyền B qua API đổi nhóm]
- Kịch bản: khi nhóm bị hạ perm_level thì thành viên cũ vẫn bị từ chối [test: apps/admin-api/src/modules/company/staff.reset-was-admin.int.test.ts » nhóm bị hạ perm_level qua API]
- Kịch bản: khi người đang là quản trị thì giữ lý do protected [test: apps/admin-api/src/modules/company/staff.reset-was-admin.int.test.ts » người ĐANG là quản trị giữ lý do protected]
- Kịch bản: khi người chưa từng là quản trị thì cả hai API cấp lại được [test: apps/admin-api/src/modules/company/staff.reset-was-admin.int.test.ts » người chưa từng là quản trị được cấp lại]
- Kịch bản: khi người Evolu cấp lại cho người từng là quản trị thì được, API công ty cần lý do [test: apps/admin-api/src/modules/company/staff.reset-was-admin.int.test.ts » Evolu vẫn cấp lại được]
- Kịch bản: khi so cờ can_reset_password với POST thì khớp [test: apps/admin-api/src/modules/company/staff.reset-was-admin.int.test.ts » cờ can_reset_password khớp POST]
- Kịch bản: khi người đang làm từng là quản trị rồi bị hạ xuống nhóm thường thì quản trị công ty khác không thấy mục cấp lại, gọi thẳng cả hai API đều 403 was_admin và người đó vẫn đăng nhập được [test: e2e/cr196/reopen.spec.ts » người đang làm từng là quản trị, nay ở nhóm thường]
- Kịch bản: khi xét luật thuần thì người chỉ từng là quản trị trả was_admin, đang là trả protected [test: apps/admin-api/src/modules/company/staff.rules.test.ts » chỉ còn cờ wasAdmin]

### ADDED admin/co-quan-tri-cong-ty.md
#### Yêu cầu: Cờ «từng là quản trị công ty»
Cột `admin.users.was_company_admin` do trigger `users_derive_role` đặt khi người nội bộ có vai trò `tenant_admin` (lúc thêm, đổi nhóm, hoặc nhóm đổi mức Phân quyền), không tự tắt. Dữ liệu cũ điền từ vai trò hiện tại và nhật ký; id lạ hay JSON lạ không làm migration lỗi; chạy lại không đổi kết quả.
- Kịch bản: khi chạy migration trên dữ liệu cũ thì 3 nguồn đầu bật cờ, JSON lạ, tenant khác, đối tác và người chưa từng là quản trị không bật, version và config không đổi [test: packages/db/src/cr196-was-company-admin.int.test.ts » 3 nguồn bật cờ]
- Kịch bản: khi nhóm từng có Phân quyền: Quản trị đã bị hạ hoặc đã xoá thì người từng ở nhóm đó được bật cờ, không đánh dấu cả công ty [test: packages/db/src/cr196-was-company-admin.int.test.ts » vào nhóm sau khi bị hạ]
- Kịch bản: khi thêm người, đổi nhóm hoặc đổi mức Phân quyền của nhóm thì cờ bật và không tắt lại [test: packages/db/src/cr196-was-company-admin.int.test.ts » trigger users_derive_role đặt cờ]

#### Yêu cầu: Hộp Thêm nhân viên khi trùng người đã nghỉ
Quản trị công ty được hỏi «Mở lại tài khoản người này?»; người khác thấy lời nhắc nhờ quản trị công ty mở lại.
- Kịch bản: khi người dùng không có Phân quyền: Quản trị thì không có nút mở lại, chỉ có lời nhắc [test: e2e/cr196/reopen.spec.ts » hộp Thêm nhân viên trùng người đã nghỉ: người chỉ có Nhân viên: Quản trị thấy lời nhắc nhờ quản trị công ty, không có nút mở lại]

## Sửa Delta của lát chưa gộp (trái Q12)
- `cr196-account-help`: dòng «người đã nghỉ chỉ có Mở lại» nay theo cờ `can_reopen`.
- `cr196-reset-admin-only`: ghi chú «`/reopen`: Nhân viên: Quản trị» đã bị Q12 thay.
- Q13: `cr196-account-help` và `cr196-reset-admin-only` (Delta «người đã quản trị công ty khác ⇒ protected») nay chỉ đúng cho người ĐANG là quản trị; người từng là quản trị trả `was_admin`.

## Việc còn lại
- [x] QC: `tests/acceptance/M1/users-isolation.int.test.ts » ADM-BR-08 · M1-R11 · acme có binh + chi` sửa theo Q12 (binh mở khoá chi ⇒ 403, chi vẫn khoá; platform_admin mở khoá chi rồi khoá binh). e2e mới `e2e/cr196/reopen.spec.ts` (5 ca, công ty `off`); e2e cũ (journey-a A12, staff.spec «chip Đã nghỉ») do An thao tác nên giữ nguyên. Chưa chạy e2e (điều phối chạy).
