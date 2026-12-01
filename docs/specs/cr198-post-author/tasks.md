---
id: cr198-post-author
lát: cr198-post-author
cr: CR-198
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Chỉ người đăng (`author_user_id`) sửa được bài Bảng tin, kể cả bài công ty chủ quản. Đồng nghiệp, quản trị, người duyệt: PATCH 404, `actions` không có `edit`.

## Làm
- [x] `editable()` luôn đòi `author_user_id = userId` (một câu SQL, giữ `for update`).
- [x] `views.ts`: `edit` chỉ khi là người đăng; chú thích `postActions`.
- [x] Mock web: `edit` chỉ cho người đăng. Nút «Sửa» vốn theo `actions` của máy chủ.
- [x] Test: int `post-audience-edit` (ca mới, đỏ trước khi sửa), unit mock, e2e `feed.cm.ts` (chỉ viết).

## Không làm / Chạm
Không ghim cột, menu ⋯, migration, RLS, so phiên bản. Không gỡ `settleAudience`/`sourceFallback`/`audienceChangedByOthers`.

## Test tối thiểu
Xem Kịch bản bên dưới.

## Quyết định trong lúc làm
- Câu chữ (G3): khoá i18n `audienceConcurrentTitle/Body`, `audienceChangedNote` (vi, en) không nói «người khác» nữa, vì nay chỉ người đăng đổi được (vd ở tab khác): «Ai thấy bài» vừa được đổi ở nơi khác. Giữ logic và tên khoá `audienceChangedByOthers`.
- Mock web `updatePost` chặn người không phải người đăng bằng lỗi 404 như máy chủ.
- Test đã khoá sửa (chỉ ca khẳng định luật cũ «người khác cùng công ty chủ quản sửa được»): `post-audience-edit.int.test.ts` (các ca CR-197: người sửa đổi từ hA sang hM = người đăng; ca «quyền sửa theo luật hiện có» thay bằng ca CR-198); `post-mention-connected.int.test.ts` ca «soát #1» (hM sửa bài của hA đổi thành hA sửa bài của chính mình).

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d9)

### MODIFIED community/nghiep-vu.md
#### Yêu cầu: Sửa bài chỉ dành cho người đăng (mục 4)
Khi gộp: SỬA LUÔN gạch đầu dòng «Sửa» ở `docs/current/community/nghiep-vu.md:42` (không chỉ thêm mục mới). Hệ quả: người đăng nghỉ việc thì không ai sửa được bài; đồng nghiệp vẫn lưu trữ/xoá được.

Chỉ người đăng sửa bài của mình, cả bài công ty chủ quản lẫn bài đối tác. Đồng nghiệp cùng công ty, quản trị công ty và người duyệt không sửa nội dung, «Ai thấy bài» hay tệp đính kèm bài người khác; họ vẫn lưu trữ, đánh dấu xong, xoá, ẩn, bình luận như trước.
- Kịch bản: đồng nghiệp, quản trị, đối tác hoặc công ty kết nối không thấy thao tác sửa, sửa tiêu đề, «Ai thấy bài» hoặc tệp đều bị 404 và bài không đổi, người đăng sửa được cả tệp [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » đồng nghiệp (uA2), quản trị (hA), đối tác (s1a) và công ty kết nối (hB) không sửa bài của hM: không có `edit`, PATCH title/audience/media 404, bài không đổi]
- Kịch bản: đồng nghiệp vẫn lưu trữ và xoá bài của người đăng [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » đồng nghiệp (uA2) vẫn lưu trữ và xoá thật bài của hM]
- Kịch bản: mock web chặn người khác sửa bài [test: apps/workspace-web/src/modules/community/adapters/mock.test.ts » mock · CR-198 updatePost chỉ người đăng]
- Kịch bản: đồng nghiệp cùng công ty đối tác không sửa được bài [test: apps/hub-api/src/modules/packs/community/adapters/community.review.int.test.ts » Thấp2: đồng nghiệp cùng công ty không có `edit` và PATCH 404]
- Kịch bản: giao diện chỉ hiện «Sửa» cho người đăng [test: apps/workspace-web/src/modules/community/adapters/mock.test.ts » mock · CR-198 chỉ người đăng sửa bài]
- Kịch bản: đồng nghiệp không thấy nút «Sửa bài» ở bài người khác [test: e2e/community-web/feed.cm.ts » đồng nghiệp cùng công ty không thấy «Sửa bài» ở bài người khác đăng]

## Việc còn lại
Chạy e2e `feed.cm.ts` cuối đợt (điều phối).
