# Admin · Chuyển người dùng cũ sang nhóm quyền (CR-196)

Cập nhật: 2026-12-01 · Nguồn: cr196-a4-backfill (đợt gop-2026-12-01-d8).

#### Yêu cầu: Chuyển người dùng hiện có sang nhóm quyền công ty mà không đổi quyền (nguồn: cr196-a4-backfill)
Mỗi người nội bộ được xếp vào nhóm theo mức Hợp đồng cao nhất đang có; quyền thực tế và vai tenant_admin giữ nguyên.
- Kịch bản: khi chạy backfill thì mỗi loại người vào đúng nhóm và vai cũ giữ nguyên [test: packages/db/src/cr196-backfill.int.test.ts » chạy backfill: mỗi loại người vào đúng nhóm]
- Kịch bản: khi so sánh trước và sau thì băm thành viên, grant, vai bằng nhau và không có sai lệch [test: packages/db/src/cr196-backfill.int.test.ts » V1 băm trước = sau]
- Kịch bản: khi có quản trị công ty không thuộc nhóm chủ sở hữu Hợp đồng thì migration dừng, chỉ nêu số lượng [test: packages/db/src/cr196-backfill.int.test.ts » P1 · tenant_admin không thuộc contracts-owner]
- Kịch bản: khi chạy lại thì không đổi gì thêm [test: packages/db/src/cr196-backfill.int.test.ts » idempotent · chạy lại không đổi nhóm]
- Kịch bản: khi tên nhóm còn là mặc định thì «Toàn quyền» đổi thành «Quản lý», tên đã sửa giữ nguyên [test: packages/db/src/cr196-backfill.int.test.ts » rename · «Toàn quyền» → «Quản lý» chỉ khi còn là tên mặc định]
- Kịch bản: khi vai Hợp đồng tự tạo trùng tên nhóm đặc biệt thì được thêm hậu tố và mọi người vẫn có nhóm [test: packages/db/src/cr196-backfill.int.test.ts » Q3 · chạy backfill: mỗi loại người vào đúng nhóm]
- Kịch bản: công ty mới tạo nhóm vai chủ sở hữu tên «Quản lý» [test: apps/admin-api/src/modules/packs/packs.rules.test.ts » friendly-groups · tên thân thiện cho contracts/knowledge]
