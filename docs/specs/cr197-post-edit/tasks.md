---
id: cr197-post-edit
lát: cr197-post-edit
cr: CR-197
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Mục 10, 11 (Q2, R3, R4, R10, R11) của `docs/specs/CR-197/plan.md`: form sửa bài có ô «Ai thấy bài» (hỏi xác nhận khi thu hẹp), ảnh THẬT hiện một lần + × + 📎 cùng hàng Huỷ/Lưu. Không sửa máy chủ; chỉ thêm test int khoá luật hiện có.

## Làm
- [x] `domain/audience-edit.ts` (`sameAudience`, `needsNarrowConfirm`) + unit viết trước (lượt đỏ: module chưa có).
- [x] `domain/edit-input.ts` (`buildEditInput`): chỉ gửi `media`/`audience` khi đổi, không gửi `mentionUserIds`.
- [x] Tách `ui/PostEditForm.tsx` khỏi `PostCard.tsx` (289 → 223 dòng); ẩn `PostMedia` khi sửa.
- [x] `ui/EditMedia.tsx` thay `AttachEditor.tsx` (ảnh qua `api.fileObjectUrl`, thu hồi object URL kể cả về muộn, ô thay thế khi ảnh lỗi, ×/📎 ≥ 44px + aria-label).
- [x] `AudienceField`: `useId()` thay id cố định; `catsLabel` cho bài cũ mức `cats`.
- [x] Locale community vi/en; CSS `.editmedia*`.
- [x] Int `post-audience-edit.int.test.ts` (evotest: 5 pass). e2e `cr197-post-edit.cm.ts` (chưa chạy).

## Không làm / Chạm
Không sửa máy chủ, RLS, migration, contract; không đổi hộp đăng bài (trừ `useId`); không sửa `DraftAttachments`.

## Test tối thiểu
Unit domain (audience-edit, edit-input); int `post-audience-edit`; e2e viết, điều phối chạy.

## Quyết định trong lúc làm
- Ô «Ai thấy bài» chỉ hiện khi `isHostViewer`, `authorSide="host"`, `source!=="connected"`, có `audience`, có quyền `edit` (R10).
- `getPostSource` về muộn không ghi đè khi người dùng đã sửa (cờ `edited`).
- Đang lưu: nút Lưu/Huỷ khoá; lỗi lưu: form mở, `role="alert"`.
- Int ca (d): theo code hiện có, mọi người nội bộ (kể cả nhân viên, quản trị) sửa được bài chủ quản của nhau; đối tác bị từ chối (403/404/422).
- Int ca (a): công ty bị bỏ ra KHÔNG còn đọc được bài lẫn bình luận (đối tác cộng đồng và công ty kết nối): không có lỗi bảo mật.
- Chưa có e2e cho bài cũ mức `cats` (mock seed chưa rõ bài nào là của người xem); phần chọn nhãn được phủ gián tiếp bằng `audienceSummary` (đã có unit).

## Delta (so với docs/current)
Trạng thái gộp: chưa gộp

### ADDED community/sua-bai.md
#### Yêu cầu: Sửa «Ai thấy bài» khi sửa bài
Bài của công ty mình (người xem là chủ quản, có quyền sửa, không phải bài đối tác hay công ty kết nối) có ô «Ai thấy bài» trong form sửa; chỉ gửi `audience` khi đổi.
- Kịch bản: khi người sửa đổi «Ai thấy bài» thì chỉ gửi audience nếu khác bản gốc, bỏ qua thứ tự id [test: apps/workspace-web/src/modules/community/domain/edit-input.test.ts » có đổi ⇒ gửi media và audience]
- Kịch bản: khi không đổi gì thì không gửi media, audience, mentionUserIds [test: apps/workspace-web/src/modules/community/domain/edit-input.test.ts » không đổi media và audience ⇒ không có hai khoá đó, không có mentionUserIds]
- Kịch bản: khi thu hẹp phạm vi thì hỏi xác nhận trước khi lưu [test: apps/workspace-web/src/modules/community/domain/audience-edit.test.ts » thu hẹp từ «Tất cả» hoặc đổi sang «Chỉ nội bộ» ⇒ hỏi]
- Kịch bản: khi mức mới là «Tất cả đối tác» hoặc mức cũ là «Chỉ nội bộ» thì không hỏi [test: apps/workspace-web/src/modules/community/domain/audience-edit.test.ts » mức mới «Tất cả đối tác» ⇒ không hỏi]
- Kịch bản: khi «Chọn công ty» chỉ thêm công ty thì không hỏi, bỏ một công ty thì hỏi [test: apps/workspace-web/src/modules/community/domain/audience-edit.test.ts » công ty → công ty: bỏ một công ty trong cộng đồng hoặc công ty kết nối ⇒ hỏi]
- Kịch bản: khi bài cũ mức theo nhóm hàng đổi sang mức khác thì hỏi [test: apps/workspace-web/src/modules/community/domain/audience-edit.test.ts » bài cũ mức theo nhóm hàng đổi sang mức khác (trừ «Tất cả») ⇒ hỏi]
- Kịch bản: khi bấm Huỷ ở hộp xác nhận thì không gọi API, form và thay đổi còn nguyên [test: e2e/community-web/cr197-post-edit.cm.ts » bài của công ty mình: có ô «Ai thấy bài», thu hẹp ⇒ hỏi xác nhận, Huỷ ⇒ form còn nguyên, xác nhận ⇒ lưu]
- Kịch bản: khi không đổi «Ai thấy bài» thì lưu thẳng không hỏi [test: e2e/community-web/cr197-post-edit.cm.ts » mở rộng «Ai thấy bài» hoặc không đổi ⇒ lưu thẳng, không hỏi]
- Kịch bản: khi thu hẹp thì công ty bị bỏ ra không đọc được bài và bình luận, người còn lại và nhân viên vẫn đọc [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » thu hẹp «Tất cả» sang «Nhà cung cấp»: khách hàng và công ty kết nối mất bài + bình luận, nhà cung cấp và nhân viên còn]
- Kịch bản: khi «Chọn công ty» bỏ đối tác hoặc công ty kết nối thì người đó mất quyền đọc [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » «Chọn công ty» bỏ một đối tác trong cộng đồng, rồi bỏ công ty kết nối: người bị bỏ không đọc được bài và bình luận, người còn lại vẫn đọc]
- Kịch bản: khi người được nhắc cùng tenant bị bỏ ra thì còn hàng nhắc nhưng không đọc được bài, hàng công ty kết nối bị xoá [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » đối tác cùng tenant bị bỏ ra: còn hàng post_mentions nhưng KHÔNG đọc được bài, hàng của người công ty kết nối bị xoá]
- Kịch bản: khi chỉ đổi audience của bài đã duyệt thì không mở lại lượt duyệt, kể cả mở rộng [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » bài đã duyệt: thu hẹp rồi mở rộng «Ai thấy bài» ⇒ vẫn đã duyệt, không có lượt duyệt mới]
- Kịch bản: khi người sửa khác người đăng thì theo luật quyền hiện có [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » nhân viên và quản trị nội bộ sửa được bài của nhau, đối tác không sửa được bài chủ quản]

#### Yêu cầu: Ảnh và tệp khi sửa bài
Mỗi ảnh hiện đúng một lần (ảnh thật dưới nội dung), × gỡ từng mục; phần xem ảnh của thẻ ẩn khi sửa; 📎 không viền cùng hàng Huỷ / Lưu.
- Kịch bản: khi sửa bài có ảnh thì ảnh hiện một lần, gỡ và thêm được, 📎 cùng hàng với Huỷ, Huỷ không đổi gì [test: e2e/community-web/cr197-post-edit.cm.ts » sửa bài: ảnh hiện đúng một lần, gỡ và thêm ảnh, 📎 cùng hàng Huỷ / Lưu, không viền]
- Kịch bản: khi xem ở 390px thì không tràn ngang, × và 📎 ≥ 44px có nhãn [test: e2e/community-web/cr197-post-edit.cm.ts » 390px: form sửa không tràn ngang, nút × và 📎 ≥ 44px, có nhãn đọc được]
- Kịch bản: khi sửa bớt/thêm tệp thì thẻ tệp đổi theo (test cũ đổi testid `draft-file`/`draft-remove` thành `edit-attach-file`/`edit-attach-remove`, R14) [test: e2e/community-web/cr147-feed.cm.ts » sửa bài: bớt một tệp, thêm một tệp, lưu ⇒ thẻ tệp đổi theo]

## Việc còn lại
- Chạy e2e `e2e/community-web/cr197-post-edit.cm.ts` và `cr147-feed.cm.ts` (điều phối, cuối đợt).
- e2e cho bài cũ mức `cats` (cần bài seed của chủ quản mức `cats`).
- Soát UI góc người dùng (giai đoạn Kiểm).
