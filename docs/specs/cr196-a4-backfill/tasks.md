---
id: cr196-a4-backfill
lát: cr196-a4-backfill
cr: CR-196
làn: nhanh
migration: admin 0042
phụ thuộc: cr196-a1-company-roles
---
## Plan (ngắn)
Backfill nhóm quyền công ty từ mức Hợp đồng hiện có (group → grant), role giữ nguyên (Q4), đổi tên «Toàn quyền» → «Quản lý», script kiểm P1/V1–V5/R1.

## Làm
- [x] `packages/db/migrations/0042_cr196_company_roles_backfill.sql` + journal (P1 → seed → nối vai mặc định → nhóm 1:1 vai CR-112 → chọn nhóm theo mức cao nhất → gán → đổi tên).
- [x] `scripts/verify/cr196-perms.sql` (chỉ đếm/băm; V5 bỏ qua nếu chưa có bảng chức danh hub).
- [x] `packs.rules.ts` + test: tên mặc định vai owner = «Quản lý» / «Manager».
- [x] int `packages/db/src/cr196-backfill.int.test.ts`.

## Không làm / Chạm
Không ghi group_members, feature_grants, users.role trực tiếp; không đổi service/route/FE. Chạm `admin-api/modules/packs/packs.rules.ts`.

## Test tối thiểu
unit `packs.rules.test.ts`; int `packages/db/src/cr196-backfill.int.test.ts`.

## Quyết định trong lúc làm
- «Công ty có Hợp đồng» = entitlement contracts-* chưa thu hồi HOẶC có vai app contracts; mức người = nhóm cao nhất theo grant contracts-read/write/admin.
- Nhóm 1:1 của vai CR-112 có key `ct-<key vai>`; trùng tên nhóm khác ⇒ thêm hậu tố ` (<key>)`.
- Chỉ gán cho người `company_role_id IS NULL` (chạy lại không đè nhóm đã chỉnh sau này). Inactive cũng được gán.
- Không có hook SQL trong `verify:predeploy` (chỉ đọc prod qua ssh) ⇒ script chạy tay bằng psql trước/sau migration; chưa nối.
- Đổi tên chỉ áp group/vai owner của contracts và knowledge, khi cả vi lẫn en còn đúng mặc định.
- Đổi tên chỉ khi cả vi lẫn en còn mặc định; không bump config version (hub có thể hiện tên cũ tới lần bump sau).
- «Quản lý hợp đồng» task_level = assign (backfill không thêm quyền mới); tên vai CR-112 trùng «Quản lý hợp đồng»/«Không dùng Hợp đồng» bị thêm hậu tố; còn người chưa gán nhóm sau backfill ⇒ RAISE (chỉ số lượng).
- V4 chỉ xét người đang làm (khớp P1); người nghỉ báo ở V4_inactive.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d8)

### ADDED admin/nhom-quyen-backfill.md
#### Yêu cầu: Chuyển người dùng hiện có sang nhóm quyền công ty mà không đổi quyền
Mỗi người nội bộ được xếp vào nhóm theo mức Hợp đồng cao nhất đang có; quyền thực tế và vai tenant_admin giữ nguyên.
- Kịch bản: khi chạy backfill thì mỗi loại người vào đúng nhóm và vai cũ giữ nguyên [test: packages/db/src/cr196-backfill.int.test.ts » chạy backfill: mỗi loại người vào đúng nhóm]
- Kịch bản: khi so sánh trước và sau thì băm thành viên, grant, vai bằng nhau và không có sai lệch [test: packages/db/src/cr196-backfill.int.test.ts » V1 băm trước = sau]
- Kịch bản: khi có quản trị công ty không thuộc nhóm chủ sở hữu Hợp đồng thì migration dừng, chỉ nêu số lượng [test: packages/db/src/cr196-backfill.int.test.ts » P1 · tenant_admin không thuộc contracts-owner]
- Kịch bản: khi chạy lại thì không đổi gì thêm [test: packages/db/src/cr196-backfill.int.test.ts » idempotent · chạy lại không đổi nhóm]
- Kịch bản: khi tên nhóm còn là mặc định thì «Toàn quyền» đổi thành «Quản lý», tên đã sửa giữ nguyên [test: packages/db/src/cr196-backfill.int.test.ts » rename · «Toàn quyền» → «Quản lý» chỉ khi còn là tên mặc định]
- Kịch bản: khi vai Hợp đồng tự tạo trùng tên nhóm đặc biệt thì được thêm hậu tố và mọi người vẫn có nhóm [test: packages/db/src/cr196-backfill.int.test.ts » Q3 · chạy backfill: mỗi loại người vào đúng nhóm]
- Kịch bản: công ty mới tạo nhóm vai chủ sở hữu tên «Quản lý» [test: apps/admin-api/src/modules/packs/packs.rules.test.ts » friendly-groups · tên thân thiện cho contracts/knowledge]
