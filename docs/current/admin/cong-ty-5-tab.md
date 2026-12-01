# Admin · Trang công ty có đúng 5 tab cho cả hai vai

Cập nhật: 2026-11-09 · Gộp từ: cr121-c14-company-tabs (đợt cr125-wave).

## Yêu cầu: Trang công ty có đúng 5 tab cho cả hai vai (nguồn: cr121-c14-company-tabs)
Trang công ty có Hồ sơ, Ứng dụng, Quy trình, Thành viên, Cài đặt cho quản trị nền tảng và quản trị công ty. ⚠ Đã đổi tiếp (cr196-a12-admin-cleanup): quản trị công ty (tenant_admin) KHÔNG còn thấy tab Thành viên; chỉ platform_admin thấy (`admin/catalog-quota-audit.md`). Nhóm, Đối tác, Phân quyền, Agents là mục con của Thành viên; Quota và Khoá công ty nằm ở Cài đặt. Dòng đầu trang nêu số việc có quy trình.
- Kịch bản: cả hai vai thấy đúng 5 tab theo thứ tự ⚠ Đã đổi tiếp (cr196-a12-admin-cleanup): tenant_admin không thấy Thành viên [test: apps/admin-web/src/features/tenants/lib/workspace-tabs.test.ts » platform_admin VÀ tenant_admin thấy đúng 5 tab theo thứ tự Hồ sơ · Ứng dụng · Quy trình · Thành viên · Cài đặt]
- Kịch bản: khóa tab cũ chuyển sang tab mới kèm mục con [test: apps/admin-web/src/features/tenants/lib/workspace-tabs.test.ts » khóa cũ ⇒ tab mới + mục con: info ⇒ settings, features/packs ⇒ apps, users/groups/partners/access/agents ⇒ members, quota ⇒ settings#quota]
- Kịch bản: URL cũ của Phân quyền và route cũ chuyển đúng mục con [test: apps/admin-web/src/features/tenants/lib/workspace-search.test.ts » Phân quyền cũ ?tab=access&view=check ⇒ members/access, mode=check, dạng mới view=access&mode=matrix giữ nguyên]
- Kịch bản: quản trị công ty thấy 5 tab và mục con (hành trình thật) ⚠ Đã đổi tiếp (cr196-a12-admin-cleanup) [test: e2e/cr121-c14-tabs.spec.ts » tenant_admin mở công ty mình: đúng 5 tab theo thứ tự, không còn tab Nhóm/Đối tác/Phân quyền/Agents/Quota]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d8) — lát: cr196-a19-role-bell

#### Yêu cầu: Chuông khi nhóm quyền của mình đổi (nguồn: cr196-a19-role-bell)
Gán người sang nhóm khác, hoặc đổi mức của nhóm, tạo chuông «Nhóm quyền của bạn đã đổi thành {nhóm}» cho người bị ảnh hưởng, trừ người thực hiện.
- Kịch bản: khi gán nhóm cho một người thì người đó có đúng một chuông [test: apps/admin-api/src/modules/company/roles.service.int.test.ts » gán nhóm ⇒ đúng một chuông]
- Kịch bản: khi đổi mức nhóm thì thành viên trừ người làm có chuông [test: apps/admin-api/src/modules/company/roles.service.int.test.ts » đổi mức nhóm ⇒ chuông cho các thành viên]
- Kịch bản: admin_rw chỉ gọi được hàm, không INSERT trực tiếp và không ghi chuông cho tenant khác [test: packages/db/src/migrate-hub.int.test.ts » admin_rw EXECUTE được nhưng không INSERT]
