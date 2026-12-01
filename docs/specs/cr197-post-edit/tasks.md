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
- Int ca (d): theo code hiện có, mọi người nội bộ (kể cả nhân viên, quản trị) sửa được bài chủ quản của nhau; đối tác bị từ chối (403/404/422). CR-198 thay: chỉ người đăng sửa, đồng nghiệp và quản trị 404.
- Int ca (a): công ty bị bỏ ra KHÔNG còn đọc được bài lẫn bình luận (đối tác cộng đồng và công ty kết nối): không có lỗi bảo mật.
- Chưa có e2e cho bài cũ mức `cats` (mock seed chưa rõ bài nào là của người xem); phần chọn nhãn được phủ gián tiếp bằng `audienceSummary` (đã có unit).

- Sau soát Opus: chụp `audience` và `media` một lần lúc mở form (so với bản chụp, không dùng cờ chỉ bật); khoá toàn form tới khi có bản gốc (404 chỉ hợp lệ với chủ quản sửa bài công ty mình: `post.sql.ts:91-93` chủ quản luôn nhận bản gốc, `post.service.ts:345` `source` chỉ trả cho người đăng).
- `mock-files.ts` giữ `File`, mỗi lần tạo URL mới (như bản thật).
- Unit chạy từ `apps/workspace-web`: 250 pass, 10 fail, 9 lỗi nạp; lỗi giống hệt ở checkout staging (220 pass, 10 fail, 9 lỗi): `i18next.addResourceBundle is not a function` ở các test nạp `../i18n` (format, quote, logic, brand...) và `scope.test.ts` (chỉ `mobile.css`). Không do thư mục chạy, không do lát này.

- Vòng 2: `settleAudience` (hàm thuần bất đồng bộ) tính lại kế hoạch sau mỗi câu trả lời với `p.audience` mới nhất (ref cập nhật bằng `useLayoutEffect`); nút × dùng `--card`/`--foreground`/`--rule`.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d9)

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
- Kịch bản: khi không đổi «Ai thấy bài» thì lưu thẳng không hỏi [test: e2e/community-web/cr197-post-edit.cm.ts » không đổi «Ai thấy bài» ⇒ lưu thẳng, không hỏi]
- Kịch bản: khi thu hẹp thì công ty bị bỏ ra không đọc được bài và bình luận, người còn lại và nhân viên vẫn đọc [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » thu hẹp «Tất cả» sang «Nhà cung cấp»: khách hàng và công ty kết nối mất bài + bình luận, nhà cung cấp và nhân viên còn]
- Kịch bản: khi «Chọn công ty» bỏ đối tác hoặc công ty kết nối thì người đó mất quyền đọc [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » «Chọn công ty» bỏ một đối tác trong cộng đồng, rồi bỏ công ty kết nối: người bị bỏ không đọc được bài và bình luận, người còn lại vẫn đọc]
- Kịch bản: khi người được nhắc cùng tenant bị bỏ ra thì còn hàng nhắc nhưng không đọc được bài, hàng công ty kết nối bị xoá [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » đối tác cùng tenant bị bỏ ra: còn hàng post_mentions nhưng KHÔNG đọc được bài, hàng của người công ty kết nối bị xoá]
- Kịch bản: khi chỉ đổi audience của bài đã duyệt thì không mở lại lượt duyệt, kể cả mở rộng [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » bài đã duyệt: thu hẹp rồi mở rộng «Ai thấy bài» ⇒ vẫn đã duyệt, không có lượt duyệt mới]
- Kịch bản: khi người sửa khác người đăng thì không sửa được (CR-198 thay luật «sửa được bài của nhau») [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » đồng nghiệp (uA2), quản trị (hA), đối tác (s1a) và công ty kết nối (hB) không sửa bài của hM: không có `edit`, PATCH title/audience/media 404, bài không đổi]

- Kịch bản: khi không đụng ô «Ai thấy bài» thì không bao giờ gửi audience, dù dữ liệu bài đã đổi sang «Chỉ nội bộ» [test: apps/workspace-web/src/modules/community/domain/edit-guard.test.ts » không đụng ô ⇒ không bao giờ gửi audience, dù prop đã đổi sang «Chỉ nội bộ»]
- Kịch bản: khi đã đụng ô mà đồng nghiệp vừa đổi thì luôn hỏi «người khác vừa đổi» rồi mới lưu đè [test: apps/workspace-web/src/modules/community/domain/edit-guard.test.ts » đã đụng ô mà đồng nghiệp vừa đổi (prop khác bản chụp) ⇒ luôn hỏi «người khác vừa đổi», kể cả khi mở rộng]
- Kịch bản: khi bài cũ mức cats không đổi (kể cả đảo thứ tự id) thì dữ liệu gửi không có khoá audience [test: apps/workspace-web/src/modules/community/domain/edit-input.test.ts » cats không đổi, kể cả đảo thứ tự id ⇒ dữ liệu gửi không có khoá audience]
- Kịch bản: khi chủ quản sửa bài của công ty mình và tải bản gốc nhận 404 thì dùng bản đang xem (là bản gốc) [test: apps/workspace-web/src/modules/community/domain/edit-guard.test.ts » chủ quản, bài của công ty mình, 404 (không phải người đăng) ⇒ dùng bản đang xem]
- Kịch bản: khi tải bản gốc lỗi khác (mạng, 5xx, 403) thì chặn lưu và cho thử lại [test: apps/workspace-web/src/modules/community/domain/edit-guard.test.ts » lỗi khác (mạng, 5xx, 403) ⇒ chặn]
- Kịch bản: khi người xem là đối tác thì mọi lỗi tải bản gốc đều chặn lưu [test: apps/workspace-web/src/modules/community/domain/edit-guard.test.ts » đối tác: mọi lỗi (kể cả 404) ⇒ chặn]
- Kịch bản: khi mở rộng từ «Chỉ nội bộ» sang «Tất cả đối tác» thì lưu thẳng, không hỏi, có đổi [test: e2e/community-web/cr197-post-edit.cm.ts » mở rộng từ «Chỉ nội bộ» sang «Tất cả đối tác» ⇒ lưu thẳng, không hỏi, có đổi]
- Kịch bản: khi đang lưu hoặc chưa có bản gốc thì khoá ô nội dung, các trường, «Ai thấy bài», × và 📎 [test: thủ công — khoá theo fieldset disabled + useRef, kiểm ở bước soát giao diện]

- Kịch bản: khi bảng tin nạp lại làm «Ai thấy bài» đổi trong lúc hộp xác nhận đang mở thì hỏi lại câu «người khác vừa đổi» và chỉ gửi khi câu trả lời khớp trạng thái mới nhất [test: apps/workspace-web/src/modules/community/domain/edit-guard.test.ts » prop đổi khi đang hỏi ⇒ hỏi lại câu «người khác vừa đổi» rồi mới gửi]
- Kịch bản: khi dữ liệu đổi hai lần trong lúc hỏi thì hỏi lại đúng [test: apps/workspace-web/src/modules/community/domain/edit-guard.test.ts » prop đổi hai lần ⇒ hỏi lại đúng, chỉ gửi khi khớp trạng thái mới nhất]
- Kịch bản: khi Huỷ ở bất kỳ bước nào thì không gửi [test: apps/workspace-web/src/modules/community/domain/edit-guard.test.ts » Huỷ ở bất kỳ bước nào ⇒ không gửi]
- Kịch bản: khi không đụng ô thì không hỏi, không gửi [test: apps/workspace-web/src/modules/community/domain/edit-guard.test.ts » không đụng ô ⇒ không hỏi, không gửi]
- Kịch bản: khi dữ liệu bài đã bị người khác đổi «Ai thấy bài» kể từ lúc mở form thì hiện dòng báo mức hiện tại (role=status) [test: apps/workspace-web/src/modules/community/domain/edit-guard.test.ts » hiện khi dữ liệu bài khác bản chụp lúc mở form, bỏ qua thứ tự id]
- Kịch bản: khi thu hẹp thì người bị bỏ ra (đối tác cộng đồng và công ty kết nối) tải tệp của bài nhận 404, nhà cung cấp vẫn tải được [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » thu hẹp: người bị bỏ ra (đối tác cộng đồng và công ty kết nối) không tải được tệp của bài (404), nhà cung cấp vẫn tải được]
- Kịch bản: khi hiện nút × trên ảnh thì dùng token màu, không màu cứng [test: apps/workspace-web/src/styles/no-literal-colors.test.ts » không hex/rgb/hsl literal dưới modules/**/styles (dùng token globals.css)]

#### Yêu cầu: Ảnh và tệp khi sửa bài
Mỗi ảnh hiện đúng một lần (ảnh thật dưới nội dung), × gỡ từng mục; phần xem ảnh của thẻ ẩn khi sửa; 📎 không viền cùng hàng Huỷ / Lưu.
- Kịch bản: khi sửa bài có ảnh thì ảnh hiện một lần, gỡ và thêm được, 📎 cùng hàng với Huỷ, Huỷ không đổi gì [test: e2e/community-web/cr197-post-edit.cm.ts » sửa bài: ảnh hiện đúng một lần, gỡ và thêm ảnh, 📎 cùng hàng Huỷ / Lưu, không viền]
- Kịch bản: khi thêm rồi gỡ (danh sách về như cũ) thì không gửi media, không bị duyệt lại [test: apps/workspace-web/src/modules/community/domain/edit-media.test.ts » thêm rồi gỡ (về như cũ) ⇒ không đổi]
- Kịch bản: khi tệp vừa gỡ trong lúc tải lên thì không quay lại [test: apps/workspace-web/src/modules/community/domain/edit-media.test.ts » tệp vừa gỡ trong lúc tải lên không quay lại]
- Kịch bản: khi xem ở 390px thì không tràn ngang, × và 📎 ≥ 44px có nhãn [test: e2e/community-web/cr197-post-edit.cm.ts » 390px: form sửa không tràn ngang, nút × và 📎 ≥ 44px, có nhãn đọc được]
- Kịch bản: khi sửa bớt/thêm tệp thì thẻ tệp đổi theo (test cũ đổi testid `draft-file`/`draft-remove` thành `edit-attach-file`/`edit-attach-remove`, R14) [test: e2e/community-web/cr147-feed.cm.ts » sửa bài: bớt một tệp, thêm một tệp, lưu ⇒ thẻ tệp đổi theo]

## Việc còn lại
- Chạy e2e `e2e/community-web/cr197-post-edit.cm.ts` và `cr147-feed.cm.ts` (điều phối, cuối đợt).
- e2e cho bài cũ mức `cats` (cần bài seed của chủ quản mức `cats`); hiện chỉ có unit nối `audienceToSend` → `buildEditInput`.
- Chỉ xử lý được ở máy chủ (không sửa ở lát này): nếu dữ liệu bài chưa kịp nạp lại trên bảng tin khi đồng nghiệp đổi «Ai thấy bài», lưu đè vẫn có thể ghi giá trị người này chọn; cần so phiên bản (If-Match / updatedAt) ở PATCH.
- Soát UI góc người dùng (giai đoạn Kiểm).
