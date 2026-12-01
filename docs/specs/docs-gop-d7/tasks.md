---
id: docs-gop-d7
lát: docs-gop-d7
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: docs-gop-d6
---
## Plan (ngắn)
Gộp Delta đợt 7 vào `docs/current`: ĐÚNG 13 lát điều phối giao, theo thứ tự: fix-cr189-delete-500, cr193-sht-cards, cr193-shell, cr193-partners, cr193-sht-uat, cr193-manual-layout, cr194-txt-view, cr194-partner-media, cr195-dialog, cr195-postcard-mobile, cr195-image-cache, cr195-audience-picker, fix-contracts-schema-grant. Không làm lát nào khác (kể cả «không đổi hành vi», cr196-*, cr197-*, cr198-*, lát đã áp d1–d6 chưa archive). Cuối đợt có phần tổng hợp mục mở d1–d7 để gộp CR-196.

## Làm
Đã áp + archive (`--dot gop-2026-12-01-d7`), 12 lát: các lát trên trừ cr194-txt-view. `openspec:check` trước khi áp: 12 xanh, 1 đỏ.

Đã ÁP nhưng GIỮ «chưa gộp» (1) vì `openspec:check` đỏ chỉ do liên kết `[test:]` (2 Kịch bản đã đánh `⚠ Test:`). KHÔNG áp lại; chỉ archive sau khi sửa liên kết:
| Lát | Lỗi |
|---|---|
| cr194-txt-view | `text-head.test.ts` và `viewer-kind.test.ts` (thư mục `components/shared/file-viewer/`) không tồn tại |

File `docs/current` MỚI (8): `admin/to-chuc-xoa-phong-hub-gia.md`, `sht/chi-tiet-hop-dong-bo-cuc.md`, `sht/chi-tiet-hd-nhap-tay-bo-cuc.md`, `sht/doi-tac-yeu-cau-cho-duyet.md`, `sht/cr193-uat-ui.md`, `sht/xem-tep.md`, `web/scroll-hop-thoai.md`, `community/bang-tin.md`. Thêm mục «Delta gộp 2026-12-01 (đợt gop-2026-12-01-d7)» cuối: `community/hien-thi.md` (hộp Viết bài trên điện thoại, đầu thẻ bài, tệp đính kèm, hộp chọn công ty, hàng loại bài), `web/giao-dien-chung.md` (hộp thoại nền trắng), `platform/giao-dich-db.md` (câu chuẩn bị không chạm schema gói). Sửa tại chỗ: `community/hien-thi.md` «Tải tệp đính kèm theo quyền xem bài» (+1 dòng CR-195, +5 Kịch bản); `pack-contracts/tai-lieu-kem.md` thêm `⚠ Đã đổi tiếp` vào Kịch bản «chỉ ảnh raster, PDF, .docx xem được» (nay cả .txt/.csv/.md/.log; code `file-viewer/TextPane.tsx`). Các Yêu cầu MODIFIED mà tiêu đề chưa có trong docs/current được thêm như mục mới. `current/README.md` + `docs/INDEX.md` thêm 1 dòng.

## Không làm / Chạm
Không sửa code/test/`CLAUDE.md`/STATE/TECH-DEBT/CODEMAP/PRODUCTION-NOTES/RELEASES. Chạm `docs/current/**`, `docs/INDEX.md`, `tasks.md` các lát (chỉ dòng trạng thái).

## Test tối thiểu
`openspec:check <lát>` chạy TRƯỚC khi áp; `openspec:check docs-gop-d7`; `openspec:pending` không còn 12 lát đã archive.

## Quyết định trong lúc làm
- **Kịch bản bị xoá: 0.** Không có khối REMOVED. Dòng bị đổi duy nhất trong `git diff -- docs/current | grep -E '^-'`: Kịch bản `pack-contracts/tai-lieu-kem.md` «chọn kiểu xem thì chỉ ảnh raster, PDF, .docx xem được» (chỉ thêm hậu tố `⚠ Đã đổi tiếp`, nguyên văn giữ).
- **Luật quyền / riêng tư (không bị thay, nhưng mục mới đụng tới):** cr194-partner-media mở xem ảnh/tệp cho công ty đã kết nối nhưng giữ luật 404: `docs/current/community/bang-tin.md:6` «Không thấy bài ⇒ tải tệp 404 giống hệt. Chỉ xem/tải, không sửa/gỡ» và `:8` «khi bài không cho B thấy thì không có bài và tệp 404». Luật cũ «đối tác không thấy bài ⇒ 404; chủ quản thấy bài đối tác» ở `community/hien-thi.md:158` vẫn còn nguyên. cr195-image-cache giữ 404 không cache và ca người được giao: `community/hien-thi.md:164` «khi người được giao không phải người tạo hoặc tệp ngoài tầm nhìn thì 404 không cache». Cache là `private, max-age=86400` (`file.rules.ts:116`), không `public`.
- **Lệch spec ↔ code: 0.** Grep có trong code: `DOWNLOAD_CACHE_CONTROL = "private, max-age=86400"` (`hub-api/.../community/domain/file.rules.ts:116`), `PACK_SCHEMAS` (`packages/db/src/prepare-spread.ts`), `TextPane.tsx`. Chưa Grep: ngưỡng 80 tệp/64 MB, cột 360px/460px, zoom 0.85.
- **Chưa rõ mới (1):** `community/hien-thi.md:289` «bài Đối tác không có ô bình luận» (cr191-feed-ui, d6) mâu thuẫn `community/ai-thay-bai-ket-noi.md:51` (người công ty kết nối bình luận được bài đối tác) và `community/hien-thi.md:320`. Đã đặt dấu `⚠ Chưa rõ` tại `:289`; đợt này không có lát trả lời.
- **Chờ gộp mới: 0** (không có dấu `⚠ Chờ gộp` nào trỏ tới lát của đợt này).

## Tổng hợp mục mở d1–d7 (đọc từ `docs/current`, để gộp CR-196)
**Chờ gộp (5):**
1. `engine/quy-trinh-3-cong-ty.md:7` — cr159-flows-chain (chuỗi duyệt 3 công ty có thể đổi).
2. `engine/quy-trinh-cr127.md:50` — cr159-flows-chain (nhắc `starter_head`).
3. `pack-contracts/tin-nhan.md:107` — cr148-messages (danh bạ/tin nhắn, mục «Cột trái liệt kê «Nhóm» và «Thành viên»»).
4. `sht/cai-dat-va-quyen.md:193` — cr196-a13-company-shell (menu có nhóm CÔNG TY, đổi số mục; e2e `shell.n1.ts` còn «8 mục»).
5. `sht/cai-dat-va-quyen.md:194` — cr196-a13-company-shell (cùng lý do, Kịch bản «menu desktop đúng thứ tự nhãn»).

**Lệch (4):**
6. `community/hien-thi.md:113` — `⚠ Lệch code`: `PostCard.tsx` chưa có nút «Xem» cho bài đã lưu báo giá (Chưa rõ #7).
7. `engine/thu-vien-quy-trinh.md:147` — `⚠ Lệch code`: mục chỉ đọc «Được platform gán» không còn trong `apps/admin-web/src`.
8. `engine/thu-vien-quy-trinh.md:159` — `⚠ Lệch code`: nhãn «Platform cung cấp» / khối Quy trình trong thẻ app không còn tìm thấy.
9. `pack-contracts/tin-nhan.md:73` — `⚠ Lệch spec`: «Tin nhắn sau «Yêu cầu»» lỗi thời vì CR-167 gỡ mục «Yêu cầu».

**Chưa rõ có dấu trong docs/current (1 mới + 12 mục từ trước, đợt gộp không thêm):**
10. `community/hien-thi.md:289` — xem trên (bình luận bài Đối tác).
11. Mục `## Chưa rõ` gốc (BA): `community/hien-thi.md:143` (8 dòng), `community/nghiep-vu.md:126` (10), `admin/ghi-chu.md:11` (5), `engine/flow-engine.md:93` (5), `engine/quy-trinh-cr127.md:42` (2), `sht/cai-dat-va-quyen.md:56` (4), `sht/chung-tu.md:56` (79), `sht/doi-tac-uy-tin.md:39` (4), `sht/duyet-ky-so.md:80` (7), `sht/mot-moc-kho-cong-no.md:40` (4), `sht/phap-ly-va-can-xu-ly.md:27` (2), `sht/sp-va-gia.md:14` (2). Mỗi mục một dòng ở đây vì không thuộc Delta nào của d1–d7.
12. 88 dấu `⚠ Test:` (liên kết `[test:]` mất tiêu đề/tệp), nhiều nhất: `pack-contracts/tin-nhan.md` (12), `community/hien-thi.md` (10), `sht/cai-dat-va-quyen.md` (8), `pack-contracts/ky-tren-tai-lieu.md` (7), `admin/to-chuc-so-do-giao-dien.md` (7). Lệnh liệt kê: `grep -rn "⚠ Test:" docs/current`.

**Chưa rõ chỉ nằm trong `tasks.md` d5/d6, chưa có dấu riêng trong docs/current (4, kèm vị trí để đối chiếu):**
13. Kịch bản/Yêu cầu: `community/ai-thay-bai-ket-noi.md` + code `apps/hub-api/src/modules/packs/community/adapters/comments.routes.ts:73` — API tạo bình luận còn nhận `mentions` (nhắc công ty), spec chỉ nói bình luận cũ chỉ đọc (d5, d6 giữ nguyên).
14. `hub/chu-ky.md:14` (Kịch bản «bật nhiều dòng thì thứ tự là Họ tên · Chức danh · Ngày · Giờ» đã thêm `⚠ Đã đổi tiếp`) và `hub/chu-ky.md:13`, `web/cai-dat-chu-ky.md`: chưa rà hết chỗ còn nhắc caption công ty chọn (cr188-sign-caption-stamp).
15. `pack-contracts/ky-tren-tai-lieu.md:222` «Kiểm tra tệp» (cr182-annex-verify) cùng tồn tại với `pack-contracts/kiem-tra-tep.md` (cr188-verify-file-all): chưa quyết hợp nhất.
16. Lát pending cùng file chưa đối chiếu: `cr196-visibility` (`sht/cai-dat-va-quyen.md`), `cr198-post-author` (`community/nghiep-vu.md`, `community/ai-thay-bai-ket-noi.md`), `cr191-*` còn lại và các lát `cr196-*`/`cr197-*`/`cr198-*`.

**Lát d1–d7 đã áp nhưng chưa archive vì liên kết test:** 7 (d4) + 4 (d5: cr182-annex-verify, fix-cr182-ui, cr186-composer, cr186-comment-mention) + 8 (d6: cr187-avatar-rules, cr187-pw-and-discover, cr187-community-ui, cr189-org-members-tab, cr191-feed-ui, cr190-msg-list-ui, cr189-admin-org-ui, fix-cr190-group-open) + 1 (d7: cr194-txt-view), cộng các lát chưa gộp của d1–d3 (xem `openspec:pending`).

- Điều phối soát: mục «Chưa rõ» về ô bình luận của bài «Đối tác» (`community/hien-thi.md:289`) đã rõ: BR-191-12 ở `cr191-cross-comment/tasks.md:17`, `:34` thay luật của cr191-feed-ui. Trong bảng tổng hợp, mục này coi như đã đóng.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d10)

Không thay đổi hành vi (lý do: chỉ gộp tài liệu Delta vào docs/current, không đổi code)

## Việc còn lại
- cr194-txt-view: sửa liên kết test rồi archive, KHÔNG áp Delta lần hai.
- Các lát từ 2026-11-20T07:10 (cr193-feed…) không đổi hành vi chưa archive; lát mới hơn (cr196-*, cr197-*, cr198-*) thuộc đợt sau/CR-196.
