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

## Kịch bản
- Điện thoại 390px: menu tài khoản mở «Nhóm quyền» [test: e2e/cr196/ui-fixes.spec.ts » menu tài khoản có «Nhân viên & sơ đồ» và «Nhóm quyền»]
- Điện thoại: nút đóng hộp ≥ 44px [test: e2e/cr196/ui-fixes.spec.ts » nút đóng hộp thoại cao và rộng ≥ 44px]
- Nhân viên nội bộ có 2 lối CÔNG TY, đối tác không [test: apps/workspace-web/src/shell/nav.test.ts » nhân viên nội bộ có hai lối CÔNG TY]

## Quyết định trong lúc làm
1. «Thành viên & điểm đối tác» (`contracts.settings.more`) trỏ `/contracts/settings` (màn Cài đặt Sổ Hợp Tác), KHÁC màn CÔNG TY ⇒ giữ.
2. Server `POST offboard` luôn đòi `receiver_id` (contract `OffboardRequestSchema`); không đổi contract ⇒ khi không có việc để chuyển, client gửi người thao tác làm người nhận dự phòng (không chuyển gì, không chuông). Người Evolu (platform) vẫn phải chọn.

## Delta (so với docs/current)
Trạng thái gộp: chưa gộp
