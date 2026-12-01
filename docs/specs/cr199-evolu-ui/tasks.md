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
Ngoài phạm vi (điều phối ghi TECH-DEBT): `TenantDetailPage.tsx:118` thay cả trang bằng màn lỗi khi lượt tải lại chi tiết công ty lỗi, dù còn dữ liệu cũ (có từ trước; có thể làm mất mật khẩu đang hiện).
Không đụng `apps/admin-api`, `packages/contracts`, `tools`, `packages/db`. Hộp «Tạo user» còn giữ mật khẩu tạm ở kết quả mutation `useCreateUser`: ngoài phạm vi, báo.

## Test tối thiểu
Unit `apps/admin-web/src/features/users/lib/*.test.ts`; e2e nhóm cấu hình gốc `playwright.config.ts` (admin-web + admin-api thật).

## Quyết định trong lúc làm
- Hàng cũ: `VALIDATION_ERROR` + `details.reason` `staff_not_left`/`staff_left`, `USE_REOPEN`, 404, 409, mạng đứt, 502/504 và 5xx không có mã API ⇒ câu nêu việc kế tiếp, tải lại danh sách (cờ `reload`), hộp giữ chữ và khoá nút gửi (cờ `stale`). 503 CÓ mã API (vd `AUTH_UNAVAILABLE`, trả trước khi ghi) ⇒ «chưa làm, thử lại», giữ hộp cho gửi lại. Cấp lại mật khẩu mà không rõ kết quả: «Không rõ mật khẩu đã đổi chưa. Đóng hộp rồi cấp lại để lấy mật khẩu mới.» Menu thường (khoá, mở khoá…): CHỈ `USE_REOPEN` đổi câu, mã khác giữ câu cụ thể của `describeError` (commit `e606f41d5`).
- Tải lại danh sách không còn nằm trong `onSuccess` của mutation (không chờ), để hộp lý do đóng ngay.
- Chặn rời trang: `useLeaveGuard` + `TempPasswordLeaveGuard` (`useBlocker` + `beforeunload`), chỉ khi đang gửi hoặc hộp mật khẩu đang mở (kể cả đường `reset` cũ). Chặn khi đổi trang hoặc đổi `tab`/`view` (`lib/leave-guard.ts`), không chặn đổi bộ lọc/tìm kiếm/phân trang. Cảnh báo đang mở thì ẩn tạm các hộp khác (giữ state). Mật khẩu không lưu ở đâu khác. KHÔNG bảo đảm khi đăng xuất chủ động hoặc hết phiên.
- Công ty đang bị khoá: danh sách user không có cờ khoá công ty cho người `active=false` (`users.repo.ts:140-142`) và không thêm request/contract ⇒ KHÔNG vô hiệu theo trạng thái thật; thay bằng dòng nhắc trong hộp «Mở lại tài khoản».
- Chạy e2e an toàn: helper `e2e/support/no-secret-artifacts.ts` (tắt ảnh/vết/video; `afterEach` xoá `errorContext` khỏi `testInfo.errors` TRƯỚC khi Playwright ghi `error-context.md`; `PLAYWRIGHT_NO_COPY_PROMPT=1` chặn snapshot dự phòng). Lệnh: `powershell -File deploy/evotest/run-tests.ps1 -Step e2e -Filter "e2e/cr199-evolu-support.spec.ts e2e/users.spec.ts"`. Ô nhập mật khẩu chỉ so bằng boolean.
- Mục «Mở lại tài khoản» khi công ty đang bị khoá (`locked_by_tenant`): hiện mờ kèm dòng «Công ty đang bị khoá. Mở khoá công ty trước.».
- Đối tượng hỗ trợ dùng tên như màn CÔNG TY: «Cấp lại mật khẩu tạm». Lỗi `ACCOUNT_ACTION_DENIED` nêu lý do theo `details.reason`.
- Focus: hộp lý do không tự trả focus; nơi gọi trả về nút ⋯ (tìm lại theo `data-row-menu`) sau khi hộp mật khẩu đóng hoặc khi Huỷ.
- Mã lỗi (`USE_REOPEN`, `REASON_REQUIRED`...) so theo chuỗi `ApiError.code`/`status`, không thêm vào contract.
- Spec cũ sửa theo Q14: `e2e/users.spec.ts` ca «khoá lan … mở khoá» (nay «Mở lại tài khoản» có lý do) và ca «reset mật khẩu lan» (nay hộp có lý do).

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-cr199)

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
- Kịch bản: khi hộp mật khẩu đang mở mà bấm Back trong app thì bị chặn, Ở lại thì mật khẩu còn và focus ở trong hộp [test: e2e/cr199-evolu-back.spec.ts » CR-199 B (g1) · Back khi hộp mật khẩu đang mở bị chặn bằng cảnh báo trong app, hộp mật khẩu ẩn tạm, Ở lại thì mật khẩu còn và focus ở trong hộp]
- Kịch bản: khi Back lúc request còn bị giữ thì Ở lại rồi phản hồi về vẫn ra hộp mật khẩu, không sót hộp lý do hay cảnh báo [test: e2e/cr199-evolu-back.spec.ts » CR-199 B (g2) · Back khi request mở lại còn bị giữ: cảnh báo hiện, Ở lại, thả phản hồi ⇒ hộp mật khẩu hiện, có giá trị, focus ở trong hộp, không còn hộp lý do hay cảnh báo sót]
- Kịch bản: khi Back lúc hộp «chưa sao chép» đang mở thì hộp xác nhận ẩn, Ở lại thì hộp mật khẩu còn, Đóng mở lại hộp xác nhận [test: e2e/cr199-evolu-back.spec.ts » CR-199 B (g1b) · Back khi hộp «chưa sao chép» đang mở: hộp xác nhận ẩn, Ở lại thì hộp mật khẩu còn giá trị, Đóng mở lại hộp xác nhận, xác nhận thì đóng hẳn]
- Kịch bản: khi phản hồi về lúc cảnh báo còn mở thì hộp mật khẩu chờ đến sau «Ở lại» [test: e2e/cr199-evolu-back.spec.ts » CR-199 B (g2b) · phản hồi mở lại về khi cảnh báo còn mở: cảnh báo vẫn hiện, hộp mật khẩu chưa hiện, Ở lại ⇒ hộp mật khẩu hiện, có giá trị, focus ở trong hộp, không còn hộp lý do]
- Kịch bản: khi lỗi không phải của API (JSON hỏng, 200 bị đứt) thì báo chưa rõ kết quả theo kiểu thao tác [test: apps/admin-web/src/features/users/lib/support-action.test.ts » TypeError và SyntaxError ⇒ chưa rõ kết quả theo đúng kiểu thao tác, tải lại, không gửi lại]
- Kịch bản: khi ở tab Thành viên, thiếu view và view=users là một [test: apps/admin-web/src/features/users/lib/leave-guard.test.ts » tab=members: thiếu view và view=users là một, view khác vẫn chặn]
- Kịch bản: khi chọn «Vẫn rời trang» thì rời trang và mật khẩu không còn trong DOM [test: e2e/cr199-evolu-back.spec.ts » CR-199 B (g3) · «Vẫn rời trang» khi hộp mật khẩu đang mở ⇒ đã rời trang, mật khẩu không còn trong DOM]
- Kịch bản: khi tải lại trang lúc hộp mật khẩu đang mở thì trình duyệt hỏi, huỷ thì mật khẩu còn [test: e2e/cr199-evolu-back.spec.ts » CR-199 B (g4) · tải lại trang khi hộp mật khẩu đang mở: trình duyệt hỏi (beforeunload), huỷ thì trang và mật khẩu còn nguyên]
- Kịch bản: khi đổi `tab`/`view` thì chặn, đổi bộ lọc hay phân trang thì không [test: apps/admin-web/src/features/users/lib/leave-guard.test.ts » đổi bộ lọc, tìm kiếm, phân trang ở /users ⇒ không chặn, không còn mật khẩu ⇒ không chặn]
- Kịch bản: khi mất kết nối hay 5xx thì nói rõ chưa rõ kết quả hay chưa làm, 503 có mã API giữ hộp để gửi lại [test: apps/admin-web/src/features/users/lib/support-action.test.ts » 503 có mã của API (Redis lỗi, trả trước khi ghi) ⇒ chưa làm, GIỮ hộp cho gửi lại (không stale, không tải lại)]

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
