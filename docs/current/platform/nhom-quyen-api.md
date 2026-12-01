# Nền tảng · Quản trị nhóm quyền qua API (CR-196)

Cập nhật: 2026-12-01 · Nguồn: cr196-a7-roles-api (đợt gop-2026-12-01-d8).

#### Yêu cầu: Quản trị nhóm quyền công ty qua API (nguồn: cr196-a7-roles-api)
⚠ Đã đổi tiếp (cr197-staff-form): gán người chưa có email vào nhóm có Phân quyền: Quản trị, tạo nhân viên với nhóm đó không email, hoặc nâng nhóm lên Phân quyền: Quản trị khi còn người đang làm chưa có email ⇒ `EMAIL_REQUIRED` (kèm số người); giao diện báo thiếu email (`platform/company-staff-form.md`; code `roles.service.ts:150-153`).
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
