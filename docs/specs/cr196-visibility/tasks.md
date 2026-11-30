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
3. Dùng lại khoá `contracts.org.lead` làm câu nói tác động; sửa «biên tập viên/người xem/Chủ sở hữu» thành mức quyền Hợp đồng Xem/Sửa/Quản trị. Thêm «hợp đồng chưa giao do mình tải lên» theo `0010_m1b_visibility.sql` và chú thích route.
4. Test menu đọc mã nguồn `UserMenu.tsx` vì chưa có khuôn render menu (cần router + store); e2e baseline sẽ phủ phần nhìn thấy.

## Delta (so với docs/current)
Trạng thái gộp: chưa gộp

### MODIFIED sht/cai-dat-va-quyen.md
#### Yêu cầu: Phạm vi xem hợp đồng nằm trong Cài đặt › Công ty
Ô «Phạm vi xem hợp đồng» (Mọi người thấy toàn bộ | Theo cơ cấu) nằm ở Cài đặt Sổ Hợp Tác › Công ty, tự lưu; chỉ người có Hợp đồng: Quản trị sửa được. Menu tài khoản không còn mục «Thành viên & điểm đối tác»; link cũ `/contracts/settings*` vẫn chuyển sang CÔNG TY › Nhân viên & sơ đồ.
- Kịch bản: khi server trả mức `org` thì ô hiện «Theo cơ cấu» [test: apps/workspace-web/src/features/settings/visibility.test.tsx » hiện mức hiện tại từ server]
- Kịch bản: khi người dùng không phải admin gói thì ô bị khoá [test: apps/workspace-web/src/features/settings/visibility.test.tsx » không phải admin gói: khoá]
- Kịch bản: khi chưa đọc xong hoặc lỗi đọc thì không hiện mức nào và không lưu được [test: apps/workspace-web/src/features/settings/visibility.test.tsx » lỗi đọc: không có giá trị, không sửa được]
- Kịch bản: khi đổi mức thì gọi PUT đúng giá trị [test: apps/workspace-web/src/features/settings/visibility.test.tsx » gọi PUT đúng giá trị và trả mức server]
- Kịch bản: khi lưu lỗi thì báo và không coi là đã lưu [test: apps/workspace-web/src/features/settings/visibility.test.tsx » lưu lỗi: báo lỗi, không coi là đã lưu]
- Kịch bản: khi mở menu tài khoản thì không có «Thành viên & điểm đối tác» [test: apps/workspace-web/src/features/shell/components/user-menu-items.test.ts » UserMenu không còn liên kết /contracts/settings]

## Việc còn lại
- **chờ qc** (e2e/baseline đã khoá, lát này không sửa): `e2e/cr196/ui-fixes.spec.ts` (nếu còn bước bấm «Thành viên & điểm đối tác») và baseline `shell-account-menu` (menu mất 1 mục) cần cập nhật; thêm ca e2e: mở Cài đặt › Công ty thấy ô, đổi mức rồi tải lại còn nguyên, người không phải admin gói thấy ô khoá, 390px vùng bấm ≥ 44px.
