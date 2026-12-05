# Công ty · Cho nghỉ việc (CR-196)

Cập nhật: 2026-12-05 · Nguồn: cr196-a10-offboard (đợt gop-2026-12-01-d8).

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

#### Yêu cầu: Xoá tài khoản tạo nhầm (CR-201, nguồn: cr201-staff-delete; ngoại lệ hẹp của «Không xoá tài khoản», BR-NG-4)
Tài khoản không bao giờ bị xoá, trừ một ngoại lệ: Nhân viên: Quản trị xoá «tạo nhầm» một người chưa từng đăng nhập, không phải quản trị, không quản lý ai và không còn dữ liệu nào (hợp đồng, việc, bước duyệt, uỷ quyền, tin nhắn, bài… kể cả đã xong). Còn dính một trong các điều kiện đó thì dùng Cho nghỉ việc. Xoá xong tên đăng nhập dùng lại được; nhật ký ghi việc xoá. Code chính: `apps/admin-api/src/modules/company/staff.delete.ts` (DELETE `/company/staff/:id`), đếm tham chiếu hub `hub.staff_refs` (migration 0177).
- Kịch bản: người chưa đăng nhập và không dữ liệu thì cờ xoá bật, xoá được, nhật ký ghi, tên đăng nhập tạo lại được [test: apps/admin-api/src/modules/company/staff.delete.int.test.ts » chưa đăng nhập, không dữ liệu ⇒ cờ can_delete = true, xoá được, nhật ký ghi, tên đăng nhập dùng lại được]
- Kịch bản: đã đăng nhập thì từ chối 409 và người còn nguyên [test: apps/admin-api/src/modules/company/staff.delete.int.test.ts » đã đăng nhập ⇒ cờ false, DELETE 409 logged_in, người vẫn còn]
- Kịch bản: còn dữ liệu hub (kể cả uỷ quyền đã thu hồi) thì từ chối 409 và không xoá gì [test: apps/admin-api/src/modules/company/staff.delete.int.test.ts » còn dữ liệu ở hub (uỷ quyền đã thu hồi vẫn tính) ⇒ cờ false, 409 has_data, không xoá gì]
- Kịch bản: còn việc hoặc tin nhắn ở gói Hợp đồng (đã xong cũng tính) thì từ chối [test: apps/admin-api/src/modules/company/staff.delete.int.test.ts » còn việc / tin nhắn ở gói Hợp đồng (đã xong cũng tính) ⇒ 409 has_data]
- Kịch bản: còn là người phụ trách HĐ nhận, người duyệt hoặc người ký của luồng duyệt, được cấp agent, hoặc có phiếu xin đổi chữ ký thì không xoá [test: apps/admin-api/src/modules/company/staff.delete.int.test.ts » từng loại tham chiếu còn lại đều chặn xoá: HĐ nhận (người phụ trách), luồng duyệt (người duyệt, người ký), agent, chữ ký xin đổi]
- Kịch bản: người Evolu xoá thay công ty: thiếu lý do thì bị từ chối, có lý do thì xoá được [test: apps/admin-api/src/modules/company/staff.delete.int.test.ts » người Evolu (platform_admin + ?tenant_id): thiếu lý do ⇒ từ chối, có lý do ⇒ xoá được]
- Kịch bản: đang quản lý người khác thì từ chối, hết quản lý thì xoá được [test: apps/admin-api/src/modules/company/staff.delete.int.test.ts » đang quản lý người khác ⇒ 409 has_org (xoá sẽ làm người khác mất quản lý)]
- Kịch bản: chỉ có quyền Xem, tự xoá mình, hoặc người công ty khác thì bị từ chối [test: apps/admin-api/src/modules/company/staff.delete.int.test.ts » quyền: chỉ có Xem ⇒ 403, không xoá chính mình, người công ty khác ⇒ 404 (RLS)]
- Kịch bản: người được giao quyền Nhân viên: Quản trị (không phải người tạo) xoá được người do quản lý khác tạo [test: apps/admin-api/src/modules/company/staff.delete.int.test.ts » N2: người được giao quyền Nhân viên: Quản trị (không phải người tạo) xoá được người do M1 tạo]
- Kịch bản: người đang hoặc từng là quản trị thì không xoá [test: apps/admin-api/src/modules/company/staff.delete.int.test.ts » người đang/từng là quản trị ⇒ 409 admin (kể cả chưa đăng nhập)]
- Kịch bản: hàm đếm tham chiếu chỉ đếm đúng công ty và chỉ cấp cho quản trị công ty [test: apps/admin-api/src/modules/company/staff.delete.int.test.ts » công ty khác không đếm lẫn, gọi sai công ty ⇒ từ chối, chỉ admin_rw gọi được]
- Kịch bản: menu hiện «Xoá (tạo nhầm)» theo cờ máy chủ, không cờ thì mục mờ kèm lý do [test: apps/workspace-web/src/features/company/staff/staff.lib.test.ts » CR-201: «Xoá (tạo nhầm)» theo cờ máy chủ, không cờ ⇒ mục mờ, không Nhân viên: Quản trị / dòng của mình ⇒ không có]
- Kịch bản: luật từ chối theo thứ tự cố định, người Evolu không cần mức Nhân viên [test: apps/admin-api/src/modules/company/staff.rules.test.ts » thứ tự lý do cố định]
