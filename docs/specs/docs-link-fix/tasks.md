---
id: docs-link-fix
lát: docs-link-fix
cr: CR-196
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Sửa liên kết `[test: …]` hỏng của 47 lát đã áp vào `docs/current` ở đợt d1–d8 nhưng chưa archive. Không áp Delta lần hai. Không đụng `cr195-postcard-e2e`, `fix-cr181-signstep`, `docs-gop-*`. Vòng 2 (sau soát điều phối): màn hình, route hay file test bị gỡ không có nghĩa luật bị thay; chỉ (b) khi có câu mới nói ngược.

## Làm
101 dòng Kịch bản: **a 63** (gồm a+Lệch, a+c), **b thuần 23**, **tách b+a / b+c 4**, **c 11** , d 0. 47/47 lát `openspec:check` xanh và đã `archive`. Vòng 2 chuyển: b→a 16 dòng (CR-161:138, cr134 không tính vì vốn là a), b→c 4 dòng, b→a+Lệch code 1 dòng, b→tách 4 dòng. `⚠ Test:` trong `docs/current`: 0.
Lỗi cấu trúc `cr140-purchase`: tiêu đề khối đổi thành `engine/duyet-cung-luc.md`, tiêu đề test chứa dấu chấm phẩy tách thành mục `path » đoạn` riêng.

## Không làm / Chạm
Chỉ `docs/current/**` (phần `[test: …]`, dấu, và đúng các câu được phép: `admin/gac-khu-vuc.md:6,10`, `community/nghiep-vu.md:337`) và `docs/specs/*/tasks.md`. Không chạy test: bằng chứng là đọc thân test (ghi «đọc»), tiêu đề test, commit và câu trong `docs/current`.

## Test tối thiểu
`openspec:check` 47 lát + `docs-link-fix` · `openspec:pending` không còn 47 lát · `git diff --name-only 5eda36943 HEAD` chỉ `docs/current/**`, `docs/specs/*/tasks.md`.

## Quyết định trong lúc làm
- Ca b: Kịch bản cũ giữ nguyên văn trong `docs/current` kèm `⚠ Đã đổi tiếp (<lát>)`. **Kịch bản đã gỡ theo (b): 0.** Mỗi ca b có `file:dòng` câu nói ngược ở bảng (b) bên dưới; riêng cr160-starter-top-fact:63,65 và s3-sig-create:43, s9-sign-flow:64 bằng chứng là test (không có câu trong `docs/current`).
- **Quyền, area-guard (cr196-a6-area-guard:36):** người ngoài, người chưa có nhóm ⇒ 403; người đã nghỉ hoặc bị khoá (token còn hạn) ⇒ 401 như middleware đăng nhập. Đổi có chủ ý bởi `4d9b82679` (sửa lỗi A9), test `area-guard.int.test.ts:159`. Không Delta nào ghi 401 nên quyết định ghi ở đây. Delta cũ giữ câu 403 kèm «đã đổi bởi 4d9b82679», cùng liên kết. `admin/gac-khu-vuc.md:6,10` đã sửa câu.
- **CR-169:146 và :131:** `/connect/posts` đã gỡ nhưng bản đã che và chặn external vẫn chạy ở bảng tin gộp. :146 thành (a) kèm `connected-posts.int.test.ts` (che trường nội bộ, người dùng ngoài ⇒ 42501); câu ở `community/nghiep-vu.md:337` đã viết lại; ánh xạ 42501 ⇒ HTTP 403 chưa có test. :131 giữ (b): nút «Bảng tin <Công ty>» bị bỏ (`tin-nhan-giao-dien.md:15`), luật «bài công khai đã che» còn ở `nghiep-vu.md:335-336`.
- **cr189-org-members-tab:** sau CR-199 (486e6ff80) cảnh báo và gợi ý trưởng phòng đã có lại; :49-51 trỏ `heads.cr199.test.ts` và `e2e/cr196/cr199-staff-head.spec.ts` (đã đọc thân), bỏ `⚠ Lệch code`; :42 (a), tuyến nay `/company/staff?tab=…`.
- **cr166-ui-fix:38:** nhãn mới nhất là «Mình giữ hẹn với các đối tác» (i18n 5b9c25328 «tổng hợp mọi đối tác», e2e 7af946066); Kịch bản ghi nhãn cũ, giữ nguyên văn và gắn `⚠ Lệch`.
- **Đã đọc thân test cho các ca (a) từng bị coi là nới lỏng:** cr134-ui:40 (TruncText không còn title trần, tooltip do kit khi tràn: thêm 2 test), s2-sig-api:63 (413/415/422/400/201 đủ, đọc :220-246), cr182-annex-verify:43 (`checkCode(SHA)` = «ABCDEF12»), fix-cr190-group-open:31 (đọc :26-38), s8-sign-api:87 (marksIssue và signedOnLine có; nội dung dòng dưới chữ ký thiếu).
- **Chưa kiểm sâu:** các ca (a) chỉ đổi đường dẫn (cr136, cr147b, cr149, cr194, fix-review-r1, fix-int-batch, cr184-*, cr187-avatar-rules, cr190-msg-list-ui, cr175, cr182-annex-verify:38, fix-cr182-ui) mới dừng ở tiêu đề test, chưa đọc thân.

## Thiếu test (loại c và phần c của ca tách)
| Luật | `docs/current` file:dòng | Quyền / RLS / dữ liệu khách? |
|---|---|---|
| Sơ đồ tổ chức admin: thêm phòng, đổi tên, ⋯ 4 thao tác, kéo thả, điện thoại, xoá phòng + Hoàn tác (7 Kịch bản; e2e gốc gỡ ở cfc62111a) | `admin/to-chuc-so-do-giao-dien.md:7,12,16,17,22,23,27` | Ghi cấu trúc phòng ban của công ty khách; quyền ở máy chủ có test khác |
| Menu «⋯» lật lên khi gần mép dưới (`pop-menu.test.ts` gỡ ở 3adff737b) | `contracts/partner-pick.md:14` | Không |
| Hồ sơ duyệt hiện ảnh chữ ký thẳng trong dòng (test SSR đổi ở 7af593b1e) | `sht/duyet-ky-so-ky-tren-tai-lieu.md:21` | CÓ dữ liệu khách (ảnh chữ ký người ký) |
| Tin gửi lỗi giữ nguyên nội dung để gửi lại (stateOf chỉ kiểm trạng thái; cr136-msg-ux:36) | `pack-contracts/tin-nhan-gui-muot.md:9` | Không |
| Xem .txt > 1 MB: giao diện báo đã cắt (hàm readTextHead có test; cr194-txt-view:34) | `sht/xem-tep.md:8` | Không |
| Lọc tên làm nhóm rỗng biến mất (không rõ còn áp) | `pack-contracts/tin-nhan.md:126` | Không |
| Danh bạ: lọc không dấu (phần của Kịch bản thứ tự) | `pack-contracts/tin-nhan.md:108` | Ai thấy ai trong danh bạ do API (có test riêng), phần UI thiếu |
| Bấm thành viên ở danh bạ thì nhắn ngay (không rõ còn áp) | `pack-contracts/tin-nhan.md:110` | Quyền nhắn do API `pmsg-partner-api.int.test.ts`, phần UI thiếu |
| Ô lọc nhóm Nhắc tên: giao diện và 390px (API có test) | `community/hien-thi.md:216; community/nghiep-vu.md:345` | Ai được nhắc do API có test `post-mention.int.test.ts`, UI thiếu |
| Route bảng tin gộp: external ⇒ HTTP 403 (DB đã trả 42501, có test) | `community/nghiep-vu.md:337` | CÓ quyền và dữ liệu khách (chặn user external) |
| Nội dung dòng dưới chữ ký (họ tên, chức danh) ở luật thuần; chỉ có test giao diện | `pack-contracts/ky-tren-tai-lieu.md:100` | CÓ dữ liệu khách (chữ ký) |

**Luật về quyền hoặc dữ liệu khách đang Thiếu test:** `community/nghiep-vu.md:337` (external ⇒ 403 ở route), `pack-contracts/ky-tren-tai-lieu.md:100` (dòng dưới chữ ký), `sht/duyet-ky-so-ky-tren-tai-lieu.md:21` (ảnh chữ ký trong hồ sơ duyệt), `admin/to-chuc-so-do-giao-dien.md:7-27` (ghi sơ đồ tổ chức).

## Lệch code (không tự sửa)
- `docs/current/README.md`/`hien-thi.md:113`, `engine/thu-vien-quy-trinh.md:147,159`: các `⚠ Lệch code` có sẵn từ trước, CR-199 không giải quyết, giữ nguyên.
- `cr166-ui-fix:38`: Kịch bản ghi nhãn cũ, code/e2e dùng «các đối tác».

## Chưa rõ
- `cr186-comment-mention:42`: «@» ở bình luận mở hộp «Nhắc tên» (`nghiep-vu.md:264`) hay danh sách thả tại chỗ (`cr186-comment-mention.cm.ts:5`).
- `cr148-messages:18`, `chat-directory:11`: luật còn áp sau CR-190 hay không.

## Bảng (b): luật cũ → câu thay thế, `file:dòng` câu nói ngược
Chỉ các dòng loại b hoặc có phần b (tách).
| Lát | Dòng | Luật cũ → câu thay thế | Bằng chứng |
|---|---|---|---|
| CR-169 | 131 | Vy bấm «Bảng tin Preschool» thấy bài → KHÔNG có nút «Bảng tin <Công ty>» | pack-contracts/tin-nhan-giao-dien.md:15 |
| chat-directory | 9 | thứ tự 1-1 lên trước → ghim/tin mới nhất (b); lọc không dấu (c) | b: pack-contracts/tin-nhan-giao-dien.md:18 |
| cr144-evidence-dialog | 16 | chỉ raster + PDF xem được → raster, PDF, .docx xem được | pack-contracts/tai-lieu-kem.md:14 |
| cr146a-flow-list | 24 | tab nhãn «Kết nối» → mục «Kết nối» đã bỏ | sht/cai-dat-va-quyen.md:151 |
| cr147a-feed-ux | 34 | nút thu gọn cùng hàng → ô đăng là dòng «Viết bài…» mở hộp thoại | community/hien-thi.md:213 |
| cr147a-feed-ux | 37 | 2 → 3 bình luận (b); «Xem thêm N» (a) | b: community/nghiep-vu.md:303; a: cr186-composer.cm.ts:76 |
| cr147a-feed-ux | 38 | giữ 2 bình luận cuối → số bình luận kèm bài là 3 | community/nghiep-vu.md:303 |
| cr147c-mention-comments | 27 | 2 → 3 bình luận (b); chỉ người xem được (a) | b: community/nghiep-vu.md:303; a: comments.routes.int.test.ts:263 |
| cr148-messages | 20 | danh bạ theo phòng (b); thẻ khi rê chuột (a) | b: pack-contracts/tin-nhan-giao-dien.md:7; a: timing.test.ts:29 |
| cr148-messages | 24 | phòng của người 1-1 lấy từ thẻ → danh bạ theo phòng ban không còn ở danh sách | pack-contracts/tin-nhan-giao-dien.md:7 |
| cr160-starter-top-fact | 63 | bước Ghi đã chi của phiếu do Phương làm → không còn phiếu «Đề nghị mua hàng / thanh toán» | tools/scripts/src/tenant-flows.int.test.ts:218 |
| cr160-starter-top-fact | 65 | Tiên gửi không duyệt, phiếu còn Phương kiểm → không còn phiếu | tools/scripts/src/tenant-flows.int.test.ts:218 |
| cr172-ui-align | 31 | mặc định chip công ty mình → không còn tab «Đối tác ▾», danh bạ nhóm | pack-contracts/tin-nhan-giao-dien.md:8 |
| cr172-ui-align | 32 | Gửi/Đính kèm căn giữa ô soạn → cùng một hàng ở đáy ô soạn | pack-contracts/tin-nhan-giao-dien.md:65 |
| cr182-annex-verify | 39 | tệp gốc ⇒ «Bản gốc» → bản gốc chưa ký ⇒ không khớp | pack-contracts/kiem-tra-tep.md:10 |
| cr182-annex-verify | 41 | không quyền xem ⇒ không khớp → chỉ báo khớp, không chi tiết | pack-contracts/kiem-tra-tep.md:12 |
| cr182-annex-verify | 44 | nút «Xem bản đã ký» → nút «Mở hợp đồng» | pack-contracts/kiem-tra-tep.md:17 |
| cr186-composer | 39 | ô đăng dính khi cuộn → không còn hàng tab sticky, ô đăng không dính | community/hien-thi.md:213 |
| cr187-pw-and-discover | 44 | vai khác không thấy thẻ → vai khác THẤY công tắc khoá kèm lý do | sht/doi-mat-khau-va-tim-thay.md:13 |
| cr187-pw-and-discover | 46 | quản trị công ty bật công tắc → quản trị Sổ Hợp Tác bật công tắc | sht/doi-mat-khau-va-tim-thay.md:13 |
| cr196-a5-seed-hooks | 53 | PATCH role → nhóm Quản lý → PATCH role người nội bộ ⇒ 422 ROLE_DERIVED | admin/gac-nhan-vien.md:6 |
| cr196-account-help | 90 | dòng quản trị công ty không có mục → mục hiện mờ kèm lý do | platform/company-staff-form.md:21 |
| fix-e2e-community | 39 | nút thu gọn cùng hàng → ô đăng là dòng «Viết bài…» mở hộp thoại | community/hien-thi.md:213 |
| s3-sig-create | 43 | thứ tự Họ tên · Chức danh · Ngày · Giờ → màn tạo không còn ngày/giờ | apps/workspace-web/src/features/my-signature/my-signature.test.tsx:67 |
| s9-sign-flow | 64 | Ký xong khi đủ ô Bên A, Bên B không chặn → đủ ô Bên A VÀ ô Bên B đã ký | apps/hub-api/src/modules/packs/sign-flow.int.test.ts:177 |
| settings-split | 21 | tab Ký & đối tác trong 6 mục → mục «Kết nối» đã bỏ, chủ sở hữu 5 mục | sht/cai-dat-va-quyen.md:151 |
| settings-split | 23 | đường dẫn Cài đặt › Ký & đối tác → ký số ở «Chữ ký» | sht/cai-dat-va-quyen.md:151 |

## Bảng liên kết (tất cả)
| Lát | Dòng | Loại | Cũ → mới | Bằng chứng |
|---|---|---|---|---|
| CR-161 | 123 | a | apps/hub-api/src/modules/partners/cc-chat-db.… → apps/hub-api/src/modules/packs/contracts/messages/pmsg-…; e2e/cr161/ket-noi-cong-ty.spec.ts » CR161-J7 … → e2e/cr169/tin-nhan-cong-ty.spec.ts » CR169-J8 · Tiên (n… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| CR-161 | 128 | a | CR161-J6 · Vy (nhân viên NitiGroup): không nú… → CR161-J6 · CR-191: Vy (nhân viên NitiGroup)… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| CR-161 | 129 | a | CR161-J5 · N2: Thanh (Toàn quyền khác của Nit… → CR161-J5 · N2: Thanh (Toàn quyền khác của NitiGroup, kh… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| CR-161 | 134 | a | đổi tiêu đề/đường dẫn (xem diff) | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| CR-161 | 135 | a | đổi tiêu đề/đường dẫn (xem diff) | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| CR-161 | 136 | a | đổi tiêu đề/đường dẫn (xem diff) | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| CR-161 | 137 | a | đổi tiêu đề/đường dẫn (xem diff) | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| CR-161 | 138 | a | perf trang 50 tin/gửi tin của cuộc partner | pmsg.perf.int.test.ts:96,109 |
| CR-161 | 143 | a | đổi tiêu đề/đường dẫn (xem diff) | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| CR-161 | 144 | a | apps/hub-api/src/modules/packs/contracts/conn… → apps/hub-api/src/modules/packs/community/adapters/conne… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| CR-161 | 145 | a | apps/hub-api/src/modules/packs/contracts/conn… → apps/hub-api/src/modules/packs/community/adapters/conne… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| CR-169 | 131 | b | Vy bấm «Bảng tin Preschool» thấy bài → KHÔNG có nút «Bảng tin <Công ty>» | pack-contracts/tin-nhan-giao-dien.md:15 |
| CR-169 | 146 | a | /connect/posts gỡ; bản đã che + external bị chặn ở bảng tin gộp | connected-posts.int.test.ts:245 và :295; HTTP 403 chưa có test |
| chat-directory | 9 | b+c | thứ tự 1-1 lên trước → ghim/tin mới nhất (b); lọc không dấu (c) | b: pack-contracts/tin-nhan-giao-dien.md:18 |
| chat-directory | 11 | c | bấm thành viên nhắn ngay: test gốc đổi, chưa rõ luật còn | j20-tin-nhan-danh-ba.spec.ts:17-34 (đọc) |
| cr134-ui | 40 | a | tooltip nay chỉ khi chữ bị cắt | TruncText.test.tsx:10 (đọc), trunc-text.test.tsx, cr179-trunc-tooltip.cw.ts; web/chu-cat-tooltip.md:8 |
| cr136-msg-ux | 34 | a | apps/workspace-web/src/features/messages/lib/… → packages/messages-web/src/lib/… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| cr136-msg-ux | 35 | a | apps/workspace-web/src/features/messages/lib/… → packages/messages-web/src/lib/… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| cr136-msg-ux | 36 | a | apps/workspace-web/src/features/messages/lib/… → packages/messages-web/src/lib/… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| cr140-purchase | 78 | a | đổi tiêu đề/đường dẫn (xem diff) | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| cr140-purchase | 80 | a | đổi tiêu đề/đường dẫn (xem diff) | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| cr143-ux-fixes | 44 | a | Mô tả cài đặt Ký & đối tác đúng lời đã chốt… → Mô tả cài đặt tab Kết nối đúng lời đã chốt… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| cr144-evidence-dialog | 16 | b | chỉ raster + PDF xem được → raster, PDF, .docx xem được | pack-contracts/tai-lieu-kem.md:14 |
| cr146a-flow-list | 24 | b | tab nhãn «Kết nối» → mục «Kết nối» đã bỏ | sht/cai-dat-va-quyen.md:151 |
| cr147a-feed-ux | 34 | b | nút thu gọn cùng hàng → ô đăng là dòng «Viết bài…» mở hộp thoại | community/hien-thi.md:213 |
| cr147a-feed-ux | 37 | b+a | 2 → 3 bình luận (b); «Xem thêm N» (a) | b: community/nghiep-vu.md:303; a: cr186-composer.cm.ts:76 |
| cr147a-feed-ux | 38 | b | giữ 2 bình luận cuối → số bình luận kèm bài là 3 | community/nghiep-vu.md:303 |
| cr147b-people-profile | 13 | a | apps/workspace-web/src/modules/community/doma… → apps/workspace-web/src/shared/image-crop/image.test.ts… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| cr147c-mention-comments | 27 | b+a | 2 → 3 bình luận (b); chỉ người xem được (a) | b: community/nghiep-vu.md:303; a: comments.routes.int.test.ts:263 |
| cr148-messages | 13 | a | apps/workspace-web/src/features/messages/lib/… → packages/messages-web/src/lib/… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| cr148-messages | 17 | a | gom phòng nay ở hộp «Nhắn tin mới» | cr178.test.ts:158; e2e/cr127/j20-tin-nhan-danh-ba.spec.ts:30 |
| cr148-messages | 18 | c | lọc tên nhóm rỗng: không thấy test | directory.test.ts gỡ ở b1eea7e02 |
| cr148-messages | 19 | a | nhớ trong phiên → nhớ trên máy | collapse.test.ts:41-48 |
| cr148-messages | 20 | b+a | danh bạ theo phòng (b); thẻ khi rê chuột (a) | b: pack-contracts/tin-nhan-giao-dien.md:7; a: timing.test.ts:29 |
| cr148-messages | 24 | b | phòng của người 1-1 lấy từ thẻ → danh bạ theo phòng ban không còn ở danh sách | pack-contracts/tin-nhan-giao-dien.md:7 |
| cr149-file-preview | 14 | a | apps/workspace-web/src/components/shared/file… → packages/web-kit/src/viewer-kind.test.ts… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| cr160-starter-top-fact | 63 | b | bước Ghi đã chi của phiếu do Phương làm → không còn phiếu «Đề nghị mua hàng / thanh toán» | tools/scripts/src/tenant-flows.int.test.ts:218 |
| cr160-starter-top-fact | 65 | b | Tiên gửi không duyệt, phiếu còn Phương kiểm → không còn phiếu | tools/scripts/src/tenant-flows.int.test.ts:218 |
| cr160-starter-top-fact | 66 | a | preschool: không bước Duyệt nào, Dung ký, có … → preschool: không bước Duyệt nào, Dung ký, có Gửi đối tá… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| cr166-ui-fix | 38 | a+Lệch | nhãn «đối tác này» → «các đối tác» (quyết định mới nhất) | 02-contracts-pages.deployed.ts:182-184; commit 5b9c25328 (i18n: tổng hợp mọi đối tác), 7af946066 |
| cr166-ui-fix | 43 | c | - | test gốc apps/workspace-web/src/components/shared/pop-menu.test.ts đã bị gỡ ở 3adff737b, chưa có test tự động |
| cr167-drop-requests | 27 | a | 7 → 8 mục (nhóm CÔNG TY); vẫn không «Yêu cầu» | nav.test.ts:26 |
| cr167-drop-requests | 28 | a | 7 → 8 mục (nhóm CÔNG TY); vẫn không «Yêu cầu» | e2e/N1/shell.n1.ts:13 |
| cr172-ui-align | 10 | a | thanh tab gỡ; ô đăng thẳng mép thẻ bài đầu | composer.cm.ts:48; community/hien-thi.md:288 |
| cr172-ui-align | 31 | b | mặc định chip công ty mình → không còn tab «Đối tác ▾», danh bạ nhóm | pack-contracts/tin-nhan-giao-dien.md:8 |
| cr172-ui-align | 32 | b | Gửi/Đính kèm căn giữa ô soạn → cùng một hàng ở đáy ô soạn | pack-contracts/tin-nhan-giao-dien.md:65 |
| cr175-dialog-scroll | 50 | a | bốn bản chép dialog cùng khung: cao tối đa 90… → bản chép dialog còn lại cùng khung: cao tối đa 90vh, cộ… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| cr182-annex-verify | 38 | a | khớp bản đã ký ⇒ HĐ, mã kiểm tra, người ký, b… → khớp bản đã ký ⇒ HĐ, loại, mã kiểm tra, người ký, bản đ… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| cr182-annex-verify | 39 | b | tệp gốc ⇒ «Bản gốc» → bản gốc chưa ký ⇒ không khớp | pack-contracts/kiem-tra-tep.md:10 |
| cr182-annex-verify | 41 | b | không quyền xem ⇒ không khớp → chỉ báo khớp, không chi tiết | pack-contracts/kiem-tra-tep.md:12 |
| cr182-annex-verify | 43 | a | apps/hub-api/src/modules/packs/contracts/doma… → apps/hub-api/src/modules/packs/contracts/domain/approva… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| cr182-annex-verify | 44 | b | nút «Xem bản đã ký» → nút «Mở hợp đồng» | pack-contracts/kiem-tra-tep.md:17 |
| cr184-avatar | 34 | a | có quyền ghi: nút mở danh sách mang nhãn «Phụ… → có quyền ghi: nút mở danh sách mang nhãn đọc màn hình «… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| cr184-avatar | 40 | a | nhóm: một avatar mỗi thành viên, tooltip liệt… → nhóm: một avatar mỗi thành viên… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| cr184-connect | 30 | a | e2e/contracts-web/cr184-settings.cw.ts » CR-1… → e2e/contracts-web/cr184-settings.cw.ts » CR-185 · không… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| cr186-comment-mention | 42 | a | @ ở bình luận: hộp có lọc nhóm → danh sách thả (Chưa rõ) | cr186-comment-mention.cm.ts:5; community/nghiep-vu.md:264 |
| cr186-composer | 38 | a | ô đăng mở: loại bài là một hàng nút ≥ 44px, k… → hộp «Viết bài…»: loại bài là một hàng nút ≥ 44px, không… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| cr186-composer | 39 | b | ô đăng dính khi cuộn → không còn hàng tab sticky, ô đăng không dính | community/hien-thi.md:213 |
| cr186-composer | 40 | a | hàng ≥ 44px có test; ô lọc 390px thiếu | cr186-composer.cm.ts:44 |
| cr186-composer | 46 | a | lọc nhóm kiểm ở API | post-mention.int.test.ts; community/nghiep-vu.md:344 |
| cr187-avatar-rules | 35 | a | apps/workspace-web/src/shared/ui/person-avata… → packages/web-kit/src/ui/avatar-color.test.ts » ổn định:… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| cr187-avatar-rules | 36 | a | có ảnh ⇒ không dùng màu… → có ảnh ⇒ vẽ ảnh, không chữ cái đầu… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| cr187-community-ui | 41 | a | khung tab → cột bảng tin không nhảy | cr187-ui.cm.ts:4 |
| cr187-pw-and-discover | 44 | b | vai khác không thấy thẻ → vai khác THẤY công tắc khoá kèm lý do | sht/doi-mat-khau-va-tim-thay.md:13 |
| cr187-pw-and-discover | 46 | b | quản trị công ty bật công tắc → quản trị Sổ Hợp Tác bật công tắc | sht/doi-mat-khau-va-tim-thay.md:13 |
| cr189-admin-org-ui | 43 | c | - | test gốc e2e/cr189-admin-org-ui.spec.ts đã bị gỡ ở cfc62111a, chưa có test tự động |
| cr189-admin-org-ui | 48 | c | - | test gốc e2e/cr189-admin-org-ui.spec.ts đã bị gỡ ở cfc62111a, chưa có test tự động |
| cr189-admin-org-ui | 52 | c | - | test gốc e2e/cr189-admin-org-ui.spec.ts đã bị gỡ ở cfc62111a, chưa có test tự động |
| cr189-admin-org-ui | 53 | c | - | test gốc e2e/cr189-admin-org-ui.spec.ts đã bị gỡ ở cfc62111a, chưa có test tự động |
| cr189-admin-org-ui | 58 | c | - | test gốc e2e/cr189-admin-org-ui.spec.ts đã bị gỡ ở cfc62111a, chưa có test tự động |
| cr189-admin-org-ui | 59 | c | - | test gốc e2e/cr189-admin-org-ui.spec.ts đã bị gỡ ở cfc62111a, chưa có test tự động |
| cr189-admin-org-ui | 63 | c | - | test gốc e2e/cr189-admin-org-ui.spec.ts đã bị gỡ ở cfc62111a, chưa có test tự động |
| cr189-org-members-tab | 42 | a | tuyến /settings, link cũ /settings/members → tới tab Thành viên | legacy-routes.cw.ts:14, tabs.test.ts; web/cong-ty-khung.md:12 |
| cr189-org-members-tab | 49 | a | BR-189-5 chỉ trưởng phòng; gợi ý đứng đầu đã khôi phục ở CR-199 | heads.test.ts, staff-form.spec.ts:200, heads.cr199.test.ts (đọc thân) |
| cr189-org-members-tab | 50 | a | cảnh báo quản lý cũ không phải trưởng phòng đã khôi phục ở CR-199 | heads.cr199.test.ts, cr199-staff-head.spec.ts:235 (đọc thân) |
| cr189-org-members-tab | 51 | a | lưu quản lý, cảnh báo, gợi ý ở hộp Chuyển phòng | cr199-staff-head.spec.ts:235,252 (đọc thân) |
| cr190-msg-list-ui | 47 | a | chưa chọn: có chưa đọc ⇒ mở, không ⇒ thu… → chưa chọn: mặc định đầu có chưa đọc ⇒ mở, không ⇒ thu… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| cr191-feed-ui | 48 | a | icon rời → nút ⋯; Lọc nổi đáy | cr191-feed-ui.cm.ts:127 |
| cr194-txt-view | 34 | a | apps/workspace-web/src/components/shared/file… → packages/web-kit/src/text-head.test.ts… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| cr194-txt-view | 35 | a | apps/workspace-web/src/components/shared/file… → packages/web-kit/src/viewer-kind.test.ts… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| cr196-a14-staff-ui | 41 | a | staff.lib.test.ts » quyền: cột email và menu… → staff.lib.test.ts » quyền: cột email chỉ cho Nhân viên:… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| cr196-a5-seed-hooks | 53 | b | PATCH role → nhóm Quản lý → PATCH role người nội bộ ⇒ 422 ROLE_DERIVED | admin/gac-nhan-vien.md:6 |
| cr196-a6-area-guard | 36 | a | người đã nghỉ: 403 → 401 (đổi có chủ ý, 4d9b82679); người ngoài vẫn 403 | area-guard.int.test.ts:159-162; admin/gac-khu-vuc.md:6,10 đã sửa câu |
| cr196-account-help | 90 | b | dòng quản trị công ty không có mục → mục hiện mờ kèm lý do | platform/company-staff-form.md:21 |
| fix-cr182-ui | 40 | a | apps/workspace-web/src/features/doc-sign/lib/… → apps/workspace-web/src/features/doc-sign/components/con… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| fix-cr190-group-open | 31 | a | mặc định chỉ tính một lần: hết chưa đọc không… → mặc định chỉ mở thêm, không tự thu: hết chưa đọc vẫn mở… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| fix-e2e-community | 35 | a | apps/workspace-web/src/modules/community/doma… → apps/workspace-web/src/shared/image-crop/avatar-encode.…; apps/workspace-web/src/modules/community/doma… → apps/workspace-web/src/shared/image-crop/image.test.ts… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| fix-e2e-community | 39 | b | nút thu gọn cùng hàng → ô đăng là dòng «Viết bài…» mở hộp thoại | community/hien-thi.md:213 |
| fix-int-batch | 39 | a | CR-161 · trò chuyện… → CR-169 · nhắn tin: thread A–B còn cho B… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| fix-int-batch | 41 | a | » GỘP luồng… → » CR-169 · nhắn tin: đã có thread (tombstone, C)… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| fix-int-batch | 42 | a | » tệp trò chuyện của A… → » CR-169 · tệp nhắn tin của A… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| fix-review-r1 | 34 | a | iframe sandbox rỗng… → iframe sandbox chỉ allow-popups (+ escape): không allow… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| fix-review-r1 | 63 | a | apps/workspace-web/src/features/messages/lib/… → packages/messages-web/src/lib/person-card-store.test.ts… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| fix-review-r1 | 64 | a | apps/workspace-web/src/features/messages/lib/… → packages/messages-web/src/lib/person-card-store.test.ts… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| s10-sign-record | 45 | c | - | test gốc ApprovalRecord.sign.test.tsx đã đổi ở 7af593b1e (SSR không còn kiểm ảnh, chưa tìm thấy e2e), chưa có test tự động |
| s2-sig-api | 63 | a | PNG > 200 KiB ⇒ 413, không phải PNG ⇒ 415, ba… → PNG > 200 KiB ⇒ 413, không phải PNG ⇒ 415… | test mới còn ở đường dẫn/tiêu đề đã trỏ |
| s3-sig-create | 43 | b | thứ tự Họ tên · Chức danh · Ngày · Giờ → màn tạo không còn ngày/giờ | apps/workspace-web/src/features/my-signature/my-signature.test.tsx:67 |
| s8-sign-api | 87 | a+c | marksIssue có test; nội dung dòng dưới chữ ký không có test luật thuần | sign.rules.test.ts:152,177 (đọc :177-185) |
| s9-sign-flow | 64 | b | Ký xong khi đủ ô Bên A, Bên B không chặn → đủ ô Bên A VÀ ô Bên B đã ký | apps/hub-api/src/modules/packs/sign-flow.int.test.ts:177 |
| settings-split | 21 | b | tab Ký & đối tác trong 6 mục → mục «Kết nối» đã bỏ, chủ sở hữu 5 mục | sht/cai-dat-va-quyen.md:151 |
| settings-split | 23 | b | đường dẫn Cài đặt › Ký & đối tác → ký số ở «Chữ ký» | sht/cai-dat-va-quyen.md:151 |

## Soát sau rebase lên staging 486e6ff80 (CR-199)
Rebase sạch, không xung đột. CR-199 đã khôi phục cảnh báo và gợi ý trưởng phòng: `sht/to-chuc-thanh-vien.md:14-16` (và `cr189-org-members-tab:49-51`) bỏ `⚠ Lệch code`, trỏ `heads.cr199.test.ts` («trưởng phòng được gợi ý đứng đầu», «quản lý không phải trưởng phòng thì cảnh báo») và `e2e/cr196/cr199-staff-head.spec.ts` (:235 cảnh báo ở bảng và hộp, đổi phòng vẫn giữ quản lý; :252 ô trống gợi ý, bấm mới gán, lưu kiểm bằng API); đã đọc thân, khớp `platform/company-staff-form.md:45-51` và `company-staff-table.md:36-38`. Các `⚠ Lệch code` còn lại (`community/hien-thi.md:113`, `engine/thu-vien-quy-trinh.md:147,159`) CR-199 không giải quyết, giữ nguyên.
`openspec:pending`: trước (staging) 47 lát của nhánh này đều «chưa gộp» (kiểm bằng `git show staging:…`); sau: biến mất đúng 47 lát đó. Còn lại không đổi: `cr195-postcard-e2e`, `docs-gop-cr199`, `docs-gop-d10`, `fix-cr181-signstep`, và `docs-link-fix` (mới).

### Bảng A: dòng bị xoá hoặc đổi nghĩa trong `docs/current` so với staging
Diff thật: 95 dòng đổi ở 30 file, 0 dòng bị xoá thuần; 92 dòng chỉ đổi phần `[test: …]` hoặc dấu cuối dòng, **3 dòng đổi nghĩa**.
| file:dòng | Câu cũ → câu mới | Căn cứ |
|---|---|---|
| `admin/gac-khu-vuc.md:6` | «Người ngoài, người đã nghỉ, người chưa có nhóm bị từ chối» → «Người ngoài và người chưa có nhóm bị 403, người đã nghỉ hoặc bị khoá (token còn hạn) bị 401 như middleware đăng nhập» | commit 4d9b82679 (sửa lỗi A9 có chủ ý), `apps/admin-api/src/lib/area-guard.int.test.ts:159-162` |
| `admin/gac-khu-vuc.md:10` | «người ngoài hoặc người đã nghỉ gọi thì bị 403» → «người ngoài hoặc người chưa có nhóm gọi thì bị 403, người đã nghỉ hoặc bị khoá thì bị 401 …» | như trên; điều phối chốt ở vòng 2 |
| `community/nghiep-vu.md:337` | «nhân viên thường gọi xem bài công ty đã kết nối thì 200 bản đã che, user external thì 403» → «… thấy bản đã che, user external bị chặn (42501 ở feed_connected)» | đường `/connect/posts` đã gỡ (`sht/trang-doi-tac.md:22`); `connected-posts.int.test.ts:245,295`; điều phối chốt ở vòng 2 |
Chú: ca (b) (luật bị lát mới thay) KHÔNG đổi câu luật trong `docs/current`, chỉ gắn `⚠ Đã đổi tiếp`; không câu luật nào bị gỡ.

### Bảng B: liên kết chỉ đổi đường dẫn (tên ca giữ nguyên): 11 dòng
Thân test đọc ở vòng 3. «có» = thân khẳng định đúng Kịch bản.
| Lát:dòng | Cũ → mới (file, ca) | Thân test kiểm đúng Kịch bản? |
|---|---|---|
| cr136-msg-ux:34 | `apps/workspace-web/src/features/messages/lib/rows.test.ts` → `packages/messages-web/src/lib/rows.test.ts`, «khoá tin tạm» | Một phần: khoá giữ nguyên có; «cùng nhóm ngày» ở ca liền trước chưa trỏ |
| cr136-msg-ux:35 | như trên, «tin tạm đã có bản thật» | Có |
| cr136-msg-ux:36 | như trên, «stateOf» | Một phần: kiểm trạng thái sent/sending/failed, không kiểm «giữ nguyên nội dung» ⇒ Thiếu test |
| cr148-messages:13 | `…/features/messages/lib/directory.test.ts` → `packages/messages-web/src/lib/directory.test.ts`, «chia lô ≤ 50, bỏ trùng và id đã có» | Có (lô 50/50/19, bỏ trùng, bỏ id đã có) |
| cr147b-people-profile:13 | `…/modules/community/domain/image.test.ts` → `apps/workspace-web/src/shared/image-crop/image.test.ts` | Có (checkImage theo loại ảnh, squareCrop) |
| cr149-file-preview:14 | `…/file-viewer/viewer-kind.test.ts` → `packages/web-kit/src/viewer-kind.test.ts` | Có (raster, PDF, docx; svg/html/doc/xlsx là other; mime chung dựa đuôi) |
| cr194-txt-view:34 | `…/file-viewer/text-head.test.ts` → `packages/web-kit/src/text-head.test.ts` | Một phần: đọc 1 MB đầu + cờ truncated có; giao diện «báo cắt» không ⇒ Thiếu test |
| cr194-txt-view:35 | `…/file-viewer/viewer-kind.test.ts` → `packages/web-kit/src/viewer-kind.test.ts` | Có |
| fix-e2e-community:35 | `…/community/domain/image.test.ts`, `avatar-encode.test.ts` → `…/shared/image-crop/` | Có (pickAvatarBlob bỏ PNG to lấy JPEG, không bản nào đạt ⇒ null; encodeAvatar WebP→JPEG) |
| fix-review-r1:63 | `…/features/messages/lib/person-card-store.test.ts` → `packages/messages-web/src/lib/person-card-store.test.ts` | Có (đổi phiên, kết quả bay của phiên cũ) |
| fix-review-r1:64 | như trên | Có (hết hạn rồi tải lại ⇒ version tăng) |
Tổng: có 8, một phần 3 (cr136:34 có thể bổ sung; cr136:36 và cr194:34 đã ghi vào «Thiếu test»).

## Delta (so với docs/current)
Trạng thái gộp: chưa gộp

Không thay đổi hành vi (lý do: chỉ sửa liên kết test, dấu cảnh báo và đúng các câu được phép trong tài liệu, không đổi code)

## Việc còn lại
- Lát còn trong `openspec:pending` ngoài phạm vi: `cr195-postcard-e2e`, `fix-cr181-signstep`, `docs-gop-d10`, `docs-link-fix`.
- Viết test cho mục «Thiếu test»; quyết định các mục «Lệch code» và «Chưa rõ».
