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
- [ ] A14b Hộp «Thêm nhân viên»
- [ ] A17 Hộp «Cho nghỉ việc» + proxy `/company/staff/` → hub (rsbuild + nginx)
- [ ] Xoá `i18n-pending.ts` + mã chết `features/org` (OrgPage, MemberCells)

## Không làm / Chạm
Không đổi contract. Chạm `ww/features/company/staff/*`, `packages/i18n/locales/company/*`, `e2e/cr196-*.spec.ts`.

## Test tối thiểu
`bun test apps/workspace-web/src/features/company/staff`; e2e viết, không chạy.

## Quyết định trong lúc làm
1. Menu «Cấp lại mật khẩu tạm» hiện cho mọi dòng đang làm/khoá (API chưa trả «chưa đăng nhập»); đã đăng nhập ⇒ 400 `already_logged_in` hiện lời giải thích. Đề xuất backend-lead: thêm `never_logged_in` vào StaffRow.
2. Workspace-web chỉ cho người công ty; không có ô lý do hỗ trợ trừ khi `me.role = platform_admin` (A17/A14b).

## Delta (so với docs/current)
Trạng thái gộp: chưa gộp

### ADDED sht/cong-ty-nhan-vien.md
#### Yêu cầu: Tab Nhân viên
Công ty xem danh sách nhân viên theo chip trạng thái, lọc theo phòng ban và nhóm quyền, tìm theo tên hoặc tên đăng nhập; điện thoại hiện thẻ.
- Kịch bản: khi quản trị mở tab Nhân viên thì thấy cột Email, chip Đang làm được chọn và menu ⋯ của người khác [test: e2e/cr196-staff.spec.ts » quản trị thấy cột Email]
- Kịch bản: khi người chỉ xem mở tab thì không có cột Email và không có menu ⋯ [test: e2e/cr196-staff.spec.ts » người chỉ xem `an`]
- Kịch bản: dòng của chính mình không có Cho nghỉ việc [test: e2e/cr196-staff.spec.ts » dòng của chính mình]
- Kịch bản: quản trị chuyển phòng ban cho một người [test: e2e/cr196-staff.spec.ts » chuyển phòng ban]
- Kịch bản: cấp lại mật khẩu tạm hiện một lần kèm nút Chép [test: e2e/cr196-staff.spec.ts » cấp lại mật khẩu tạm]
- Kịch bản: chip Đã nghỉ chỉ có Mở lại tài khoản [test: e2e/cr196-staff.spec.ts » chip Đã nghỉ]
- Kịch bản: menu theo quyền, trạng thái và dòng của mình [test: apps/workspace-web/src/features/company/staff/staff.lib.test.ts » quyền: cột email và menu]
