# Admin · Ops phát hiện lệch giữa vai hub và vai theo ứng dụng

Cập nhật: 2026-11-09 · Gộp từ: cr121-c19-app-roles-check (đợt cr125-wave).

## Yêu cầu: Ops phát hiện lệch giữa vai hub và vai theo ứng dụng (nguồn: cr121-c19-app-roles-check)
Check `app_roles` của ops-watch so vai hub (platform_admin, tenant_admin, member) với vai theo ứng dụng: báo đỏ khi quản trị công ty chưa có mức Quản trị ở app đang bật (⚠ Đã đổi tiếp cr196-a11a-health: luật 1 chỉ đòi owner ở gói contracts, các gói khác không xét), mã vai app trùng tên vai hub, thành viên vai app thuộc công ty khác, hoặc có vai app của app công ty không bật; báo vàng khi thành viên có quyền vượt trần mức của app. App của tính năng lấy từ cột ứng dụng của tính năng.
- Kịch bản: (⚠ Đã đổi tiếp cr196-a11a-health: chỉ gói contracts) khi quản trị công ty (tenant_admin) chưa có mức Quản trị ở app đang bật thì check báo đỏ nêu công ty, vào nhóm có quyền quản trị thì hết [test: apps/hub-api/src/modules/ops/ops.app-roles.int.test.ts » R1 · tenant_admin chưa có mức Quản trị ở app đang bật (trần Quản trị) ⇒ crit nêu công ty, vào nhóm có grant -admin ⇒ hết]
- Kịch bản: khi thành viên có quyền vượt trần mức của app ở công ty thì check đếm ở quy tắc cảnh báo [test: apps/hub-api/src/modules/ops/ops.app-roles.int.test.ts » R2 · member có grant vượt trần mức của app ⇒ đếm (cảnh báo), nâng trần ⇒ hết]
- Kịch bản: khi mã vai app trùng tên vai hub thì check báo đỏ [test: apps/hub-api/src/modules/ops/ops.app-roles.int.test.ts » R3 · app_roles.key trùng tên vai hub (tenant-admin ≡ tenant_admin) ⇒ crit, đổi mã ⇒ hết]
- Kịch bản: khi thành viên nhóm vai app thuộc công ty khác thì check báo đỏ [test: apps/hub-api/src/modules/ops/ops.app-roles.int.test.ts » R4 · thành viên Group vai app thuộc công ty khác ⇒ crit, gỡ ⇒ hết]
- Kịch bản: khi có vai app của app công ty không bật thì check báo đỏ, bật app thì hết [test: apps/hub-api/src/modules/ops/ops.app-roles.int.test.ts » R5 · app_roles của app công ty không bật ⇒ crit, bật app ⇒ hết]
- Kịch bản: khi chỉ có cảnh báo thì kết quả vàng, có lỗi thì đỏ [test: apps/hub-api/src/modules/ops/adapters/checks/app-roles.check.test.ts » chỉ quy tắc 2 (member vượt trần) ⇒ warn]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d8) — lát: cr196-a11a-health

#### Yêu cầu: Ops bắt người nội bộ thiếu Nhóm quyền và nhóm Sổ Hợp Tác lệch (nguồn: cr196-a11a-health)
Luật 1 chỉ đòi tenant_admin có owner ở gói contracts. Luật 6 (lỗi) bắt người nội bộ thiếu Nhóm quyền hoặc vai lệch giá trị suy ra. Luật 7 (cảnh báo) bắt nhóm Sổ Hợp Tác lệch mức hợp đồng của Nhóm quyền.
- Kịch bản: khi tenant_admin chỉ thiếu owner knowledge thì luật 1 không báo [test: apps/hub-api/src/modules/ops/ops.app-roles.int.test.ts » R1 · chỉ gói contracts]
- Kịch bản: khi vai lệch hoặc thiếu Nhóm quyền thì luật 6 báo lỗi [test: apps/hub-api/src/modules/ops/ops.app-roles.int.test.ts » R6 · vai lệch giá trị suy ra]
- Kịch bản: khi nhóm Sổ Hợp Tác lệch thì luật 7 chỉ cảnh báo [test: apps/hub-api/src/modules/ops/ops.app-roles.int.test.ts » R7 · nhóm Sổ Hợp Tác lệch]
