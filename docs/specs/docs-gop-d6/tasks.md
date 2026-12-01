---
id: docs-gop-d6
lát: docs-gop-d6
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: docs-gop-d5
---
## Plan (ngắn)
Gộp Delta đợt 6 vào `docs/current`: 31 lát ĐỔI NỘI DUNG, gồm 19 lát ngày 2026-11-19 (từ `cr187-avatar-rules` 22:00:41 tới `cr191-partner-connect` 23:53:16) và 12 lát đổi nội dung đầu tiên của 2026-11-20 (từ `cr189-admin-org-api` 00:11:20 tới `fix-cr190-recipient` 05:10:14), sắp theo `%cI`. **Lát cuối đã làm: `fix-cr190-recipient` (2026-11-20T05:10:14).** Đợt sau bắt đầu từ `fix-cr189-delete-500` (2026-11-20T06:02:03). Loại khỏi đợt: `cr196-*`, `cr197-*`, `cr198-*`, lát «không đổi hành vi» (không archive theo brief), 34 lát d1–d5 còn «chưa gộp». Cách hiểu «12 lát đầu của 20/11»: 12 lát đổi nội dung đầu tiên (bỏ qua lát không đổi hành vi); nếu điều phối muốn đếm cả lát không đổi thì lát cuối sớm hơn.

## Làm
Đã áp + archive (`--dot gop-2026-12-01-d6`), 23 lát: cr187-members-internal, cr188-verify-file-all, cr189-avatar-list, cr191-audience-schema, cr188-sign-caption-stamp, cr189-org-chart-cards, cr190-msg-prefs-api, cr188-sig-docs-history, cr191-feed-merge-rls, cr190-msg-chat-ui, cr192-img-client, cr190-msg-directory-api, cr191-partner-connect, cr189-admin-org-api, cr191-composer-audience, cr191-cross-person-card, cr191-join-requests, cr191-cross-comment, fix-cr191-dir-route, fix-cr189-orgchart-click, fix-cr191-community-e2e, fix-cr191-feed-mobile, fix-cr190-recipient.

Đã ÁP nhưng GIỮ «chưa gộp» (8) vì `openspec:check` đỏ chỉ do liên kết `[test:]` của chính lát (19 Kịch bản đã đánh `⚠ Test:`). KHÔNG áp lại; chỉ archive sau khi sửa liên kết:
| Lát | Lỗi |
|---|---|
| cr187-avatar-rules | `person-avatar.test.tsx` mất 2 tiêu đề (màu theo băm id; có ảnh không dùng màu) |
| cr187-pw-and-discover | `discoverable.test.ts` mất «vai khác quản trị công ty không thấy thẻ»; `e2e/contracts-web/cr187-discover.cw.ts` mất «bật công tắc ⇒ một PUT» |
| cr187-community-ui | `e2e/community-web/cr187-ui.cm.ts` mất «đổi tab Tất cả → Cần bán…» |
| cr189-org-members-tab | `e2e/contracts-web/org-visibility.cw.ts`, `apps/workspace-web/src/features/org/lib/org.test.ts` không tồn tại (4 Kịch bản) |
| cr191-feed-ui | `e2e/community-web/cr191-feed-ui.cm.ts` mất «điện thoại: icon thẻ bài 44px…» |
| cr190-msg-list-ui | `packages/messages-web/src/lib/collapse.test.ts` mất «chưa chọn: có chưa đọc ⇒ mở, không ⇒ thu» |
| cr189-admin-org-ui | `e2e/cr189-admin-org-ui.spec.ts` không tồn tại (7 Kịch bản) |
| fix-cr190-group-open | `collapse.test.ts` mất «mặc định chỉ tính một lần…» |

File `docs/current` MỚI (17): `community/ai-thay-bai-ket-noi.md` (tách khỏi `nghiep-vu.md` vì 351+85 dòng; mục cũ chỉ có 1 dòng trỏ sang), `pack-contracts/kiem-tra-tep.md`, `dau-ky-dong-duoi.md`, `giay-to-da-ky-bang-chu-ky.md`, `hub/chu-ky-dong-duoi-phong.md`, `chu-ky-lich-su-phien-ban.md`, `the-nguoi-cheo-cong-ty.md`, `sht/ket-noi-doi-tac.md` (gộp cr191-partner-connect + cr191-join-requests), `doi-mat-khau-va-tim-thay.md`, `to-chuc-thanh-vien.md`, `admin/co-cau-to-chuc.md`, `to-chuc-sua-so-do.md`, `to-chuc-so-do-giao-dien.md`, `to-chuc-so-do-bam-duoc.md`, `community/anh-tac-gia-doi-tac.md`, `ma-nguoi-dang.md`, `web/giao-dien-on-dinh.md`, `anh-ho-so-cat-anh.md`. Khối `ADDED docs/current/<file>` đọc là `<file>`. Thêm mục «Delta gộp 2026-12-01 (đợt gop-2026-12-01-d6)» cuối: `sht/so-do-to-chuc.md`, `web/bang-tin-giao-dien.md`, `pack-contracts/tin-nhan.md` (ghim/chưa đọc theo người, danh bạ nhóm), `pack-contracts/tin-nhan-giao-dien.md` («Khung chat trống»), `community/hien-thi.md` (một cột + «Lọc», «Viết bài…», ẩn/xoá bình luận, bài đối tác không «Báo cáo», nút Lọc điện thoại). Sửa tại chỗ: `web/giao-dien-chung.md`, `pack-contracts/tin-nhan-giao-dien.md` («Màn «Tin nhắn» toàn màn», 3 lát), `platform/company-directory.md`. Các Yêu cầu MODIFIED mà tiêu đề chưa có trong docs/current được thêm như mục mới. `current/README.md` + `docs/INDEX.md` thêm 1 dòng.

## Không làm / Chạm
Không sửa code/test/`CLAUDE.md`/STATE/TECH-DEBT/CODEMAP/PRODUCTION-NOTES/RELEASES. Chạm `docs/current/**`, `docs/INDEX.md`, `tasks.md` các lát (chỉ dòng trạng thái).

## Test tối thiểu
`openspec:check <lát>` chạy TRƯỚC khi áp (31 lát: 23 xanh, 8 đỏ chỉ vì liên kết test); `openspec:check docs-gop-d6`; `openspec:pending` không còn 23 lát đã archive.

## Quyết định trong lúc làm
- **Kịch bản bị xoá: 4** (Kịch bản cũ → Yêu cầu thay thế).
  1. `web/giao-dien-chung.md` «khi nhóm có 5 người thì hiện 3 avatar và «+2»» → «khi nhóm có 7 người thì hiện 5 avatar và «+2»» (cr189-avatar-list; code `packages/web-kit/src/ui/kit/avatar.tsx:60` `max = 5`). Vế thứ hai của test cũ (người tròn, công ty vuông bo 28%, cỡ 24/32/40) vẫn đúng nên tách thành Kịch bản riêng, không mất.
  2. `pack-contracts/tin-nhan-giao-dien.md` «tab Tất cả/Chưa đọc/Đối tác ⇒ bộ lọc gửi lên API đúng» và
  3. «`?company=` đối tác ⇒ tab Đối tác…» → Yêu cầu «Màn «Tin nhắn» toàn màn…» mô tả mới (danh bạ nhóm, không còn tab «Đối tác ▾»). Bằng chứng: Delta cr190-msg-list-ui có khối REMOVED «Thanh lọc «Tất cả · Chưa đọc · Đối tác ▾»» (tiêu đề đó không có sẵn nên xoá ở hai Kịch bản này); code `packages/messages-web/src/lib/list-view.ts` không còn, `ListTabs` không còn trong `apps`/`packages`.
  4. `platform/company-directory.md` «khi người thường, quản trị nền tảng hay công ty khác bật hộ, hoặc thiếu MST, thì bị chặn (403/404/422)» → xem mục quyền bên dưới (fix-cr191-dir-route REMOVED).
  Không xoá nhưng đổi: «lọc đối tác + tìm theo tên không dấu» (CR169-J3) giữ, thêm `⚠ Đã đổi tiếp` (còn dùng `tab-partner`); đoạn mô tả cũ của «Màn «Tin nhắn»…» (câu «Danh sách MỘT kiểu…» và «Thanh lọc 3 tab…») thay bằng dòng «CR-190».
- **Luật quyền / riêng tư của Kịch bản bị thay, câu mới còn giữ luật:** Kịch bản bị xoá số 4 («chỉ quản trị chính công ty bật/tắt, thiếu MST ⇒ 422, người thường/nền tảng/công ty khác bị chặn»). (a) Chỉ quản trị bật/tắt, thiếu MST bị chặn: `docs/current/sht/ket-noi-doi-tac.md:21` «Người có quyền quản trị Sổ Hợp Tác của chính công ty bật/tắt công tắc (cần tên pháp lý + MST khi bật); vai khác thấy công tắc khoá kèm lý do; người chỉ có vai quản trị công ty nhưng không thuộc nhóm Toàn quyền Sổ Hợp Tác bị 403», `:22` (nhân viên bị 403, cờ không đổi) và `:23` «khi người không thuộc nhóm Toàn quyền Sổ Hợp Tác hoặc công ty thiếu MST thì không bật được». (b) Người ngoài/nền tảng/công ty khác không bật hộ qua đường cũ: `docs/current/platform/company-directory.md:14` «khi ai đó gọi đường cũ PUT /admin/tenants/:id/directory thì bị từ chối (403/404) và cờ không đổi» và mô tả `:8` («chỉ quản trị Sổ Hợp Tác qua `PUT /pack/contracts/connect/listing`»). Code: `connect.routes.ts:104` có `PUT /connect/listing`; `apps/admin-api/.../tenants` chỉ còn `PUT /:id/directory-verified` (`:74`). Ghi chú: quyền nay thuộc nhóm Toàn quyền Sổ Hợp Tác, KHÔNG còn là «quản trị chính công ty» (Delta ghi «Sửa nghĩa so với BR-187-5»). Kịch bản `directory.test.ts` (admin-web: công tắc ở Hồ sơ) giữ, thêm `⚠ Đã đổi tiếp` vì công tắc đã gỡ khỏi Admin (cr187-pw-and-discover). Các luật riêng tư khác của lát (bình luận riêng tư không lộ, «Chỉ nội bộ», ngoài «Ai thấy bài» ⇒ 422, đối tác cộng đồng không thấy người công ty khác) là mục mới, không thay luật cũ.
- **Mô tả sửa chữ (không xoá Kịch bản):** `platform/company-directory.md:8` nối thêm câu CR-191; `web/giao-dien-chung.md:29` mô tả «tối đa 3» → 5 (kèm chú); 2 Kịch bản đổi hậu tố `⚠ Test` → `⚠ Đã đổi tiếp`: `hub/chu-ky.md` «bật nhiều dòng thì thứ tự là Họ tên · Chức danh · Ngày · Giờ» (cr188-sign-caption-stamp: dòng dưới chữ ký là một ô điền sẵn, ngày in riêng «Ký ngày …»), `pack-contracts/ky-tren-tai-lieu.md` «tệp trùng tệp gốc thì báo «Bản gốc»» (cr188-verify-file-all: tệp gốc chưa ký không tính, `verify-file.rules.ts:2`). Thêm dòng `⚠ Đã đổi tiếp` ở: `community/hien-thi.md` mục 0 (bảng tin một cột, `FeedFilterSheet.tsx`), `web/bang-tin-giao-dien.md` (thẻ «Bộ lọc»), `sht/doi-mat-khau-va-tim-thay.md` (công tắc «cho tìm thấy»: vai khác thấy khoá kèm lý do), `pack-contracts/tin-nhan.md` (3 chỗ, thay «Chờ gộp»), `sht/so-do-to-chuc.md`.
- **Chờ gộp đã gỡ (trỏ lát trong đợt):** `hien-thi.md`, `nghiep-vu.md` (cr191-composer-audience, nay `⚠ Đã đổi tiếp`), `tin-nhan.md` (cr190-msg-directory-api, cr190-msg-list-ui; còn `cr148-messages`), `so-do-to-chuc.md` (cr189-org-chart-cards).
- **Chờ gộp còn lại (⚠ tại mục, 1 dòng mới):** `cr148-messages` (`pack-contracts/tin-nhan.md` mục «Cột trái liệt kê «Nhóm» và «Thành viên»»); cộng 2 dấu cũ ở d5: `cr159-flows-chain` (`engine/quy-trinh-3-cong-ty.md:7`, `engine/quy-trinh-cr127.md:50`).
- **Lệch spec ↔ code: 0.** Grep có trong code: `max = 5` (`avatar.tsx:60`), `PUT /connect/listing` (`connect.routes.ts:104`), `directory-verified` (`admin-api` tenants), `FeedFilterSheet.tsx`, «Tệp gốc chưa ký không tính» (`verify-file.rules.ts:2`). `list-view.ts` và `ListTabs` đã gỡ. Chưa đọc từng dòng logic; chưa Grep: ngưỡng 50 dòng/trang, `manager_not_head`, `DEPT_NOT_EMPTY`, 6 phông chữ ký.
- **Chưa rõ (5):** (1) Từ đợt 5: `apps/hub-api/src/modules/packs/community/adapters/comments.routes.ts:73` vẫn truyền `mentions` (nhắc công ty). Lát đợt này (cr191-cross-comment, cr191-composer-audience) chỉ nói «@» trong bình luận nhắc được người thấy bài và «Bình luận chưa nhắc được người công ty khác», không nói API có còn nhận nhắc công ty ⇒ GIỮ NGUYÊN. (2) `hub/chu-ky.md` mục «Dòng dưới chữ ký theo định dạng» (d4, s3-sig-create) và `web/cai-dat-chu-ky.md` có thể còn nhắc caption công ty chọn; cr188-sign-caption-stamp nói công ty không còn chọn (cột `signature_settings.caption` ngừng đọc). Mới thêm dấu ở một Kịch bản, chưa rà hết. (3) `pack-contracts/ky-tren-tai-lieu.md` mục «Kiểm tra tệp» (cr182-annex-verify, d5) và `kiem-tra-tep.md` (cr188) cùng tồn tại; chưa quyết có hợp nhất hay không. (4) Lát pending mới hơn chạm cùng file chưa đối chiếu: `cr195-audience-picker`, `cr195-dialog`, `cr195-postcard-mobile`, `cr198-post-author` (`community/*`), `cr196-visibility`. (5) cr191-composer-audience nói «Gợi ý hàng: Sản phẩm & Giá trước» và `cr187-community-ui` nói tab «Tất cả/Cần bán» giữ khung: hai Kịch bản tab nay bị cr191-feed-ui bỏ hàng tab (`cr187-ui.cm.ts` đổi sang đổi lọc theo Delta); đã ghi cả hai, chưa xác nhận e2e.
- **Ngoài phạm vi, nên làm (không làm):** archive 17 lát «không đổi hành vi» trong khoảng thời gian trên (cr187-font-inter, fix-cr188-tsc, fix-cr191-grant, fix-qc-lock-hubtables, fix-depcruise-wave, qc-cr187-e2e-prep, qc-cr187-e2e-fix, qc-cr187-e2e-fix2, fix-cr181-e2e, fix-org-chart-data-test, fix-cr191-partners-ui, qc-listing-seed, qc-dark-baseline, fix-cr191-partners-search-mobile, fix-cr192-crop-layout, fix-cr181-pdf-open, fix-cr192-crop-c1).

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d10)

Không thay đổi hành vi (lý do: chỉ gộp tài liệu Delta vào docs/current, không đổi code)

## Việc còn lại
- 8 lát «chưa gộp» ở bảng trên: sửa liên kết test rồi archive, KHÔNG áp Delta lần hai. Cộng 4 lát d5, 7 lát d4 và các lát d1–d3 còn trong `openspec:pending`.
- Đợt sau: bắt đầu từ `fix-cr189-delete-500` (2026-11-20T06:02:03), rồi cr193-*, cr194-*, cr195-* (trừ lát không đổi hành vi).
