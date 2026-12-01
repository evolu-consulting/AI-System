# Admin · Nhóm quyền công ty và vai suy ra (CR-196)

Cập nhật: 2026-12-01 · Nguồn: cr196-a1-company-roles (đợt gop-2026-12-01-d8).

#### Yêu cầu: Nhóm quyền công ty và role suy ra (nguồn: cr196-a1-company-roles)
Mỗi người nội bộ thuộc một nhóm quyền (4 khu vực: Hợp đồng, Nhân viên, Phân quyền, Việc); `tenant_admin` ⇔ nhóm có Phân quyền: Quản trị.
- Kịch bản: khi gán nhóm có Phân quyền: Quản trị thì role = tenant_admin; chỉ Nhân viên: Quản trị thì member [test: packages/db/src/cr196-company-roles.int.test.ts » gán nhóm có perm admin ⇒ tenant_admin]
- Kịch bản: khi đổi Phân quyền của nhóm thì thành viên đổi theo, platform_admin và người ngoài giữ nguyên [test: packages/db/src/cr196-company-roles.int.test.ts » đổi perm_level của nhóm ⇒ thành viên theo]
- Kịch bản: nhóm công ty này không thấy/ghi nhóm công ty khác [test: packages/db/src/cr196-company-roles.int.test.ts » BR-NQ-1 · RLS]
- Kịch bản: xoá vai Hợp đồng đang được nhóm dùng bị chặn [test: packages/db/src/cr196-company-roles.int.test.ts » BR-NQ-6 · FK RESTRICT]
- Kịch bản: seed 3 nhóm mặc định chạy lại không tạo thêm [test: packages/db/src/cr196-company-roles.int.test.ts » seed_company_roles idempotent]
- Kịch bản: hub đọc mức 4 khu vực qua `user_area_levels` [test: packages/db/src/cr196-company-roles.int.test.ts » user_area_levels trả mức của người]
- Kịch bản: kiêm nhiệm ≤ 5, tên chức danh ≤ 80 [test: packages/contracts/src/company.test.ts » BR-CD-2 · PersonTitles]
