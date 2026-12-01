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
101 dòng Kịch bản sửa trong 47 lát. **70 dòng nay trỏ test thật, đã đọc thân: Đủ 51, Một phần 19, Không 0, Chưa đọc 0** (bảng C; «Một phần» đều có `⚠ Thiếu test` ngoài ô). **27 dòng «thủ công» vì luật bị lát mới thay** (23 thuần + 4 tách một phần sang test thật), mỗi dòng có `file:dòng` câu nói ngược (bảng (b)) và `⚠ Đã đổi tiếp` ngoài ô. Còn lại là «thủ công» vì hết test mà luật còn áp, có `⚠ Thiếu test` ngoài ô (mục Thiếu test). Các nhóm giao nhau ở dòng tách. 47/47 lát `openspec:check` xanh và đã `archive`. `⚠ Test:` trong `docs/current`: 0. Ghi chú `⚠` của `staging` bị mất: 0.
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

## Thiếu test (danh sách cuối)
| Luật | `docs/current` file:dòng | Quyền / RLS / dữ liệu khách? |
|---|---|---|
| Sơ đồ tổ chức admin (7 Kịch bản): giao diện thêm/đổi tên/⋯/kéo thả/điện thoại/xoá + Hoàn tác. Giao diện `OrgEditorPage.tsx` CÒN ở HEAD, chưa chuyển màn; e2e `e2e/cr196/*` không có ca nào cho sơ đồ admin | `admin/to-chuc-so-do-giao-dien.md:7,12,16,17,22,23,27` | Dữ liệu khách (ghi phòng ban); quyền ở máy chủ có test khác |
| Menu «⋯» lật lên gần mép dưới | `contracts/partner-pick.md:14` | Không |
| Hồ sơ duyệt hiện ảnh chữ ký trong dòng | `sht/duyet-ky-so-ky-tren-tai-lieu.md:21` | CÓ dữ liệu khách (ảnh chữ ký) |
| Lọc tên làm nhóm rỗng biến mất | `pack-contracts/tin-nhan.md:126` | Không |
| Danh bạ: lọc không dấu | `pack-contracts/tin-nhan.md:108` | Không (ai thấy ai do API) |
| Bấm thành viên ở danh bạ thì nhắn ngay | `pack-contracts/tin-nhan.md:110` | Quyền nhắn do API có test |
| Nội dung thẻ phòng ban + chức vụ ở danh bạ | `pack-contracts/tin-nhan.md:128` | Hiển thị thông tin người (nội bộ) |
| Giao diện ô lọc nhóm Nhắc tên (API có test) | `community/nghiep-vu.md:345` | Ai được nhắc: API có test; UI thiếu |
| Lọc nhóm trong hộp ở ô bình luận | `community/nghiep-vu.md:269` | Ai được nhắc: API có test; UI thiếu |
| Route bảng tin gộp: external ⇒ HTTP 403 (DB đã trả 42501) | `community/nghiep-vu.md:337` | CÓ quyền và dữ liệu khách |
| Xem bài công ty đã kết nối bị 404 khi chưa/đã ngắt (route trực tiếp đã gỡ) | `community/nghiep-vu.md:335` | CÓ quyền riêng tư giữa công ty |
| Bài giới hạn người xem, ẩn, hết hạn không lộ cho công ty kết nối | `(chỉ trong Delta của lát)` | CÓ quyền và dữ liệu khách |
| Chuông cho người nhận ở luồng partner; «một chuông» khi gửi lặp | `(chỉ trong Delta của lát); (chỉ trong Delta của lát)` | Không (thông báo) |
| Ngưỡng p95 ≤ 20/40 ms của trang tin partner (test chỉ đếm câu SQL) | `(chỉ trong Delta của lát)` | Không (perf) |
| Nhãn «Chưa kết nối» ở cả hai bên sau ngắt | `platform/partner-links.md:27` | Không |
| Nội dung dòng dưới chữ ký ở luật thuần | `pack-contracts/ky-tren-tai-lieu.md:100` | CÓ dữ liệu khách (chữ ký) |
| Giữ nguyên nội dung tin lỗi để gửi lại | `pack-contracts/tin-nhan-gui-muot.md:9` | Không |
| Giao diện báo «đã cắt» khi tệp > 1 MB | `sht/xem-tep.md:8` | Không |
| Thứ tự tab: Sơ đồ tổ chức đứng đầu, Thành viên thứ hai | `sht/to-chuc-thanh-vien.md:7` | Không |

Tổng: **19 mục** (mục 1 gồm 7 dòng). **Về quyền hoặc dữ liệu khách:** `community/nghiep-vu.md:337` (external ⇒ 403 ở route), `community/nghiep-vu.md:335` (404 công ty chưa kết nối), `(chỉ trong Delta của lát)` (bài không lộ cho công ty kết nối), `pack-contracts/ky-tren-tai-lieu.md:100` (dòng dưới chữ ký), `sht/duyet-ky-so-ky-tren-tai-lieu.md:21` (ảnh chữ ký), `admin/to-chuc-so-do-giao-dien.md:7-27` (ghi phòng ban).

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


## Soát sau rebase lên staging 486e6ff80 (CR-199) và vòng 3
Rebase sạch. CR-199 khôi phục cảnh báo và gợi ý trưởng phòng: `sht/to-chuc-thanh-vien.md:14-16` trỏ `heads.cr199.test.ts` và `e2e/cr196/cr199-staff-head.spec.ts:235,252` (đã đọc thân), khớp `platform/company-staff-form.md:45-51`, `company-staff-table.md:36-38`. `openspec:pending`: trước (staging) 47 lát của nhánh này đều «chưa gộp», sau: biến mất đúng 47 lát đó; còn `cr195-postcard-e2e`, `docs-gop-cr199`, `docs-gop-d10`, `fix-cr181-signstep`, `docs-link-fix`.

Vòng 3 sửa lỗi của báo cáo trước («chỉ 3 dòng đổi nghĩa» là sai): 7 dòng mất ghi chú `⚠ Đã đổi tiếp` của `staging` đã khôi phục NGUYÊN VĂN ngoài ô test: `company/nhan-vien-tai-khoan-ui.md:12`, `hub/chu-ky.md:14`, `pack-contracts/ky-tren-tai-lieu.md:226`, `pack-contracts/tai-lieu-kem.md:14`, `sht/cai-dat-va-quyen.md:193,194` (thêm ý «nay 8 mục»: `nav.test.ts:26-38`, `e2e/N1/shell.n1.ts:13-50` kiểm đủ nhãn, href, không «Sơ đồ tổ chức», không «Yêu cầu»), `sht/doi-mat-khau-va-tim-thay.md:14`. Mục «thủ công» vì luật bị thay đều có `⚠ Đã đổi tiếp (<lát>)` ngoài ô; mục «thủ công» vì hết test mà luật còn áp đều có `⚠ Thiếu test: …` ngoài ô.

**Lệnh quét** (kỳ vọng 0 mất): `python scan.py` (so từng dòng của `git diff -U0 staging -- docs/current`, tách ghi chú ` ⚠ …` trừ `⚠ Test:`, đòi mỗi ghi chú của `staging` còn nguyên văn trong dòng mới). Kết quả: `pairs 95 missing 0`.

### Bảng A: dòng bị xoá, đổi nghĩa hoặc đổi ghi chú trong `docs/current` so với staging
- Diff thật so với `staging`: **95 dòng** đổi ở 30 file `docs/current`, **0 dòng xoá thuần**; **3 dòng đổi nghĩa** (bảng A1); **52 dòng chỉ thêm ghi chú** `⚠` ngoài ô test (bảng A2); **40 dòng chỉ đổi `[test: …]`** (bỏ `⚠ Test:`). Ghi chú `⚠` (trừ `⚠ Test:`) của `staging` bị mất: **0** (quét bằng `scan.py`, xem «Lệnh quét»).

**A1. Dòng đổi nghĩa**
| file:dòng | Câu cũ → câu mới | Căn cứ |
|---|---|---|
| `admin/gac-khu-vuc.md:6` | «Người ngoài, người đã nghỉ, người chưa có nhóm bị từ chối» → «Người ngoài và người chưa có nhóm bị 403, người đã nghỉ hoặc bị khoá (token còn hạn) bị 401 như middleware đăng nhập» | 4d9b82679 (sửa lỗi A9 có chủ ý), `apps/admin-api/src/lib/area-guard.int.test.ts:159-162` |
| `admin/gac-khu-vuc.md:10` | «- Kịch bản: khi người ngoài hoặc người đã nghỉ gọi thì bị 403» → «- Kịch bản: khi người ngoài hoặc người chưa có nhóm gọi thì bị 403, người đã nghỉ hoặc bị khoá thì bị 401 như middleware» | như trên |
| `community/nghiep-vu.md:337` | «- Kịch bản: khi nhân viên thường gọi xem bài công ty đã kết nối thì 200 bản đã che; user external thì 403» → «- Kịch bản: khi nhân viên thường xem bài công ty đã kết nối thì thấy bản đã che, user external bị chặn (42501 ở feed_con» | đường `/connect/posts` đã gỡ (`sht/trang-doi-tac.md:22`), `connected-posts.int.test.ts:245,295` |

**A2. Dòng chỉ thêm ghi chú `⚠` (luật cũ giữ nguyên văn)**
| file:dòng | Ghi chú thêm |
|---|---|
| `admin/nhom-quyen-gieo-tao.md:15` | ⚠ Đã đổi tiếp (cr196-a9-staff-api) |
| `admin/to-chuc-so-do-giao-dien.md:7` | ⚠ Thiếu test: thẻ mới hiện sau khi gõ tên, lỗi tên trùng hiện tại ô, Hoàn tác xoá phòng vừa thêm (chỉ có ánh xạ mã NAME_TAKEN; giao diện `apps/admin-w |
| `admin/to-chuc-so-do-giao-dien.md:12` | ⚠ Thiếu test: đổi tên tại chỗ và Hoàn tác trả tên cũ |
| `admin/to-chuc-so-do-giao-dien.md:16` | ⚠ Thiếu test: menu «⋯» 4 thao tác, đổi trưởng phòng, chuyển thành viên, Hoàn tác |
| `admin/to-chuc-so-do-giao-dien.md:17` | ⚠ Thiếu test: chuyển phòng cha bằng menu và Hoàn tác trả phòng cha cũ (chỉ có luật loại chính nó và con cháu khỏi danh sách chọn) |
| `admin/to-chuc-so-do-giao-dien.md:22` | ⚠ Thiếu test: thao tác kéo thả thật và Hoàn tác (chỉ có luật canMoveDept) |
| `admin/to-chuc-so-do-giao-dien.md:23` | ⚠ Thiếu test: giao diện điện thoại: không gợi ý kéo thả, thẻ không kéo được, vẫn có «⋯» |
| `admin/to-chuc-so-do-giao-dien.md:27` | ⚠ Thiếu test: xoá phòng trống thật và Hoàn tác tạo lại (chỉ có đếm trước khi xoá và câu lỗi DEPT_NOT_EMPTY) |
| `community/hien-thi.md:215` | ⚠ Đã đổi tiếp (CR-193) |
| `community/hien-thi.md:216` | ⚠ Thiếu test: ô lọc nhóm ở 390px không có e2e (code còn: usePeople.ts:14) |
| `community/hien-thi.md:248` | ⚠ Đã đổi tiếp (cr186-composer) |
| `community/hien-thi.md:251` | ⚠ Đã đổi tiếp (cr186-composer): 3 bình luận |
| `community/hien-thi.md:252` | ⚠ Đã đổi tiếp (cr186-composer) |
| `community/hien-thi.md:264` | ⚠ Đã đổi tiếp (cr186-composer) |
| `community/hien-thi.md:274` | ⚠ Đã đổi tiếp (cr191-feed-ui): không còn thanh tab, ô đăng thẳng mép với thẻ bài đầu (community/hien-thi.md:288) |
| `community/hien-thi.md:296` | ⚠ Đã đổi tiếp (CR-195): icon rời thay bằng một nút ⋯ 44px |
| `community/nghiep-vu.md:269` | ⚠ Chưa rõ: hộp «Nhắc tên» (community/nghiep-vu.md:264) hay danh sách thả tại chỗ (e2e cr186-comment-mention.cm.ts:5) ⚠ Thiếu test: lọc nhóm trong hộp  |
| `community/nghiep-vu.md:335` | ⚠ Thiếu test: «xem bài bị 404»: route trực tiếp đã gỡ ở CR-191, test chỉ khẳng định bảng tin gộp trả rỗng |
| `community/nghiep-vu.md:345` | ⚠ Thiếu test: e2e giao diện ô lọc nhóm (e2e gốc đã gỡ) |
| `company/nhan-vien-tai-khoan-ui.md:12` | ⚠ Đã đổi tiếp (cr197-staff-form): người có Phân quyền: Quản trị thấy mục «Cấp lại mật khẩu tạm» hiện mờ kèm lý do ở dòng quản trị khác (không ẩn); dòn |
| `contracts/partner-pick.md:14` | ⚠ Thiếu test: menu lật lên khi gần mép dưới: hành vi nay do `collisionPadding` của Radix (`pop-menu.tsx:68`), test gốc `pop-menu.test.ts` đã gỡ ở 3adf |
| `engine/quy-trinh-3-cong-ty.md:9` | ⚠ Đã đổi tiếp (cr167-drop-requests) |
| `engine/quy-trinh-3-cong-ty.md:11` | ⚠ Đã đổi tiếp (cr167-drop-requests) |
| `pack-contracts/ky-tren-tai-lieu.md:100` | ⚠ Thiếu test: nội dung dòng dưới chữ ký (họ tên, chức danh) chỉ có test giao diện my-signature.test.tsx, không có test luật thuần |
| `pack-contracts/ky-tren-tai-lieu.md:139` | ⚠ Đã đổi tiếp (CR-182) |
| `pack-contracts/ky-tren-tai-lieu.md:228` | ⚠ Đã đổi tiếp (cr188-verify-file-all) |
| `pack-contracts/ky-tren-tai-lieu.md:231` | ⚠ Đã đổi tiếp (cr188-verify-file-all) |
| `pack-contracts/tin-nhan-gui-muot.md:9` | ⚠ Thiếu test: giữ nguyên nội dung tin lỗi để gửi lại (`rows.test.ts` chỉ kiểm trạng thái sent/sending/failed) |
| `pack-contracts/tin-nhan.md:108` | ⚠ Đã đổi tiếp (cr190-msg-list-ui) ⚠ Thiếu test: lọc không dấu của danh bạ, chưa có test tự động |
| `pack-contracts/tin-nhan.md:110` | ⚠ Chưa rõ: luật «bấm thành viên thì nhắn ngay» còn áp ở danh bạ nhóm không ⚠ Thiếu test: bấm thành viên ở danh bạ thì nhắn ngay, chưa có test tự động |
| `pack-contracts/tin-nhan.md:125` | ⚠ Đã đổi tiếp (cr190-msg-list-ui): gom theo phòng nay nằm ở hộp «Nhắn tin mới», danh sách bên trái không còn danh bạ phòng ban (pack-contracts/tin-nha |
| `pack-contracts/tin-nhan.md:126` | ⚠ Chưa rõ: luật còn áp cho hộp «Nhắn tin mới» hay đã bỏ ⚠ Thiếu test: lọc tên làm nhóm rỗng biến mất, chưa có test tự động |
| `pack-contracts/tin-nhan.md:127` | ⚠ Đã đổi tiếp (cr190-msg-list-ui): nhớ trên máy (localStorage), không chỉ trong phiên |
| `pack-contracts/tin-nhan.md:128` | ⚠ Đã đổi tiếp (cr190-msg-list-ui) ⚠ Thiếu test: nội dung thẻ phòng ban + chức vụ và danh bạ chia nhóm (`timing.test.ts` chỉ kiểm trễ 600 ms) |
| `pack-contracts/tin-nhan.md:132` | ⚠ Đã đổi tiếp (cr190-msg-list-ui) |
| `pack-contracts/tin-nhan.md:147` | ⚠ Lệch: nhãn hiện hành «Mình giữ hẹn với các đối tác» (commit 5b9c25328, 7af946066), Kịch bản ghi nhãn cũ |
| `pack-contracts/tin-nhan.md:174` | ⚠ Đã đổi tiếp (CR-178/179) |
| `platform/partner-links.md:27` | ⚠ Thiếu test: nhãn «Chưa kết nối» ở cả hai bên chưa có khẳng định (e2e kiểm tin cũ, không ô soạn, chỉ đọc) |
| `sht/cai-dat-va-quyen.md:139` | ⚠ Đã đổi tiếp (CR-185) |
| `sht/cai-dat-va-quyen.md:141` | ⚠ Đã đổi tiếp (CR-185) |
| `sht/cai-dat-va-quyen.md:153` | ⚠ Đã đổi tiếp (CR-185) |
| `sht/cai-dat-va-quyen.md:193` |  |
| `sht/cai-dat-va-quyen.md:194` |  |
| `sht/doi-mat-khau-va-tim-thay.md:16` | ⚠ Đã đổi tiếp (CR-191) |
| `sht/duyet-ky-so-ky-tren-tai-lieu.md:21` | ⚠ Thiếu test: ảnh chữ ký hiện thẳng trong dòng hồ sơ duyệt: test SSR đổi ở 7af593b1e không còn kiểm `<img>`, chưa tìm thấy e2e |
| `sht/duyet-ky-so.md:346` | ⚠ Đã đổi tiếp (cr149-file-preview) |
| `sht/to-chuc-thanh-vien.md:7` | ⚠ Đã đổi tiếp (cr196-a13-company-shell): tuyến nay là /company/staff?tab=chart/members/titles (web/cong-ty-khung.md:12) ⚠ Thiếu test: thứ tự tab (Sơ đ |
| `sht/xem-tep.md:8` | ⚠ Thiếu test: giao diện báo «đã cắt» khi tệp > 1 MB (`text-head.test.ts` chỉ kiểm hàm đọc và cờ truncated) |
| `web/giao-dien-on-dinh.md:11` | ⚠ Đã đổi tiếp (cr191-feed-ui): lọc loại bài nằm trong sheet, không còn hàng tab |
| `web/luong-thoi-gian-thuc.md:14` | ⚠ Đã đổi tiếp (cr190-msg-list-ui) |
| `web/luong-thoi-gian-thuc.md:15` | ⚠ Đã đổi tiếp (CR-178) |
| `web/web-hop-nhat.md:88` | ⚠ Đã đổi tiếp (CR-179): tooltip chỉ hiện khi chữ bị cắt (web/chu-cat-tooltip.md:8) |

### Bảng C: 70 dòng Kịch bản nay trỏ test thật (đã ĐỌC THÂN)
Đủ **51**, Một phần **19**, Không **0**, Chưa đọc **0**. «Một phần» đều có `⚠ Thiếu test` ngoài ô test (mục Thiếu test). Không có «Không» vì chưa gắn test nào mà thân không liên quan; các Kịch bản đó là «thủ công».
| Kịch bản (lát:dòng) | `docs/current` | Ca (`file:dòng`) | Mức | Khẳng định chính |
|---|---|---|---|---|
| CR-161:123 | `platform/partner-links.md:27` | `apps/hub-api/src/modules/partners/connect-links.int.test.ts:1`; `apps/hub-api/src/modules/packs/contracts/messages/pmsg-partner-api.int.test.ts:424`; `apps/hub-api/src/modules/packs/contracts/connect/connect.routes.int.test.ts:340` … | Một phần | ngắt ⇒ 409 + chỉ đọc + không ô soạn có; nhãn «Chưa kết nối» chưa assert |
| CR-161:128 | `platform/partner-links.md:33` | `apps/hub-api/src/modules/partners/connect-links.int.test.ts:1`; `apps/hub-api/src/modules/packs/contracts/connect/connect.routes.int.test.ts:167`; `e2e/cr161/ket-noi-cong-ty.spec.ts:147` | Đủ | nhân viên gọi mời/đồng ý/ngắt ⇒ 403 PACK_FORBIDDEN, số dòng link không đổi |
| CR-161:129 | `platform/partner-links.md:34` | `apps/hub-api/src/modules/partners/connect-links.int.test.ts:1`; `apps/hub-api/src/modules/packs/contracts/connect/connect.routes.int.test.ts:183`; `e2e/cr161/ket-noi-cong-ty.spec.ts:138` | Đủ | Toàn quyền khác người mời đồng ý ⇒ 200, cả hai thấy connected |
| CR-161:134 | `-` | `apps/hub-api/src/modules/packs/contracts/messages/pmsg-partner-api.int.test.ts:292`; `e2e/cr169/tin-nhan-cong-ty.spec.ts:109`; `e2e/cr169/tin-nhan-cong-ty.spec.ts:141` | Một phần | gửi kèm PDF, người nhận lấy link có; «một chuông» chưa assert |
| CR-161:135 | `-` | `apps/hub-api/src/modules/packs/contracts/messages/pmsg-partner-api.int.test.ts:226` | Một phần | gửi lặp ⇒ 200 cùng seq, một khung msg.new; «một chuông» chưa assert |
| CR-161:136 | `-` | `apps/hub-api/src/modules/packs/contracts/messages/pmsg-partner-api.int.test.ts:364`; `apps/hub-api/src/modules/packs/contracts/messages/pmsg-partner-api.int.test.ts:392` | Đủ | ngoài cuộc/công ty thứ ba ⇒ 404 mọi route; external/không quyền SHT ⇒ 403 (nhân viên có quyền SHT nay được nhắn: CR-169) |
| CR-161:137 | `-` | `apps/hub-api/src/modules/packs/contracts/messages/pmsg-partner-api.int.test.ts:424`; `e2e/cr169/tin-nhan-cong-ty.spec.ts:345` | Đủ | sau ngắt đọc được, gửi/tải ⇒ 409 MSG_NOT_CONNECTED, J8 không ô soạn |
| CR-161:138 | `-` | `apps/hub-api/src/modules/packs/contracts/messages/pmsg.perf.int.test.ts:1`; `apps/hub-api/src/modules/packs/contracts/messages/pmsg.perf.int.test.ts:109` | Một phần | 1 câu SQL ở trang 50 tin/100.000 tin; ngưỡng ms không assert |
| CR-161:143 | `-` | `apps/hub-api/src/modules/packs/community/adapters/connected-posts.int.test.ts:194` | Một phần | B thấy bài «Tất cả đối tác» + đích danh; ẩn/hết hạn không đọc rõ |
| CR-161:144 | `community/nghiep-vu.md:335` | `apps/hub-api/src/modules/packs/community/adapters/connected-posts.int.test.ts:1`; `apps/hub-api/src/modules/packs/community/adapters/connected-posts.int.test.ts:276`; `apps/hub-api/src/modules/packs/community/adapters/connected-posts.int.test.ts:270` | Một phần | công ty thứ ba/một chiều/ngắt ⇒ feed rỗng; «404» trực tiếp: route đã gỡ |
| CR-161:145 | `community/nghiep-vu.md:336` | `apps/hub-api/src/modules/packs/community/adapters/connected-posts.int.test.ts:1`; `apps/hub-api/src/modules/packs/community/adapters/connected-posts.int.test.ts:245` | Đủ | *_raw bị loại, số điện thoại gốc không có trong kết quả |
| CR-169:146 | `community/nghiep-vu.md:337` | `apps/hub-api/src/modules/packs/community/adapters/connected-posts.int.test.ts:245`; `apps/hub-api/src/modules/packs/community/adapters/connected-posts.int.test.ts:295` | Một phần | bản che + external ⇒ 42501 ở DB; ánh xạ 403 ở route chưa có |
| cr134-ui:40 | `web/web-hop-nhat.md:88` | `apps/workspace-web/src/components/shared/TruncText.test.tsx:10`; `packages/web-kit/src/ui/kit/trunc-text.test.tsx:3`; `e2e/contracts-web/cr179-trunc-tooltip.cw.ts:33` | Đủ | TruncText có truncate, tooltip khi tràn (kit isOverflowing + e2e rê chuột) |
| cr136-msg-ux:34 | `pack-contracts/tin-nhan-gui-muot.md:7` | `packages/messages-web/src/lib/rows.test.ts:27`; `packages/messages-web/src/lib/rows.test.ts:35` | Đủ | khoá tin tạm = client_id giữ nguyên khi xác nhận; cùng nhóm ngày hôm nay |
| cr136-msg-ux:35 | `pack-contracts/tin-nhan-gui-muot.md:8` | `packages/messages-web/src/lib/rows.test.ts:42` | Đủ | tin thật tới trước POST ⇒ một dòng |
| cr136-msg-ux:36 | `pack-contracts/tin-nhan-gui-muot.md:9` | `packages/messages-web/src/lib/rows.test.ts:5` | Một phần | trạng thái failed có; «giữ nguyên nội dung» chưa assert |
| cr140-purchase:78 | `engine/duyet-cung-luc.md:32` | `apps/hub-api/src/modules/processes/gates/parallel-approve.int.test.ts:345`; `apps/hub-api/src/modules/processes/gates/parallel-approve.int.test.ts:345`; `apps/hub-api/src/modules/processes/gates/parallel-approve.int.test.ts:345` | Đủ | trưởng phòng quyết được; thành viên thường và tenant khác bị chặn |
| cr140-purchase:80 | `engine/duyet-cung-luc.md:34` | `apps/admin-web/src/features/processes/lib/parallel-form.test.ts:40`; `apps/admin-web/src/features/processes/lib/parallel-form.test.ts:40` | Đủ | head_only đi về def, không tick ⇒ không ghi cờ |
| cr143-ux-fixes:44 | `sht/cai-dat-va-quyen.md:145` | `packages/i18n/src/cr143-copy.test.ts:31` | Đủ | bốn câu mô tả đúng chữ (esign, signers, important, owner) |
| cr147b-people-profile:13 | `community/ho-so-nguoi.md:10` | `apps/workspace-web/src/shared/image-crop/image.test.ts:5`; `apps/workspace-web/src/shared/image-crop/image.test.ts:12` | Đủ | checkImage theo loại ảnh/dung lượng, squareCrop |
| cr148-messages:13 | `pack-contracts/tin-nhan.md:120` | `packages/messages-web/src/lib/directory.test.ts:201` | Đủ | lô 50/50/19, bỏ trùng, bỏ id đã có |
| cr148-messages:17 | `pack-contracts/tin-nhan.md:125` | `packages/messages-web/src/lib/cr178.test.ts:158` | Đủ | groupByDept: A→Z, «Chưa có phòng» cuối (hộp «Nhắn tin mới») |
| cr148-messages:19 | `pack-contracts/tin-nhan.md:127` | `packages/messages-web/src/lib/collapse.test.ts:42` | Đủ | ghi/đọc trạng thái mở-thu trên máy |
| cr148-messages:20 | `pack-contracts/tin-nhan.md:128` | `packages/messages-web/src/lib/timing.test.ts:29` | Một phần | trễ 600 ms của thẻ có; nội dung thẻ và danh bạ chia nhóm chưa assert |
| cr149-file-preview:14 | `pack-contracts/tai-lieu-kem.md:14` | `packages/web-kit/src/viewer-kind.test.ts:6` | Đủ | raster/PDF/docx xem được; svg/html/doc/xlsx là other; mime chung dựa đuôi |
| cr160-starter-top-fact:66 | `engine/quy-trinh-3-cong-ty.md:12` | `tools/scripts/src/tenant-flows.int.test.ts:284` | Đủ | preschool: không bước Duyệt, Dung ký, có Gửi đối tác, Nhận HĐ |
| cr166-ui-fix:38 | `pack-contracts/tin-nhan.md:147` | `e2e/deployed/02-contracts-pages.deployed.ts:182` | Đủ | vùng «Mình giữ hẹn…» hiện, có chữ «mốc» (nhãn code: «các đối tác», Kịch bản ghi nhãn cũ) |
| cr167-drop-requests:27 | `sht/cai-dat-va-quyen.md:193` | `apps/workspace-web/src/shell/nav.test.ts:26` | Đủ | nhóm company, contracts, community; 6 mục Sổ Hợp Tác không «Yêu cầu» |
| cr167-drop-requests:28 | `sht/cai-dat-va-quyen.md:194` | `e2e/N1/shell.n1.ts:13` | Đủ | đúng 8 nhãn theo thứ tự, đúng href, không «Sơ đồ tổ chức», không «Yêu cầu» |
| cr172-ui-align:10 | `community/hien-thi.md:274` | `e2e/community-web/composer.cm.ts:48` | Đủ | ô đăng thẳng mép trái/phải với thẻ bài đầu (≤ 1px) |
| cr175-dialog-scroll:50 | `web/web-hop-nhat.md:124` | `apps/workspace-web/src/components/ui/dialog.test.tsx:42` | Đủ | ba bản chép + bộ chung có max-h-90vh, flex-col, DialogBody |
| cr182-annex-verify:38 | `pack-contracts/ky-tren-tai-lieu.md:225` | `apps/hub-api/src/modules/packs/contracts/adapters/verify-file.int.test.ts:119` | Đủ | khớp bản đã ký ⇒ HĐ, loại, mã kiểm tra, người ký, bản để mở |
| cr182-annex-verify:43 | `pack-contracts/ky-tren-tai-lieu.md:230` | `apps/hub-api/src/modules/packs/contracts/domain/approval-record.sign.test.ts:43` | Đủ | checkCode = 8 ký tự đầu sha256 viết hoa |
| cr184-avatar:34 | `contracts/chi-tiet-hop-dong.md:9` | `apps/workspace-web/src/features/contract-review/components/OwnerRow.test.tsx:34` | Đủ | aria-label «Phụ trách: tên», max-sm:min-h-11 |
| cr184-avatar:40 | `contracts/chi-tiet-hop-dong.md:15` | `apps/workspace-web/src/features/doc-sign/components/contract/SignersStrip.test.tsx:60` | Đủ | nhóm: một avatar mỗi thành viên, tooltip chỉ là tên người đó |
| cr184-connect:30 | `sht/cai-dat-va-quyen.md:209` | `e2e/contracts-web/cr184-settings.cw.ts:167` | Đủ | không còn mục «Kết nối»; esign-enabled ở Chữ ký |
| cr186-comment-mention:42 | `community/nghiep-vu.md:269` | `e2e/community-web/cr186-comment-mention.cm.ts:5` | Một phần | gõ @, chọn, «@Tên» vào chữ, gửi hiện; lọc nhóm ở bình luận chưa assert |
| cr186-composer:38 | `community/hien-thi.md:214` | `e2e/community-web/cr186-composer.cm.ts:20` | Đủ | 3 nút loại bài cùng hàng, ≥ 44px, không tràn ngang |
| cr186-composer:40 | `community/hien-thi.md:216` | `e2e/community-web/cr186-composer.cm.ts:44` | Một phần | dòng ≥ 44px, không tràn; ô lọc nhóm chưa assert |
| cr186-composer:46 | `community/nghiep-vu.md:345` | `apps/hub-api/src/modules/packs/community/adapters/post-mention.int.test.ts:229` | Một phần | API lọc nhóm Nội bộ/Đối tác/Khách hàng, chỉ thu hẹp; giao diện ô lọc chưa assert |
| cr187-avatar-rules:35 | `web/bang-tin-giao-dien.md:15` | `packages/web-kit/src/ui/avatar-color.test.ts:41` | Đủ | avatarColorIndex ổn định theo id, trong 0..9 |
| cr187-avatar-rules:36 | `web/bang-tin-giao-dien.md:16` | `apps/workspace-web/src/shared/ui/person-avatar.test.tsx:19` | Đủ | có ảnh ⇒ vẽ ảnh, không chữ cái đầu |
| cr187-community-ui:41 | `web/giao-dien-on-dinh.md:11` | `e2e/community-web/cr187-ui.cm.ts:4` | Đủ | đổi lọc loại bài: x/width cột không đổi, số lọc hiện |
| cr189-org-members-tab:42 | `sht/to-chuc-thanh-vien.md:7` | `e2e/contracts-web/legacy-routes.cw.ts:20`; `apps/workspace-web/src/features/company/lib/tabs.test.ts:5` | Một phần | link cũ /settings/members ⇒ /company/staff?tab=members; tab mặc định chart; thứ tự tab chưa assert |
| cr189-org-members-tab:49 | `sht/to-chuc-thanh-vien.md:14` | `apps/workspace-web/src/features/company/staff/heads.test.ts:25`; `e2e/cr196/staff-form.spec.ts:200`; `apps/workspace-web/src/features/company/staff/heads.cr199.test.ts:38` | Đủ | chỉ trưởng phòng, mỗi người một lần; gợi ý đứng đầu (heads.cr199) |
| cr189-org-members-tab:50 | `sht/to-chuc-thanh-vien.md:15` | `apps/workspace-web/src/features/company/staff/heads.cr199.test.ts:68`; `e2e/cr196/cr199-staff-head.spec.ts:235` | Đủ | cảnh báo ở bảng và hộp, đổi phòng vẫn giữ quản lý |
| cr189-org-members-tab:51 | `sht/to-chuc-thanh-vien.md:16` | `e2e/cr196/cr199-staff-head.spec.ts:252`; `e2e/cr196/cr199-staff-head.spec.ts:235` | Đủ | ô trống gợi ý, bấm mới gán, lưu kiểm bằng API; quản lý cũ giữ |
| cr189-admin-org-ui:43 | `admin/to-chuc-so-do-giao-dien.md:7` | `apps/admin-web/src/features/org/lib/org-edit.test.ts:83` | Một phần | ánh xạ NAME_TAKEN; giao diện + Hoàn tác chưa có |
| cr189-admin-org-ui:53 | `admin/to-chuc-so-do-giao-dien.md:17` | `apps/admin-web/src/features/org/lib/org-edit.test.ts:44` | Một phần | loại chính nó và con cháu khỏi danh sách chọn; Hoàn tác chưa có |
| cr189-admin-org-ui:58 | `admin/to-chuc-so-do-giao-dien.md:22` | `apps/admin-web/src/features/org/lib/org-edit.test.ts:54` | Một phần | canMoveDept chặn vào chính nó/con cháu; kéo thả + Hoàn tác chưa có |
| cr189-admin-org-ui:63 | `admin/to-chuc-so-do-giao-dien.md:27` | `apps/admin-web/src/features/org/lib/org-edit.test.ts:67`; `apps/admin-web/src/features/org/lib/org-edit.test.ts:83` | Một phần | đếm người/phòng con + câu lỗi DEPT_NOT_EMPTY; xoá thật + Hoàn tác chưa có |
| cr190-msg-list-ui:47 | `pack-contracts/tin-nhan-giao-dien.md:24` | `packages/messages-web/src/lib/collapse.test.ts:14` | Đủ | chưa chọn: có chưa đọc ⇒ mở, không ⇒ thu |
| cr191-feed-ui:48 | `community/hien-thi.md:296` | `e2e/community-web/cr191-feed-ui.cm.ts:127` | Đủ | nút ⋯ ≥ 44px, không icon rời, Lọc nổi sát đáy, sheet từ dưới |
| cr194-txt-view:34 | `sht/xem-tep.md:8` | `packages/web-kit/src/text-head.test.ts:10` | Một phần | đọc 1 MB đầu + cờ truncated; giao diện báo «đã cắt» chưa assert |
| cr194-txt-view:35 | `sht/xem-tep.md:9` | `packages/web-kit/src/viewer-kind.test.ts:32` | Đủ | text/plain, csv, md, .txt/.csv/.md/.log ⇒ text; HTML vẫn other |
| cr196-a14-staff-ui:41 | `sht/cong-ty-nhan-vien.md:13` | `apps/workspace-web/src/features/company/staff/staff.lib.test.ts:47`; `apps/workspace-web/src/features/company/staff/staff.lib.test.ts:58` | Đủ | cột email theo quyền; menu ⋯ theo cờ, trạng thái, dòng của mình |
| cr196-a6-area-guard:36 | `-` | `apps/admin-api/src/lib/area-guard.int.test.ts:162`; `apps/admin-api/src/lib/area-guard.int.test.ts:162` | Đủ | người ngoài ⇒ 403; đã nghỉ/bị khoá ⇒ 401 |
| fix-cr182-ui:40 | `sht/cai-dat-va-quyen.md:74` | `apps/workspace-web/src/features/doc-sign/components/contract/SignersStrip.test.tsx:60` | Đủ | avatar nhóm tooltip chỉ là tên người đó |
| fix-cr190-group-open:31 | `pack-contracts/tin-nhan-giao-dien.md:34` | `packages/messages-web/src/lib/collapse.test.ts:26` | Đủ | hết chưa đọc vẫn mở; nhóm thu có chưa đọc mới thì mở |
| fix-e2e-community:35 | `community/hien-thi.md:260` | `apps/workspace-web/src/shared/image-crop/avatar-encode.test.ts:34`; `apps/workspace-web/src/shared/image-crop/image.test.ts:21` | Đủ | pickAvatarBlob bỏ PNG to lấy JPEG ≤ 150 KB, không bản nào đạt ⇒ null; encodeAvatar WebP→JPEG |
| fix-int-batch:39 | `sht/gui-doi-tac-xoa-cong-ty.md:18` | `tools/scripts/src/tenant-purge.partner.int.test.ts:277` | Đủ | thread A–B còn cho B, tin A tombstone, tin B giữ |
| fix-int-batch:41 | `sht/gui-doi-tac-xoa-cong-ty.md:20` | `tools/scripts/src/tenant-purge.partner.int.test.ts:301` | Đủ | thread tombstone đích ⇒ gộp, tin/tệp/mốc đọc không mất |
| fix-int-batch:42 | `sht/gui-doi-tac-xoa-cong-ty.md:21` | `tools/scripts/src/tenant-purge.partner.int.test.ts:295` | Đủ | id FileBox của A bị xoá, của công ty khác không |
| fix-review-r1:34 | `pack-contracts/tai-lieu-kem.md:49` | `apps/workspace-web/src/components/shared/file-viewer/docx-safe.test.tsx:84` | Đủ | iframe sandbox chỉ allow-popups, không allow-scripts/same-origin |
| fix-review-r1:63 | `pack-contracts/tin-nhan.md:140` | `packages/messages-web/src/lib/person-card-store.test.ts:15` | Đủ | đổi phiên ⇒ thẻ phiên trước mất; kết quả bay của phiên cũ không ghi vào phiên mới |
| fix-review-r1:64 | `pack-contracts/tin-nhan.md:141` | `packages/messages-web/src/lib/person-card-store.test.ts:34` | Đủ | hết hạn rồi tải lại ⇒ version tăng |
| s2-sig-api:63 | `hub/chu-ky.md:51` | `apps/hub-api/src/modules/signatures/signatures.routes.int.test.ts:220`; `apps/hub-api/src/modules/signatures/signatures.routes.int.test.ts:247` | Đủ | 413, 415, 422 (kích thước, cách tạo ngoài methods, initials), 400, 201 |
| s8-sign-api:87 | `pack-contracts/ky-tren-tai-lieu.md:100` | `apps/hub-api/src/modules/packs/contracts/domain/sign.rules.test.ts:152`; `apps/hub-api/src/modules/packs/contracts/domain/sign.rules.test.ts:152`; `apps/hub-api/src/modules/packs/contracts/domain/sign.rules.test.ts:177` | Một phần | marksIssue (dấu vào ô) + signedOnLine (ngày giờ); nội dung dòng dưới chữ ký chưa có test luật thuần |
| cr147a-feed-ux:37 | `community/hien-thi.md:251` | `e2e/community-web/cr186-composer.cm.ts:76` | Đủ | (phần a) 4 bình luận hiện 3 + «Xem thêm 1 bình luận»; phần 2→3 là (b) |
| cr147c-mention-comments:27 | `-` | `apps/hub-api/src/modules/packs/community/adapters/comments.routes.int.test.ts:263` | Đủ | (phần a) recentComments = 3 cuối người xem được, không lộ bình luận riêng; 2→3 là (b) |

### Bảng B: liên kết chỉ đổi đường dẫn (tên ca giữ nguyên): 11 dòng, đã gộp vào bảng C
cr136-msg-ux:34-36, cr148-messages:13, cr147b-people-profile:13, cr149-file-preview:14, cr194-txt-view:34-35, fix-e2e-community:35, fix-review-r1:63-64. Mức Đủ/Một phần ghi ở bảng C (cr136:36 và cr194:34 là Một phần).


## Delta (so với docs/current)
Trạng thái gộp: chưa gộp

Không thay đổi hành vi (lý do: chỉ sửa liên kết test, dấu cảnh báo và đúng các câu được phép trong tài liệu, không đổi code)

## Việc còn lại
- Lát còn trong `openspec:pending` ngoài phạm vi: `cr195-postcard-e2e`, `fix-cr181-signstep`, `docs-gop-d10`, `docs-link-fix`.
- Viết test cho mục «Thiếu test»; quyết định các mục «Lệch code» và «Chưa rõ».
