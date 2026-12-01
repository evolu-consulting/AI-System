---
id: cr199-qc-fix
lát: cr199-qc-fix
cr: CR-199
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Hai lỗi QC thấy ở bản test (`docs/specs/CR-199/uat-ui-review.md`): chữ «Gợi ý» 3,56:1 ở công ty màu cam; bảng nhân viên cuộn ngang 9px ở 1400 và 1440 với dữ liệu dồn.

## Làm
- [x] `HeadHints.tsx`: chữ nút «Gợi ý» dùng `text-foreground` (token chữ trung tính của kit), giữ gạch chân + vòng focus; không còn phụ thuộc `--primary` do màu công ty ghi đè.
- [x] `StaffList.tsx`: cột Email (chỉ hiện từ 1400px) trần `max-w-24` (96px), cắt «…» kèm tooltip của `TruncText`.
- [x] Test: `staff-style.test.ts` (đỏ trên `f53092976`), e2e màu cam sáng/tối trong `cr199-staff-head.spec.ts`, 4 ca gộp trong `staff-table.spec.ts`. e2e chỉ viết, điều phối chạy.

## Không làm / Chạm
Không: API, quyền, migration, menu khác (#323), các `text-act` khác, token/kit dùng chung.
Chạm: `features/company/staff`, `e2e/cr196/{cr199-staff-head,staff-table}.spec.ts`.

## Test tối thiểu
- unit `bun test src/features/company`. Đỏ trước: 3 ca của `staff-style.test.ts` đỏ trên `f53092976` (nút còn `text-act`, email `max-w-32`).
- e2e chưa chạy (cr196 chỉ chạy cả cấu hình qua evotest, không chọn file).

## Quyết định trong lúc làm
- Nguyên nhân lỗi 1: màu công ty áp bởi `applyBrandDom` (`features/settings/lib/brand.ts:164`) ghi `brandCss` (`brand.ts:120`) đè `--primary` (`brand.ts:115`); `text-act` = `--primary`. Màu cho phép: 12 màu đặt sẵn (indigo mặc định, violet, magenta, rose, orange, amber, lime, green, teal, sky, blue, slate) và mã tự chọn `#rrggbb`; mọi màu đều có thể làm chữ `text-act` tụt dưới 4,5:1 trên nền thẻ ⇒ dùng chữ trung tính.
- Lỗi 2 (SUY LUẬN, chưa đo): QC đo 1097/1088 chỉ ở ≥ 1400px, đúng lúc cột Email xuất hiện (ẩn dưới 1400px, `StaffList.tsx` emailCol); các sửa trước (16d7b3884, c434bf821) đã nằm trong bản QC thử (`7aef9acbb`) nên cột Email còn dư 9px. Thu cột này thêm 32px (128 → 96 chữ + 16 đệm) để có dư ~23px. Tên quản lý đã một dòng `max-w-28` (= `min-w-28`), cảnh báo xuống dòng nên không làm rộng cột Cấp quản lý.

## Delta (so với docs/current)
Trạng thái gộp: chưa gộp

### MODIFIED platform/company-staff-form.md
#### Yêu cầu: Cấp quản lý chỉ gồm trưởng phòng (BR-189-5)
Ô «Cấp quản lý» ở hộp Thêm nhân viên và hộp Chuyển phòng chỉ liệt kê trưởng phòng, lấy từ dữ liệu sơ đồ đã tải (không thêm API), mỗi người một lần, tìm được khi gõ không dấu, loại người đang sửa và cấp dưới mọi tầng của họ (chịu được dữ liệu có vòng). Gợi ý: khi ô trống và phòng đang chọn có trưởng phòng hợp lệ thì hiện nút «Gợi ý: <tên>», bấm mới gán, đổi phòng thì gợi ý đổi theo, không tự đổi giá trị đã chọn. Người đang có quản lý cũ không phải trưởng phòng được giữ nguyên, kèm cảnh báo vàng dưới ô; quản lý cũ đó không nằm trong danh sách. Máy chủ từ chối `manager_not_head` ⇒ dưới ô (hộp Thêm) hoặc câu lỗi rõ (hộp Chuyển phòng).
- Kịch bản: khi lấy ứng viên thì chỉ trưởng phòng, không lặp [test: apps/workspace-web/src/features/company/staff/heads.test.ts » chỉ trưởng phòng, mỗi người một lần (trưởng nhiều phòng không lặp)]
- Kịch bản: khi gõ không dấu thì vẫn tìm được [test: apps/workspace-web/src/features/company/staff/heads.test.ts » tìm được khi gõ không dấu (tên và tên đăng nhập)]
- Kịch bản: khi chuyển phòng thì loại chính người đó [test: apps/workspace-web/src/features/company/staff/heads.test.ts » loại chính người đang được chuyển phòng]
- Kịch bản: khi máy chủ trả manager_not_head thì lỗi ở ô Cấp quản lý hoặc câu lỗi rõ [test: apps/workspace-web/src/features/company/staff/staff.form.test.ts » form Thêm ⇒ ô Cấp quản lý, hộp Chuyển phòng ⇒ câu lỗi rõ]
- Kịch bản: khi ô chọn huỷ signal lúc đang tải thì truy vấn chung không bị huỷ và dữ liệu vẫn về cache [test: apps/workspace-web/src/features/company/staff/heads.source.test.ts » huỷ signal của ô chọn khi đang tải ⇒ truy vấn chung không bị huỷ và dữ liệu vẫn về cache]
- Kịch bản: khi dữ liệu đã cũ thì tải lại, còn mới thì không [test: apps/workspace-web/src/features/company/staff/heads.source.test.ts » dữ liệu đã cũ (quá staleTime) ⇒ tải lại, còn mới ⇒ không tải lại]
- Kịch bản: khi hai lời gọi cùng lúc thì chỉ tải một lần [test: apps/workspace-web/src/features/company/staff/heads.source.test.ts » hai lời gọi cùng lúc ⇒ chỉ tải một lần]
- Kịch bản: khi mở ô Cấp quản lý trong hộp Thêm thì chỉ thấy trưởng phòng [test: e2e/cr196/staff-form.spec.ts » CR-197 BR-189-5 · Cấp quản lý trong hộp Thêm chỉ có trưởng phòng]
- Kịch bản: khi sửa một người thì cấp dưới nhiều tầng không nằm trong danh sách [test: apps/workspace-web/src/features/company/staff/heads.cr199.test.ts » loại chính họ và cấp dưới nhiều tầng]
- Kịch bản: khi dữ liệu có vòng thì không treo và vẫn loại cấp dưới [test: apps/workspace-web/src/features/company/staff/heads.cr199.test.ts » dữ liệu có vòng không treo, vẫn loại cấp dưới]
- Kịch bản: khi quản lý cũ không phải trưởng phòng thì không nằm trong danh sách [test: apps/workspace-web/src/features/company/staff/heads.cr199.test.ts » quản lý cũ không phải trưởng phòng không nằm trong danh sách]
- Kịch bản: khi đổi phòng thì gợi ý đổi theo [test: apps/workspace-web/src/features/company/staff/heads.cr199.test.ts » đổi phòng thì gợi ý đổi theo]
- Kịch bản: khi phòng chưa có trưởng phòng thì không gợi ý [test: apps/workspace-web/src/features/company/staff/heads.cr199.test.ts » phòng chưa có trưởng phòng hoặc chưa chọn phòng thì không gợi ý]
- Kịch bản: khi trưởng phòng là cấp dưới của người đó thì không gợi ý [test: apps/workspace-web/src/features/company/staff/heads.cr199.test.ts » trưởng phòng là cấp dưới của người đó (sẽ tạo vòng) thì không gợi ý]
- Kịch bản: khi quản lý không phải trưởng phòng thì cảnh báo [test: apps/workspace-web/src/features/company/staff/heads.cr199.test.ts » quản lý không phải trưởng phòng thì cảnh báo]
- Kịch bản: khi sơ đồ đang tải hoặc lỗi thì không cảnh báo sai [test: apps/workspace-web/src/features/company/staff/heads.cr199.test.ts » org đang tải hoặc lỗi thì không cảnh báo sai]
- Kịch bản: khi quản lý cũ không phải trưởng phòng thì hộp có cảnh báo và lưu đổi phòng vẫn giữ quản lý [test: e2e/cr196/cr199-staff-head.spec.ts » quản lý cũ không phải trưởng phòng: cảnh báo ở bảng và hộp, đổi phòng vẫn giữ quản lý]
- Kịch bản: khi ô trống thì gợi ý trưởng phòng, bấm mới gán [test: e2e/cr196/cr199-staff-head.spec.ts » ô trống: gợi ý trưởng phòng, bấm mới gán, lưu rồi kiểm bằng API]
- Kịch bản: khi cấp dưới là trưởng phòng thì không có trong danh sách và máy chủ chặn vòng [test: e2e/cr196/cr199-staff-head.spec.ts » cấp dưới không nằm trong danh sách và máy chủ chặn vòng]
- Kịch bản: khi gọi thẳng API gán người không phải trưởng phòng thì 400 và không ghi [test: e2e/cr196/cr199-staff-head.spec.ts » gọi thẳng API gán người không phải trưởng phòng: 400 và không ghi]
- Kịch bản: khi chọn phòng trong hộp Thêm thì có «Gợi ý», bấm thì ô hiện tên, Huỷ không tạo tài khoản [test: e2e/cr196/cr199-staff-head.spec.ts » hộp Thêm nhân viên: chọn phòng thì có «Gợi ý», bấm thì ô hiện tên, Huỷ không tạo tài khoản]
- Kịch bản: khi chữ «Gợi ý» ở nền sáng thì tương phản ≥ 4,5:1 [test: e2e/cr196/cr199-staff-head.spec.ts » chữ «Gợi ý» đủ tương phản (≥ 4,5:1) ở nền sáng]
- Kịch bản: khi chữ «Gợi ý» ở nền tối thì tương phản ≥ 4,5:1 [test: e2e/cr196/cr199-staff-head.spec.ts » chữ «Gợi ý» đủ tương phản (≥ 4,5:1) ở nền tối]
- Kịch bản: khi công ty màu cam và nền sáng thì chữ «Gợi ý» đạt 4,5:1 [test: e2e/cr196/cr199-staff-head.spec.ts » công ty màu cam: chữ «Gợi ý» đủ tương phản (≥ 4,5:1) ở nền sáng]
- Kịch bản: khi công ty màu cam và nền tối thì chữ «Gợi ý» đạt 4,5:1 [test: e2e/cr196/cr199-staff-head.spec.ts » công ty màu cam: chữ «Gợi ý» đủ tương phản (≥ 4,5:1) ở nền tối]
- Kịch bản: khi đổi màu công ty thì nút «Gợi ý» dùng chữ trung tính, có gạch chân và vòng focus [test: apps/workspace-web/src/features/company/staff/staff-style.test.ts » nút dùng chữ trung tính, không dùng text-act, giữ gạch chân và vòng focus]

### MODIFIED platform/company-staff-table.md
#### Yêu cầu: Cảnh báo cấp quản lý không phải trưởng phòng ở bảng và thẻ nhân viên
Cột Cấp quản lý (bảng) và dòng Cấp quản lý (thẻ 390px) có thêm dòng cảnh báo vàng (icon + chữ «Không phải trưởng phòng» + tooltip) khi cấp quản lý không phải trưởng phòng. Dựa vào một truy vấn sơ đồ chung, tập trưởng phòng tính một lần; sơ đồ đang tải hoặc lỗi thì không cảnh báo. Không làm rộng bảng, không tràn ngang.
- Kịch bản: khi quản lý không phải trưởng phòng thì bảng có cảnh báo [test: e2e/cr196/cr199-staff-head.spec.ts » quản lý cũ không phải trưởng phòng: cảnh báo ở bảng và hộp, đổi phòng vẫn giữ quản lý]
- Kịch bản: khi màn 390px thì cảnh báo đọc được và không tràn ngang [test: e2e/cr196/cr199-staff-head.spec.ts » 390px: cảnh báo đọc được trên thẻ, nút gợi ý cao ≥ 44px, không tràn ngang]
- Kịch bản: khi dòng có cảnh báo ở 1280 thì cao ≤ 72px và không cuộn ngang [test: e2e/cr196/cr199-staff-head.spec.ts » dòng có cảnh báo cao ≤ 72px và bảng không cuộn ngang ở 1280px]
- Kịch bản: khi dòng có cảnh báo ở 1399 thì cao ≤ 72px và không cuộn ngang [test: e2e/cr196/cr199-staff-head.spec.ts » dòng có cảnh báo cao ≤ 72px và bảng không cuộn ngang ở 1399px]
- Kịch bản: khi dòng có cảnh báo ở 1440 thì cao ≤ 72px và không cuộn ngang [test: e2e/cr196/cr199-staff-head.spec.ts » dòng có cảnh báo cao ≤ 72px và bảng không cuộn ngang ở 1440px]
- Kịch bản: khi sơ đồ đang tải hoặc lỗi thì không cảnh báo [test: apps/workspace-web/src/features/company/staff/heads.cr199.test.ts » org đang tải hoặc lỗi thì không cảnh báo sai]
- Kịch bản: khi dữ liệu dồn (tên và email dài, Chưa đăng nhập, cảnh báo quản lý dài) ở 1280px thì không cuộn ngang, ⋯ không che trạng thái, dòng ≤ 72px [test: e2e/cr196/staff-table.spec.ts » gộp: tên, email, «Chưa đăng nhập» và cảnh báo quản lý dài ở 1280px: không cuộn ngang, ⋯ không che trạng thái, dòng ≤ 72px]
- Kịch bản: khi dữ liệu dồn (tên và email dài, Chưa đăng nhập, cảnh báo quản lý dài) ở 1399px thì không cuộn ngang, ⋯ không che trạng thái, dòng ≤ 72px [test: e2e/cr196/staff-table.spec.ts » gộp: tên, email, «Chưa đăng nhập» và cảnh báo quản lý dài ở 1399px: không cuộn ngang, ⋯ không che trạng thái, dòng ≤ 72px]
- Kịch bản: khi dữ liệu dồn (tên và email dài, Chưa đăng nhập, cảnh báo quản lý dài) ở 1400px thì không cuộn ngang, ⋯ không che trạng thái, dòng ≤ 72px [test: e2e/cr196/staff-table.spec.ts » gộp: tên, email, «Chưa đăng nhập» và cảnh báo quản lý dài ở 1400px: không cuộn ngang, ⋯ không che trạng thái, dòng ≤ 72px]
- Kịch bản: khi dữ liệu dồn (tên và email dài, Chưa đăng nhập, cảnh báo quản lý dài) ở 1440px thì không cuộn ngang, ⋯ không che trạng thái, dòng ≤ 72px [test: e2e/cr196/staff-table.spec.ts » gộp: tên, email, «Chưa đăng nhập» và cảnh báo quản lý dài ở 1440px: không cuộn ngang, ⋯ không che trạng thái, dòng ≤ 72px]
- Kịch bản: khi cột Email hiện (≥ 1400px) thì có trần 96px, cắt «…» kèm tooltip [test: apps/workspace-web/src/features/company/staff/staff-style.test.ts » cột Email trên màn ≥ 1400px có trần 96px (dưới 1400px cột đã ẩn)]
- Kịch bản: khi dòng có cảnh báo thì tên quản lý một dòng, cắt «…» kèm tooltip [test: apps/workspace-web/src/features/company/staff/staff-style.test.ts » tên quản lý bị cắt «…» có tooltip (TruncText) ở dòng có cảnh báo]
