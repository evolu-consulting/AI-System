---
id: cr196-ui-ws
lát: cr196-ui-ws
cr: CR-196
làn: nhanh
migration: không
---
## Plan (ngắn)
Sửa lỗi soát UI đợt A phía workspace-web (`docs/specs/CR-196/uat-ui-review.md` #1 #2 #3 #4 #5 #6 #9 #11 #12 #13 #16).

## Làm
- [x] #1 menu tài khoản (điện thoại) có «Nhân viên & sơ đồ», «Nhóm quyền» (`accountMenu` + `mobileOnly`)
- [x] #2 sau «Tạo tài khoản» chuyển chip «Chưa đăng nhập»
- [x] #3 ô Chức danh: chữ «Chọn chức danh», một dòng
- [x] #4 #13 hộp nhóm quyền: tiêu đề chế độ xem, câu «Chỉ xem» trong hộp, nút đọc rõ, thân cuộn có đệm
- [x] #5 nút «×» ≥ 44px trên điện thoại (web-kit dialog)
- [x] #6 «Cho nghỉ việc»: không có việc ⇒ ẩn ô người nhận; cần mà trống ⇒ «Chọn người nhận để tiếp tục»
- [x] #9 Kiêm nhiệm: hai câu tách dòng
- [x] #11 #12 PersonPick dáng Select (`fill`); «Huỷ» một kiểu (quiet)
- [x] #16 Chức danh rỗng: câu chỉ bước kế / câu cho người chỉ xem

## Không làm / Chạm
admin-web, #10 #14 #15 #17 #19. Không đổi contract/quyền/server.

## Quyết định trong lúc làm
1. «Thành viên & điểm đối tác» (`contracts.settings.more`) trỏ `/contracts/settings` (màn Cài đặt Sổ Hợp Tác), KHÁC màn CÔNG TY ⇒ giữ.
2. Server `POST offboard` luôn đòi `receiver_id` (contract `OffboardRequestSchema`); không đổi contract ⇒ khi không có việc để chuyển, client gửi người thao tác làm người nhận dự phòng (không chuyển gì, không chuông). Người Evolu (platform) vẫn phải chọn.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d8)

### ADDED sht/cong-ty-sua-ui-dot-a.md
#### Yêu cầu: Lối vào CÔNG TY trên điện thoại
Menu tài khoản trên điện thoại có «Nhân viên & sơ đồ» và «Nhóm quyền» (nhãn như thanh bên); đối tác không thấy.
- Kịch bản: khi nhân viên mở menu tài khoản ở 390px thì thấy hai mục và bấm «Nhóm quyền» sang `/company/roles` [test: e2e/cr196/ui-fixes.spec.ts » menu tài khoản có «Nhân viên & sơ đồ» và «Nhóm quyền»]
- Kịch bản: khi nhân viên nội bộ xem danh sách mục tài khoản thì có hai lối CÔNG TY, đối tác không có [test: apps/workspace-web/src/shell/nav.test.ts » nhân viên nội bộ có hai lối CÔNG TY]
#### Yêu cầu: Nút đóng hộp thoại đủ lớn trên điện thoại
- Kịch bản: khi mở hộp thoại ở 390px thì nút «×» cao và rộng từ 44px [test: e2e/cr196/ui-fixes.spec.ts » nút đóng hộp thoại cao và rộng ≥ 44px]
#### Yêu cầu: Cho nghỉ việc không bắt chọn người nhận khi không có việc
- Kịch bản: khi không có việc để chuyển thì không bắt chọn người nhận; có việc hoặc người Evolu thì phải chọn [test: apps/workspace-web/src/features/company/staff/staff.lib.test.ts » không có việc ⇒ không bắt chọn người nhận]
#### Yêu cầu: Không báo «Chỉ xem» khi chưa đọc xong quyền
- Kịch bản: khi quyền của người xem đang tải thì Nhân viên, Chức danh, Nhóm quyền chưa hiện câu «Chỉ xem»; đọc xong mà không có quyền mới hiện [test: apps/workspace-web/src/features/company/lib/company-levels.test.ts » đang đọc quyền ⇒ chưa kết luận «Chỉ xem»]
