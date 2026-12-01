---
id: cr196-ui-admin
lát: cr196-ui-admin
cr: CR-196
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Sửa soát UI #7, #8, #18 ở admin-web (+ SQL đếm ở admin-api).

## Làm
- [x] #7 nút «Mở CÔNG TY» ở banner → workspace `/company/staff` (app `contracts` + SSO).
- [x] #8 Việt hoá nhật ký/Tổng quan, «Nhân viên»; đếm theo định nghĩa workspace.
- [x] #18 đường dẫn đầu trang điện thoại chỉ còn mục cuối; «nhân viên» thay «thành viên».

## Không làm / Chạm
workspace-web, quyền, migration. Chạm: overview.repo.ts, Topbar, TenantDetailPage, i18n vi/en.

## Test tối thiểu
overview.staff-def.int.test.ts (chưa chạy được trên evotest từ Git Bash).

## Quyết định trong lúc làm
- Nguyên nhân lệch: Tổng quan đếm mọi `admin.users` active (gồm kind=external) và «chưa đăng nhập» chỉ xét last_login_at null; workspace chỉ đếm kind=internal và «chưa đăng nhập» = must_change_password + chưa đăng nhập.
- Không đổi bộ lọc `login=never` của trang Người dùng (test khoá M1).

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d8)

### MODIFIED admin/tong-quan-bento.md
#### Yêu cầu: Tổng quan đếm nhân viên cùng định nghĩa workspace
Số «Nhân viên đang hoạt động» chỉ tính nhân viên nội bộ đang làm; «Nhân viên mới chưa đăng nhập» = còn làm, phải đổi mật khẩu, chưa từng đăng nhập.
- Kịch bản: khi có nhân viên ngoài, người nghỉ, người đã đổi mật khẩu thì không bị đếm vào chưa đăng nhập [test: apps/admin-api/src/modules/overview/overview.staff-def.int.test.ts » đếm chỉ nhân viên nội bộ đang làm]

### MODIFIED admin/ho-so-cong-ty.md
#### Yêu cầu: Banner công ty có nút mở CÔNG TY
- Kịch bản: khi tenant_admin mở trang công ty thì banner có nút «Mở CÔNG TY» sang `/company/staff` [test: thủ công — mở workspace cần SSO, e2e QC bổ sung]
- Kịch bản: khi xem trên điện thoại thì đường dẫn đầu trang chỉ còn mục cuối [test: thủ công — ảnh UAT 22-…-mobile]
