---
id: docs-gop-d1
lát: docs-gop-d1
cr: CR-196
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Gộp Delta đợt 1 vào `docs/current`: 32 lát đổi nội dung có `tasks.md` thêm vào git lần đầu 2026-11-09…13 (đúng dự kiến 32). Sắp theo `%cI`; thứ tự trong tài liệu không khác thứ tự commit (chỉ lát trùng tên yêu cầu: lát sau ghi đè mô tả, kịch bản hợp nhất).

## Làm
Lát đã gộp + archive (25), theo thứ tự thời gian:
cr126-partner-pick-form, cr126-partner-pick-engine, cr126-partner-pick-perm, cr126-partner-pick-fix, cr126-partner-pick-fix2, cr126-partner-pick-fix3, cr126-partner-pick-fix4, cr126-partner-notice, cr137-community-admin, cr135a-head, cr139a-starter-head, cr139c-demo-org, cr139b-ui, cr135b-number-docx, cr135c-file-record, cr138-settings, cr140-sibling-files, cr140-parallel-head2, cr140-payment-ledger, org-tree, audit-trail, audit-trail2, sign-or-upload, cr142-org-chart, cr145-post-mention.

Lát ĐÃ ÁP vào `docs/current` nhưng GIỮ «chưa gộp» (7) vì `openspec:check` đỏ ở dòng `[test: …]` của chính lát (archive từ chối). KHÔNG áp lại lần nữa; chỉ cần archive sau khi sửa đường dẫn test (qc):
| Lát | Lỗi |
|---|---|
| cr136-msg-ux | `apps/workspace-web/src/features/messages/lib/rows.test.ts` không tồn tại (3 kịch bản) |
| cr134-ui | `TruncText.test.tsx`: tiêu đề «chuỗi ⇒ title = đủ chuỗi, có truncate» không còn |
| cr140-purchase | khối `### MODIFIED processes/approve-parallel (lát cr140-parallel-head)` không phải file `.md` (đã áp vào `engine/duyet-cung-luc.md`); 3 dấu `;` trong `[test:]` bị đọc thành đường dẫn |
| chat-directory | `features/messages/lib/directory.test.ts` không tồn tại; `j20-tin-nhan-danh-ba.spec.ts` mất tiêu đề «Bấm thành viên» |
| settings-split | `section-key.test.ts` nay «đủ 5 mục»; `settings-paths.test.ts` mất tiêu đề «CR-138b» (CR-185 bỏ tab) |
| cr143-ux-fixes | `cr143-copy.test.ts` mất tiêu đề «Mô tả cài đặt Ký & đối tác…» (nay tab «Kết nối») |
| cr144-evidence-dialog | `features/contract-approval/lib/evidence-kind.test.ts` không tồn tại |

File `docs/current` đổi: MODIFIED: `engine/flow-web.md` (form tại chỗ), `engine/flow-runtime.md`, `engine/quy-trinh-cr127.md`, `engine/duyet-cung-luc.md`, `sht/{chung-tu,duyet-ky-so,cai-dat-va-quyen,gui-doi-tac-xac-nhan,gui-doi-tac-dieu-kien-bat}.md`, `pack-contracts/tin-nhan.md`, `community/{nghiep-vu,hang-cho-duyet-bai}.md`, `web/web-hop-nhat.md`. MỚI: `sht/so-do-to-chuc.md`, `sht/duyet-ten-nguoi-duyet.md`, `pack-contracts/{ho-so-file,tin-nhan-gui-muot}.md`, `tools/{demo-org,demo-purchase}.md`. Sửa tại chỗ (thay mục cũ cùng tên): Số chứng từ, Tải hợp đồng khi bật ký số (`chung-tu.md`), Bước form (`flow-web.md`). Còn lại thêm mục «Delta gộp 2026-12-01» cuối file (≤ 347 dòng, không tách).

## Không làm / Chạm
Không sửa code, test, `STATE/TECH-DEBT/CODEMAP/PRODUCTION-NOTES/RELEASES`. Chạm: `docs/current/**`, `docs/current/README.md`, `docs/INDEX.md` (1 dòng), `tasks.md` các lát (chỉ dòng trạng thái).

## Test tối thiểu
`bun run openspec:check docs-gop-d1`; `bun run openspec:pending` không còn 25 lát trên.

## Quyết định trong lúc làm
- Không lệch code tìm được ở mức Grep (số chứng từ, ESIGN_NEEDS_PDF, `?inline=1`, `/org`, `/messages/people`, `head_only` song song, `MENTION_USER_NOT_ALLOWED`, `task_handled`, `dept_cycle`, `demo:org|demo:purchase` đều có trong code). Chưa đọc từng dòng logic: 0 mục «Lệch code».
- «Chờ gộp» (lát MỚI HƠN đã đổi luật, đợt sau xử lý): Tab «Ký & đối tác» + Cài đặt theo quyền → cr185-settings, cr184-connect, cr146a-flow-list, s5-sig-settings (`cai-dat-va-quyen.md`, `web-hop-nhat.md`); Sơ đồ tổ chức → cr189-org-chart-cards (`so-do-to-chuc.md`); Danh bạ «Thành viên» → cr190-msg-directory-api, cr148-messages, cr190-msg-list-ui (`tin-nhan.md`); starter_head → cr160-starter-top-fact, cr159-flows-chain (`quy-trinh-cr127.md`); Hồ sơ duyệt «Xem» → cr149-file-preview (`duyet-ky-so.md`); Thông báo/nhắc tên → cr186-composer, cr191-composer-audience, cr186-mention-store, cr186-comment-mention, cr147c-mention-comments (`nghiep-vu.md`).
- «Chưa rõ»: 0 thêm mới. Đợt sau nên đối chiếu starter_head với cr159/cr160 (ghi theo `grep`, chưa đọc nội dung).
- Mục «Đầu trang HĐ nháp gọn» (cr135a-head) là MODIFIED trong Delta nhưng chưa có trong `docs/current` ⇒ thêm mới vào `web-hop-nhat.md`; tương tự «Thiếu quy trình Nhận HĐ…» (settings-split) vào `gui-doi-tac-dieu-kien-bat.md` và các mục MODIFIED chưa có sẵn (không ghi đè gì).
- Dòng `[test: …]` hỏng đánh dấu `⚠ Test:` ngay tại Kịch bản trong `docs/current`, không bịa đường dẫn mới.
- Bẫy: file đích `docs/current/engine/duyet-cung-luc.md` ghép «Nhánh cùng duyệt chỉ trưởng phòng» từ cr140-parallel-head (đã archive từ trước), cr140-purchase và cr140-parallel-head2 vào một mục.

- Điều phối soát: khôi phục 4 Kịch bản cũ và câu «Người khác chỉ thấy dòng bước» ở `engine/flow-web.md` (mục form). Delta mới không bỏ chúng, test vẫn còn. Từ đợt sau: MODIFIED giữ Kịch bản cũ nếu Delta không mâu thuẫn.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d10)

Không thay đổi hành vi (lý do: chỉ gộp tài liệu Delta vào docs/current, không đổi code)

## Việc còn lại
- 7 lát giữ «chưa gộp» ở bảng trên: qc sửa đường dẫn test trong `tasks.md` của lát (hoặc người dùng chốt), rồi `bun run openspec:archive <lát> --dot <đợt>` — KHÔNG áp Delta lần hai.
- Đợt sau: lát từ 2026-11-14; đối chiếu các mục «Chờ gộp» ở trên.
