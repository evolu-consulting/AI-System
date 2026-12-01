---
id: cr196-visibility
lát: cr196-visibility
cr: CR-196
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Sửa N6 và #1 của `docs/specs/CR-196/uat-ui-review.md` (Lượt 2). Commit 5fc6c2e43 xoá `OrgPage` làm mất ô «Phạm vi xem hợp đồng» (tenant | org); nghiệp vụ đã chốt giữ ô này (`docs/specs/CR-196/nghiep-vu.md` dòng 59, 66, 110). Đưa ô vào Cài đặt Sổ Hợp Tác › Công ty; bỏ mục menu «Thành viên & điểm đối tác» (trùng «Nhân viên & sơ đồ»).

## Làm
- [x] `features/settings/components/VisibilityField.tsx` + `lib/visibility.ts`: ô tự lưu, dùng `fetchVisibility`/`putVisibility`; gắn vào `SettingsBody` (mục Công ty, ngoài fieldset bản nháp)
- [x] Chỉ `owner` (admin gói `contracts-admin`, khớp cổng PUT) sửa được; đang tải/lỗi đọc ⇒ không hiện mức, khoá; lưu lỗi ⇒ báo, giữ mức thật
- [x] Chữ `contracts.org.lead` viết lại theo tên mức quyền hiện nay + hành vi RLS (0009/0010); thêm `visLoadFail`, `visSaveFail`
- [x] #1 bỏ mục «Thành viên & điểm đối tác» trong `UserMenu`, xoá khoá `contracts.settings.more` (vi/en); GIỮ route chuyển hướng `/contracts/settings`, `/contracts/settings/members`
- [x] Sửa hướng dẫn `contracts-products-settings.md`, `admin-users-groups.md`

## Không làm / Chạm
Không server, contract, quyền, RLS, migration; không khôi phục `OrgPage`; không sửa test đã khoá. Chạm: `apps/workspace-web/src/features/{settings,shell}`, `packages/i18n/locales/contracts/{org,v2l}.*.json`, 2 file guide.

## Test tối thiểu
`bun test src/features/settings/visibility.test.tsx src/features/shell/components/user-menu-items.test.ts` (trong apps/workspace-web).

## Quyết định trong lúc làm
1. **Thay quyết định 1 của `cr196-ui-ws`** («giữ mục `contracts.settings.more`»): quyết định đó dựa trên thông tin sai (tưởng `/contracts/settings` là màn Cài đặt Sổ Hợp Tác khác CÔNG TY). Thực tế route này chuyển sang `/company/staff?tab=chart`, trùng «Nhân viên & sơ đồ» ⇒ bỏ mục. Các việc khác của `cr196-ui-ws` giữ nguyên.
2. Đặt ô ở mục «Công ty» (đã chỉ chủ sở hữu sửa), không thêm mục điều hướng mới. Tự lưu như các ngăn lưu riêng, không dùng bản nháp chung (nút Lưu ở đầu hộp thoại không áp dụng).
3. Dùng lại khoá `contracts.org.lead` làm câu nói tác động; sửa «biên tập viên/người xem/Chủ sở hữu» thành mức quyền Hợp đồng Xem/Sửa/Quản trị. Nội dung đối chiếu policy `contracts_visible` mới nhất (`packages/db/migrations-pack-contracts/0083_esign_signer_visible.sql:26-36`; không migration sau 0083 đổi policy/hàm): chủ HĐ + cây quản lý/phòng làm trưởng (`org_owner_ids`, 0009); HĐ chưa giao (`owner_user_id IS NULL`) do mình tạo (`created_by`) hoặc phụ lục chưa giao của HĐ thuộc phạm vi mình (`visibility_owner_id`); người duyệt của bước đang mở hoặc đã duyệt (90 ngày, hoặc lượt duyệt chưa xong) (`reviewer_contract_ids`, `0070_reviewer_visible.sql:24`); người ký công ty của phong bì đang mở (`esign_signer_contract_ids`, 0083:11-20). Là «tạo» (created_by), không phải «tải lên».
4. PUT lỗi không chứng minh máy chủ chưa lưu ⇒ đọc lại GET; chưa đọc lại xong hoặc đọc lại lỗi ⇒ ô khoá, không hiện mức (TanStack giữ `data` cũ khi refetch lỗi nên `isError` xét trước `data`). Lưu thành công ⇒ huỷ GET đang chạy rồi ghi mức mới. Thông báo lỗi lưu không khẳng định mức hiện tại.
5. Test menu đọc mã nguồn `UserMenu.tsx` vì chưa có khuôn render menu (cần router + store); e2e baseline sẽ phủ phần nhìn thấy.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d8)

### MODIFIED sht/cai-dat-va-quyen.md
#### Yêu cầu: Phạm vi xem hợp đồng nằm trong Cài đặt › Công ty
Ô «Phạm vi xem hợp đồng» (Mọi người thấy toàn bộ | Theo cơ cấu) nằm ở Cài đặt Sổ Hợp Tác › Công ty, tự lưu; chỉ người có Hợp đồng: Quản trị sửa được. Menu tài khoản không còn mục «Thành viên & điểm đối tác»; link cũ `/contracts/settings*` vẫn chuyển sang CÔNG TY › Nhân viên & sơ đồ.
- Kịch bản: khi server trả mức `org` thì ô hiện «Theo cơ cấu» [test: apps/workspace-web/src/features/settings/visibility.test.tsx » hiện mức hiện tại từ server]
- Kịch bản: khi người dùng không phải admin gói thì ô bị khoá (phòng thủ: người này vốn không thấy mục Công ty) [test: apps/workspace-web/src/features/settings/visibility.test.tsx » không phải admin gói: khoá]
- Kịch bản: khi chưa đọc xong hoặc lỗi đọc thì không hiện mức nào và không lưu được [test: apps/workspace-web/src/features/settings/visibility.test.tsx » lỗi đọc: không có giá trị, không sửa được]
- Kịch bản: khi đổi mức thì gọi PUT đúng giá trị [test: apps/workspace-web/src/features/settings/visibility.test.tsx » gọi PUT đúng giá trị và trả mức server]
- Kịch bản: khi lưu lỗi thì báo và không coi là đã lưu [test: apps/workspace-web/src/features/settings/visibility.test.tsx » lưu lỗi: báo lỗi, không coi là đã lưu]
- Kịch bản: khi đọc lại (refetch) lỗi dù còn dữ liệu cũ thì ô khoá và không hiện mức [test: apps/workspace-web/src/features/settings/visibility.test.tsx » refetch lỗi khi còn data cũ: khoá, không hiện mức]
- Kịch bản: khi đang đọc lại sau lưu lỗi thì không hiện mức cũ [test: apps/workspace-web/src/features/settings/visibility.test.tsx » đang đọc lại sau lưu lỗi: không hiện mức cũ, khoá]
- Kịch bản: khi lưu lỗi thì đọc lại mức từ máy chủ [test: apps/workspace-web/src/features/settings/visibility.test.tsx » lưu lỗi: báo lỗi, không coi là đã lưu, có đọc lại]
- Kịch bản: khi mở menu tài khoản thì không có «Thành viên & điểm đối tác» [test: apps/workspace-web/src/features/shell/components/user-menu-items.test.ts » UserMenu không còn liên kết /contracts/settings]

- Kịch bản: khi chủ gói đổi mức rồi tải lại thì còn mức mới [test: e2e/cr196/visibility.spec.ts » N6 · chủ gói thấy đúng mức máy chủ trả, đổi mức, chờ lưu, tải lại vẫn còn mức mới]
- Kịch bản: khi không phải chủ gói thì không có mục «Công ty» và không thấy ô, kể cả ?sec=co [test: e2e/cr196/visibility.spec.ts » N6 · người không phải chủ gói không có mục «Công ty» và không thấy ô (kể cả ?sec=co)]
- Kịch bản: khi lưu lỗi thì báo, đọc lại mức thật [test: e2e/cr196/visibility.spec.ts » N6 · lưu lỗi (PUT bị chặn): báo lỗi, có đọc lại GET, mức hiện là mức thật của máy chủ]
- Kịch bản: khi lưu lỗi rồi đọc lại cũng lỗi thì ô khoá, không hiện mức [test: e2e/cr196/visibility.spec.ts » N6 · lưu lỗi rồi đọc lại cũng lỗi: ô khoá, không hiện mức nào]
- Kịch bản: khi 390px thì ô cao ≥ 44px, không tràn ngang [test: e2e/cr196/visibility.spec.ts » N6 · 390px: vùng bấm của ô ≥ 44px, không tràn ngang]
- Kịch bản: khi quyền chưa nạp (/auth/me chưa về) thì Nhóm quyền không báo «Chỉ xem» [test: e2e/cr196/visibility.spec.ts » N1 · Nhóm quyền: trong lúc /auth/me chưa về không báo «Chỉ xem», về xong có nút Tạo nhóm quyền]
- Kịch bản: khi mở menu tài khoản trên điện thoại thì không có «Thành viên & điểm đối tác» [test: e2e/cr196/ui-fixes.spec.ts » điện thoại: menu tài khoản có «Nhân viên & sơ đồ» và «Nhóm quyền», không còn «Thành viên & điểm đối tác» trùng nhãn]

## Việc còn lại
- Hiệu lực thật N2 (ở `org` người không liên quan không thấy HĐ, sang `tenant` thì thấy) CHƯA phủ ở e2e: kit chưa có đường dựng HĐ qua API. Phủ ở int: `tests/acceptance/CR-127/Q1/starter-scope.int.test.ts:21`, `reviewer-visible.int.test.ts:28`, `cf-esign/signer-visible.int.test.ts:31`.
- Đã xong: `visibility.spec.ts` 6 ca + ca menu `ui-fixes.spec.ts` xanh trên evotest (45/45, commit c4a51e740); baseline linux `shell-account-menu` đã chụp lại (menu.y 593→633, h 295→255, ảnh chỉ mất mục «Thành viên & điểm đối tác»); `e2e/N1/shell.n1.ts` hai ca cũ đã sửa, N1 33/33 (commit 993f3df94).
- Bản win32 của `shell-account-menu` đã cũ từ trước lát này (còn chữ «Thành viên & điểm đối tác», khung cũ), cần chụp lại trên Windows.
- Hộp Cài đặt ở 390px bị tràn ngang: nút «Lưu cài đặt» ở thanh tiêu đề bị cắt (khung chung của hộp, ngoài phạm vi lát này).
- Cách chụp baseline linux đúng: luôn kèm `-Filter "contracts-web"` (và `-Wave` nếu chạy ở worktree lát), vì thiếu `-Filter` thì runner chia ngăn chạy cả wave (`run-tests.ps1:23`, `:102`).
