---
id: cr196-a1-company-roles
lát: cr196-a1-company-roles
cr: CR-196
làn: nhanh
migration: admin 0041
phụ thuộc:
---
## Plan (ngắn)
Schema nhóm quyền công ty + trigger suy ra role (Q4) + hàm mức + DTO zod đợt A. Không dữ liệu, không service/route/FE.

## Làm
- [x] `packages/db/migrations/0041_cr196_company_roles.sql` + journal; drizzle `companyRoles`, `users.companyRoleId`.
- [x] `packages/contracts/src/company.ts` (+ export index/package.json, `/auth/me` `company`), test đơn vị.
- [x] int `packages/db/src/cr196-company-roles.int.test.ts`; `catalog-rls.int.test.ts` thêm `company_roles` (24 bảng RLS).

## Không làm / Chạm
Backfill (A4), route/service (A6+), FE. Chạm `contracts/src/auth.ts` (thêm `company` tuỳ chọn).

## Test tối thiểu
unit `packages/contracts/src/company.test.ts`; int `cr196-company-roles.int.test.ts`, `catalog-rls.int.test.ts`.

## Quyết định trong lúc làm
- Mã lỗi đợt A ở `COMPANY_AREA_ERRORS` (company.ts), không thêm vào `API_ERRORS` (tránh đổi đếm 46 mã + Record<ErrorCode> ở FE/admin-api); A6/A7 map giống `APP_ROLE_ERRORS`.
- GRANT hub: `hub_ro` (có ở admin migration) + `hub_rw` chỉ khi role đã tồn tại (DO block); `hub_ro` đọc được `company_roles` và cột `users.company_role_id`.
- Hàm trigger SECURITY INVOKER; `user_area_levels` không có nhóm ⇒ 0 hàng.
- (fix) Trigger 1 đọc perm_level bằng FOR SHARE (thứ tự khoá company_roles → users), nghe cả UPDATE OF role; company_role_id = NULL ⇒ role giữ nguyên (chỉ hàng cũ trước backfill, A4 bảo đảm V2=0); seed dùng ON CONFLICT (tenant_id, key) để trùng tên báo 23505.

## Delta (so với docs/current)
Trạng thái gộp: chưa gộp

### ADDED admin/nhom-quyen-cong-ty.md
#### Yêu cầu: Nhóm quyền công ty và role suy ra
Mỗi người nội bộ thuộc một nhóm quyền (4 khu vực: Hợp đồng, Nhân viên, Phân quyền, Việc); `tenant_admin` ⇔ nhóm có Phân quyền: Quản trị.
- Kịch bản: khi gán nhóm có Phân quyền: Quản trị thì role = tenant_admin; chỉ Nhân viên: Quản trị thì member [test: packages/db/src/cr196-company-roles.int.test.ts » gán nhóm có perm admin ⇒ tenant_admin; chỉ staff admin ⇒ member]
- Kịch bản: khi đổi Phân quyền của nhóm thì thành viên đổi theo, platform_admin và người ngoài giữ nguyên [test: packages/db/src/cr196-company-roles.int.test.ts » đổi perm_level của nhóm ⇒ thành viên theo; platform_admin và người ngoài không đổi]
- Kịch bản: nhóm công ty này không thấy/ghi nhóm công ty khác [test: packages/db/src/cr196-company-roles.int.test.ts » BR-NQ-1 · RLS]
- Kịch bản: xoá vai Hợp đồng đang được nhóm dùng bị chặn [test: packages/db/src/cr196-company-roles.int.test.ts » BR-NQ-6 · FK RESTRICT]
- Kịch bản: seed 3 nhóm mặc định chạy lại không tạo thêm [test: packages/db/src/cr196-company-roles.int.test.ts » seed_company_roles idempotent]
- Kịch bản: hub đọc mức 4 khu vực qua `user_area_levels` [test: packages/db/src/cr196-company-roles.int.test.ts » user_area_levels trả mức của người]
- Kịch bản: kiêm nhiệm ≤ 5, tên chức danh ≤ 80 [test: packages/contracts/src/company.test.ts » BR-CD-2 · PersonTitles]

## Việc còn lại
- Chạy int trên evotest (xem báo cáo: môi trường agent không chạy được run-tests.ps1).
