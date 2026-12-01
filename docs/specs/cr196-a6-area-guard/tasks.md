---
id: cr196-a6-area-guard
lát: cr196-a6-area-guard
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: cr196-a1
---
## Plan (ngắn)
Gác theo khu vực `requireArea(area, min)`, `guardAreaAdmins`, khối `company` trong `/auth/me`, khung route `/admin/company/*`. Plan: `docs/specs/CR-196/plan.md` §1.2, §1.6, §3 (A6).

## Làm
- [x] `aa/lib/area-guard.ts`, `aa/modules/company/{company.rules,company.repo,company.service,company.routes,public}.ts`
- [x] `/auth/me` thêm `company`; mount `/admin/company` (app.ts); `companyError` trong `lib/errors.ts`

## Không làm / Chạm
Không đổi gác route hiện có (A9), không migration, không frontend.

## Test tối thiểu
unit `company.rules.test.ts`; int `apps/admin-api/src/lib/area-guard.int.test.ts`.

## Quyết định trong lúc làm
- `lockAreaAdmins` (đầu tx, trước ghi) + `assertAreaAdmins` (sau ghi) thay `guardAreaAdmins`; khoá hàng tenant bằng FOR NO KEY UPDATE (không phải FOR UPDATE): theo `users.service.lockTarget`, FOR UPDATE deadlock với INSERT refresh_tokens (FK FOR KEY SHARE). Vẫn tuần tự hoá các lần ghi song song.
- `requireArea` đọc người + mức bằng một câu SQL (join lateral `admin.user_area_levels`), người ngoài/đã nghỉ/chưa có nhóm ⇒ 403; platform_admin (role đọc từ DB) qua, `support=true`.
- Đếm quản trị: người đang làm, nội bộ, không phải platform_admin, có nhóm quyền.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-link)

### ADDED admin/gac-khu-vuc.md
#### Yêu cầu: Gác theo khu vực đọc mức quyền từ DB ở mỗi request
Mỗi route gác bằng khu vực và mức tối thiểu; mức lấy từ nhóm quyền hiện tại của người dùng, nên đổi nhóm có hiệu lực ở thao tác kế. Người ngoài, người đã nghỉ, người chưa có nhóm bị từ chối; Evolu (platform_admin) đi qua và được gắn cờ hỗ trợ.
- Kịch bản: khi người được người khác gán nhóm Nhân viên thì vào được Nhân viên: Xem nhưng không vào Nhân viên: Quản trị và Phân quyền [test: apps/admin-api/src/lib/area-guard.int.test.ts » người được người khác gán nhóm]
- Kịch bản: khi người chưa có nhóm quyền gọi thì bị 403 [test: apps/admin-api/src/lib/area-guard.int.test.ts » người chưa có nhóm quyền bị 403]
- Kịch bản: khi platform_admin gọi thì qua và gắn cờ support [test: apps/admin-api/src/lib/area-guard.int.test.ts » platform_admin qua và gắn cờ support]
- Kịch bản: khi người ngoài hoặc người đã nghỉ gọi thì bị 403 [test: apps/admin-api/src/lib/area-guard.int.test.ts » người ngoài ⇒ 403; apps/admin-api/src/lib/area-guard.int.test.ts » người đã nghỉ/bị khoá (token còn hạn) ⇒ 401 như middleware đăng nhập] (đã đổi bởi 4d9b82679: người đã nghỉ hoặc bị khoá ⇒ 401, sửa lỗi có chủ ý của A9)
- Kịch bản: khi đổi nhóm của một người thì request kế dùng mức mới, không cần token mới [test: apps/admin-api/src/lib/area-guard.int.test.ts » đổi mức có hiệu lực ở request kế]
- Kịch bản: khi so mức trong một khu vực thì theo thứ tự cố định của khu vực đó [test: apps/admin-api/src/modules/company/company.rules.test.ts » meetsLevel · đủ mức tối thiểu]

#### Yêu cầu: Công ty luôn còn người quản trị Phân quyền và Nhân viên
Sau mỗi lần ghi, công ty phải còn ít nhất một người đang làm có Phân quyền: Quản trị và một người có Nhân viên: Quản trị; thiếu thì từ chối và huỷ lần ghi (409).
- Kịch bản: khi còn đủ người quản trị thì lần ghi được qua [test: apps/admin-api/src/lib/area-guard.int.test.ts » còn người quản trị đủ 2 khu vực]
- Kịch bản: khi mất người Phân quyền: Quản trị cuối thì báo LAST_PERM_ADMIN [test: apps/admin-api/src/lib/area-guard.int.test.ts » mất người Phân quyền]
- Kịch bản: khi hết người Nhân viên: Quản trị thì báo LAST_STAFF_ADMIN [test: apps/admin-api/src/lib/area-guard.int.test.ts » hết Nhân viên: Quản trị]
- Kịch bản: khi người đã nghỉ giữ khu vực đó thì không được tính [test: apps/admin-api/src/lib/area-guard.int.test.ts » người đã nghỉ không tính]
- Kịch bản: khi đếm quản trị còn lại thì Phân quyền được kiểm trước Nhân viên [test: apps/admin-api/src/modules/company/company.rules.test.ts » checkAreaAdmins]

#### Yêu cầu: /auth/me trả mức quyền của người dùng
Người nội bộ có nhóm quyền nhận khối `company` gồm nhóm và mức 4 khu vực; platform_admin, người ngoài và người chưa có nhóm thì không có khối này.
- Kịch bản: khi người có nhóm quyền gọi /auth/me thì nhận đúng nhóm và mức [test: apps/admin-api/src/lib/area-guard.int.test.ts » nhận khối company đúng mức]
- Kịch bản: khi là platform_admin, người ngoài hoặc chưa có nhóm thì không có khối company [test: apps/admin-api/src/lib/area-guard.int.test.ts » không có company]
