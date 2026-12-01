---
id: docs-gop-d9
lát: docs-gop-d9
cr: CR-197
làn: nhanh
migration: không
phụ thuộc: docs-gop-d8
---
## Plan (ngắn)
Gộp Delta đợt 9 (CR-197, CR-198) vào `docs/current`: ĐÚNG 9 lát theo thứ tự: cr197-list-menu, cr197-person-pick, cr197-staff-form, cr197-staff-table, cr197-messages, cr197-post-edit, cr198-list-pin, cr198-post-author, cr198-menu-reopen. Không làm 4 lát cr196-* đã áp nhưng chưa archive (a5, a6, a14, account-help) hay lát nào khác.

## Làm
Đã áp + archive (`--dot gop-2026-12-01-d9`) cả 9 lát; `openspec:check` trước khi áp: 9 xanh. Không có lát đỏ liên kết test.

File `docs/current` MỚI (6): `web/danh-sach-hop-dong-menu.md`, `web/danh-sach-hop-dong-ghim.md`, `web/o-chon-nguoi.md`, `platform/company-staff-form.md`, `platform/company-staff-table.md` (đúng đường dẫn Delta; cạnh thư mục `company/`), `community/sua-bai.md`. Mục MODIFIED: `pack-contracts/tin-nhan-giao-dien.md` (hai lát nối tiếp, cuối mục «Danh sách», «Khung chat», «Ảnh & tệp» ở chỗ cũ), `community/nghiep-vu.md` mục 4 gạch đầu dòng «Sửa» (SỬA tại chỗ, `:42`, kèm 6 Kịch bản `:43-48`). `current/README.md:86` + `docs/INDEX.md:26` thêm 1 dòng.

Gỡ `⚠ Chờ gộp: cr197-*` (4/4): `company/nhan-vien-api.md` (Thêm nhân viên), `sht/cong-ty-them-nhan-vien.md:6`, `company/nhan-vien-tai-khoan-ui.md:12` (đổi thành `⚠ Đã đổi tiếp (cr197-staff-form)`), `sht/cong-ty-nhan-vien.md:6`. Còn 0 dấu `Chờ gộp: cr19[78]` trong `docs/current`.

## Không làm / Chạm
Không sửa code/test/`CLAUDE.md`/STATE/TECH-DEBT/CODEMAP/PRODUCTION-NOTES/RELEASES. Chạm `docs/current/**`, `docs/INDEX.md`, `tasks.md` các lát (dòng trạng thái). Hai ghi chú điều tra của cr197-messages (Ca A→B→A, `danh-sach-trai.spec.ts:112`) và mục «Số đo» của cr198-menu-reopen không đưa vào docs/current (lịch sử, còn ở tasks.md của lát).

## Test tối thiểu
`openspec:check <lát>` trước khi áp; `openspec:check docs-gop-d9`; `openspec:pending` không còn 9 lát đã archive.

## Quyết định trong lúc làm
- **Kịch bản bị xoá: 0.** Không có khối REMOVED. Dòng cũ bị thay trong `git diff -- docs/current | grep '^-'` (5 dòng): (1) gạch đầu dòng «Sửa» `community/nghiep-vu.md:42` («người đăng sửa mọi trường…»): câu cũ giữ nguyên ý, mở rộng theo CR-198 (cr198-post-author); (2-5) bốn dòng `⚠ Chờ gộp: cr197-*` đã gỡ/đổi thành `⚠ Đã đổi tiếp`. Mô tả «Sửa «Ai thấy bài»» của cr197-post-edit, câu «chủ quản có quyền sửa», đã thay (xem dưới) nhưng ghi ở file mới nên không phải dòng bị xoá.
- **Chỉ người đăng sửa bài (CR-198):** câu hiện hành `community/nghiep-vu.md:42` (đồng nghiệp, quản trị, người duyệt, đối tác, công ty kết nối không sửa nội dung, «Ai thấy bài», tệp; sửa qua API ⇒ 404). Lưu trữ, đánh dấu xong, xoá, ẩn/bỏ ẩn, bình luận giữ như cũ. Hệ quả người đăng nghỉ việc: không ai sửa được, đồng nghiệp vẫn lưu trữ/xoá được (`:42`). Grep `docs/current/community` theo `sửa bài|người đăng|edit|Sửa`: không câu nào còn cho đồng nghiệp/quản trị sửa bài người khác; còn lại là `community/nghiep-vu.md:46` (chủ quản ẩn, không sửa bài đối tác, R36), `:297-298` (người đăng sửa tệp), `community/hien-thi.md:322` (bài Đối tác không có Sửa); `hien-thi.md:288` gắn `⚠ Đã đổi tiếp (cr198-post-author)`.
- **cr197-post-edit, phần CR-198 thay** (`community/sua-bai.md`): (a) «người xem là chủ quản, có quyền sửa» ⇒ chỉ người đăng (mô tả `:6`); (b) câu «người khác vừa đổi» ⇒ «Ai thấy bài vừa được đổi ở nơi khác» (bản hiện hành; code `packages/i18n/locales/community/vi.json:293-294`), đánh dấu tại Kịch bản; (c) Kịch bản «chủ quản sửa bài của công ty mình, tải bản gốc 404 ⇒ dùng bản đang xem» gắn `⚠ Đã đổi tiếp` (xem Chưa rõ). Hai luật giữ nguyên, ghi cả ở mô tả `:6`: tên còn trong danh sách nhắc không cho quyền xem bài (Kịch bản «còn hàng nhắc nhưng không đọc được bài»); chỉ đổi người xem thì không duyệt lại, kể cả mở rộng.
- **Email bắt buộc khi thêm nhân viên (CR-197 Q1):** `platform/company-staff-form.md` (Yêu cầu đầu) và `company/nhan-vien-api.md` (Thêm nhân viên: thiếu/null ⇒ 400 `VALIDATION_ERROR` path email; nhân viên cũ chưa có email và «Mở lại tài khoản» giữ nguyên), `sht/cong-ty-them-nhan-vien.md:6`. Grep `docs/current`: không có câu nào còn nói «email không bắt buộc» của CR-196; `admin/dang-nhap.md:10` (người không có email đăng nhập bằng tên) vẫn đúng cho nhân viên cũ.
- **EMAIL_REQUIRED (Chưa rõ d8 #1) đã cập nhật:** Delta CR-197 ghi luật (Kịch bản «gán nhóm perm=admin cho người không có email … ⇒ EMAIL_REQUIRED», «Thiếu email khi đổi nhóm của cả nhóm»): ghi vào `platform/nhom-quyen-api.md` đầu Yêu cầu «Quản trị nhóm quyền công ty qua API»; code `apps/admin-api/src/modules/company/roles.service.ts:150-153`.
- **Cấp quản lý chỉ gồm trưởng phòng (BR-189-5):** `platform/company-staff-form.md` (Yêu cầu «Cấp quản lý chỉ gồm trưởng phòng»); máy chủ `manager_not_head` (`apps/admin-api/src/modules/org/org.service.ts:131`); con trỏ ở `company/nhan-vien-api.md` «Đổi phòng ban và quản lý».
- **Bảng nhân viên 1400px:** Delta cr197-staff-table chỉ ghi «email hiện đúng một chỗ» ở 1440/1400/1399/1280px (`platform/company-staff-table.md`); KHÔNG tự thêm luật. Luật «dưới 1400px email nằm dưới tên, từ 1400px có cột riêng» có ở code `apps/workspace-web/src/features/company/staff/StaffList.tsx:22-24` và `docs/specs/CR-197/uat-ui-review.md:79` nhưng chưa ở Delta nào: báo ở Chưa rõ.
- **Tin nhắn: luật của CR-197 còn ở đâu (`pack-contracts/tin-nhan-giao-dien.md`):** thẻ người sau 600 ms, ẩn khi rời/cuộn/bấm/Esc, đặt cạnh cả dòng, chạm không hiện: mô tả `:11`, Kịch bản `:36-43`; vòng tải ≥ 400 ms, đủ cache ⇒ mở ngay, lỗi ⇒ «Thử lại», chưa hiện tin chưa đánh dấu đã đọc: mô tả `:58`, Kịch bản `:66-67`; «Ảnh & tệp» hai tab bằng nhau, icon loại tệp + nhãn chữ, nút icon ≥ 44px: mô tả `:91`, Kịch bản `:95`. Mô tả CR-198 (bấm lại «⋯»): `:12`; 4 Kịch bản mới của cr198-menu-reopen nối sau (Kịch bản trùng chữ với mục đã có: 23, bỏ qua, không đổi liên kết test cũ). Mô tả danh sách cũ của cr198-menu-reopen KHÔNG ghi đè (nó viết trên bản trước CR-197, trùng với `:7-10`).
- **Hai file danh sách hợp đồng (G1):** `web/danh-sach-hop-dong-menu.md` (nội dung menu ⋯) và `web/danh-sach-hop-dong-ghim.md` (cột «Thao tác» ghim mép phải) trỏ sang nhau, không câu trùng hay mâu thuẫn.
- **Luật quyền/riêng tư đụng tới:** quyền sửa bài (trên); cấp lại mật khẩu mờ kèm lý do (`platform/company-staff-form.md` «Lý do không cấp lại được mật khẩu», `company/nhan-vien-tai-khoan-ui.md:12`): không đổi luật cấp lại (Q11–Q13 vẫn ở `company/nhan-vien-tai-khoan.md:5`), chỉ thêm cách hiện mục mờ cho người có Phân quyền: Quản trị.
- **Lệch spec ↔ code: 0.** Đã Grep có: `views.ts:79` và `post-write.repo.ts:80` (chỉ người đăng có `edit`, CR-198), `mock.ts:80,273`, `StaffList.tsx:22-24`, `org.service.ts:131`, `roles.service.ts:150-153,262`, khoá i18n «ở nơi khác», nút «Mở CÔNG TY». Chưa Grep: 600 ms, 400 ms, 44px, ngưỡng cuộn bảng.
- **Chờ gộp mới: 0** (CR-197/198 không còn lát nào chưa gộp ngoài đợt này).
- **Chưa rõ (3):**
  1. `community/sua-bai.md` Kịch bản «chủ quản sửa bài của công ty mình, tải bản gốc nhận 404 ⇒ dùng bản đang xem»: tiêu đề test nói «không phải người đăng» (`edit-guard.test.ts`), trái với CR-198 (chỉ người đăng mở form). Hai trích dẫn: `cr197-post-edit/tasks.md` Kịch bản này và `community/nghiep-vu.md:42`. Không tự chọn, giữ cả hai, gắn dấu.
  2. Luật «dưới 1400px email nằm dưới tên, từ 1400px có cột riêng» chưa ở Delta (xem trên).
  3. `cr197-person-pick` ghi mục L11 (vuốt cảm ứng không cuộn danh sách ở 390px) chưa tái hiện, và rủi ro hộp `DropdownMenuContent` ở 36 file web-kit chưa đo (cr198-menu-reopen): để ở tasks.md của lát, chưa là luật.
- **Mục mở d1–d8 còn lại, không đổi:** 4 lát cr196-* (a5, a6, a14, account-help) đã áp, còn «chưa gộp» do liên kết test; `account-help` có tiêu đề e2e mới ở `e2e/cr196/account-help.spec.ts:282` (do cr197-staff-form), `sht/cong-ty-nhan-vien.md:13` còn `⚠ Test:`. Các `⚠ Chờ gộp` cũ khác (`engine/quy-trinh-3-cong-ty.md:7`, `engine/quy-trinh-cr127.md:50`, `pack-contracts/tin-nhan.md:107`) giữ nguyên.

- Điều phối soát: L11 ĐÃ kết luận, không phải lỗi app trong Chromium mô phỏng điện thoại (`docs/specs/cr197-person-pick/tasks.md:27`); ghi chú cũ ở `:61` hết hiệu lực, chưa kiểm trên điện thoại thật. Đối chiếu máy: 11/11 Kịch bản `cr197-messages` và 27/27 Kịch bản `cr198-menu-reopen` có trong `pack-contracts/tin-nhan-giao-dien.md`. Luật cột Email 1400px: mới có Kịch bản «email hiện đúng một chỗ», mô tả ngưỡng để Delta sau.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d10)

Không thay đổi hành vi (lý do: chỉ gộp tài liệu Delta vào docs/current, không đổi code)

## Việc còn lại
- 4 lát cr196-* chờ sửa liên kết test rồi archive (không áp lại Delta).
- Quyết ba mục «Chưa rõ» ở trên.
