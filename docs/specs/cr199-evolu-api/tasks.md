---
id: cr199-evolu-api
lát: cr199-evolu-api
cr: CR-199
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
CR-199 phần B (máy chủ), Q14: đội Evolu không còn đường lách «Mở lại tài khoản» và cấp lại mật khẩu không lý do cho nhân viên nội bộ của công ty khách. Đối tượng («target») = `kind=internal` VÀ người gọi `platform_admin` VÀ `user.tenantId ≠ actor.tenantId`: một hàm thuần `isSupportTarget` (`users.rules.ts`), kiểm trên hàng đã khoá, cùng giao dịch, giữ thứ tự khoá cũ.

## Làm
- [x] B3: `guardUnlock` (`users.unlock.ts`) ném 409 `USE_REOPEN` khi target `active=false`, sau khi khoá hàng và TRƯỚC `clearAccountLock`/ghi/audit. Mã khai ở `COMPANY_AREA_ERRORS` (contracts) + `COMPANY_MESSAGES` (`lib/errors.ts`).
- [x] B4: route `/:id/reset-password` đọc `X-Support-Reason` bằng `readSupportReason` (tách khỏi `requireSupportReason`, hành vi cũ giữ); `resetPassword` ném 422 `REASON_REQUIRED` cho target thiếu lý do, sau khi tìm/khoá hàng (404 và tự thao tác vẫn đi trước).
- [x] B1 (có sẵn): `reopenStaff` truyền `supportReason` qua `configWrite` vào audit; `resetStaffPassword` truyền vào `recordAudit`. Test mới xác nhận đúng một dòng audit có `support=true` + `support_reason`.
- [x] Script nội bộ gửi `X-Support-Reason`: `tools/demo/purchase-flow-setup.ts`, `tools/hub-dev/src/fixture.ts`.

## Không làm / Chạm
Không migration, không đổi contract ngoài mã `USE_REOPEN`. Không đụng `apps/admin-web`, `packages/i18n` (nhãn `USE_REOPEN` cho giao diện do lát admin-web). Không sửa `docs/current`, STATE, TECH-DEBT.

## Test tối thiểu
- int: `users.support.int.test.ts` (mới; đỏ trên `5d15245bf`: B3 ×2, B4 ×5), `staff.reopen`, `staff.reset-was-admin`, `users.*`, `staff.*`, `lock-order`, `external-orgs`, M1 `users`/`users-isolation`, M3 `notify-*`/`users-groups`, M4 `audit-*`/`totp-login`.
- int Redis thật: `limit.reopen.int.test.ts` (mới).
- unit: `users.rules.test.ts`, `users.unlock.test.ts` (đua đọc/khoá), `support-reason.test.ts`.

## Quyết định trong lúc làm
- Khoá Redis theo tên VÀ email: `clearAccountLock` (`limit.service.ts`) nay nhận `email` và xoá cả hai khoá (`accountId(tenantKey, chuẩn hoá(x))`); `unlockUser` hưởng chung. Đăng nhập bằng email dùng khoá Redis riêng nên trước đây gỡ khoá chỉ theo tên để sót khoá email.
- `StaffCall.ctx` có `limiter: LoginLimiter | undefined` và `now` BẮT BUỘC khai (test truyền `limiter: undefined` tường minh), `companyRoutes` cùng kiểu; `app.ts` đã truyền sẵn lúc chạy.
- Khoá chỉ gỡ sau mọi kiểm tra, trước ghi DB; Redis lỗi ⇒ 503 như `unlockUser`, có int cho cả ba đường (limiter giả ném lỗi ở `clear`).
- Ca đối chứng của `limit.reopen.int.test.ts` đặt `failed_logins=0, locked_until=null` ở DB trước khi kiểm «vẫn bị chặn», để 423 chỉ có thể đến từ Redis.
- Đua active giữa đọc và khoá: phủ bằng unit `users.unlock.test.ts` (bước `find`/`lock` giả), không thêm hook/sleep vào int.
- Header lý do rỗng thật và `%` hỏng: có int gửi NGUYÊN VĂN bằng request thô (`rawReason` trong `roles.int-fixture.ts`) cho API cũ, cộng unit `readSupportReason`.
- Test khoá sửa (mâu thuẫn trực tiếp với Q14): `staff.reopen.int.test.ts` (Evolu unlock người đã nghỉ: 200 ⇒ 409), `staff.reset-was-admin.int.test.ts` (API cũ không lý do: 200 ⇒ 422, có lý do 200), `M1/users-isolation` ca «binh lock chi…» (Evolu unlock chi: 200 ⇒ 409, dựng lại active bằng SQL), `M1/users` ca M1-R10 zed (Evolu unlock ⇒ 409, rồi mở lại bằng luồng thật `POST /admin/company/staff/:id/reopen` kèm lý do; khẳng định `locked_by_tenant` còn và đăng nhập vẫn bị chặn, rồi các khẳng định gốc với mật khẩu tạm thay mật khẩu cũ). Chỉ thêm header cho dữ liệu chuẩn bị: `M4/audit-secrets`, `M4/totp-login`. Không nới khẳng định nào.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-cr199)

### MODIFIED company/nhan-vien-mo-lai.md
#### Yêu cầu: «Mở lại tài khoản» chỉ cho quản trị công ty (nguồn: cr196-reopen-admin-only)
Chỉ người có Phân quyền: Quản trị (đang làm) mở lại được tài khoản đã nghỉ hay bị khoá; Nhân viên: Quản trị không đủ. Người từng hoặc đang là quản trị công ty (kể cả đã bị hạ quyền trước khi khoá hay cho nghỉ) chỉ đội Evolu mở lại, cần lý do hỗ trợ. API cũ `/admin/users/:id/unlock` theo cùng luật khi người công ty bật lại tài khoản nội bộ đang khoá; gỡ khoá tạm của người đang làm, đối tác và nhân viên Evolu giữ nguyên. CR-199 Q14 (đổi Q12): người Evolu gọi API cũ `/unlock` cho nhân viên nội bộ của công ty khác đang `active=false` bị từ chối 409 `USE_REOPEN` (không ghi gì: hàng người, nhóm, phiên, nhật ký, `config_version`, khoá tạm Redis đều giữ nguyên) và phải dùng «Mở lại tài khoản» (`/admin/company/staff/:id/reopen`, bắt lý do, về nhóm Nhân viên, mật khẩu tạm bắt đổi, nhật ký «Thao tác hỗ trợ» có lý do, đúng một dòng). Kiểm trên hàng đã khoá trong cùng giao dịch.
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
- Kịch bản: khi người Evolu gọi /unlock người đã nghỉ của công ty khách thì 409 USE_REOPEN và dữ liệu, phiên, nhật ký, config_version, khoá Redis không đổi [test: apps/admin-api/src/modules/users/users.support.int.test.ts » 409, hàng người, phiên, nhóm, nhật ký, config_version và khoá tạm Redis không đổi]
- Kịch bản: khi người Evolu gọi /unlock người đang bị khoá (active=false) của công ty khách thì 409 USE_REOPEN và không ghi gì [test: apps/admin-api/src/modules/users/users.support.int.test.ts » 409, hàng người, phiên, nhóm, nhật ký, config_version và khoá tạm Redis không đổi]
- Kịch bản: khi hàng đã khoá khác bản đọc trước (chuyển active giữa lúc đọc và khoá) thì kiểm theo hàng đã khoá [test: apps/admin-api/src/modules/users/users.unlock.test.ts » đọc thấy active=true nhưng khi khoá đã active=false]
- Kịch bản: khi người Evolu gỡ khoá tạm của người đang làm (active=true) thì 200 như cũ và xoá khoá Redis [test: apps/admin-api/src/modules/users/users.support.int.test.ts » Evolu gỡ khoá tạm (active=true, sai mật khẩu)]
- Kịch bản: khi đối tác hoặc nhân viên Evolu active=false thì Evolu /unlock vẫn bật lại như cũ [test: apps/admin-api/src/modules/users/users.support.int.test.ts » đối tác active=false và nhân viên Evolu active=false]
- Kịch bản: khi quản trị công ty (không phải Evolu) /unlock người đã nghỉ thì giữ luật Q12 và vẫn 200 [test: apps/admin-api/src/modules/users/users.support.int.test.ts » quản trị công ty (không phải Evolu) /unlock người đã nghỉ]
- Kịch bản: khi người Evolu /reopen không lý do thì 422 REASON_REQUIRED và không ghi gì [test: apps/admin-api/src/modules/users/users.support.int.test.ts » không lý do ⇒ 422 REASON_REQUIRED, không ghi gì]
- Kịch bản: khi người Evolu /reopen có lý do người đã nghỉ thì về nhóm Nhân viên, mật khẩu cũ hỏng, mật khẩu tạm bắt đổi, một dòng nhật ký có lý do và không chứa mật khẩu [test: apps/admin-api/src/modules/users/users.support.int.test.ts » về nhóm Nhân viên, mật khẩu tạm bắt đổi, đúng một dòng audit có lý do]
- Kịch bản: khi người Evolu /reopen người từng là quản trị thì về nhóm Nhân viên, cờ từng là quản trị vẫn bật, nhóm Hợp đồng đúng như nhân viên thường, một dòng nhật ký có lý do [test: apps/admin-api/src/modules/users/users.support.int.test.ts » về nhóm Nhân viên, mật khẩu tạm bắt đổi, đúng một dòng audit có lý do]
- Kịch bản: khi xét điều kiện đối tượng hỗ trợ (Evolu + nội bộ + công ty khác) thì đúng từng ca [test: apps/admin-api/src/modules/users/users.rules.test.ts » chỉ đúng khi người gọi platform_admin]
- Kịch bản: khi người Evolu qua API cũ unlock người nội bộ đã nghỉ thì 409 USE_REOPEN (thay «giữ nguyên hành vi» của Q12) [test: apps/admin-api/src/modules/company/staff.reopen.int.test.ts » CR-199 Q14: người Evolu qua API cũ unlock]

### MODIFIED company/nhan-vien-cap-lai-mat-khau-q13.md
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

### MODIFIED company/nhan-vien-tai-khoan.md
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

### MODIFIED admin/tenant-user.md
#### Yêu cầu: FR-04/05 · mở khoá, mở lại và cấp lại mật khẩu của người nội bộ công ty khách (CR-199, Q14)
Ghi chú FR-04/05 (mục «User và vai hệ thống») đổi theo Q14, máy chủ: người Evolu KHÔNG bật lại nhân viên nội bộ của công ty khác đang `active=false` qua API cũ `/admin/users/:id/unlock` (409 `USE_REOPEN`); chỉ mở lại qua «Mở lại tài khoản» (`/admin/company/staff/:id/reopen`) có lý do, về nhóm Nhân viên, mật khẩu tạm bắt đổi. Cấp lại mật khẩu cho nhân viên đó (cả API công ty và `/admin/users/:id/reset-password`) phải kèm lý do (`X-Support-Reason`), lý do vào nhật ký «Thao tác hỗ trợ». Gỡ khoá tạm do nhập sai mật khẩu (`active=true`), đối tác và nhân viên Evolu giữ như cũ. Mở lại hoặc cấp lại mật khẩu gỡ cả khoá tạm đăng nhập (xem `company/nhan-vien-tai-khoan.md`). Phần màn hình do lát giao diện (ADDED riêng). KHI GỘP: phải SỬA dòng «FR-04/05» có sẵn (khoảng dòng 18 của `admin/tenant-user.md`, mục «User và vai hệ thống»), không chỉ nối thêm đoạn mới.
- Kịch bản: khi Evolu gọi /unlock người nội bộ công ty khách đã nghỉ thì 409 USE_REOPEN và không ghi gì [test: apps/admin-api/src/modules/users/users.support.int.test.ts » 409, hàng người, phiên, nhóm, nhật ký, config_version và khoá tạm Redis không đổi]
- Kịch bản: khi Evolu cấp lại mật khẩu cho nhân viên công ty khách thiếu lý do thì 422 REASON_REQUIRED [test: apps/admin-api/src/modules/users/users.support.int.test.ts » 422 REASON_REQUIRED, mật khẩu, phiên, nhật ký không đổi]

## Bảng các đường bật lại tài khoản / đặt mật khẩu đã rà (CR-199 B3/B4)
| Đường | Ai gọi được | Kết luận |
|---|---|---|
| `POST /admin/users/:id/unlock` | quản trị công ty (Nhân viên: Quản trị), Evolu | Target `active=false` ⇒ 409 `USE_REOPEN` (`users.unlock.ts`, sau `lockTarget`). Khoá tạm `active=true`, đối tác, nhân viên Evolu như cũ |
| `POST /admin/users/:id/reset-password` | như trên | Target thiếu lý do ⇒ 422 (`users.service.ts` `resetPassword`, sau `lockTarget`) |
| `POST /admin/company/staff/:id/reopen` | Phân quyền: Quản trị, Evolu | Đã bắt lý do ở route (`staff.routes.ts` `reasonGuard`); audit có lý do qua `configWrite` (`staff.service.ts` `reopenStaff`); test mới xác nhận |
| `POST /admin/company/staff/:id/reset-password` | như trên | `reasonGuard` + `recordAudit({supportReason})` (`staff.account.ts`); test cũ + mới |
| `PATCH /admin/users/:id` | quản trị | `diffUser` không có `active`/mật khẩu ⇒ không phải đường bật lại (`users.service.ts` `diffUser`) |
| `POST /admin/users` (trùng user cũ) | quản trị | Tạo mới; trùng ⇒ `USERNAME_TAKEN`/`EMAIL_TAKEN`, không đụng hàng cũ; `POST /staff` trùng người nghỉ ⇒ `STAFF_LEFT_EXISTS` (hỏi mở lại) |
| `external-orgs` (mở lại công ty đối tác) | Evolu | Chỉ bật công ty, user đã vô hiệu GIỮ vô hiệu (`external-orgs.service.ts:149`); đối tác ngoài phạm vi |
| tenants (tạo công ty, mở khoá công ty) | Evolu | Tạo người quản trị đầu tiên (người MỚI, `createFirstAdmin`); mở khoá công ty chỉ gỡ `locked_by_tenant`, không đặt `active` hay mật khẩu |
| import danh tính (`identity-import`) | Evolu | Chỉ chèn người mới (`import.store.ts`), không ghi đè người có sẵn |
| SQL `security definer` / migration | máy chủ | Chỉ hàm cho nghỉ đặt `active=false` (`0043`, `0045`); không hàm nào đặt `active=true`/mật khẩu |
| `tenant-onboard` (`tenant-onboard.run.ts:110-118`) | CLI vận hành | `createUser` người MỚI (mật khẩu theo `opts`), `updateUser` chỉ tên, email, vai (không `active`, không mật khẩu); CLI trên máy chủ, không phải đường HTTP: chỉ báo, không đổi |
| hub-api | dịch vụ | Chỉ đọc `admin.users`; không ghi `active`/mật khẩu |
| `/auth/change-password`, đặt lại bằng token đổi | chính chủ | Tự đổi mật khẩu của mình, ngoài phạm vi |
| CLI/seed (`createUser` có `opts.password`, tool xoá tenant) | vận hành trên máy chủ | Không phải đường HTTP: chỉ báo, không đổi |
| script `tools/demo/purchase-flow-setup.ts`, `tools/hub-dev/src/fixture.ts` | token Evolu gọi API cũ | Đã thêm `X-Support-Reason` (mã hoá URL, lý do mô tả đúng việc) |

## Chưa phủ / rủi ro
- Access token đã cấp còn dùng được tối đa 15 phút sau khi mở lại hoặc cấp lại mật khẩu (giới hạn có từ trước, KHÔNG sửa): `apps/admin-api/src/lib/jwt.ts:14` (`ACCESS_TTL_S = 900`). Điều phối ghi TECH-DEBT.
- DB lùi sau khi đã xoá khoá Redis: chấp nhận như `unlockUser` (khoá chỉ là bộ đếm sai mật khẩu).
- `users-isolation` ca «binh lock chi»: giữ SQL dựng lại `active=true` vì mở lại bằng luồng thật đưa chi về nhóm Nhân viên (mất vai quản trị, ca LAST_ADMIN đổi ý).

## Việc còn lại
Không có phần dở. Ngoài lát: nhãn i18n cho `USE_REOPEN` và nút «Mở lại tài khoản» do lát admin-web; e2e luồng Admin chạy cuối đợt.
