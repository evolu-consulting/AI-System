---
id: docs-gop-d4
lát: docs-gop-d4
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: docs-gop-d3
---
## Plan (ngắn)
Gộp Delta đợt 4 vào `docs/current`: 11 lát ngày 2026-11-17 (đúng dự kiến) + 22 lát đầu của 2026-11-18 (cả ngày 48 lát), sắp theo `%cI`, cùng `%cI` theo tên. **Lát cuối đã làm: `cr182-roles` (2026-11-18T12:08:22).** Đợt sau bắt đầu từ `cr182-assign` (12:37:30), rồi `cr182-annex-verify` (12:49:20)… Không đụng 23 lát d1–d3 còn «chưa gộp».

## Làm
Đã gộp + archive (`--dot gop-2026-12-01-d4`), 26 lát theo thứ tự thời gian:
s11a-sign-geom, s7-sign-stamp, s6-sign-db, s11b-sign-canvas, s1-sig-db, s12-sign-modes, s4-sig-gate, s5-sig-settings, s14-sign-viewer, s13-sign-contract-ui, fix-cr181-web, fix-cr181-be, fix-cr181-routes, fix-cr181-mysig, fix-cr181-approver, fix-cr181-save, fix-cr181-ui, fix-cr181-uat, fix-cr181-uat2, fix-cr181-menu, cr184-flow, cr184-deleg, cr182-fan, cr184-deleg2, cr184-deleg3, cr182-roles.

Đã ÁP vào `docs/current` nhưng GIỮ «chưa gộp» (7) vì `openspec:check` đỏ chỉ do liên kết `[test:]` của chính lát (đã đánh `⚠ Test:` tại Kịch bản). KHÔNG áp lại; chỉ archive sau khi sửa liên kết test:
| Lát | Lỗi |
|---|---|
| s3-sig-create | `my-signature.test.tsx` mất tiêu đề «thứ tự Họ tên · Chức danh · Ngày · Giờ» |
| s8-sign-api | `sign.rules.test.ts` mất tiêu đề «captionText» |
| s2-sig-api | `signatures.routes.int.test.ts` mất tiêu đề «PNG > 200 KiB ⇒ 413, …» (fix-cr181-be đã đổi tiêu đề thêm «khai kích thước > 2000×1000 ⇒ 422») |
| s9-sign-flow | `sign-flow.int.test.ts` mất «D3/C4 · bước Ký ondoc xong khi đủ ô Bên A…» |
| s10-sign-record | `ApprovalRecord.sign.test.tsx` mất «hiện ảnh chữ ký đã in ngay trong dòng của người ký» |
| cr184-connect | `cr184-settings.cw.ts` mất «CR-184 · Kết nối chỉ còn…» |
| cr184-avatar | `OwnerRow.test.tsx` mất «có quyền ghi: nút mở danh sách…»; `SignersStrip.test.tsx` mất «nhóm: một avatar mỗi thành viên…» |

File `docs/current` MỚI (7): `pack-contracts/ky-tren-tai-lieu.md` (215 dòng, gộp 8 lát), `pack-contracts/ky-tren-tai-lieu-loi.md`, `hub/chu-ky.md`, `sht/cai-dat-chu-ky-bat-tren-tai-lieu.md`, `web/cai-dat-chu-ky.md`, `contracts/chi-tiet-hop-dong.md`, và `sht/duyet-ky-so-ky-tren-tai-lieu.md` (tách khỏi `duyet-ky-so.md` vì 407 dòng; mục cũ để một dòng trỏ). Các khối `ADDED docs/current/<file>` trong Delta được đọc là `<file>` trong `docs/current`. Sửa tại chỗ: `tai-lieu-kem.md` «Một khối «Tài liệu kèm»…» (giữ mô tả + mọi Kịch bản, nối câu về tệp chính/cột Cần ký), `duyet-ky-so.md` «Người duyệt chỉ thấy Duyệt · Trả lại sửa · Từ chối» (mô tả cũ là tập con của mô tả mới ⇒ thay; giữ 2 Kịch bản cũ, thêm Kịch bản mới). Còn lại thêm mục «Delta gộp 2026-12-01 (đợt gop-2026-12-01-d4)» cuối file. `docs/current/README.md` + `docs/INDEX.md` thêm 1 dòng.

## Việc phụ theo điều phối (bỏ «Chưa rõ» của d3)
`web/web-hop-nhat.md` «Đầu trang HĐ nháp gọn» và `web/hop-dong-review.md` «Nháp lần đầu luôn có «Gửi duyệt»…» nay ghi cùng một điều kiện và trỏ sang nhau: khi nháp lần đầu không còn nút chính nào, có `pageConfirmWhy` ⇒ «Gửi duyệt» là nút chính nhưng khoá kèm lý do, «Lưu nháp» xuống menu; không có `pageConfirmWhy` ⇒ «Lưu nháp» là nút chính, menu còn «Huỷ». Dấu «⚠ Chưa rõ» đã gỡ; cả hai Kịch bản và `[test: …]` giữ nguyên (chỉ thêm điều kiện «không có lý do khoá để nêu» vào chữ của Kịch bản web-hop-nhat). Bằng chứng: `head-rule.ts:236-247`, `head-rule.test.ts:194` (ca `sticky`) và `:242` (ca `no_flow`).

## Không làm / Chạm
Không sửa code/test/STATE/TECH-DEBT/CODEMAP/PRODUCTION-NOTES/RELEASES. Chạm `docs/current/**`, `docs/INDEX.md`, `tasks.md` các lát (chỉ dòng trạng thái).

## Test tối thiểu
`openspec:check <lát>` chạy TRƯỚC khi áp từng lát (33 lát: 26 xanh, 7 đỏ chỉ vì liên kết test); `openspec:check docs-gop-d4`; `openspec:pending` không còn 26 lát trên.

## Quyết định trong lúc làm
- **Dòng bị xoá (đọc lại toàn bộ `git diff -- docs/current | grep -E '^-'`): 0 Kịch bản bị xoá.** Chỉ có: 2 dòng tiêu đề Yêu cầu viết lại kèm `(nguồn: …)`; mô tả cũ «Người duyệt chỉ thấy…» thay bằng mô tả mới chứa nguyên văn câu cũ; 2 dòng «⚠ Chờ gộp» cũ viết lại; 1 dòng mô tả `hop-dong-review.md` và 1 Kịch bản `web-hop-nhat.md` được sửa chữ (nêu trên).
- Gỡ dấu «Chờ gộp» của d1/d2 cho lát nay nằm trong đợt: `cr184-connect`, `s5-sig-settings` ở `sht/cai-dat-va-quyen.md` (2 chỗ, còn lại `cr185-settings`). Thêm 2 dòng «⚠ Đã đổi tiếp»: mục «Tab «Kết nối»» (d2) trỏ sang cr184-connect (ký số qua nhà cung cấp chuyển sang Cài đặt › Chữ ký) và mục «liệt kê MỌI quy trình» (d2) trỏ sang cr184-flow (danh sách thẻ nay là ô chọn «Quy trình»).
- **Lát nói đã GỠ/chuyển:** cr184-connect «Ký số qua nhà cung cấp (công tắc, nhà cung cấp mặc định, ảnh thư mời) nằm ở Cài đặt › Chữ ký» — bằng chứng: `settings/components/SignaturePane.tsx:17,174` dựng `EsignSetting` của `contract-esign`. cr184-flow «Câu «các bước dưới đây là những bước có thể chạy» bỏ» — bằng chứng: Grep chuỗi đó trong `apps`, `packages` không còn. cr184-deleg «loại «Ký hợp đồng» thay «Ký số»» và cr184-deleg2 (form uỷ quyền một câu): mục cr184-deleg giữ, thêm `⚠` trỏ sang cr184-deleg2 cho bố cục form (không xoá Kịch bản nào).
- **Chờ gộp (⚠ ghi tại mục):** `cr185-settings` (Tab «Kết nối» còn lại); `cr159-flows-chain`, `cr182-seed` (chuỗi duyệt 3 công ty; ghi từ d2).
- **Lệch spec ↔ code: 0.** Grep có trong code: `SIGN_REQUIRED`, `SIGN_OUTSIDE_PAGE`, `ONDOC_NOT_ENABLED`, `SIGNATURE_IMAGE_TOO_LARGE`, `signature_for_stamp`, `DELEGATE_NOT_SIGNER`, `role_assign`, `SIGN_NOT_PDF`, `SIGN_ON_DOC_OFF`, `signedFilesInRun`, `SIGN_PDF_ENCRYPTED`, `SIGN_TOO_MANY_PAGES`, `DIGITAL_SIGN_NOT_ENABLED`, `SIGNATURE_FORBIDDEN`, proxy `/me/signature` ở `rsbuild.config.ts:49`. Chưa đọc từng dòng logic. **Chưa rõ: 0.**

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d10)

Không thay đổi hành vi (lý do: chỉ gộp tài liệu Delta vào docs/current, không đổi code)

## Việc còn lại
- 7 lát «chưa gộp» ở bảng trên: sửa liên kết test rồi archive, KHÔNG áp Delta lần hai.
- Đợt sau: bắt đầu từ `cr182-assign` (2026-11-18T12:37:30) đến hết ngày 18/11 (26 lát còn lại).
