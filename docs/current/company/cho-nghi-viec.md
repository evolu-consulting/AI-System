# Công ty · Cho nghỉ việc (CR-196)

Cập nhật: 2026-12-01 · Nguồn: cr196-a10-offboard (đợt gop-2026-12-01-d8).

#### Yêu cầu: Cho nghỉ việc một lần, đủ hoặc không gì cả (nguồn: cr196-a10-offboard)
Quản trị Nhân viên cho một người nghỉ: khoá đăng nhập, đăng xuất mọi phiên, chuyển hợp đồng đang phụ trách và bước duyệt đang giữ sang người nhận, người nhận nhận một thông báo gộp.
- Kịch bản: cho nghỉ với người nhận hợp lệ thì hợp đồng và bước duyệt chuyển sang người nhận, người nghỉ bị khoá và mất phiên, người nhận có một thông báo gộp, nhật ký có dòng khoá [test: apps/hub-api/src/modules/staff-offboard/offboard.int.test.ts » đường chính (N2: HĐ do người khác tạo)]
- Kịch bản: có một bước duyệt người nhận không nhận được thì báo danh sách chặn và không đổi gì [test: apps/hub-api/src/modules/staff-offboard/offboard.int.test.ts » chặn giữa chừng]
- Kịch bản: người nhận đã nghỉ, ở công ty khác hoặc chính người nghỉ thì báo người nhận không hợp lệ [test: apps/hub-api/src/modules/staff-offboard/offboard.int.test.ts » người nhận đã nghỉ / công ty khác / chính người nghỉ]
- Kịch bản: cho nghỉ người cuối có Phân quyền hoặc Nhân viên: Quản trị thì bị từ chối [test: apps/hub-api/src/modules/staff-offboard/offboard.int.test.ts » người cuối có Phân quyền / Nhân viên: Quản trị]
- Kịch bản: người không có Nhân viên: Quản trị hoặc tự cho mình nghỉ thì bị từ chối [test: apps/hub-api/src/modules/staff-offboard/offboard.int.test.ts » người làm không có Nhân viên: Quản trị]
- Kịch bản: xem trước hiện số hợp đồng, bước duyệt, uỷ quyền đang hiệu lực và người nhận mặc định là quản lý trực tiếp [test: apps/hub-api/src/modules/staff-offboard/offboard.int.test.ts » xem trước: đếm HĐ + bước duyệt + uỷ quyền]
- Kịch bản: nhân viên hỗ trợ Evolu thiếu lý do thì bị từ chối, có lý do thì làm được và nhật ký ghi thao tác hỗ trợ kèm lý do [test: apps/hub-api/src/modules/staff-offboard/offboard-links.int.test.ts » platform_admin thiếu lý do]
- Kịch bản: người nhận không dùng Hợp đồng thì từng hợp đồng bị báo chặn [test: apps/hub-api/src/modules/staff-offboard/offboard.int.test.ts » người nhận không dùng Hợp đồng]
- Kịch bản: bước duyệt giao đích danh và chuyển cấp tới người nghỉ chuyển sang người nhận [test: apps/hub-api/src/modules/staff-offboard/offboard-links.int.test.ts » giao đích danh + chuyển cấp chuyển sang người nhận]
- Kịch bản: bước duyệt mọi người đã bỏ phiếu không chặn và hàng uỷ quyền không chuyển [test: apps/hub-api/src/modules/staff-offboard/offboard-links.int.test.ts » đã bỏ phiếu ở task «mọi người» không chặn]
- Kịch bản: bước duyệt mọi người giao đích danh cho người nghỉ thì báo chặn [test: apps/hub-api/src/modules/staff-offboard/offboard-links.int.test.ts » duyệt «mọi người» giao đích danh]
- Kịch bản: người chỉ có quyền quản trị nhân viên cho nghỉ người có quyền quản trị phân quyền thì bị từ chối, người có quyền quản trị phân quyền thì được [test: apps/hub-api/src/modules/staff-offboard/offboard-links.int.test.ts » người chỉ có Nhân viên: Quản trị ⇒ 403]
- Kịch bản: hai quản trị cho nghỉ chéo nhau cùng lúc thì chỉ một thành công [test: apps/hub-api/src/modules/staff-offboard/offboard-links.int.test.ts » A cho B nghỉ và B cho A nghỉ cùng lúc]
