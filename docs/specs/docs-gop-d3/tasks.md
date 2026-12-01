---
id: docs-gop-d3
lát: docs-gop-d3
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: docs-gop-d2
---
## Plan (ngắn)
Gộp Delta đợt 3 vào `docs/current`: lát đổi nội dung có `tasks.md` thêm lần đầu 2026-11-15…16, sắp theo `%cI` (hai lát cùng giây 18:45:26, fix-ai-unready-msg và fix-extract-save, xếp theo tên). Số lát **28** (dự kiến 26; chênh vì `chore-env-cleanup` REMOVED và `fix-draft-submit` cũng là lát đổi nội dung). Không đụng 16 lát d1/d2 còn «chưa gộp».

## Làm
Đã gộp + archive (`--dot gop-2026-12-01-d3`), 21 lát theo thứ tự thời gian:
onboard-groups, cr163-button-gap, cr164-attach-layout, fix-draft-submit, cr165-tenant-flows, cr168-contract-layout, cr165b-recv-owner, chore-env-cleanup, onboard-complete, fix-plink-loop, fix-ai-unready-msg, fix-extract-save, cr170-approve-evidence-ux, cr171-kinds-fix, cr173-attach-redesign, cr174-skipped-steps, fix-return-reason, diag-s12-s18, fix-stale-resubmit, tenant-connect, fix-community-delete.

Đã ÁP vào `docs/current` nhưng GIỮ «chưa gộp» (7) vì `openspec:check` đỏ chỉ do liên kết `[test:]` của chính lát (đã đánh `⚠ Test:` tại Kịch bản). KHÔNG áp lại; chỉ archive sau khi sửa liên kết test:
| Lát | Lỗi |
|---|---|
| CR-161 | 26 liên kết: `partners/cc-chat-db.int.test.ts`, `connect/connect.chat.routes.int.test.ts` không tồn tại (chat bị CR-169 gỡ); `e2e/cr161/ket-noi-cong-ty.spec.ts` mất tiêu đề J3, J3b, J4, J4b, J5, J6, J7; `connect.perf.int.test.ts` mất «perf kết nối + trò chuyện»; `connect.routes.int.test.ts` mất «R10 bài công khai» |
| fix-int-batch | `tenant-purge.partner.int.test.ts` mất 3 tiêu đề («CR-161 · trò chuyện», «GỘP luồng», «tệp trò chuyện của A») |
| cr167-drop-requests | `nav.test.ts` tiêu đề nay «… đủ 8 + 2 mục»; `shell.n1.ts` nay «menu chính 8 mục» |
| cr166-ui-fix | `02-contracts-pages.deployed.ts` mất tiêu đề «Mình giữ hẹn…»; `components/shared/pop-menu.test.ts` không tồn tại |
| CR-169 | `e2e/cr169/tin-nhan-cong-ty.spec.ts` mất tiêu đề «CR169-J5» (2 dòng) |
| cr172-ui-align | `composer.cm.ts` mất «CR172 · ô đăng bài thẳng mép…»; `tin-nhan-cong-ty.spec.ts` mất CR169-J3, CR172-J1 |
| cr175-dialog-scroll | `dialog.test.tsx` mất tiêu đề «bốn bản chép dialog cùng khung…» |

File `docs/current` MỚI (3): `ui/khoang-cach-nut.md`, `sht/trang-doi-tac.md`, `sht/duyet-ky-so-the-duyet.md` (tách khỏi `duyet-ky-so.md` vì vượt 400 dòng; mục cũ để một dòng trỏ); không tạo `sht/tro-chuyen-cong-ty.md` (xem dưới). Sửa tại chỗ (giữ mọi Kịch bản cũ trừ ghi chú dưới): `sht/onboarding-cong-ty.md` «Quản trị công ty đầu tiên…» (nối mô tả yaml), `community/hien-thi.md` «Ảnh trong bài dạng lưới…», `sht/chung-tu.md` «Lý do không đọc được hợp đồng» (hợp mô tả của 2 lát cùng giây). Còn lại thêm mục «Delta gộp 2026-12-01 (đợt gop-2026-12-01-d3)» cuối file. Sổ `docs/current/README.md` + `docs/INDEX.md` có thêm 1 dòng.

## Không làm / Chạm
Không sửa code/test/STATE/TECH-DEBT/CODEMAP/PRODUCTION-NOTES/RELEASES. Chạm `docs/current/**`, `docs/current/README.md`, `docs/INDEX.md`, `tasks.md` các lát (chỉ dòng trạng thái).

## Test tối thiểu
`openspec:check <lát>` chạy TRƯỚC khi áp từng lát (28 lát: 21 xanh, 7 đỏ chỉ vì liên kết test); `openspec:check docs-gop-d3`; `openspec:pending` không còn 21 lát trên (272 dòng còn lại).

## Quyết định trong lúc làm
**Kịch bản/luật cũ bị xoá (đọc lại toàn bộ `git diff -- docs/current | grep -E '^-'`): 4 Kịch bản + 1 Yêu cầu.**
- `community/hien-thi.md` «Ảnh trong bài dạng lưới…» (cr164-attach-layout, mô tả mới: 1·2·3·lưới 2×2, «+N» từ 5 ảnh): (1) «4 ảnh ⇒ 3 ô, ô cuối «+1»» → «bài có 1, 2, 3, 4 hoặc 7 ảnh thì bố cục…, 7 ảnh hiện 4 ô, ô cuối «+3»»; (2) «đăng 4 ảnh, bấm mở hộp phóng to, Esc đóng» → «khi đăng 5 ảnh thì thấy 4 ô và «+1»…». Giữ «Ảnh sau đi vòng tròn» và câu «ảnh chỉ tải khi cuộn tới».
- `deploy/cr118-rollout.md`: Yêu cầu «UW-DEP-02 UAT web gộp trên host prod cô lập khỏi prod» và 2 Kịch bản của nó bị gỡ theo REMOVED của chore-env-cleanup (kit `deploy/stg-cr118/` đã xoá). Không có Yêu cầu thay thế.
- Dòng sửa (không xoá nội dung): thêm `⚠` vào 2 Kịch bản — tin-nhan.md «menu «Tin nhắn» sau «Yêu cầu»» (Lệch spec: cr167 gỡ «Yêu cầu» khỏi menu, Delta cr167 không sửa mục này) và web-hop-nhat.md «không gửi duyệt được ⇒ Lưu nháp là nút chính» (Chưa rõ, xem dưới).
- Gộp trong cùng đợt, không vào `docs/current`: CR-161 ADDED `sht/tro-chuyen-cong-ty.md` («Trò chuyện giữa hai công ty đã kết nối») — CR-169 (lát 3b) «Gỡ hẳn trò chuyện CR-161» (routes `connect/**/chat*`, hàm `cc_thread_*` đã DROP; Glob xác nhận không còn `connect.chat.*`) và thay bằng Tin nhắn 1-1 (`tin-nhan.md` «Nhắn 1-1 với người của công ty đã kết nối»), nên không tạo file. Kịch bản CR-161 «Dung mở tab Bảng tin của NitiGroup…» → «nhân viên thường xem bài công ty đã kết nối thì 200 bản đã che» (CR-169). 3 dòng ghi chú «(lát 8)» của CR-161 (tab chat/feed, `/connect/files`, chưa đọc ở khối kết nối) bỏ vì CR-169 gỡ cả ba. Các Yêu cầu CR-161 «Lời mời kết nối độc lập», «Chỉ người Toàn quyền thao tác kết nối» giữ nguyên; «Ngắt kết nối» và «Công ty đã kết nối xem bài công khai của nhau» là một mục hợp CR-161 + CR-169 (mô tả cộng dồn).
- Không xoá: các ghi chú «(lát N)» của CR-169 (perf chưa đạt ngưỡng, hướng tối ưu `pmsg_view`) giữ nguyên ở `sht/trang-doi-tac.md`; chúng ghi số đo thật, không phải luật.

**Chờ gộp (⚠ ghi tại mục):** `cr196-a13-company-shell` (2 Kịch bản menu ở `cai-dat-va-quyen.md`: Delta cr167 «7 mục», code/test nay 8 và nhóm CÔNG TY); `tin-nhan-giao-dien.md` (CR-178/179, đã hiện hành) thắng «Xem Bảng tin công ty kết nối trong Tin nhắn» (không còn nút «Bảng tin <Công ty>»).
Không còn dấu «Chờ gộp» nào của d1/d2 cần gỡ (không lát nào trong d3 nằm trong các ghi chú đó).

**Chưa rõ (1):** `web/web-hop-nhat.md` «Đầu trang HĐ nháp gọn» (d1, cr135a) nói «không gửi duyệt được ⇒ Lưu nháp là nút chính» còn `web/hop-dong-review.md` «Nháp lần đầu luôn có Gửi duyệt hoặc lý do» (fix-draft-submit, d3) nói «Gửi duyệt» vẫn là nút chính nhưng khoá. Cả hai test còn trong `head-rule.test.ts` (`:194` ca `sticky`, `:242` ca `no_flow`) nên có thể là hai ca khác nhau; cần người dùng chốt.
**Lệch spec ↔ code (0).** Lệch spec ↔ spec: 1 (tin-nhan.md, «sau «Yêu cầu»», nêu ở trên). Grep code có: `accept_reverse`, `MSG_NOT_CONNECTED`, `CONTRACT_LOCKED`, `AGENT_UNAVAILABLE`, `CONTRACT_STALE`, `pmsg_inbox`, `PACK_FORBIDDEN`, `pmsg-files-sweep`, `check-button-gap`, `tenant-connect`, `pack_role`, dialog `max-h-[90vh]`. Chưa đọc từng dòng logic.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d10)

Không thay đổi hành vi (lý do: chỉ gộp tài liệu Delta vào docs/current, không đổi code)

## Việc còn lại
- 7 lát «chưa gộp» ở bảng trên: sửa liên kết test rồi archive, KHÔNG áp Delta lần hai (CR-161 nên archive cùng CR-169 vì test chat đã gỡ).
- Chốt «Chưa rõ» và «Lệch spec» ở trên.
- Đợt sau: lát từ 2026-11-17.
