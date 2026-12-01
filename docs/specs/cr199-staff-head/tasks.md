---
id: cr199-staff-head
lát: cr199-staff-head
cr: CR-199
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Phần A1 + A2 của `docs/specs/CR-199/plan.md`: khôi phục ba phần của BR-189-5 ở màn Nhân viên (cảnh báo quản lý cũ không phải trưởng phòng, gợi ý trưởng phòng, loại cấp dưới mọi tầng) và bỏ mật khẩu tạm khỏi `data` của mutation (#322).

## Làm
- [x] `heads.ts`: `reportsOf`, `headIdsOf`, `suggestedHead`, `managerNotHead`, `headCandidates` (loại mình + cấp dưới, gợi ý đứng đầu), `headsSource(qc, load, who)` (vẫn `fetchQuery` chung, không signal ô chọn).
- [x] `MoveDialog`: ứng viên mới, cảnh báo vàng, nút «Gợi ý: <tên>» khi ô trống (bấm mới gán, đổi phòng đổi gợi ý, không tự đổi giá trị đã chọn).
- [x] `AddStaffFields`: cùng nút gợi ý theo phòng đã chọn.
- [x] `StaffCells.ManagerCol` + `StaffList` (bảng và thẻ 390px): dấu cảnh báo icon + chữ + tooltip, token `warning`; `useHeadIds` một truy vấn org chung, tính một lần.
- [x] #322: `temp-password.ts` (`passThroughTemp`), `AddStaffDialog` create/reopen đưa mật khẩu thẳng vào hộp trong `mutationFn`; `StaffTab` nhận qua `onTemp`; đóng hộp `setTemp(null)`.
- [x] i18n vi + en `company.staff.manager.*`.
- [x] e2e `e2e/cr196/cr199-staff-head.spec.ts` (viết, KHÔNG chạy).

## Không làm / Chạm
Không: máy chủ, API, contract, migration, phần B (#321).
Chạm: `features/company/staff`, locale `company`, `e2e/cr196`.

## Test tối thiểu
- unit `bun test src/features/company` (workspace-web). e2e viết sẵn, điều phối chạy cuối đợt.
- Bằng chứng đỏ trên `b2194d98e`: `heads.cr199.test.ts` và `temp-password.test.ts` đỏ (thiếu `suggestedHead`, `managerNotHead`, `passThroughTemp`; ứng viên chưa loại cấp dưới).

## Quyết định trong lúc làm
- Lưu mà không đổi quản lý cũ: `updateStaff` đi `applyOrg` → `setManagerIn`, gán lại đúng giá trị cũ không bị kiểm `manager_not_head` (org.service.ts:133) ⇒ không sửa máy chủ.
- Cảnh báo dựa vào `departments[].head_user_id`. Giới hạn 2.000 người (#326) chỉ cắt `members`, không cắt `departments` ⇒ cảnh báo không sai do cắt; gợi ý và loại cấp dưới dùng `members` nên với công ty quá 2.000 người có thể thiếu (máy chủ vẫn chặn vòng).
- Org đang tải hoặc lỗi ⇒ `useHeadIds` trả null ⇒ không cảnh báo.
- e2e (N2): `an` dựng dữ liệu bằng API; mọi thao tác giao diện và lời gọi API «cấp dưới», «không phải trưởng phòng ⇒ 400» do một người HR chỉ có Nhân viên: Quản trị (tên đăng nhập riêng `cr199.hr<số>`). Mỗi ca tự dựng trạng thái; cuối spec trả trưởng phòng gốc TRƯỚC rồi mới gán lại quản lý, kiểm mã trả về; HR hạ về nhóm Nhân viên.
- Cảnh báo ở bảng giữ chữ «Không phải trưởng phòng» luôn hiện (bàn phím, cảm ứng đọc được); không thêm tooltip của kit vì mỗi dòng cảnh báo sẽ thêm một điểm Tab. `title` chỉ là phụ. Câu giải thích đầy đủ nằm ở hộp Chuyển phòng.
- Nút «Gợi ý» dùng `text-act` + gạch chân + vòng focus, `max-sm:min-h-11`. Bằng chứng đỏ #322: ca đối chứng cố định trong `temp-password.test.ts` (trả nguyên `temp_password` thì cache chứa mật khẩu). Nối dây `AddStaffDialog` (create và reopen) kiểm bằng đọc mã nguồn, chưa dựng cây React.
- Test khoá: không sửa ca nào. Khi gộp, điều phối cập nhật `docs/current/sht/to-chuc-thanh-vien.md` và các dấu «⚠ Lệch code» ở nhánh `docs-link-fix`.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-cr199)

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

### MODIFIED platform/company-staff-table.md
#### Yêu cầu: Cảnh báo cấp quản lý không phải trưởng phòng ở bảng và thẻ nhân viên
Cột Cấp quản lý (bảng) và dòng Cấp quản lý (thẻ 390px) có thêm dòng cảnh báo vàng (icon + chữ «Không phải trưởng phòng» + tooltip) khi cấp quản lý không phải trưởng phòng. Dựa vào một truy vấn sơ đồ chung, tập trưởng phòng tính một lần; sơ đồ đang tải hoặc lỗi thì không cảnh báo. Không làm rộng bảng, không tràn ngang.
- Kịch bản: khi quản lý không phải trưởng phòng thì bảng có cảnh báo [test: e2e/cr196/cr199-staff-head.spec.ts » quản lý cũ không phải trưởng phòng: cảnh báo ở bảng và hộp, đổi phòng vẫn giữ quản lý]
- Kịch bản: khi màn 390px thì cảnh báo đọc được và không tràn ngang [test: e2e/cr196/cr199-staff-head.spec.ts » 390px: cảnh báo đọc được trên thẻ, nút gợi ý cao ≥ 44px, không tràn ngang]
- Kịch bản: khi dòng có cảnh báo ở 1280 thì cao ≤ 72px và không cuộn ngang [test: e2e/cr196/cr199-staff-head.spec.ts » dòng có cảnh báo cao ≤ 72px và bảng không cuộn ngang ở 1280px]
- Kịch bản: khi dòng có cảnh báo ở 1399 thì cao ≤ 72px và không cuộn ngang [test: e2e/cr196/cr199-staff-head.spec.ts » dòng có cảnh báo cao ≤ 72px và bảng không cuộn ngang ở 1399px]
- Kịch bản: khi dòng có cảnh báo ở 1440 thì cao ≤ 72px và không cuộn ngang [test: e2e/cr196/cr199-staff-head.spec.ts » dòng có cảnh báo cao ≤ 72px và bảng không cuộn ngang ở 1440px]
- Kịch bản: khi sơ đồ đang tải hoặc lỗi thì không cảnh báo [test: apps/workspace-web/src/features/company/staff/heads.cr199.test.ts » org đang tải hoặc lỗi thì không cảnh báo sai]

### MODIFIED company/nhan-vien-tai-khoan-ui.md
#### Yêu cầu: Mật khẩu tạm không nằm trong dữ liệu của mutation (#322)
Khi Thêm nhân viên hoặc Mở lại thành công, mật khẩu tạm đi thẳng từ phản hồi vào hộp «hiện một lần»; dữ liệu mutation (cache) trả về không có mật khẩu. Đóng hộp thì mật khẩu bị xoá khỏi state. Không lưu vào cache, storage, log hay thông báo.
- Kịch bản: khi mutation thành công thì cache không chứa mật khẩu, hộp vẫn nhận được và đóng hộp thì state hết [test: apps/workspace-web/src/features/company/staff/temp-password.test.ts » mutation thành công: cache không chứa mật khẩu, hộp vẫn nhận được, đóng hộp thì state hết]
- Kịch bản: khi đối chứng cách cũ thì cache chứa mật khẩu [test: apps/workspace-web/src/features/company/staff/temp-password.test.ts » đối chứng: trả nguyên temp_password từ mutationFn thì cache CHỨA mật khẩu]
- Kịch bản: khi Thêm hoặc Mở lại thì mật khẩu đi qua passThroughTemp [test: apps/workspace-web/src/features/company/staff/temp-password.test.ts » AddStaffDialog đưa mật khẩu qua passThroughTemp cho cả create lẫn reopen]
