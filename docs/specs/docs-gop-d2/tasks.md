---
id: docs-gop-d2
lát: docs-gop-d2
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: docs-gop-d1
---
## Plan (ngắn)
Gộp Delta đợt 2 vào `docs/current`: 33 lát đổi nội dung có `tasks.md` thêm lần đầu 2026-11-14 (đúng dự kiến 33), sắp theo `%cI`. Không đụng 7 lát d1 còn «chưa gộp».

## Làm
Đã gộp + archive (`--dot gop-2026-12-01-d2`), 24 lát, theo thứ tự thời gian:
cr146b-sign-per-flow, cr151-list-paging, cr152a-kinds-api, cr151b-list-paging, cr152b-kinds-ui, cr152c-kinds-score, fix-review-r2, cr152d-manual-kinds, cr151c-list-paging, cr151d-list-paging, fix-purchase-timer, fix-review-r3, fix-flow-author-copy, fix-269-community-partners, cr151f-list-paging, cr151e-partners-paging, cr153-kinds-always, cr156-profile-edit-icon, cr154-lock-attachments, cr155-extract-timeout, cr158-tenant-favicon, cr157-manual-fallback, cr159-onboard-users, cr162-manual-ui.

Đã ÁP vào `docs/current` nhưng GIỮ «chưa gộp» (9) vì `openspec:check` đỏ chỉ do liên kết `[test:]` của chính lát (đã đánh `⚠ Test:` tại Kịch bản). KHÔNG áp lại; chỉ cần archive sau khi sửa liên kết test:
| Lát | Lỗi |
|---|---|
| cr147a-feed-ux | `cr147-feed.cm.ts` mất 2 tiêu đề («ô đăng mở: nút thu gọn…», «bài có 3 bình luận…»); `modules/community/domain/thread-recent.test.ts` không tồn tại |
| cr149-file-preview | `components/shared/file-viewer/viewer-kind.test.ts` không tồn tại |
| cr146a-flow-list | `settings-paths.test.ts` mất tiêu đề «CR-138b · tab Kết nối» (CR-185 bỏ tab) |
| cr147b-people-profile | `modules/community/domain/image.test.ts` không tồn tại |
| cr147c-mention-comments | `comments.routes.int.test.ts` mất tiêu đề «recentComments = 2 cuối…» |
| cr148-messages | `features/messages/lib/directory.test.ts` không tồn tại (5 dòng); `j20-tin-nhan-danh-ba.spec.ts` mất «Danh bạ theo phòng ban…» |
| fix-review-r1 | `docx-safe.test.tsx` mất «iframe sandbox rỗng»; `features/messages/lib/person-card-store.test.ts` không tồn tại |
| fix-e2e-community | `avatar-encode.test.ts`, `domain/image.test.ts` không tồn tại; `cr147-feed.cm.ts` mất «ô đăng mở: nút thu gọn cùng hàng» |
| cr160-starter-top-fact | `tools/scripts/src/tenant-flows.int.test.ts` mất 2 tiêu đề (nitigroup…, preschool…) |

File `docs/current` mới (9): `sht/loai-hd-nhuong-quyen-hop-tac{,-ui,-nhap-tay}.md`, `sht/hop-dong-loai-kinh-te.md`, `pack-contracts/loai-hop-dong.md`, `community/ho-so-nguoi.md`, `admin/chuc-vu-nhan-vien.md`, `engine/quy-trinh-3-cong-ty.md`, `web/ho-so-anh.md`. Sửa tại chỗ (MODIFIED trùng tên, GIỮ mọi Kịch bản cũ, chỉ thêm): `tai-lieu-kem` «Một khối…» (thêm mô tả CR-149), `duyet-ky-so` «Hồ sơ duyệt cho xem…» (CR-149 thay phần khung PDF; mô tả cũ giữ), `chung-tu` «Lý do không đọc được…» (+ kịch bản), `flow-engine` «Node Nếu đọc dữ kiện» và `app-events` (thêm `starter_is_top`), `cai-dat-va-quyen` (xem dưới). Mọi MODIFIED còn lại chưa có trong `docs/current` ⇒ thêm mục mới ở cuối file («Delta gộp 2026-12-01 (đợt gop-2026-12-01-d2)»). File lớn nhất 366 dòng, không tách.

## Không làm / Chạm
Không sửa code/test/STATE/TECH-DEBT/CODEMAP/PRODUCTION-NOTES/RELEASES. Chạm `docs/current/**`, `docs/current/README.md`, `docs/INDEX.md` (+1 dòng), `tasks.md` các lát (chỉ dòng trạng thái).

## Test tối thiểu
`openspec:check <lát>` chạy TRƯỚC khi áp từng lát (33 lát: 24 xanh, 9 đỏ chỉ vì liên kết test); `openspec:check docs-gop-d2`; `openspec:pending` không còn 24 lát trên.

## Quyết định trong lúc làm
- **Kịch bản cũ bị xoá: 3** (đều trong `sht/cai-dat-va-quyen.md`, mục «Cài đặt › Quy trình duyệt liệt kê MỌI quy trình đang bật», cr146a-flow-list, thay yêu cầu «Quy trình duyệt chỉ chọn ở một nơi» theo đúng ghi chú của Delta): (1) «khi quản trị gán flow thì Cài đặt hiện cùng tên với tab Quy trình» → «khi quản trị dựng quy trình thì Cài đặt hiện danh sách + Mọi hợp đồng còn lại + khối ký»; (2) «khi hỏi flow đang chạy thì lấy flow Bật của company_flows, flow Tắt không tính» → «3 flow Bật + 1 Tắt ⇒ đúng 3 theo position»; (3) «khi chỉ có flow Tắt thì trả 404» → «chỉ có flow Tắt ⇒ 200 `items: []`». Câu mô tả cũ được thay bằng mô tả Delta, thêm một dòng «Giữ nguyên» cho phần không mâu thuẫn (một mục «Quy trình duyệt», không «Ứng dụng & quy trình»); 3 Kịch bản cũ còn lại (e2e «chưa có quy trình Bật», thứ tự bước, khoá cũ `?sec=apps`) được giữ.
- Dòng bị xoá khác trong `git diff -- docs/current`: chỉ 4 dòng «⚠ Chờ gộp» của đợt 1 (sửa/gỡ lát đã nằm trong đợt này: cr147c, cr160, cr146a, cr149) và tiêu đề mục được viết lại kèm `(nguồn: …)`. 0 Kịch bản nào khác bị xoá.
- Gỡ dấu «Chờ gộp» đợt 1: `cr149-file-preview` (duyet-ky-so), `cr147c-mention-comments` (nghiep-vu), `cr160-starter-top-fact` (quy-trinh-cr127), `cr146a-flow-list` (cai-dat); mục «Tab «Ký & đối tác»» (d1) giờ trỏ sang mục «đổi thành «Kết nối»» và còn Chờ gộp cr185-settings, cr184-connect, s5-sig-settings.
- Chờ gộp mới ghi: `cr185-settings, cr184-connect, s5-sig-settings` (Tab «Kết nối»); `cr190-msg-directory-api, cr190-msg-list-ui` (Danh bạ tải dần/chia nhóm); `cr159-flows-chain, cr182-seed` (quy-trinh-3-cong-ty, đối chiếu đợt sau).
- Lệch code: 0 (Grep có trong code: `start_when_unreadable`, `NO_PROVIDER_SELECTED`, `PROVIDER_NOT_ENABLED`, `NO_SIGN_NODE`, `SIGNER_NOT_IN_GROUP`, `COMMENT_BEFORE_NOT_FOUND`, `CONTRACT_NOT_DRAFT`, `RECONCILE_REQUIRED`, `starter_is_top`, `TRIGGER_FACT_CORE`, `KIND_TERMS_INCOMPLETE`, `PERIOD_LOCKED`, `PW_OUT_REQUIRED`, `BAD_CURSOR`, `MANUAL_NOT_ALLOWED`, `REPLACE_NOT_ALLOWED`, avatar 153.600 byte). Chưa đọc từng dòng logic. «Chưa rõ»: 0.
- Mục MODIFIED mà `docs/current` chưa có (phần lớn, kể cả cr148, cr151*, fix-review-*) được thêm như mục mới; không ghi đè gì.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d10)

Không thay đổi hành vi (lý do: chỉ gộp tài liệu Delta vào docs/current, không đổi code)

## Việc còn lại
- 9 lát «chưa gộp» ở bảng trên: sửa liên kết test rồi archive, KHÔNG áp Delta lần hai.
- Đợt sau: lát từ 2026-11-15; xử lý các «Chờ gộp» ở trên.
