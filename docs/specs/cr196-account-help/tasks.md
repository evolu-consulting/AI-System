---
id: cr196-account-help
lát: cr196-account-help
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: A9
---
## Plan (ngắn)
Phần MÁY CHỦ + contract của Q5–Q9 (`decisions.md`, BR-NV-8, plan §21). Giao diện (menu «⋯»: «Cấp lại mật khẩu tạm») do lát khác làm, đọc cờ từ danh sách.

## Làm
- [x] `POST /admin/company/staff/:id/reset-password` cho cả người đã đăng nhập (bỏ `already_logged_in`); thu hồi mọi phiên, bắt đổi mật khẩu.
- [x] Luật dùng chung `accountDenial` (`staff.rules.ts`) + mức thật của cả hai qua MỘT câu `accountFacts` (`staff.repo.ts`). (luật so mức: thay bằng Q11, xem `cr196-reset-admin-only`)
- [x] Kiểm luật + ghi trong CÙNG một tx (`staff.account.ts`): `lockAreaAdmins` (tenant NO KEY UPDATE) → `lockStaff` (user NO KEY UPDATE) → `accountFacts` → luật → ghi. Cùng thứ tự tenant → user với `users.service.lockTarget`, `roles.service`.
- [x] Danh sách nhân viên trả `can_reset_password` mỗi dòng (cùng luật, 1 câu thêm cho cả trang).
- [x] Mã lỗi mới `ACCOUNT_ACTION_DENIED` (403, `details.reason` ∈ `protected | higher_level | unknown_level`; thay bằng Q11: chỉ còn `protected`) + chữ vi/en.

- [x] UI (apps/workspace-web/src/features/company/staff): menu ⋯ theo cờ máy chủ, hộp xác nhận, lỗi nghiệp vụ vi/en, bỏ `already_logged_in`, hướng dẫn guide.

## Không làm / Chạm
Không giao diện, e2e, migration, không đổi `/admin/users` (`users.service.resetPassword/disableUserTotp` giữ nguyên; 2FA có sẵn của nền tảng không đụng). Chạm: `company/staff.{account,repo,rules,routes,service}.ts`, `contracts/company.ts`, `lib/errors.ts`, i18n `company`.

## Test tối thiểu
- unit: `staff.rules.test.ts` (ma trận `accountDenial`).
- int: `staff.account.int.test.ts` (thành công cả hai, từ chối từng ca + dữ liệu không đổi + không audit, cờ khớp POST, đếm câu `accountFacts`), `staff.service.int.test.ts` (M7 đổi theo Q5), `staff.perf.int.test.ts` (danh sách vẫn 1 câu SQL).

## Quyết định trong lúc làm
- Gỡ «Tắt 2FA» ở CÔNG TY (decisions.md Q6 bỏ, BR-NV-8, commit 2ca42992e trên staging): người dùng chỉ cần mật khẩu, quên thì quản trị cấp mật khẩu tạm. Gỡ route, `disableStaffTotp`, cờ `can_disable_2fa`, cột `totp` trong `accountFacts` (vẫn một câu mỗi trang), `StaffDisable2faResponse`, mục menu, khoá i18n; `AccountKind` bỏ vì chỉ còn một việc. Luật quyền của cấp lại mật khẩu không đổi. 2FA có sẵn (`/admin/users`, `/account/2fa`, `TOTP_NOT_ENABLED`) không đụng.
- `err.self` đổi thành «Không dùng được cho chính bạn. Hãy dùng Đổi mật khẩu trong menu tài khoản.» (không còn «nhờ quản trị khác»).
- Lỗi theo ca: chính mình `SELF_ACTION_FORBIDDEN` 403; đã nghỉ `VALIDATION_ERROR` `reason=staff_left` 400 (như cũ); đối tác/công ty khác `NOT_FOUND` 404; thiếu Nhân viên: Quản trị `FORBIDDEN` 403; còn lại `ACCOUNT_ACTION_DENIED` 403.
- (thay bằng Q11: không còn so mức hay quyền; cả khối dưới là lịch sử) Mức Hợp đồng so TỪNG VIỆC (read/write/admin), không dùng hạng tuyến tính: hub cấp từng việc bằng feature riêng `contracts-<việc>` và admin KHÔNG kéo theo write/read (`apps/hub-api/src/modules/packs/kit/domain/pack-access.rules.ts:33-36` `packActionsFor`: mỗi việc kiểm group riêng; `pack-guard.middleware.ts:84-105` `grantsOf`). Tập của ĐỐI TƯỢNG phải nằm trong tập của NGƯỜI GỌI.
  - NGƯỜI GỌI = quyền thật hub: chỉ qua GROUP (grant user lẻ bị bỏ qua, `pack-guard.middleware.ts:4` D-11/Q9; `packAccessInput` :58-77 chỉ dùng `groupIds`), mỗi việc cần feature còn entitlement và không `off` (`usable`, :92-93). Không lấy mức danh nghĩa của nhóm quyền. Không có đặc cách tenant_admin trong luật quyền gói (không có nhánh vai ở :58-105).
  - ĐỐI TƯỢNG = thận trọng: quyền thật ∪ mọi grant group và grant user lẻ (bất kể entitlement/off của từng việc; RLS `packages/db/migrations-pack-contracts/0009_m1_visibility.sql:35-46` `org_is_owner` chỉ nhìn group `contracts-admin`, không xét entitlement) ∪ mức danh nghĩa của nhóm quyền (read→{read}, write→{read,write}, admin→cả ba).
  - Công ty không dùng được gói (`contracts-read` không có entitlement hoặc `off`, đúng `pack-access.rules.ts:34`/`pack-guard.middleware.ts:70-71`): hub không cho ai việc nào ⇒ cả hai tập là rỗng, khu vực Hợp đồng KHÔNG chặn ai (tránh từ chối vô lý).
  - staff/perm/task: nhóm quyền là nguồn thực thi thật (`apps/admin-api/src/lib/area-guard.ts:14-37` `requireArea` → `findGuardRow` → `admin.user_area_levels`, `0041_cr196_company_roles.sql:97-104`); so hạng tuyến tính. Chưa có nhóm quyền hoặc mức lạ ⇒ `unknown_level`, từ chối (fail-closed).
  - Sửa lỗ nâng quyền (soát d392cd158): bản đầu lấy max(nhóm quyền, grant group, grant user lẻ) cho CẢ người gọi, nên người chỉ có grant `contracts-admin` trực tiếp hoặc mức danh nghĩa (không ở group) bị coi là admin Hợp đồng. Dựng ca 2 không cần bỏ trigger: `syncContractsMembership` là hàm gọi tường minh, không phải trigger; fixture chèn người vào nhóm quyền Hợp đồng Quản trị rồi KHÔNG đưa vào group, đúng trạng thái sau backfill/đổi nhóm bằng SQL trực tiếp (nợ #312).
- Người Evolu (platform_admin) hộ (vẫn đúng sau Q11): KHÔNG so mức, không bị chặn vì đối tượng là quản trị (giữ quyền cũ của họ); vẫn bị chặn: đối tác, đã nghỉ; lý do hỗ trợ vẫn bắt buộc và vào audit (`summary.support_reason`, cả tắt 2FA, trước đây `disableUserTotp` không ghi).
- Refactor giữ hành vi để gỡ 2 lỗi `check` mới: `StaffCall` chuyển sang `staff.types.ts` (cắt vòng staff.account ↔ staff.service, không re-export); `accountFacts` tách `toAccountRow` + kiểu `RawAccountRow` (≤ 50 dòng), câu SQL giữ nguyên, vẫn một câu mỗi lần gọi.
- Nợ #310 hết ý nghĩa: kiểm «chưa đăng nhập» đã bỏ, luật kiểm trong tx sau khoá. Điều phối đóng dòng #310 ở `docs/TECH-DEBT.md` (lát này không sửa).
- Giữ `already_logged_in` trong `STAFF_REJECT_REASONS` (contract) để không vỡ giao diện; sau khi UI bỏ dùng thì gỡ cùng khoá i18n `company…err.already_logged_in` và nhánh trong `staff.lib.ts`.
- Cờ chỉ để hiển thị; POST kiểm lại. Người gọi không có Nhân viên: Quản trị ⇒ cờ luôn false. (thay bằng Q11: cờ false khi người gọi không có Phân quyền: Quản trị)
- Không dùng `configWrite`: hai việc này không đổi cấu hình (như `resetPassword`/`disableUserTotp` cũ, audit tường minh `recordAudit`, không bump `config_version`).

## Việc còn lại (qc)
- [x] qc: gỡ phần «Tắt 2FA» trong `e2e/cr196/account-help.spec.ts` (ca Q6, mục `disable2fa`, chữ «Tắt 2FA»), rồi `test:lock:write`. Lát này không đụng file khoá.
- UI đã xong (lượt này). Mật khẩu tạm của «Mở lại tài khoản» cũng không còn nằm trong `data` của mutation.
- [x] (qc, e2e đã đổi — xem Delta) bước «Cấp lại mật khẩu»/«Tắt 2FA» nay có hộp xác nhận (nút `account-confirm`, chữ «Cấp lại mật khẩu» / «Tắt 2FA»); mục menu «Cấp lại mật khẩu tạm» giờ hiện cả với người đã đăng nhập; «Tắt 2FA» chỉ khi người đó đã bật. Tìm trong e2e `m4-2fa`, `staff.spec`, `journey-a` mọi chỗ bấm `resetPassword`/`Cấp lại mật khẩu`.
- UAT (điều phối ghi docs/uat cuối đợt): (1) nhân viên đã đăng nhập ⋯ → Cấp lại mật khẩu tạm → xác nhận → thấy mật khẩu một lần, đóng rồi không xem lại; người đó đăng nhập bằng mật khẩu tạm và bị bắt đổi. (2) Huỷ ở hộp xác nhận: không đổi gì. (3) Người đã bật 2FA ⋯ → Tắt 2FA → xác nhận; lần sau chỉ cần mật khẩu; người chưa bật không có mục này. (4) Dòng quản trị công ty / người quyền cao hơn: không có hai mục; nếu danh sách cũ còn mục thì bấm ra câu «nhờ đội Evolu». (5) Điện thoại: mục menu và nút xác nhận ≥ 44px.
- [x] qc: e2e `m4-2fa` ca 11 và 14: A12 ẩn màn Thành viên của Admin với tenant_admin ⇒ chạy bằng platform_admin (ca 11 qua `/users?tenant=acme`, ca 14 trên form «Tạo user» của cùng màn); khẳng định giữ nguyên. Phần của quản trị công ty: `e2e/cr196/account-help.spec.ts`. Ca `staff.spec` «cấp lại mật khẩu tạm» chọn đúng dòng `moi.vao` (trước lấy dòng đầu của chip, có thể là người khác) + bước xác nhận. Ca `journey-a` A12: `.split(/s+/)` tách theo chữ «s» (thiếu ``), sai khi mật khẩu tạm có «s» (~23% với 16 ký tự chữ-số) ⇒ bỏ tách, lấy trọn nội dung ô.
- (thay bằng Q11: không còn so quyền của đối tượng nên không còn đua này; người gọi được đọc lại trong cùng tx sau khoá) Chưa phủ: đua đồng thời «đối tượng được nâng quyền giữa lúc kiểm và ghi». Đổi NHÓM QUYỀN được chặn vì cùng khoá tenant (`lockAreaAdmins`). Các đường KHÔNG giữ khoá tenant, có thể đổi `group_members`/`feature_grants` chen vào giữa kiểm và ghi: `apps/admin-api/src/modules/grants/grants.repo.ts:116,133,174,189` (feature_grants), `groups/groups.members.ts:90,163` và `app-roles/app-roles.members.ts:39,66` (group_members), `app-roles/app-roles.compile.ts:26,32` (feature_grants), `org/org-dept.members.ts:114,121` (group_members phòng ban), `identity-import/adapters/import.repo.ts:112,240`. Không thêm khoá toàn cục; test tất định cần móc chờ chưa có, nên không viết test yếu.
- (thay bằng Q11: người dùng chốt chỉ quản trị công ty, không so quyền nào nữa) Quyền ngoài 4 khu vực có thể bị lợi dụng khi đặt lại mật khẩu (luật KHÔNG mở rộng, điều phối quyết): (1) feature gói khác `<pack>-read|write|admin` (vd `community-*`, `knowledge-*`, `filebox`, add-on mặt API `sf.addon`) cấp qua group/grant, thực thi ở `pack-guard.middleware.ts:58-105` (`packGuard`) và `packs/community/community.mount.ts:246`; (2) feature lệnh/agent: `admin.feature_grants` → `feature_commands` (catalog, `apps/admin-api/src/modules/commands/commands.access.ts`, `access/access.repo.ts` `featuresFor`); (3) `contracts-admin` qua RLS `org_is_owner` (0009:35-46) thấy mọi hợp đồng dù feature off; (4) trưởng phòng/quản lý trực tiếp (`admin.departments.head_user_id`, `user_managers`) thấy hợp đồng của cấp dưới (0009:28-33); (5) vai app-role không phải Hợp đồng (`admin.app_roles` pack khác). Người có (1)–(5) mà không có ở 4 khu vực vẫn qua luật hiện tại.
- UI: menu «⋯» theo cờ, không suy từ trạng thái. `menuActions` không còn kiểm «locked»; dòng của mình chỉ «Chuyển phòng ban». (Q11: người không có Nhân viên: Quản trị mà cờ bật thấy menu chỉ có «Cấp lại mật khẩu tạm», xem `cr196-reset-admin-only`)
- UI: (thay bằng Q11: chỉ còn lý do `protected`; lý do lạ ⇒ câu chung `ACCOUNT_ACTION_DENIED`) lỗi «nhờ đội Evolu» cho cả 3 lý do (Q8: không chắc có người cao hơn làm được ⇒ không hứa). Khoá `company.staff.err.denied.*`; `company.errors.ACCOUNT_ACTION_DENIED` giữ làm dự phòng.
- UI: gỡ `already_logged_in` khỏi contract + i18n + `REJECTS` (toàn repo không còn nơi phát/đọc).
- UI: thành công hay 403/404/409 đều nạp lại danh sách; chặn bấm lặp bằng `createAccountRunner` + nút khoá khi đang gửi.
- Ngoài phạm vi (ghi): 4 test fail sẵn ở packages/contracts (MySignatureView, múi giờ tenant).
- qc: «Tắt 2FA» ở CÔNG TY đã bỏ khỏi đợt A, e2e account-help chỉ còn cấp lại mật khẩu. Ca int `disable-2fa` ở `apps/admin-api/src/modules/company/staff.account.int.test.ts:219` đang kiểm SyntaxError (Hono trả chữ thường), cần đổi sang kiểm mã 404 thật.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-link)

### ADDED company/nhan-vien-tai-khoan.md
#### Yêu cầu: Cấp lại mật khẩu tạm
Quản trị công ty (Phân quyền: Quản trị, Q11) cấp lại mật khẩu tạm cho cả người đã từng đăng nhập; người đó bị đăng xuất mọi nơi và phải đổi mật khẩu; nhật ký ghi người làm, người bị, không ghi bí mật.
- Kịch bản: khi người đã đăng nhập được cấp lại thì mật khẩu cũ hỏng, mật khẩu tạm dùng được và bắt đổi, mọi phiên bị thu hồi, đúng một dòng nhật ký không có bí mật [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » thành công cho người đã đăng nhập: mật khẩu cũ hỏng]
- Kịch bản: khi người Evolu cấp lại hộ thì cần lý do và nhật ký mang lý do [test: apps/admin-api/src/modules/company/staff.account.int.test.ts » Evolu hộ cần lý do]
- Kịch bản: khi cấp lại cho người đã đăng nhập qua API công ty (người gọi là quản trị công ty) thì được, không còn bị chặn «already_logged_in» [test: apps/admin-api/src/modules/company/staff.service.int.test.ts » M7 (đổi theo Q5)]
#### Yêu cầu: Không có «Tắt 2FA» ở CÔNG TY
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

### ADDED company/nhan-vien-tai-khoan-ui.md
#### Yêu cầu: Menu và xác nhận trong tab Nhân viên
Menu ⋯ hiện «Cấp lại mật khẩu tạm» theo cờ máy chủ; hỏi xác nhận có tên người; huỷ không gọi API; lỗi bằng câu nghiệp vụ.
- Kịch bản: khi cờ máy chủ bật thì mục hiện, bất kể trạng thái; người đã nghỉ chỉ có «Mở lại» khi cờ `can_reopen` bật (Q12); dòng của mình chỉ có «Chuyển phòng ban» [test: apps/workspace-web/src/features/company/staff/staff.lib.test.ts » menu ⋯ theo cờ × trạng thái]
- Kịch bản: khi menu ⋯ dựng thì không có mục «Tắt 2FA» với mọi cờ và trạng thái [test: apps/workspace-web/src/features/company/staff/staff.lib.test.ts » menu ⋯ theo cờ × trạng thái]
- Kịch bản: khi xác nhận thì gọi đúng một lần, bấm lặp bị bỏ, mật khẩu tạm chỉ đi vào hộp hiện một lần, không vào thông báo [test: apps/workspace-web/src/features/company/staff/account-action.test.ts » createAccountRunner]
- Kịch bản: khi máy chủ từ chối thì ra đúng khoá chữ theo lý do [test: apps/workspace-web/src/features/company/staff/staff.lib.test.ts » lỗi cấp lại mật khẩu → khoá chữ nghiệp vụ]
- Kịch bản: khi bấm Huỷ ở hộp xác nhận thì không gọi API [test: e2e/cr196/account-help.spec.ts » CR-196 Q5 · Huỷ ở hộp xác nhận ⇒ không có request POST cấp lại, hộp đóng, không hiện mật khẩu]
- Kịch bản: khi cấp lại cho người đã đăng nhập thì một POST, mật khẩu hiện một lần, phiên cũ mất, mật khẩu cũ hỏng, mật khẩu tạm bắt đổi [test: e2e/cr196/account-help.spec.ts » CR-196 Q5 · cấp lại mật khẩu tạm cho người ĐÃ đăng nhập: đúng một POST, hiện một lần, đóng rồi biến mất]
- Kịch bản: khi dòng của mình hay quản trị công ty thì không có mục «Cấp lại mật khẩu tạm» [test: thủ công — luật đã được cr197-staff-form thay (mục «Cấp lại mật khẩu tạm» hiện mờ kèm lý do, không ẩn, e2e/cr196/account-help.spec.ts)]
- Kịch bản: khi người không có Nhân viên: Quản trị và cờ tắt thì không có menu ⋯ [test: e2e/cr196/account-help.spec.ts » CR-196 Q11 · người chỉ xem (không có Nhân viên: Quản trị): không có menu ⋯]
- Kịch bản: khi cờ cũ rồi bấm thì hiện câu lỗi nghiệp vụ, không hiện mật khẩu, danh sách nạp lại [test: e2e/cr196/account-help.spec.ts » CR-196 Q11 · cờ cũ: đối tượng bị nâng lên quản trị công ty sau khi mở danh sách ⇒ câu lỗi nghiệp vụ, không hiện mật khẩu, danh sách nạp lại, mục biến mất]
- Kịch bản: khi người có mức Việc cao hơn thì có mục «Cấp lại mật khẩu tạm» [test: e2e/cr196/account-help.spec.ts » CR-196 Q11 · người có mức Việc cao hơn nay CÓ mục «Cấp lại mật khẩu tạm»]
- Kịch bản: khi người chỉ có Nhân viên: Quản trị thì menu không có mục cấp lại và cả hai API 403 [test: e2e/cr196/account-help.spec.ts » CR-196 Q11 · BR-NV-8 · người chỉ có Nhân viên: Quản trị: menu ⋯ có «Chuyển phòng ban», không có «Cấp lại mật khẩu tạm», gọi thẳng cả hai API đều 403]
- Kịch bản: khi điện thoại 390px thì nút ⋯, mục menu, nút xác nhận cao ≥ 44px và không tràn ngang [test: e2e/cr196/account-help.spec.ts » CR-196 Q5 · điện thoại 390px: nút ⋯, mục menu, nút xác nhận cao ≥ 44px, trang không tràn ngang]
