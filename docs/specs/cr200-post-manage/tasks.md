---
id: cr200-post-manage
lát: cr200-post-manage
cr: CR-200
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Bảng tin: chỉ NGƯỜI ĐĂNG và QUẢN TRỊ CÔNG TY (role `tenant_admin`, nội bộ, bài công ty chủ quản) lưu trữ/bỏ lưu trữ/đánh dấu xong/xoá bài. Đồng nghiệp khác: không thao tác (API ⇒ 404, bài không đổi). Quản trị không có quyền Sửa. Bài đối tác: chỉ người đăng.

## Làm
- [x] `audience.rules.ts` `postActions`: thêm `isAuthor`/`isAdmin`; «edit» chuyển vào đây (bỏ lọc ở `views.ts`).
- [x] `community-access.ts`: `Access.isAdmin` (vai từ DB qua `directory`, 0 SQL thêm); `postState` trả thêm `author_user_id`; `post.service.ts` `allowedOn` dùng chung ⇒ chặn 404 ở `act`.
- [x] mock web: chỉ người đăng có thao tác (mock không có vai quản trị).
- [x] Giao diện chỉ hiện theo `actions` máy chủ (đã kiểm, không đổi code UI).

## Không làm / Chạm
Không migration/RLS (RLS cho phép xoá nhưng mọi đường xoá đi qua route `act` đã kiểm `postActions`). Không đổi Sửa bài, menu ⋯, màn khác.

## Test tối thiểu
unit `audience.rules.test.ts`; int `post-audience-edit.int.test.ts`, `community.review.int.test.ts`; mock `mock.test.ts`; e2e `feed.cm.ts` (viết, chưa chạy).

## Quyết định trong lúc làm
- «Quản trị công ty» = `role === "tenant_admin"` của người dùng nội bộ (Q4 `docs/specs/CR-196/decisions.md`), đọc từ DB mỗi request: thêm `role` vào đúng câu `directory` của `ext-org.pg.ts` (không thêm SQL), không tin claim token (BR-NQ-7: hạ quyền có hiệu lực ngay). Ghi chú: `companyAdminCheck` (`approval-flow-roles.usecase.ts:119`) vẫn lấy vai từ token (ngoài phạm vi).
- Bài đối tác: chỉ người đăng; quản trị chủ quản trên bài đối tác giữ ẩn/bỏ ẩn + Lưu báo giá.
- Test khoá bị sửa vì mâu thuẫn trực tiếp luật mới (khẳng định ngược, không nới khác): `post-audience-edit.int.test.ts` ca «đồng nghiệp (uA2) vẫn lưu trữ và xoá thật bài của hM» ⇒ đổi thành «CR-200: … KHÔNG lưu trữ/…»; dòng `actions` của uA2/hA trong ca CR-198 (trước: có archive, delete; nay uA2 = rỗng, hA = archive, delete); `mock.test.ts` ca «bài chủ quản: chỉ người đăng có `edit` …» (đồng nghiệp không còn archive/delete); `audience.rules.test.ts` thêm `isAuthor` cho ca người đăng; e2e `feed.cm.ts` ca CR-198 (Cường không còn thấy post-delete ở p2, An ở p1).
- e2e mock không có persona quản trị ⇒ ca «quản trị thấy nút» chỉ ở int.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-05 (đợt cr201)

### MODIFIED community/nghiep-vu.md
#### Yêu cầu: Lưu trữ, đánh dấu xong, xoá chỉ cho người đăng và quản trị công ty (mục 4)
Khi gộp: SỬA câu «Họ vẫn lưu trữ, đánh dấu xong, xoá, ẩn/bỏ ẩn, bình luận như trước. Hệ quả: người đăng nghỉ việc thì không ai sửa được bài đó; đồng nghiệp vẫn lưu trữ/xoá được.» ở `docs/current/community/nghiep-vu.md:42` và thay Kịch bản «đồng nghiệp vẫn lưu trữ và xoá bài của người đăng» (dòng 44); GIỮ mọi Kịch bản khác.

Chỉ người đăng và quản trị công ty (Phân quyền: Quản trị) của công ty đăng bài được lưu trữ, bỏ lưu trữ, đánh dấu xong và xoá bài; đồng nghiệp khác không có các thao tác này (qua API ⇒ 404, bài không đổi). Quản trị không sửa được nội dung. Bài của công ty đối tác: chỉ người đăng (đối tác không có vai quản trị). Chủ quản trên bài đối tác giữ như cũ: ẩn/bỏ ẩn, Lưu báo giá. Ẩn/bỏ ẩn, bình luận, Sửa (chỉ người đăng) không đổi. Người đăng đã nghỉ: quản trị công ty vẫn lưu trữ/xoá được; không ai sửa được bài đó.
- Kịch bản: đồng nghiệp không lưu trữ, bỏ lưu trữ, đánh dấu xong, xoá bài của người đăng (404, bài không đổi) [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » CR-200: đồng nghiệp (uA2) KHÔNG lưu trữ/bỏ lưu trữ/xong/xoá bài của hM (404, bài không đổi, không có trong actions)]
- Kịch bản: quản trị (không phải người đăng) lưu trữ, bỏ lưu trữ, đánh dấu xong, xoá; người đăng vẫn làm được [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » CR-200: quản trị (hA, không phải người đăng) lưu trữ, bỏ lưu trữ, đánh dấu xong và xoá bài của hM, người đăng vẫn làm được]
- Kịch bản: người đăng đã nghỉ thì quản trị vẫn xoá được [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » CR-200: người đăng đã bị khoá ⇒ quản trị công ty vẫn lưu trữ và xoá được bài]
- Kịch bản: vai quản trị đọc từ DB, không từ token (hạ quyền có hiệu lực ngay, nâng quyền cũng vậy) [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » CR-200: vai quản trị lấy từ DB, không từ token — token tenant_admin nhưng DB member ⇒ 404, bài không đổi]
- Kịch bản: token member nhưng DB tenant_admin thì xoá được [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » CR-200: token member nhưng DB tenant_admin (vừa được nâng quyền) ⇒ xoá được bài người khác]
- Kịch bản: đối tác và công ty kết nối không thao tác bài [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » CR-200: đối tác (s1a) và công ty kết nối (hB) không thao tác bài của hM (404)]
- Kịch bản: đồng nghiệp cùng công ty đối tác không lưu trữ/xoá bài [test: apps/hub-api/src/modules/packs/community/adapters/community.review.int.test.ts » CR-200: đồng nghiệp cùng công ty đối tác (s1b) không lưu trữ/xoá bài của s1a: không có trong actions, 404]
- Kịch bản: luật thao tác theo người đăng, quản trị, đồng nghiệp, đối tác, trạng thái, loại bài [test: apps/hub-api/src/modules/packs/community/domain/audience.rules.test.ts » CR-200 · ai lưu trữ/xoá bài]
- Kịch bản: mock web chỉ người đăng có thao tác [test: apps/workspace-web/src/modules/community/adapters/mock.test.ts » bài chủ quản: chỉ người đăng có `edit` và lưu trữ/xoá, đồng nghiệp không có (CR-200)]
- Kịch bản: đồng nghiệp không thấy «Lưu trữ»/«Xoá bài» ở bài người khác (1440 và 390) [test: e2e/community-web/feed.cm.ts » đồng nghiệp không thấy «Lưu trữ»/«Xoá bài» ở bài người khác đăng (1440px)]

## Việc còn lại
Chạy e2e `feed.cm.ts` cuối đợt (điều phối). Gộp Delta vào `docs/current/community/nghiep-vu.md:42-50` khi gộp.
