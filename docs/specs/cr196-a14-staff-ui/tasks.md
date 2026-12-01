---
id: cr196-a14-staff-ui
lát: cr196-a14-staff-ui
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: cr196-shell, A15, A16
---
## Plan (ngắn)
Ba lát nối tiếp trong một worktree: A14a (tab Nhân viên) → A14b (hộp Thêm + mật khẩu tạm) → A17 (hộp Cho nghỉ việc).
Gọi API chỉ ở `ww/features/company/staff/api.ts`; luật thuần ở `staff.lib.ts`.

## Làm
- [x] A14a Bảng/thẻ nhân viên, chip, lọc phòng/nhóm, tìm, menu ⋯ (Chuyển phòng ban, Cấp lại mật khẩu tạm, Mở lại tài khoản)
- [x] A14b Hộp «Thêm nhân viên»
- [x] A17 Hộp «Cho nghỉ việc» + proxy `/company/staff/` → hub (rsbuild + nginx)
- [x] Xoá `i18n-pending.ts` + mã chết `features/org` (OrgPage, MemberCells)

## Không làm / Chạm
Không đổi contract. Chạm `ww/features/company/staff/*`, `packages/i18n/locales/company/*`, `e2e/cr196-*.spec.ts`.

## Test tối thiểu
`bun test apps/workspace-web/src/features/company/staff`; e2e viết, không chạy.

## Quyết định trong lúc làm
1. `locked` = «Chưa đăng nhập» (staff.repo.ts:12): chỉ khi đó có «Cấp lại mật khẩu tạm»; chip và nhãn trạng thái ghi «Chưa đăng nhập».
2. Người Evolu (platform) không dùng workspace-web; ô lý do hỗ trợ chỉ là phòng hờ khi `me.role = platform_admin`.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-link)

### ADDED sht/cong-ty-nhan-vien.md
#### Yêu cầu: Tab Nhân viên
Công ty xem danh sách nhân viên theo chip trạng thái, lọc theo phòng ban và nhóm quyền, tìm theo tên hoặc tên đăng nhập; điện thoại hiện thẻ.
- Kịch bản: khi quản trị mở tab Nhân viên thì thấy cột Email, chip Đang làm được chọn và menu ⋯ của người khác [test: e2e/cr196/staff.spec.ts » quản trị thấy cột Email]
- Kịch bản: khi người chỉ xem mở tab thì không có cột Email và không có menu ⋯ [test: e2e/cr196/staff.spec.ts » người chỉ xem `an`]
- Kịch bản: dòng của chính mình không có Cho nghỉ việc [test: e2e/cr196/staff.spec.ts » dòng của chính mình]
- Kịch bản: quản trị chuyển phòng ban cho một người [test: e2e/cr196/staff.spec.ts » chuyển phòng ban]
- Kịch bản: cấp lại mật khẩu tạm hiện một lần kèm nút Chép [test: e2e/cr196/staff.spec.ts » cấp lại mật khẩu tạm]
- Kịch bản: chip Đã nghỉ chỉ có Mở lại tài khoản [test: e2e/cr196/staff.spec.ts » chip Đã nghỉ]
- Kịch bản: menu theo quyền, trạng thái và dòng của mình [test: apps/workspace-web/src/features/company/staff/staff.lib.test.ts » quyền: cột email chỉ cho Nhân viên: Quản trị; apps/workspace-web/src/features/company/staff/staff.lib.test.ts » menu ⋯ theo cờ × trạng thái]

### ADDED sht/cong-ty-them-nhan-vien.md
#### Yêu cầu: Thêm nhân viên
Quản trị nhập họ tên, hệ thống gợi ý tên đăng nhập (sửa được); nhóm quyền tự điền theo chức danh; tạo xong mật khẩu tạm hiện một lần kèm nút Chép.
- Kịch bản: khi nhập họ tên thì tên đăng nhập tự gợi ý và tạo xong hiện mật khẩu tạm một lần [test: e2e/cr196/add-staff.spec.ts » thêm nhân viên: tên đăng nhập tự gợi ý]
- Kịch bản: khi trùng người đang làm thì báo ngay tại ô, trùng người đã nghỉ thì hỏi mở lại tài khoản [test: e2e/cr196/add-staff.spec.ts » tên đăng nhập trùng người đang làm]
- Kịch bản: khi tên đăng nhập sai định dạng thì báo lỗi tiếng Việt [test: e2e/cr196/add-staff.spec.ts » sửa tên đăng nhập sai định dạng]
- Kịch bản: người chỉ xem không thấy nút Thêm nhân viên [test: e2e/cr196/add-staff.spec.ts » người chỉ xem]
- Kịch bản: tên đăng nhập hiển thị theo gợi ý hoặc chữ đã gõ [test: apps/workspace-web/src/features/company/staff/staff.lib.test.ts » tên đăng nhập: chưa sửa]

### ADDED sht/cong-ty-cho-nghi-viec.md
#### Yêu cầu: Hộp Cho nghỉ việc
Quản trị xem trước số hợp đồng, bước duyệt, việc đang làm sẽ chuyển và số uỷ quyền chỉ liệt kê; chọn người nhận (mặc định cấp quản lý trực tiếp) rồi bấm nút đỏ «Khoá đăng nhập & chuyển việc». Bị chặn thì liệt kê từng nhóm kèm lý do và cách xử lý; chưa có gì thay đổi.
- Kịch bản: khi mở hộp thì thấy số việc sẽ chuyển và người nhận mặc định là cấp quản lý [test: e2e/cr196/offboard.spec.ts » xem trước số việc]
- Kịch bản: khi cho nghỉ thành công thì người đó sang chip Đã nghỉ và hiện số việc đã chuyển [test: e2e/cr196/offboard.spec.ts » cho nghỉ thành công]
- Kịch bản: khi người nhận không nhận được hợp đồng thì hiện danh sách chặn kèm cách xử lý [test: e2e/cr196/offboard.spec.ts » bị chặn]
- Kịch bản: không cho nghỉ chính mình [test: e2e/cr196/offboard.spec.ts » không có Cho nghỉ việc ở dòng của mình]
- Kịch bản: mã chặn → vì sao và cách xử lý bằng tiếng Việt [test: apps/workspace-web/src/features/company/staff/staff.lib.test.ts » mã chặn nghỉ việc]
- Kịch bản: API cho nghỉ việc tới được hub ở dev proxy và nginx [test: apps/workspace-web/scripts/deploy-proxy.test.ts » CR-196 A17]
