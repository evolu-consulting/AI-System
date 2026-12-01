---
id: docs-link-fix
lát: docs-link-fix
cr: CR-196
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Sửa liên kết `[test: …]` hỏng của 47 lát đã áp vào `docs/current` ở đợt d1–d8 nhưng chưa archive (xem bảng «chưa archive» của `docs-gop-d4…d8/tasks.md`). Không áp Delta lần hai. Không đụng `cr195-postcard-e2e`, `fix-cr181-signstep`, `docs-gop-*`.

## Làm
Kết quả: 101 liên kết (dòng Kịch bản) sửa: **a 46** (test tương đương, đổi đường dẫn/tiêu đề), **b 46** (luật đã bị lát mới hơn thay, ghi `thủ công — luật đã được <lát> thay`), **c 9** (luật còn chạy, test gốc đã gỡ), **d 0**. 47/47 lát `openspec:check` xanh và đã `openspec:archive --dot gop-2026-12-01-link`. `⚠ Test:` trong `docs/current`: 92 → 0. 94 dòng `docs/current` đổi; phần chữ trước `[test:` giữ nguyên (đã đối chiếu bằng script).
Lỗi cấu trúc `cr140-purchase`: tiêu đề khối `processes/approve-parallel (lát …)` đổi thành `engine/duyet-cung-luc.md`; tiêu đề test chứa `;` tách thành các mục `path » đoạn` riêng.

## Không làm / Chạm
Không sửa code/test/`CLAUDE.md`/STATE/TECH-DEBT/CODEMAP/…; chạm `docs/current/**` (chỉ phần `[test: …]` và dấu) và `docs/specs/*/tasks.md`. Không chạy test: «bằng chứng» là Grep/đọc tiêu đề và thân test ở các ca a; ca b dựa vào commit/tiêu đề test mới, chưa đọc từng thân test.

## Test tối thiểu
`bun run openspec:check docs-link-fix` · `openspec:pending` không còn 47 lát · `git diff --name-only 5eda36943 HEAD` chỉ `docs/current/**`, `docs/specs/*/tasks.md`.

## Quyết định trong lúc làm
- Ca b: Kịch bản cũ trong `docs/current` GIỮ nguyên văn, chỉ thêm `⚠ Đã đổi tiếp (<lát>)` (không gỡ vì chưa trỏ được `file:dòng` của Kịch bản mới thay thế). **Kịch bản đã gỡ theo (b): 0.**
- CR-161 134–137: tab «Trò chuyện» CR-161 đã gỡ ở CR-169 (44fdd5027) nhưng hành vi (gửi idempotent, cách ly, chỉ đọc sau ngắt) được `pmsg-partner-api.int.test.ts` kiểm ⇒ xếp a; riêng 138 (100.000 tin) xếp b. Các Kịch bản này không có trong `docs/current`.
- Ca xếp b theo suy luận từ tiêu đề test mới/commit, người soát nên xem lại: cr148 17–24 và chat-directory 9, 11 (CR-190, aafd63ee4), cr189-org-members-tab 42–51 (CR-196 A17/A18), cr186-composer 40/46 và cr186-comment-mention 42 (gán CR-193 qua `cr191-feed-ui.cm.ts:184`).
- Ca a nới lỏng, người soát nên xem lại: cr134-ui:40 (test nay «không title trần» so với luật «kèm tooltip»), cr166-ui-fix:38, s8-sign-api:87, s2-sig-api:63, cr182-annex-verify:43, fix-cr190-group-open:31.

### Lệch spec ↔ code / tài liệu
- `docs/current/admin/gac-khu-vuc.md:6,10` nói người đã nghỉ gọi thì bị 403, test `area-guard.int.test.ts:159` khẳng định 401 (commit 4d9b82679). Câu luật chưa sửa (ngoài phạm vi).
- cr166-ui-fix:38 spec ghi vùng «Mình giữ hẹn với đối tác này», e2e dùng nhãn «Mình giữ hẹn với các đối tác» (`e2e/deployed/02-contracts-pages.deployed.ts:182`).

## Thiếu test (loại c)
| Luật | `docs/current` file:dòng | Quyền / RLS / dữ liệu khách? |
|---|---|---|
| Sơ đồ tổ chức admin: thêm phòng, đổi tên, ⋯ 4 thao tác, kéo thả, điện thoại, xoá phòng + Hoàn tác (7 Kịch bản) | `admin/to-chuc-so-do-giao-dien.md:7,12,16,17,22,23,27` | Không đụng quyền/RLS; thao tác ghi cấu trúc phòng ban của công ty khách (hoàn tác = ghi lại). e2e gốc `e2e/cr189-admin-org-ui.spec.ts` gỡ ở cfc62111a |
| Menu «⋯» lật lên khi gần mép dưới | `contracts/partner-pick.md:14` | Không. `pop-menu.test.ts` gỡ ở 3adff737b; hành vi nay do `collisionPadding` của Radix (`pop-menu.tsx:68`) |
| Hồ sơ duyệt hiện ảnh chữ ký thẳng trong dòng | `sht/duyet-ky-so-ky-tren-tai-lieu.md:21` | Có liên quan dữ liệu khách (ảnh chữ ký người ký); luật quyền xem ảnh có test riêng ở `approval-record.sign.test.ts`. Test SSR đổi ở 7af593b1e, chưa tìm thấy e2e |

## Bảng liên kết (lát · dòng tasks.md · loại · cũ → mới · bằng chứng)
Ca b/c: nội dung `[test: thủ công — …]` ở cột bằng chứng; ca a: cũ → mới rút gọn.
| Lát | Dòng | Loại | Cũ → mới | Bằng chứng |
|---|---|---|---|---|
| CR-161 | 123 | a | apps/hub-api/src/modules/partners/cc-chat-db.int.t… → apps/hub-api/src/modules/packs/contracts/messages/pmsg-partn… ; e2e/cr161/ket-noi-cong-ty.spec.ts » CR161-J7 · Tiê… → e2e/cr169/tin-nhan-cong-ty.spec.ts » CR169-J8 · Tiên (người … | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| CR-161 | 128 | a | CR161-J6 · Vy (nhân viên NitiGroup): không nút «Tì… → CR161-J6 · CR-191: Vy (nhân viên NitiGroup) | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| CR-161 | 129 | a | CR161-J5 · N2: Thanh (Toàn quyền khác của NitiGrou… → CR161-J5 · N2: Thanh (Toàn quyền khác của NitiGroup, không p… | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| CR-161 | 134 | a | (xem git diff) | test mới: apps/hub-api/src/modules/packs/contracts/messages/pmsg-partner-api.int.test.ts, e2e/cr169/tin-nhan-cong-ty.spec.ts |
| CR-161 | 135 | a | (xem git diff) | test mới: apps/hub-api/src/modules/packs/contracts/messages/pmsg-partner-api.int.test.ts |
| CR-161 | 136 | a | (xem git diff) | test mới: apps/hub-api/src/modules/packs/contracts/messages/pmsg-partner-api.int.test.ts |
| CR-161 | 137 | a | (xem git diff) | test mới: apps/hub-api/src/modules/packs/contracts/messages/pmsg-partner-api.int.test.ts, e2e/cr169/tin-nhan-cong-ty.spec.ts |
| CR-161 | 138 | b | - | luật đã được CR-169 lát 3b thay (trò chuyện CR-161 đã gỡ; số đo trang tin ở docs/current/sht/trang-doi-tac.md:23) |
| CR-161 | 143 | a | (xem git diff) | test mới: apps/hub-api/src/modules/packs/community/adapters/connected-posts.int.test.ts |
| CR-161 | 144 | a | apps/hub-api/src/modules/packs/contracts/connect/c… → apps/hub-api/src/modules/packs/community/adapters/connected-… | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| CR-161 | 145 | a | apps/hub-api/src/modules/packs/contracts/connect/c… → apps/hub-api/src/modules/packs/community/adapters/connected-… | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| CR-169 | 131 | b | - | luật đã được CR-191 thay (gỡ «Bảng tin công ty», bài công ty kết nối nằm ở bảng tin gộp) |
| CR-169 | 146 | b | - | luật đã được CR-191 thay (đường /connect/posts đã gỡ, bài công ty kết nối nằm ở bảng tin gộp) |
| cr136-msg-ux | 34 | a | apps/workspace-web/src/features/messages/lib/ → packages/messages-web/src/lib/ | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| cr136-msg-ux | 35 | a | apps/workspace-web/src/features/messages/lib/ → packages/messages-web/src/lib/ | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| cr136-msg-ux | 36 | a | apps/workspace-web/src/features/messages/lib/ → packages/messages-web/src/lib/ | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| cr148-messages | 13 | a | apps/workspace-web/src/features/messages/lib/ → packages/messages-web/src/lib/ | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| chat-directory | 9 | b | - | luật đã được cr190-msg-list-ui thay (cột trái là danh bạ nhóm: công ty đối tác, Nhóm chat, Nội bộ; commit aafd63ee4) |
| chat-directory | 11 | b | - | luật đã được cr190-msg-list-ui thay (danh bạ nhóm, chọn người qua «Nhắn tin mới»; commit aafd63ee4) |
| cr134-ui | 40 | a | chuỗi ⇒ title = đủ chuỗi, có truncate → chuỗi ⇒ có truncate, hiện đủ chữ | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| cr140-purchase | 78 | a | (xem git diff) | test mới: apps/hub-api/src/modules/processes/gates/parallel-approve.int.test.ts |
| cr140-purchase | 80 | a | (xem git diff) | test mới: apps/admin-web/src/features/processes/lib/parallel-form.test.ts |
| cr144-evidence-dialog | 16 | b | - | luật đã được cr149-file-preview thay (thêm .docx; viewerKind chuyển sang packages/web-kit/src/viewer-kind.ts) |
| cr146a-flow-list | 24 | b | - | luật đã được CR-185 thay (mục «Kết nối» đã bỏ khỏi Cài đặt, xem packages/i18n/src/settings-paths.test.ts) |
| cr147a-feed-ux | 34 | b | - | luật đã được cr186-composer thay (ô đăng là dòng «Viết bài…» mở hộp thoại soạn, không còn nút thu gọn) |
| cr147a-feed-ux | 37 | b | - | luật đã được cr186-composer thay (hiện 3 bình luận mới nhất thay vì 2) |
| cr147a-feed-ux | 38 | b | - | luật đã được cr186-composer thay (cắt giữ 3 bình luận cuối thay vì 2) |
| cr147c-mention-comments | 27 | b | - | luật đã được cr186-composer thay (bảng tin trả 3 bình luận mới nhất thay vì 2) |
| cr147b-people-profile | 13 | a | apps/workspace-web/src/modules/community/domain/im… → apps/workspace-web/src/shared/image-crop/image.test.ts | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| cr148-messages | 17 | b | - | luật đã được cr190-msg-list-ui thay (danh bạ nhóm theo công ty đối tác, Nhóm chat, Nội bộ; commit aafd63ee4) |
| cr148-messages | 18 | b | - | luật đã được cr190-msg-list-ui thay (danh bạ nhóm theo công ty đối tác, Nhóm chat, Nội bộ; commit aafd63ee4) |
| cr148-messages | 19 | b | - | luật đã được cr190-msg-list-ui thay (mở/thu nhớ trên máy, packages/messages-web/src/lib/collapse.ts) |
| cr148-messages | 20 | b | - | luật đã được cr190-msg-list-ui thay (danh bạ nhóm theo công ty đối tác, Nhóm chat, Nội bộ; commit aafd63ee4) |
| cr148-messages | 24 | b | - | luật đã được cr190-msg-list-ui thay (danh bạ nhóm theo công ty đối tác, Nhóm chat, Nội bộ; commit aafd63ee4) |
| cr149-file-preview | 14 | a | apps/workspace-web/src/components/shared/file-view… → packages/web-kit/src/viewer-kind.test.ts | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| cr160-starter-top-fact | 63 | b | - | luật đã được cr167-drop-requests thay (gỡ phiếu «Đề nghị mua hàng / thanh toán» khỏi quy trình 3 công ty) |
| cr160-starter-top-fact | 65 | b | - | luật đã được cr167-drop-requests thay (gỡ phiếu «Đề nghị mua hàng / thanh toán» khỏi quy trình 3 công ty) |
| cr160-starter-top-fact | 66 | a | preschool: không bước Duyệt nào, Dung ký, có Gửi đ… → preschool: không bước Duyệt nào, Dung ký, có Gửi đối tác, Nh… | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| cr167-drop-requests | 27 | b | - | luật đã được cr196-a13-company-shell thay (menu có nhóm CÔNG TY, 8 mục, xem e2e/N1/shell.n1.ts) |
| cr167-drop-requests | 28 | b | - | luật đã được cr196-a13-company-shell thay (menu có nhóm CÔNG TY đứng đầu, 8 mục, xem e2e/N1/shell.n1.ts) |
| cr172-ui-align | 10 | b | - | luật đã được cr191-feed-ui thay (lọc nằm trong sheet, không còn thanh tab, xem e2e/community-web/composer.cm.ts) |
| cr172-ui-align | 31 | b | - | luật đã được cr190-msg-list-ui thay (danh bạ nhóm thay chip lọc công ty, commit aafd63ee4) |
| cr175-dialog-scroll | 50 | a | bốn bản chép dialog cùng khung: cao tối đa 90vh, c… → bản chép dialog còn lại cùng khung: cao tối đa 90vh, cột fle… | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| cr182-annex-verify | 38 | a | khớp bản đã ký ⇒ HĐ, mã kiểm tra, người ký, bản để… → khớp bản đã ký ⇒ HĐ, loại, mã kiểm tra, người ký, bản để mở | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| cr182-annex-verify | 39 | b | - | luật đã được cr188-verify-file-all thay (tệp gốc chưa ký ⇒ không khớp, Q3) |
| cr182-annex-verify | 41 | b | - | luật đã được cr188-verify-file-all thay (không quyền xem ⇒ chỉ «khớp», che chi tiết) |
| cr182-annex-verify | 43 | a | apps/hub-api/src/modules/packs/contracts/domain/ve… → apps/hub-api/src/modules/packs/contracts/domain/approval-rec… | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| cr182-annex-verify | 44 | b | - | luật đã được cr188-verify-file-all thay (màn kiểm tra tệp hiện nút «Mở hợp đồng», e2e/contracts-web/cr188-verify.cw.ts) |
| cr184-avatar | 34 | a | có quyền ghi: nút mở danh sách mang nhãn «Phụ trác… → có quyền ghi: nút mở danh sách mang nhãn đọc màn hình «Phụ t… | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| cr184-avatar | 40 | a | nhóm: một avatar mỗi thành viên, tooltip liệt kê t… → nhóm: một avatar mỗi thành viên | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| cr184-connect | 30 | a | e2e/contracts-web/cr184-settings.cw.ts » CR-184 · … → e2e/contracts-web/cr184-settings.cw.ts » CR-185 · không còn … | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| cr186-comment-mention | 42 | b | - | luật đã được CR-193 thay (bình luận gõ @ mở danh sách thả gợi ý, không còn hộp Nhắc tên, e2e/community-web/cr191-feed-ui.cm.ts) |
| cr186-composer | 38 | a | ô đăng mở: loại bài là một hàng nút ≥ 44px, không … → hộp «Viết bài…»: loại bài là một hàng nút ≥ 44px, không tràn… | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| cr186-composer | 39 | b | - | luật đã được CR-193 thay (ô đăng bài không dính khi cuộn, e2e/community-web/cr191-feed-ui.cm.ts) |
| cr186-composer | 40 | b | - | luật đã được CR-193 thay (Nhắc tên là danh sách thả «@», không còn hộp có bộ lọc nhóm) |
| cr186-composer | 46 | b | - | luật đã được CR-193 thay (Nhắc tên là danh sách thả «@», không còn lọc nhóm Tất cả · Nội bộ · Đối tác · Khách hàng) |
| cr187-avatar-rules | 35 | a | apps/workspace-web/src/shared/ui/person-avatar.tes… → packages/web-kit/src/ui/avatar-color.test.ts » ổn định: cùng… | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| cr187-avatar-rules | 36 | a | có ảnh ⇒ không dùng màu → có ảnh ⇒ vẽ ảnh, không chữ cái đầu | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| cr187-community-ui | 41 | b | - | luật đã được cr191-feed-ui thay (lọc loại bài nằm trong sheet, không còn hàng tab, e2e/community-web/cr187-ui.cm.ts) |
| cr187-pw-and-discover | 44 | b | - | luật đã được CR-191 thay (BR-187-5: vai khác quản trị Sổ Hợp Tác thấy công tắc khoá kèm lý do) |
| cr187-pw-and-discover | 46 | b | - | luật đã được CR-191 thay (BR-187-5: công tắc do quản trị Sổ Hợp Tác đổi, e2e/contracts-web/cr187-discover.cw.ts) |
| cr189-admin-org-ui | 43 | c | - | test gốc e2e/cr189-admin-org-ui.spec.ts đã bị gỡ ở cfc62111a, chưa có test tự động |
| cr189-admin-org-ui | 48 | c | - | test gốc e2e/cr189-admin-org-ui.spec.ts đã bị gỡ ở cfc62111a, chưa có test tự động |
| cr189-admin-org-ui | 52 | c | - | test gốc e2e/cr189-admin-org-ui.spec.ts đã bị gỡ ở cfc62111a, chưa có test tự động |
| cr189-admin-org-ui | 53 | c | - | test gốc e2e/cr189-admin-org-ui.spec.ts đã bị gỡ ở cfc62111a, chưa có test tự động |
| cr189-admin-org-ui | 58 | c | - | test gốc e2e/cr189-admin-org-ui.spec.ts đã bị gỡ ở cfc62111a, chưa có test tự động |
| cr189-admin-org-ui | 59 | c | - | test gốc e2e/cr189-admin-org-ui.spec.ts đã bị gỡ ở cfc62111a, chưa có test tự động |
| cr189-admin-org-ui | 63 | c | - | test gốc e2e/cr189-admin-org-ui.spec.ts đã bị gỡ ở cfc62111a, chưa có test tự động |
| cr189-org-members-tab | 42 | b | - | luật đã được cr196-a18-e2e thay (tuyến /settings/members sang CÔNG TY, e2e org-visibility bị bỏ ở 70f235ef4) |
| cr189-org-members-tab | 49 | b | - | luật đã được CR-196 A17 thay (OrgPage và tab Thành viên cũ đã gỡ ở 5fc6c2e43) |
| cr189-org-members-tab | 50 | b | - | luật đã được CR-196 A17 thay (OrgPage và tab Thành viên cũ đã gỡ ở 5fc6c2e43) |
| cr189-org-members-tab | 51 | b | - | luật đã được cr196-a18-e2e thay (tuyến /settings/members sang CÔNG TY, e2e org-visibility bị bỏ ở 70f235ef4) |
| cr190-msg-list-ui | 47 | a | chưa chọn: có chưa đọc ⇒ mở, không ⇒ thu → chưa chọn: mặc định đầu có chưa đọc ⇒ mở, không ⇒ thu | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| fix-cr190-group-open | 31 | a | mặc định chỉ tính một lần: hết chưa đọc không tự t… → mặc định chỉ mở thêm, không tự thu: hết chưa đọc vẫn mở | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| cr191-feed-ui | 48 | b | - | luật đã được CR-195 thay (thẻ bài điện thoại một nút ⋯ 44px, không còn icon rời, commit 17304c4f6) |
| cr194-txt-view | 34 | a | apps/workspace-web/src/components/shared/file-view… → packages/web-kit/src/text-head.test.ts | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| cr194-txt-view | 35 | a | apps/workspace-web/src/components/shared/file-view… → packages/web-kit/src/viewer-kind.test.ts | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| cr196-a14-staff-ui | 41 | a | staff.lib.test.ts » quyền: cột email và menu → staff.lib.test.ts » quyền: cột email chỉ cho Nhân viên: Quản… | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| cr196-a5-seed-hooks | 53 | b | - | luật đã được cr196-a9-staff-api thay (PATCH role trên người nội bộ ⇒ 422 ROLE_DERIVED, users.service.int.test.ts) |
| cr196-account-help | 90 | b | - | luật đã được cr197-staff-form thay (mục «Cấp lại mật khẩu tạm» hiện mờ kèm lý do, không ẩn, e2e/cr196/account-help.spec.ts) |
| fix-cr182-ui | 40 | a | apps/workspace-web/src/features/doc-sign/lib/contr… → apps/workspace-web/src/features/doc-sign/components/contract… | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| fix-e2e-community | 35 | a | apps/workspace-web/src/modules/community/domain/av… → apps/workspace-web/src/shared/image-crop/avatar-encode.test.… ; apps/workspace-web/src/modules/community/domain/im… → apps/workspace-web/src/shared/image-crop/image.test.ts | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| fix-e2e-community | 39 | b | - | luật đã được cr186-composer thay (ô đăng là dòng «Viết bài…» mở hộp thoại soạn, không còn nút thu gọn) |
| fix-int-batch | 39 | a | CR-161 · trò chuyện → CR-169 · nhắn tin: thread A–B còn cho B | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| fix-int-batch | 41 | a | » GỘP luồng → » CR-169 · nhắn tin: đã có thread (tombstone, C) | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| fix-int-batch | 42 | a | » tệp trò chuyện của A → » CR-169 · tệp nhắn tin của A | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| fix-review-r1 | 34 | a | iframe sandbox rỗng → iframe sandbox chỉ allow-popups (+ escape): không allow-scri… | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| fix-review-r1 | 63 | a | apps/workspace-web/src/features/messages/lib/perso… → packages/messages-web/src/lib/person-card-store.test.ts | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| fix-review-r1 | 64 | a | apps/workspace-web/src/features/messages/lib/perso… → packages/messages-web/src/lib/person-card-store.test.ts | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| s2-sig-api | 63 | a | PNG > 200 KiB ⇒ 413, không phải PNG ⇒ 415, base64 … → PNG > 200 KiB ⇒ 413, không phải PNG ⇒ 415 | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| s3-sig-create | 43 | b | - | luật đã được cr188-sign-caption-stamp thay (màn tạo không còn ngày/giờ, ngày giờ ký in ở dòng dưới chữ ký) |
| s8-sign-api | 87 | a | apps/hub-api/src/modules/packs/contracts/domain/si… → apps/hub-api/src/modules/packs/contracts/domain/sign.rules.t… | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| s9-sign-flow | 64 | b | - | luật đã được CR-182 thay (bước Ký xong khi đủ ô Bên A VÀ ô Bên B đã ký, sign-flow.int.test.ts:177) |
| settings-split | 21 | b | - | luật đã được CR-185 thay (mục «Kết nối» bỏ, chủ sở hữu thấy 5 mục, section-key.test.ts) |
| settings-split | 23 | b | - | luật đã được CR-185 thay (ký số nằm ở «Chữ ký», packages/i18n/src/settings-paths.test.ts) |
| cr143-ux-fixes | 44 | a | Mô tả cài đặt Ký & đối tác đúng lời đã chốt → Mô tả cài đặt tab Kết nối đúng lời đã chốt | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| cr166-ui-fix | 38 | a | dải 'Mình giữ hẹn với đối tác này' (C10) trên danh… → dải 'Mình giữ hẹn với các đối tác' (C10) trên danh sách | sửa đường dẫn/tiêu đề, test nay ở đường dẫn mới |
| cr166-ui-fix | 43 | c | - | test gốc apps/workspace-web/src/components/shared/pop-menu.test.ts đã bị gỡ ở 3adff737b, chưa có test tự động |
| cr172-ui-align | 32 | b | - | luật đã được CR-178 thay (nút Gửi và Đính kèm cùng một hàng cố định ở đáy ô soạn, e2e/cr169/tin-nhan-cong-ty.spec.ts CR172-J1) |
| cr196-a6-area-guard | 36 | b | - | luật đã được cr196-a9-staff-api thay (người đã nghỉ/bị khoá ⇒ 401, người ngoài vẫn 403, commit 4d9b82679, apps/admin-api/src/lib/area-guard.int.test.ts) |
| s10-sign-record | 45 | c | - | test gốc ApprovalRecord.sign.test.tsx đã đổi ở 7af593b1e (SSR không còn kiểm ảnh, chưa tìm thấy e2e), chưa có test tự động |

## Delta (so với docs/current)
Trạng thái gộp: chưa gộp

Không thay đổi hành vi (lý do: chỉ sửa liên kết test và dấu cảnh báo trong tài liệu, không đổi luật hay code)

## Việc còn lại
- Lát còn trong `openspec:pending` ngoài phạm vi: `cr195-postcard-e2e`, `fix-cr181-signstep` (còn việc mở), `docs-gop-d10`, `docs-link-fix` (archive khi gộp).
- Soát lại các ca xếp b/a nới lỏng ở «Quyết định trong lúc làm»; viết test cho 3 mục «Thiếu test».
