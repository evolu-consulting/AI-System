---
id: cr199-evolu-ui
lát: cr199-evolu-ui
cr: CR-199
làn: nhanh
migration: không
phụ thuộc: cr199-evolu-api (chỉ ca e2e (d))
---
## Plan (ngắn)
CR-199 phần B (#321), giao diện Admin cho đội Evolu. Luật: `docs/specs/CR-199/plan.md` phần B, Q14 ở `docs/specs/CR-196/decisions.md`.
Đối tượng = người đăng nhập `platform_admin` + user `kind=internal` + `user.tenant_id` khác công ty người đăng nhập (`isEvoluTarget`). Người khác giữ nguyên.

## Làm
- [x] `lib/support-action.ts`: đối tượng, kiểm lý do (trim, ≤ 500), URL + header `X-Support-Reason`, ánh xạ lỗi, `takeTemp` (mật khẩu tạm không vào `data` mutation).
- [x] `lib/status.ts`: `rowActions(..., target)` thêm `reopen`; đối tượng `active=false` chỉ còn «Mở lại tài khoản».
- [x] `components/dialogs/SupportReasonDialog.tsx`, `hooks/use-user-actions.tsx`, `api.ts`, `user-columns.tsx`, `UserTable.tsx`, `UsersPage.tsx`; i18n `users.menu.reopen`, `users.support.*` (vi + en).
- [x] Sửa `useUserAction`: đường cũ `reset-password` cũng không để mật khẩu trong `data`/cache.
- [x] e2e `e2e/cr199-evolu-support.spec.ts` (chỉ viết, điều phối chạy): nhật ký công ty, chỉ-bị-khoá, từng-là-quản-trị, nhân viên Evolu, focus, giao diện sáng/tối thật. Ca đối tác: không dựng được ở e2e, phủ bằng unit.

## Không làm / Chạm
Không đụng `apps/admin-api`, `packages/contracts`, `tools`, `packages/db`. Hộp «Tạo user» còn giữ mật khẩu tạm ở kết quả mutation `useCreateUser`: ngoài phạm vi, báo.

## Test tối thiểu
Unit `apps/admin-web/src/features/users/lib/*.test.ts`; e2e nhóm cấu hình gốc `playwright.config.ts` (admin-web + admin-api thật).

## Quyết định trong lúc làm
- Hàng cũ (đợt soát 3): `VALIDATION_ERROR` + `details.reason` `staff_not_left`/`staff_left`, `USE_REOPEN`, 404, 409, mạng đứt ⇒ câu nêu việc kế tiếp, tải lại danh sách (cờ `reload`), hộp giữ chữ và khoá nút gửi (cờ `stale`). «Mở khoá» ở menu cũng đi qua cùng bảng ánh xạ.
- Tải lại danh sách không còn nằm trong `onSuccess` của mutation (không chờ), để hộp lý do đóng ngay.
- Chặn rời trang: `TempPasswordLeaveGuard` (`useBlocker` + `beforeunload`), chỉ khi đang gửi hoặc hộp mật khẩu đang mở (kể cả đường `reset` cũ). Mật khẩu không lưu ở đâu khác.
- Công ty đang bị khoá: danh sách user không có cờ khoá công ty cho người `active=false` (`users.repo.ts:140-142`) và không thêm request/contract ⇒ KHÔNG vô hiệu theo trạng thái thật; thay bằng dòng nhắc trong hộp «Mở lại tài khoản».
- Chạy e2e an toàn: spec tự đặt `PLAYWRIGHT_NO_COPY_PROMPT=1` (tắt ARIA snapshot `error-context.md`, đọc ở `playwright/lib/index.js`) và `test.use({screenshot:"off",trace:"off",video:"off"})`; lệnh: `$env:PLAYWRIGHT_NO_COPY_PROMPT=1; powershell -File deploy/evotest/run-tests.ps1 -Step e2e -Filter "e2e/cr199-evolu-support.spec.ts e2e/users.spec.ts"`.
- Mục «Mở lại tài khoản» khi công ty đang bị khoá (`locked_by_tenant`): hiện mờ kèm dòng «Công ty đang bị khoá. Mở khoá công ty trước.».
- Đối tượng hỗ trợ dùng tên như màn CÔNG TY: «Cấp lại mật khẩu tạm». Lỗi `ACCOUNT_ACTION_DENIED` nêu lý do theo `details.reason`.
- Focus: hộp lý do không tự trả focus; nơi gọi trả về nút ⋯ (tìm lại theo `data-row-menu`) sau khi hộp mật khẩu đóng hoặc khi Huỷ.
- Mã lỗi (`USE_REOPEN`, `REASON_REQUIRED`...) so theo chuỗi `ApiError.code`/`status`, không thêm vào contract.
- Spec cũ sửa theo Q14: `e2e/users.spec.ts` ca «khoá lan … mở khoá» (nay «Mở lại tài khoản» có lý do) và ca «reset mật khẩu lan» (nay hộp có lý do).

## Delta (so với docs/current)
Trạng thái gộp: chưa gộp

### ADDED admin/nguoi-dung-ho-tro-evolu.md
#### Yêu cầu: Đội Evolu mở lại tài khoản nhân viên công ty khách (CR-199 B1)
Người đăng nhập là platform_admin, với nhân viên nội bộ của công ty khác đã nghỉ hoặc bị khoá (`active=false`): menu không có «Mở khoá» và «Cấp lại mật khẩu tạm», chỉ có «Mở lại tài khoản»; vẫn có Sửa, Đăng xuất mọi thiết bị và Tắt 2FA (nếu đã bật) như trước. Bấm thì hộp nêu việc sẽ xảy ra, nhắc «nếu công ty đang bị khoá thì mở khoá công ty trước», và bắt «Lý do hỗ trợ» (≤ 500 ký tự, công ty xem được trong nhật ký); thành công hiện mật khẩu tạm một lần.
- Kịch bản: khi người nghỉ là đối tượng hỗ trợ thì không có «Mở khoá» và «Cấp lại mật khẩu tạm», chỉ có «Mở lại tài khoản» [test: apps/admin-web/src/features/users/lib/status.test.ts » đã nghỉ: chỉ Mở lại tài khoản, không Mở khoá, không Cấp lại mật khẩu]
- Kịch bản: khi công ty đang khoá người đó theo cờ `locked_by_tenant` thì «Mở lại tài khoản» mờ [test: apps/admin-web/src/features/users/lib/status.test.ts » đã nghỉ và công ty đang khoá: Mở lại bị vô hiệu]
- Kịch bản: khi lý do rỗng hoặc quá 500 ký tự thì không gửi [test: apps/admin-web/src/features/users/lib/support-action.test.ts » rỗng, toàn khoảng trắng, quá 500 ký tự ⇒ không gửi]
- Kịch bản: khi gửi thì gọi API công ty kèm header lý do mã hoá [test: apps/admin-web/src/features/users/lib/support-action.test.ts » URL và header: đường công ty, tenant_id, lý do có dấu được mã hoá sau khi trim]
- Kịch bản: khi người đã nghỉ được mở lại thì mật khẩu tạm bắt đổi, mật khẩu cũ hỏng, nhật ký công ty đúng một dòng có lý do, đóng hộp thì mật khẩu biến khỏi trang [test: e2e/cr199-evolu-support.spec.ts » CR-199 B (a) · người đã nghỉ chỉ có «Mở lại tài khoản»: thiếu lý do không gửi, có lý do ⇒ mật khẩu tạm bắt đổi, mật khẩu cũ hỏng, đóng hộp thì mật khẩu biến khỏi DOM]
- Kịch bản: khi gọi thẳng API mở khoá cho người đã nghỉ của công ty khách thì bị từ chối bảo dùng «Mở lại tài khoản» [test: e2e/cr199-evolu-support.spec.ts » CR-199 B (d) · gọi thẳng /admin/users/:id/unlock cho người đã nghỉ của công ty khách ⇒ 409 USE_REOPEN (cần lát máy chủ)]
- Kịch bản: khi hàng trên màn hình đã cũ (người bị khoá tạm rồi công ty cho nghỉ, bấm «Mở khoá») thì báo dùng «Mở lại tài khoản», tải lại danh sách, menu có thao tác mới [test: e2e/cr199-evolu-support.spec.ts » CR-199 B (h1) · hàng cũ: nút «Mở khoá» của người bị khoá tạm, rồi công ty cho người đó nghỉ ⇒ câu «dùng Mở lại tài khoản», danh sách tải lại, menu có thao tác mới]
- Kịch bản: khi hàng đã cũ (người vừa được công ty mở lại, bấm «Mở lại tài khoản») thì hộp giữ chữ, báo đang hoạt động, không gửi lại được, Đóng rồi menu có «Cấp lại mật khẩu tạm» [test: e2e/cr199-evolu-support.spec.ts » CR-199 B (h2) · hàng cũ: nút «Mở lại tài khoản» của người vừa được công ty mở lại ⇒ hộp giữ chữ, báo «đang hoạt động», không gửi lại được, Đóng rồi menu có «Cấp lại mật khẩu tạm»]
- Kịch bản: khi lỗi hàng cũ hoặc mạng đứt thì nêu việc kế tiếp, tải lại danh sách và không cho gửi lại [test: apps/admin-web/src/features/users/lib/support-action.test.ts » hàng cũ: VALIDATION_ERROR staff_not_left / staff_left, USE_REOPEN, mạng đứt ⇒ nêu việc kế tiếp, tải lại danh sách, không cho gửi lại]
- Kịch bản: khi tải lại danh sách chậm thì hộp lý do vẫn đóng ngay và đóng hộp mật khẩu sớm không lộ lại hộp lý do [test: e2e/cr199-evolu-support.spec.ts » CR-199 B (f) · tải lại danh sách chậm không giữ hộp lý do: hộp lý do đóng ngay khi có kết quả, đóng hộp mật khẩu sớm không lộ lại hộp lý do, focus về ⋯]
- Kịch bản: khi hộp mật khẩu đang mở mà bấm Back thì bị chặn và báo mật khẩu sẽ mất, cách lấy lại là «Cấp lại mật khẩu tạm» [test: e2e/cr199-evolu-support.spec.ts » CR-199 B (g) · Back khi hộp mật khẩu đang mở bị chặn, báo mật khẩu sẽ mất và cách lấy lại, Ở lại thì mật khẩu còn]

#### Yêu cầu: Đội Evolu cấp lại mật khẩu tạm có lý do (CR-199 B4)
Với đối tượng hỗ trợ đang hoạt động, «Cấp lại mật khẩu tạm» có ô lý do bắt buộc; đối tác và nhân viên Evolu giữ như cũ (không ô lý do).
- Kịch bản: khi người không phải đối tượng thì giữ nguyên Mở khoá và Cấp lại mật khẩu [test: apps/admin-web/src/features/users/lib/status.test.ts » không phải đối tượng: giữ nguyên Mở khoá cho người active=false]
- Kịch bản: khi tạm khoá do sai mật khẩu thì vẫn Mở khoá như cũ [test: apps/admin-web/src/features/users/lib/status.test.ts » tạm khoá sai mật khẩu (active): vẫn Mở khoá và Cấp lại mật khẩu]
- Kịch bản: khi xác định đối tượng thì chỉ platform_admin với nội bộ khác công ty [test: apps/admin-web/src/features/users/lib/support-action.test.ts » đối tác, nhân viên Evolu, người đăng nhập không phải Evolu ⇒ không]
- Kịch bản: khi thiếu lý do thì báo tại ô, có lý do thì ra mật khẩu tạm và lý do vào nhật ký công ty [test: e2e/cr199-evolu-support.spec.ts » CR-199 B (b) · cấp lại mật khẩu tạm cho người đang hoạt động phải có lý do, lý do vào nhật ký công ty]
- Kịch bản: khi lỗi nghiệp vụ thì hiện câu dễ hiểu, không lộ mã [test: apps/admin-web/src/features/users/lib/support-action.test.ts » mã nghiệp vụ thành khoá chữ, không lộ mã]
- Kịch bản: khi mật khẩu tạm trả về thì không nằm trong cache mutation [test: apps/admin-web/src/features/users/lib/support-action.test.ts » takeTemp: mật khẩu đến onTemp, cache và data không có]
- Kịch bản: khi màn 390px thì không tràn, nút ≥ 44px, giao diện sáng đọc được [test: e2e/cr199-evolu-support.spec.ts » CR-199 B (e) · 390px, giao diện light thật (ai.theme): hộp «Mở lại tài khoản» không tràn, nút ≥ 44px]
- Kịch bản: khi màn 390px thì không tràn, nút ≥ 44px, giao diện tối đọc được [test: e2e/cr199-evolu-support.spec.ts » CR-199 B (e) · 390px, giao diện dark thật (ai.theme): hộp «Mở lại tài khoản» không tràn, nút ≥ 44px]
