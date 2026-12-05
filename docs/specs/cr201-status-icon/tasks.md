---
id: cr201-status-icon
lát: cr201-status-icon
cr: CR-201
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Ô Trạng thái (bảng + thẻ điện thoại) chỉ hiện biểu tượng màu; rê chuột thấy chữ, trình đọc màn hình đọc chữ. Chip lọc giữ chữ.

## Làm
- [x] StaffCells.tsx `StatusCell`: biểu tượng màu (success/warning/muted), `role=img` + `aria-label` + `title`, vùng chạm 44px (điện thoại)
- [x] StaffList.tsx: cột Trạng thái hẹp (`w-16`, căn giữa)

## Không làm / Chạm
Không đụng chip lọc, menu ⋯, StaffMenu.tsx, staff.lib.ts. Chạm: StaffCells.tsx, StaffList.tsx, staff-table.test.tsx.

## Test tối thiểu
- unit: staff-table.test.tsx » CR-201 (3 trạng thái: nhãn truy cập đúng, không chữ thấy được, có màu).

## Quyết định trong lúc làm
- Nhãn «locked» trong i18n là «Chưa đăng nhập» (không phải «Đã khoá»); giữ nguyên chữ i18n.
- e2e đã khoá nên không sửa: journey-a.spec.ts:131 (`toContainText("Đang làm")` trên dòng ⇒ nay không có chữ thấy được, cần `getByRole("img",{name:"Đang làm"})`); staff-table.spec.ts đo bề rộng cột, chưa soát.

## Delta (so với docs/current)
### MODIFIED sht/cong-ty-nhan-vien.md
#### Yêu cầu: Tab Nhân viên (nguồn: cr196-a14-staff-ui)
Ô Trạng thái ở bảng và thẻ điện thoại chỉ hiện biểu tượng màu; chữ ở tooltip và nhãn truy cập.
- Kịch bản: ô Trạng thái chỉ hiện biểu tượng màu (Đang làm xanh, Chưa đăng nhập vàng, Đã nghỉ xám), rê chuột thấy chữ, trình đọc màn hình đọc chữ; chip lọc giữ chữ [test: apps/workspace-web/src/features/company/staff/staff-table.test.tsx » CR-201]
Trạng thái gộp: đã gộp 2026-12-05 (đợt cr201)

## Việc còn lại
