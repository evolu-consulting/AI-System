---
id: docs-gop-d5
lát: docs-gop-d5
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: docs-gop-d4
---
## Plan (ngắn)
Gộp Delta đợt 5 vào `docs/current`: 34 lát của ngày 2026-11-18 từ `cr182-assign` (12:37:30) đến hết ngày (26 lát ĐỔI NỘI DUNG, đúng dự kiến, cộng 8 lát «không đổi hành vi» chỉ archive), sắp theo `%cI`. **Lát cuối đã làm: `cr186-mention-store` (2026-11-18T20:31:30).** Đợt sau bắt đầu từ `cr187-avatar-rules` (2026-11-19T22:00:41). Không đụng các lát d1–d4 còn «chưa gộp» (đã áp, không áp lại, không archive).

## Làm
Đã áp + archive (`--dot gop-2026-12-01-d5`), 30 lát theo thứ tự: cr182-assign, cr182-admin, cr182-partner-api, cr182-migrate, cr182-partner-web, cr182-polish, cr182-seed*, fix-cr182-role-save, fix-cr182-off-sign, fix-cr182-final, cr182-qc*, fix-cr182-seed*, fix-cr182-owner-tap, fix-cr182-fan2, fix-cr182-invite, cr182-qc2*, fix-cr182-wait, fix-cr182-j01, cr182-qc3*, fix-cr182-resend, cr185-avatar, cr185-settings, cr182-qc4*, cr186-qc*, fix-cr182-signed-label, fix-cr185-tap, fix-cr186-ui, fix-cr182-partner-mobile, cr186-qc2*, cr186-mention-store. (* = «không đổi hành vi», chỉ archive; `openspec:check` xanh cả 8.)

Đã ÁP nhưng GIỮ «chưa gộp» (4) vì `openspec:check` đỏ chỉ do liên kết `[test:]` của chính lát (đã đánh `⚠ Test:` tại Kịch bản). KHÔNG áp lại; chỉ archive sau khi sửa liên kết:
| Lát | Lỗi |
|---|---|
| cr182-annex-verify | `verify-file.int.test.ts` mất 3 tiêu đề (khớp bản đã ký · khớp tệp gốc · người không có quyền xem HĐ); `verify-file.rules.test.ts` mất «mã kiểm tra = 8 ký tự đầu viết hoa»; `e2e/contracts-web/cr182-annex-verify.cw.ts` không tồn tại |
| fix-cr182-ui | `contract-view.test.ts` mất tiêu đề «mỗi avatar một tooltip» |
| cr186-composer | `e2e/community-web/cr186-composer.cm.ts` mất 4 tiêu đề (hàng nút ≥ 44px · ô đăng dính «Viết bài…» · hộp Nhắc tên ≥ 44px · lọc nhóm) |
| cr186-comment-mention | `e2e/community-web/cr186-comment-mention.cm.ts` mất tiêu đề «gõ «@» ở ô bình luận…» |

Nơi đã ghi (`docs/current`): MỚI `web/person-avatar.md`, `person-avatar-phu-trach.md`, `person-avatar-nguoi-ky.md`, `person-avatar-cham.md` (cr185-avatar, fix-cr185-tap), `sht/uy-quyen-ky-theo-vai.md` (fix-cr182-final). Thêm mục «Delta gộp 2026-12-01 (đợt gop-2026-12-01-d5)» cuối: `pack-contracts/ky-tren-tai-lieu.md` (322 dòng: Phụ lục ký sau, Kiểm tra tệp, mời/ký/từ chối/gửi lại của đối tác, trang `/ky/<token>`, link không lộ log, Xoè quạt giữ khi đổi cỡ, thanh trên gọn ở điện thoại), `engine/quy-trinh-cr127.md` (chuyển sang vai, Ký theo công tắc, chuông chưa giao, lưu/bật quy trình chỉ có vai), `sht/cai-dat-va-quyen.md` (giao việc theo vai, can_edit, thành viên nhóm, vai chỉ-nhóm, sơ đồ vẽ cùng nút, bỏ mục Kết nối), `community/nghiep-vu.md` (hộp Nhắc tên lọc nhóm, 3 bình luận), `sht/duyet-ky-so-ky-tren-tai-lieu.md` («Gọn cấu hình bước Duyệt và bước Ký theo vai»; `duyet-ky-so.md` 384 dòng chỉ thêm mục trỏ sang). Sửa tại chỗ: `sht/cai-dat-va-quyen.md` (+4 Kịch bản vào «Sơ đồ quy trình… gói sơ đồ chung»), `sht/chung-tu.md` (+1 Kịch bản chạm avatar Phụ trách), `pack-contracts/tai-lieu-kem.md` («Tài liệu kèm»: thêm 2 câu mô tả + Kịch bản mới; 3 Kịch bản trùng chữ giữa fix-cr182-wait và fix-cr182-signed-label chỉ ghi một lần), `community/hien-thi.md` (+mô tả CR-186 + 3 Kịch bản), `community/nghiep-vu.md` («Bình luận thường…»). Các «Yêu cầu» MODIFIED mà tiêu đề chưa có trong docs/current (Giao việc theo vai ở Cài đặt, Gọn cấu hình bước Duyệt/Ký, các mục engine) được thêm như mục mới. `current/README.md` + `docs/INDEX.md` thêm 1 dòng.

## Không làm / Chạm
Không sửa code/test/`CLAUDE.md`/STATE/TECH-DEBT/CODEMAP/PRODUCTION-NOTES/RELEASES. Chạm `docs/current/**`, `docs/INDEX.md`, `tasks.md` các lát (chỉ dòng trạng thái).

## Test tối thiểu
`openspec:check <lát>` chạy TRƯỚC khi áp (34 lát: 30 xanh, 4 đỏ chỉ vì liên kết test); `openspec:check docs-gop-d5`; `openspec:pending` không còn 30 lát đã archive.

## Quyết định trong lúc làm
- **Kịch bản bị xoá: 1.** `community/nghiep-vu.md`, «Bảng tin trả kèm 2 bình luận…»: «khi lấy bảng tin thì mỗi bài có 2 bình luận mới nhất người xem được và tổng số…» → Yêu cầu thay thế «Bảng tin trả kèm 3 bình luận mới nhất (CR-186, thay 2 của CR-147)» (cr186-composer; tiêu đề Delta nói rõ «thay 2»; code `post.sql.ts:122` `limit 3`). Tổng số `comment_count` vẫn trả (`feed-connected.sql.ts:59`) nên ghi lại ở mục mới; Kịch bản «Xem thêm» cũ giữ. Tiêu đề cũ bỏ chữ «2».
- **Dòng sửa chữ (không xoá Kịch bản):** mô tả «Bình luận thường…» đổi «@ chọn đối tác» thành «@ nhắc NGƯỜI…» (cr186-comment-mention); 2 Kịch bản `contracts/chi-tiet-hop-dong.md` (tooltip «Phụ trách: <họ tên>», tooltip «Đã ký») thêm hậu tố `⚠ Đã đổi tiếp (cr185-avatar)`: cr185-avatar nói tooltip chỉ họ tên, «Bên A · Đã ký» là chữ cạnh avatar; code `OwnerPopover.tsx:34` chỉ giữ nhãn đọc màn hình «Phụ trách: tên» của nút. Cùng file thêm 2 dòng `⚠ Đã đổi tiếp`.
- Gỡ «Chờ gộp: cr185-settings» ở `sht/cai-dat-va-quyen.md` (3 dòng + 3 Kịch bản `⚠ Test`) và `web/web-hop-nhat.md:103`; gỡ `cr186-composer`, `cr186-mention-store`, `cr186-comment-mention` ở `community/nghiep-vu.md` (3 dòng; 1 dòng thay bằng `⚠ Đã đổi tiếp`); gỡ `cr182-seed` ở `engine/quy-trinh-3-cong-ty.md:7` (lát chỉ seed demo/UAT, không đổi hành vi). Thêm `⚠ Đã đổi tiếp (cr185-settings)` vào mục cr184-connect và cr184-flow (d4).
- **Lát nói đã GỠ/chuyển:** cr185-settings «bỏ mục Cài đặt › Kết nối» — bằng chứng `settings/lib/section-key.ts:4` (5 mục `co, rep, biz, scout, flow`), `:10` (`sec=sign` về `flow`), `FlowCurrentPane.tsx` (`flow-partner-warn`). Các Kịch bản d1/d2/d4 nói về tab «Ký & đối tác»/«Kết nối» GIỮ, chỉ thêm dấu `⚠ Đã đổi tiếp`, không xoá. cr186-comment-mention «bỏ `GET /posts/:id/mentionables`» — Grep: `comments.routes.ts` không còn route này (chỉ còn chú thích đầu file). fix-cr182-j01 (công ty tắt ký trên tài liệu thì hiện «Ký qua» cũ) đến sau cr182-admin («Ký qua» ẩn): ghi cả hai, đoạn sau đề «Bổ sung (fix-cr182-j01)».
- **Chờ gộp (⚠ ghi tại mục, 3):** `cr191-composer-audience` (`community/nghiep-vu.md` «Chủ quản mặc định đăng loại «Thông báo»» và mục CR-186 trong `community/hien-thi.md`); `cr159-flows-chain` (`engine/quy-trinh-3-cong-ty.md:7`; `engine/quy-trinh-cr127.md:50`).
- **Lệch spec ↔ code: 0.** Grep có trong code: `can_edit` (`approval-flow.routes.ts:35-40`), `groupOnly`, `signer_role_label`, `can_resend`, `mention_people`, `mentionedUsers`, `MENTION_USER_NOT_ALLOWED`, `wait_branches`, `flow-partner-warn`, `ROLE_UNASSIGNED`, `ONDOC_NOT_ENABLED`, `annexInherit`/`PARENT_INVALID`, «Đổi người phụ trách», «Viết bài…». Chưa đọc từng dòng logic; chưa Grep: chuỗi log `HUB_NOTIFY_MODE=off` ở bản chạy thật, hạn link 7 ngày, ngưỡng 429.
- **Chưa rõ (3):** (1) `apps/hub-api/src/modules/packs/community/adapters/comments.routes.ts:73` vẫn truyền `mentions` (nhắc công ty) khi tạo bình luận và chú thích `:1-2` còn nhắc `/mentionables`: Delta chỉ nói «bình luận cũ vẫn hiện, chỉ đọc», không nói API có còn nhận nhắc công ty hay không. (2) Lát pending mới hơn chạm cùng file nhưng chưa đối chiếu nội dung: `cr196-visibility` (`sht/cai-dat-va-quyen.md`), `cr191-*`, `cr195-*`, `cr198-post-author` (`community/*`). (3) fix-cr182-off-sign «Việc còn lại» nói `esign-node.int.test.ts:183` (docusign ⇒ PROVIDER_NOT_ENABLED) đang đỏ sẵn vì DocuSign đã ẩn; chưa chạy nên chưa biết còn đỏ.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d10)

Không thay đổi hành vi (lý do: chỉ gộp tài liệu Delta vào docs/current, không đổi code)

## Việc còn lại
- 4 lát «chưa gộp» ở bảng trên (cr182-annex-verify, fix-cr182-ui, cr186-composer, cr186-comment-mention): sửa liên kết test rồi archive, KHÔNG áp Delta lần hai. Cộng 7 lát d4 và các lát d1–d3 còn trong `openspec:pending`.
- Đợt sau: bắt đầu từ `cr187-avatar-rules` (2026-11-19T22:00:41), các lát từ 19/11 trở đi.
