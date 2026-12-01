---
id: cr196-a7-roles-api
lát: cr196-a7-roles-api
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: cr196-a5-seed-hooks, cr196-a6-area-guard
---
## Plan (ngắn)
API nhóm quyền `/admin/company/roles*` + `PUT /admin/company/members/:user_id/role` (plan CR-196 §1.1–1.2, §3 A7, §3b).

## Làm
- [x] `aa/modules/company/roles.{routes,service,repo,rules}.ts` — danh sách (kèm trần Hợp đồng), tạo, sửa (version), xoá, gán người.
- [x] `app-roles.service.setCustomRoleLevel` — đường nội bộ đổi mức vai tuỳ biến 1:1, giữ id group.
- [x] `CompanyRolesResponse.contracts_ceiling` (thêm trường).

## Không làm / Chạm
- Không: API nhân viên (A9), frontend, migration. Chuông «Nhóm quyền của bạn đã đổi» chưa làm: admin_rw không ghi được `hub.notifications` (0040 REVOKE) — để TODO trong code.
- Chạm: `company.routes.ts` (gắn router), `app-roles.service.ts` (+1 hàm), `packages/contracts/src/company.ts`.

## Test tối thiểu
- unit `apps/admin-api/src/modules/company/roles.rules.test.ts`
- int `apps/admin-api/src/modules/company/roles.service.int.test.ts`

## Quyết định trong lúc làm
- Trần Hợp đồng chỉ kiểm khi mức Hợp đồng đổi (tạo: khác Không); app tắt ⇒ trần = Không (BR-QT-2: mức cũ vượt trần giữ nguyên).
- Vai tuỳ biến 1:1 = vai không mặc định và chỉ đúng một nhóm trỏ tới; KHÔNG bao giờ bỏ nối: về Không ⇒ giữ nối, người rời group; lên lại ⇒ đổi mức vai đó, cùng id group (fix soát Opus #1). Health luật 7 / V4 đã chấp nhận «Không + nối riêng + group rỗng» (chỉ thêm chú thích).
- Đổi mức nhóm: người của nhóm rời group CŨ của nhóm và group dư mức cao hơn mức mới, group dư mức ≤ mức mới (vd người ký) giữ nguyên (fix 2 #9); đổi nhóm của một người mới dọn mọi group Hợp đồng dư (fix #2). Xoá xét mọi người, chèn chỉ người đang làm/chưa nghỉ/không bị khoá (fix #3). `addUsersToContractsGroups` (A5) bỏ qua nhóm mức Không.
- `member_count` đếm mọi người trỏ tới nhóm (kể cả đã nghỉ) vì FK RESTRICT chặn xoá.
- Quá 100 nhóm ⇒ 400 VALIDATION_ERROR `details.max`. Key nhóm tự sinh `r-xxxxxxxx`.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d8)

### ADDED platform/nhom-quyen-api.md
#### Yêu cầu: Quản trị nhóm quyền công ty qua API
Người có Nhân viên ≥ Xem xem bảng nhóm quyền; người có Phân quyền: Quản trị tạo, sửa mức, xoá nhóm và đổi nhóm của người khác. Mức Hợp đồng được thực thi qua vai app và group Hợp đồng.
- Kịch bản: người chỉ có Nhân viên: Xem đọc được danh sách kèm số người và trần Hợp đồng, ghi thì bị 403 [test: apps/admin-api/src/modules/company/roles.service.int.test.ts » danh sách: Nhân viên Xem đọc được]
- Kịch bản: đổi tên hoặc xoá nhóm mặc định thì 409 DEFAULT_ROLE_PROTECTED, đổi mức thì được, tên trùng thì 409 NAME_TAKEN [test: apps/admin-api/src/modules/company/roles.service.int.test.ts » BR-NQ-2 · nhóm mặc định không đổi tên]
- Kịch bản: chọn mức Hợp đồng cao hơn trần Evolu thì 422 ABOVE_CEILING [test: apps/admin-api/src/modules/company/roles.service.int.test.ts » BR-NQ-6 · mức Hợp đồng vượt trần Evolu]
- Kịch bản: đổi mức Hợp đồng của một nhóm thì chỉ người của nhóm đó chuyển group Hợp đồng [test: apps/admin-api/src/modules/company/roles.service.int.test.ts » N2 · M1 tạo nhóm, M2 gán người, M3 đổi mức Hợp đồng]
- Kịch bản: nhóm nối vai Hợp đồng riêng thì đổi mức vai đó và giữ nguyên group [test: apps/admin-api/src/modules/company/roles.service.int.test.ts » vai Hợp đồng tuỳ biến 1:1 (CR-112)]
- Kịch bản: nhóm nối vai Hợp đồng riêng hạ về Không rồi lên lại thì vẫn đúng group cũ và người quay lại [test: apps/admin-api/src/modules/company/roles.service.int.test.ts » vai Hợp đồng tuỳ biến 1:1: về Không giữ nối]
- Kịch bản: đổi mức nhóm thì người rời group dư mức cao hơn, giữ group dư mức thấp hơn, người đã nghỉ không được thêm lại [test: apps/admin-api/src/modules/company/roles.service.int.test.ts » đổi mức nhóm: rời group cũ và group dư mức cao hơn]
- Kịch bản: xoá nhóm còn người thì 409 ROLE_IN_USE [test: apps/admin-api/src/modules/company/roles.service.int.test.ts » BR-NQ-5 · xoá nhóm còn người]
- Kịch bản: đổi nhóm của chính mình thì 403 SELF_ROLE_CHANGE, người hoặc nhóm công ty khác thì 404 [test: apps/admin-api/src/modules/company/roles.service.int.test.ts » BR-NQ-3 · không đổi nhóm của mình]
- Kịch bản: đổi Phân quyền của nhóm hoặc đổi nhóm của người thì quyền đổi ngay ở thao tác kế [test: apps/admin-api/src/modules/company/roles.service.int.test.ts » BR-NQ-7 · users.role theo Phân quyền]
- Kịch bản: người Evolu ghi thiếu lý do thì 422, hai lần hạ đồng thời hai nhóm quản trị cuối thì đúng một lần 409 [test: apps/admin-api/src/modules/company/roles.service.int.test.ts » BR-NQ-4 · Evolu thiếu lý do]
- Kịch bản: hạ Nhân viên: Quản trị cuối hoặc chuyển người quản trị cuối sang nhóm khác thì 409 [test: apps/admin-api/src/modules/company/roles.service.int.test.ts » BR-NQ-4 · hạ Nhân viên: Quản trị cuối]

## Việc còn lại
- A9: mở lại tài khoản (người đã nghỉ/bị khoá) phải gọi `syncContractsMembership(tx, t, actor, { userId })` để vào lại group Hợp đồng.
- A19: chuông «Nhóm quyền của bạn đã đổi thành …» cần đường ghi hub.notifications cho admin-api (migration hoặc hub-api lắng nghe config_changed).
