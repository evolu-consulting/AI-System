---
id: cr196-account-help
lát: cr196-account-help
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: A9
---
## Plan (ngắn)
Phần MÁY CHỦ + contract của Q5–Q9 (`decisions.md`, BR-NV-8, plan §21). Giao diện (menu «⋯»: «Cấp lại mật khẩu tạm», «Tắt 2FA») do lát khác làm, đọc cờ từ danh sách.

## Làm
- [x] `POST /admin/company/staff/:id/reset-password` cho cả người đã đăng nhập (bỏ `already_logged_in`); thu hồi mọi phiên, bắt đổi mật khẩu.
- [x] `POST /admin/company/staff/:id/disable-2fa` (cùng guard + reasonGuard); chưa bật ⇒ 409 `TOTP_NOT_ENABLED` (sau khi kiểm quyền); giữ phiên.
- [x] Luật dùng chung `accountDenial` (`staff.rules.ts`) + mức thật của cả hai qua MỘT câu `accountFacts` (`staff.repo.ts`).
- [x] Kiểm luật + ghi trong CÙNG một tx (`staff.account.ts`): `lockAreaAdmins` (tenant NO KEY UPDATE) → `lockStaff` (user NO KEY UPDATE) → `accountFacts` → luật → ghi. Cùng thứ tự tenant → user với `users.service.lockTarget`, `roles.service`.
- [x] Danh sách nhân viên trả `can_reset_password`, `can_disable_2fa` mỗi dòng (cùng luật, 1 câu thêm cho cả trang).
- [x] Mã lỗi mới `ACCOUNT_ACTION_DENIED` (403, `details.reason` ∈ `protected | higher_level | unknown_level`) + chữ vi/en.

## Không làm / Chạm
Không giao diện, e2e, migration, không đổi `/admin/users` (`users.service.resetPassword/disableUserTotp` giữ nguyên). Chạm: `company/staff.{account,repo,rules,routes,service}.ts`, `contracts/company.ts`, `lib/errors.ts`, i18n `company`.

## Test tối thiểu
- unit: `staff.rules.test.ts` (ma trận `accountDenial`).
- int: `staff.account.int.test.ts` (thành công cả hai, từ chối từng ca + dữ liệu không đổi + không audit, cờ khớp POST, đếm câu `accountFacts`), `staff.service.int.test.ts` (M7 đổi theo Q5), `staff.perf.int.test.ts` (danh sách vẫn 1 câu SQL).

## Quyết định trong lúc làm
- Lỗi theo ca: chính mình `SELF_ACTION_FORBIDDEN` 403; đã nghỉ `VALIDATION_ERROR` `reason=staff_left` 400 (như cũ); đối tác/công ty khác `NOT_FOUND` 404; thiếu Nhân viên: Quản trị `FORBIDDEN` 403; còn lại `ACCOUNT_ACTION_DENIED` 403.
- Mức Hợp đồng THẬT = cao hơn của (nhóm quyền, feature `contracts-read|write|admin` nhận qua group đang thuộc hoặc cấp trực tiếp, có entitlement chưa thu hồi, feature không `off`). Nhờ vậy group NGOÀI nhóm quyền (nợ #312, 0041–0046) được tính cho cả người gọi lẫn đối tượng. Chưa có nhóm quyền hoặc mức lạ ⇒ `unknown_level`, từ chối (fail-closed).
- Người Evolu (platform_admin) hộ: KHÔNG so mức, không bị chặn vì đối tượng là quản trị (giữ quyền cũ của họ); vẫn bị chặn: đối tác, đã nghỉ; lý do hỗ trợ vẫn bắt buộc và vào audit (`summary.support_reason`, cả tắt 2FA, trước đây `disableUserTotp` không ghi).
- Nợ #310 hết ý nghĩa: kiểm «chưa đăng nhập» đã bỏ, luật kiểm trong tx sau khoá. Điều phối đóng dòng #310 ở `docs/TECH-DEBT.md` (lát này không sửa).
- Giữ `already_logged_in` trong `STAFF_REJECT_REASONS` (contract) để không vỡ giao diện; sau khi UI bỏ dùng thì gỡ cùng khoá i18n `company…err.already_logged_in` và nhánh trong `staff.lib.ts`.
- Cờ chỉ để hiển thị; POST kiểm lại. Người gọi không có Nhân viên: Quản trị ⇒ cả hai cờ luôn false (không lộ ai bật 2FA).
- Không dùng `configWrite`: hai việc này không đổi cấu hình (như `resetPassword`/`disableUserTotp` cũ, audit tường minh `recordAudit`, không bump `config_version`).

## Việc còn lại (UI / qc)
- UI: menu «⋯» đọc `can_reset_password` / `can_disable_2fa`; hỏi xác nhận; hiện lỗi `ACCOUNT_ACTION_DENIED` («nhờ đội Evolu»); fixture `StaffRow` ở workspace-web cần thêm hai cờ bắt buộc; gỡ `already_logged_in`.
- qc: e2e `m4-2fa` ca 11 và 14 (đang đỏ) chạy lại sau khi UI xong.
- Chưa phủ: đua đồng thời «đối tượng được nâng quyền giữa lúc kiểm và ghi». Cơ chế là khoá tenant chung với mọi lần đổi nhóm quyền; test tất định cần móc chờ trong `roles.service` (khuôn `afterLock` chưa có cho đường này), ghi nợ thay vì viết test yếu. Đổi thành viên group / feature grant (không giữ khoá tenant) vẫn có thể chen vào giữa; cần khoá ở module group nếu muốn đóng.
- Ngoài phạm vi: group ngoài nhóm quyền có thể cấp feature khác (không phải `contracts-*`) mà 4 khu vực không biểu diễn; không tự mở rộng.

## Delta (so với docs/current)
Trạng thái gộp: chưa gộp

### ADDED company/nhan-vien-tai-khoan.md
#### Yêu cầu: Cấp lại mật khẩu tạm
Người có Nhân viên: Quản trị cấp lại mật khẩu tạm cho cả người đã từng đăng nhập; người đó bị đăng xuất mọi nơi và phải đổi mật khẩu; nhật ký ghi người làm, người bị, không ghi bí mật.
- Kịch bản: khi người đã đăng nhập được cấp lại thì mật khẩu cũ hỏng, mật khẩu tạm dùng được và bắt đổi, mọi phiên bị thu hồi, đúng một dòng nhật ký không có bí mật [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » thành công: mật khẩu cũ hỏng]
- Kịch bản: khi người Evolu cấp lại hộ thì cần lý do và nhật ký mang lý do [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » Evolu hộ cần lý do]
- Kịch bản: khi cấp lại cho người đã đăng nhập qua API cũ thì không còn bị chặn «already_logged_in» [test: apps/admin-api/src/modules/company/staff.service.int.test.ts » M7 (đổi theo Q5)]
#### Yêu cầu: Tắt 2FA ở CÔNG TY
Người có Nhân viên: Quản trị tắt 2FA của người đã bật; giữ phiên đang mở; chưa bật thì báo chưa bật.
- Kịch bản: khi tắt 2FA thì dữ liệu 2FA mất, phiên còn, nhật ký đúng người, gọi lại báo TOTP_NOT_ENABLED [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » thành công: dữ liệu TOTP mất]
- Kịch bản: khi người không đủ quyền gọi thì bị từ chối trước, không lộ ai đã bật 2FA [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » bị từ chối quyền TRƯỚC khi kiểm 2FA]
#### Yêu cầu: Ai được áp dụng (BR-NV-8)
Không áp cho chính mình, quản trị công ty (tenant_admin / Phân quyền: Quản trị), người đã nghỉ, đối tác, công ty khác, người có mức cao hơn ở bất kỳ khu vực nào (Hợp đồng tính cả quyền nhận qua group ngoài nhóm quyền); không xác định được mức thì từ chối.
- Kịch bản: khi áp ma trận luật thuần thì đúng từng ca [test: apps/admin-api/src/modules/company/staff.rules.test.ts » accountDenial (BR-NV-8, Q7, Q8)]
- Kịch bản: khi gọi POST với từng ca bị từ chối (cả hai việc) thì đúng mã lỗi, dữ liệu và nhật ký không đổi [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » từ chối từng ca, dữ liệu không đổi]
#### Yêu cầu: Cờ trong danh sách
Danh sách nhân viên trả `can_reset_password`, `can_disable_2fa` cho mỗi dòng do máy chủ tính cùng luật; người không có Nhân viên: Quản trị luôn nhận false.
- Kịch bản: khi so cờ với kết quả POST trên cùng ma trận thì khớp [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » cờ trong danh sách khớp POST]
- Kịch bản: khi lấy cờ cho trang 5 hay 100 dòng thì số câu SQL cố định [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » số câu SQL của cờ không phụ thuộc số hàng]
