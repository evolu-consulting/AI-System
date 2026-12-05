---
id: docs-gop-cr199
lát: docs-gop-cr199
cr: CR-199
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Gộp Delta của 4 lát CR-199 vào `docs/current`, rồi archive 4 lát. Chỉ tài liệu.

## Làm
Thứ tự: cr199-evolu-api → cr199-evolu-ui → cr199-staff-head → cr199-unit-triage (mỗi lát một lệnh `openspec:archive <lát> --dot gop-cr199`).
- `company/nhan-vien-mo-lai.md`, `company/nhan-vien-cap-lai-mat-khau-q13.md`: thay Yêu cầu cùng tên (Q14: Evolu qua API cũ `/unlock` người nội bộ đã nghỉ ⇒ 409 `USE_REOPEN`; cấp lại cần lý do).
- `company/nhan-vien-tai-khoan.md`: thay «Chỉ quản trị công ty cấp lại…(Q11)», thêm «Mở lại hoặc cấp lại mật khẩu thì gỡ cả khoá tạm đăng nhập»; thêm một câu Q14 vào «Luật hiện hành».
- `admin/tenant-user.md`: SỬA dòng FR-04/05 (dòng 18) cho khớp Q14, và thêm mục «CR-199» cuối file.
- `admin/nguoi-dung-ho-tro-evolu.md`: file mới (2 Yêu cầu, màn Evolu). `docs/current/README.md`: thêm một dòng đợt.
- `platform/company-staff-form.md`: thay «Cấp quản lý chỉ gồm trưởng phòng»; `platform/company-staff-table.md`, `company/nhan-vien-tai-khoan-ui.md`: thêm Yêu cầu mới.
- `sht/duyet-ky-so.md`: thay một Kịch bản (thêm câu «Còn n vai chưa giao người…»).

## Không làm / Chạm
Không đụng code, test, `STATE.md`, `TECH-DEBT.md`, `CODEMAP.md`, `RELEASES.md`, `to-chuc-thanh-vien.md` và các lát cũ khác. Chỉ `docs/current/**` và 4 `tasks.md` (một dòng trạng thái mỗi file).

## Test tối thiểu
`bun run openspec:check` (4 lát + lát này); `openspec:pending` không còn 4 lát; `git diff 7aef9acbb -- docs/current`.

## Quyết định trong lúc làm
- `sht/duyet-ky-so.md`: Delta unit-triage không nhắc Kịch bản «máy chủ trả tệp mình đã Lưu trong lượt» (test `sign-on-doc.int.test.ts`). Delta không nói ngược nên GIỮ lại.
- Yêu cầu có trong Delta nhưng chưa có trong file đích (Cảnh báo cấp quản lý ở bảng, Mật khẩu tạm không nằm trong mutation, Mở lại/cấp lại gỡ khoá tạm) được nối cuối Yêu cầu của file đó, không xoá gì.
- Không thấy câu nào khác trong `docs/current` nói Evolu «Mở khoá» người đã nghỉ không cần lý do hay cấp lại mật khẩu không cần lý do (grep «unlock», «Mở khoá», «cấp lại mật khẩu», «X-Support-Reason»).
- Bảng «các đường bật lại tài khoản đã rà» trong `cr199-evolu-api/tasks.md` không phải Delta, ở lại trong tasks.md đã archive.

### Danh sách dòng bị xoá khỏi `docs/current` (`git diff 7aef9acbb -- docs/current`, 16 dòng, 8 file)
Dòng «Cập nhật: … Nguồn: …» (6 dòng, ở q13, mo-lai, tai-khoan-ui, tai-khoan, form, table) chỉ nối thêm tên lát và đợt gop-cr199, không đổi nội dung.
1. `admin/tenant-user.md` dòng 18 (FR-04/05): viết lại cho khớp Q14. Delta: cr199-evolu-api (MODIFIED admin/tenant-user.md). Ý cũ giữ nguyên, chỉ thêm đoạn Q14.
2. `company/nhan-vien-cap-lai-mat-khau-q13.md`: mô tả Yêu cầu (thay Delta cr199-evolu-api; thêm câu Q14 bắt lý do) và Kịch bản «Evolu cấp lại cho người từng là quản trị… API công ty cần lý do» (thay bằng bản «cả hai API đều cần lý do»).
3. `company/nhan-vien-mo-lai.md`: mô tả Yêu cầu «Mở lại tài khoản chỉ cho quản trị công ty» (thay Delta cr199-evolu-api, thêm Q14).
4. `company/nhan-vien-tai-khoan.md`: mô tả «Chỉ quản trị công ty cấp lại (Q11)» (Delta cr199-evolu-api, thêm lý do Q14); Kịch bản «gọi API cũ… đối tác giữ hành vi cũ» (thêm «không cần lý do»); dòng «Luật hiện hành» (thêm câu Q14).
5. `platform/company-staff-form.md`: tiêu đề và mô tả Yêu cầu «Cấp quản lý chỉ gồm trưởng phòng» (Delta cr199-staff-head: loại cấp dưới mọi tầng, gợi ý, cảnh báo quản lý cũ). Mọi Kịch bản cũ còn nguyên.
6. `sht/duyet-ky-so.md`: một Kịch bản «đọc chuỗi tiếng Việt…» (Delta cr199-unit-triage, thêm «kể cả câu «Còn n vai…»»).
Không có dòng nào bị xoá mà không do Delta thay.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-05 (đợt cr201)

Không thay đổi hành vi (lý do: chỉ gộp Delta đã duyệt của 4 lát CR-199 vào docs/current và đổi dòng trạng thái các lát đó)

## Việc còn lại
Không có.
