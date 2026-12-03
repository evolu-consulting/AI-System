# Công ty · Dữ liệu việc (CR-196 đợt B)

Cập nhật: 2026-12-03 · Nguồn: cr196-b9-tasks-db (đợt cr196b).

#### Yêu cầu: Dữ liệu việc cách ly theo công ty, đối tác không bao giờ thấy (BR-GV-8, Q1)
Việc, tệp của việc và lịch sử nằm trong gói Hợp đồng (`contracts.tasks`, `task_files`, `task_events`). Mọi nhân viên đang làm trong công ty đọc được mọi việc của công ty mình; công ty khác và đối tác (user ngoài) không thấy gì và không ghi được. Quyền sửa kiểm ở luật và API, không ở RLS.
- Kịch bản: người làm (không phải người giao) và nhân viên không dính tới việc đều thấy mọi việc, tệp, lịch sử của công ty mình [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » người làm (không phải người tạo) và nhân viên không dính tới việc đều thấy mọi việc của công ty mình]
- Kịch bản: công ty khác chỉ thấy việc của mình, không ghi được vào việc của công ty này [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » công ty khác không ghi được vào việc của công ty này]
- Kịch bản: đối tác của chính công ty này không thấy gì ở cả 3 bảng và không ghi được [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » đối tác (user kind=external) của chính công ty này KHÔNG thấy gì ở cả 3 bảng]
- Kịch bản: mọi bảng việc mới được bộ RLS chung kiểm cách ly tenant [test: packages/test-kit/src/rls-suite.ts » ghi chéo]

#### Yêu cầu: Lịch sử thay đổi chỉ thêm, không ai sửa hay xoá (BR-GV-9, D10)
Lịch sử ghi ai, lúc nào, loại thao tác, từng trường cũ → mới. Role ứng dụng không UPDATE, DELETE, TRUNCATE được.
- Kịch bản: nhân viên thêm được dòng lịch sử, còn UPDATE, DELETE, TRUNCATE đều bị từ chối [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » nhân viên thêm được dòng lịch sử]
- Kịch bản: loại lịch sử lạ hoặc thay đổi không phải mảng bị chặn [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » lịch sử: loại lạ hoặc `changes` không phải mảng bị chặn]

#### Yêu cầu: Giới hạn dữ liệu của việc (BR-GV-1)
Tiêu đề 1–200 ký tự, mô tả ≤ 2.000, tối đa 5 tệp, trạng thái Cần làm / Đang làm / Xong / Đã huỷ; Xong có mốc xong, Đã huỷ có người và mốc huỷ.
- Kịch bản: tiêu đề rỗng hoặc quá 200, mô tả quá 2.000, trạng thái lạ bị CHECK chặn [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » tiêu đề rỗng/khoảng trắng hoặc > 200 ký tự]
- Kịch bản: đúng 200 và 2.000 ký tự thì lưu được [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » đúng 200 ký tự tiêu đề và 2.000 ký tự mô tả thì lưu được]
- Kịch bản: Xong thiếu mốc xong hoặc Đã huỷ thiếu người huỷ bị chặn [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » Xong phải có mốc xong]
- Kịch bản: tối đa 5 tệp mỗi việc, ô trùng, tệp trùng, tệp công ty khác đều bị chặn [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » tối đa 5 tệp mỗi việc]
- Kịch bản: tiêu đề, mô tả, tệp ở luật tạo việc cùng giới hạn [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » tiêu đề rỗng hoặc > 200, mô tả > 2.000 ký tự thì từ chối]
- Kịch bản: yêu cầu tạo việc quá 5 tệp hoặc tiêu đề quá 200 bị từ chối ngay ở kiểu dùng chung [test: packages/contracts/src/pack-contracts/work-items.test.ts » tạo việc: cắt khoảng trắng tiêu đề]

#### Yêu cầu: Danh sách và ô số đọc bằng một câu theo chỉ mục (BR-QV-6, CR-151)
Danh sách tải dần 20 việc theo con trỏ (hạn, id); ô số Đang chờ, Trễ hạn, Xong tuần này đếm trên toàn bộ việc của tab.
- Kịch bản: danh sách mặc định theo con trỏ, ô số và Xong tuần này dùng chỉ mục, không sắp xếp lại [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » danh sách mặc định theo con trỏ]
- Kịch bản: con trỏ mã hoá rồi giải mã đúng; con trỏ hỏng hoặc ngày không có thật thì bị từ chối [test: apps/hub-api/src/modules/packs/contracts/domain/work-access.rules.test.ts » mã hoá rồi giải mã ra đúng]
- Kịch bản: «Xong tuần này» tính từ thứ Hai 00:00 giờ Việt Nam [test: apps/hub-api/src/modules/packs/contracts/domain/work-time.rules.test.ts » «Xong tuần này»]
- Kịch bản: việc Xong xếp cuối danh sách, rồi hạn tăng dần, rồi id [test: apps/hub-api/src/modules/packs/contracts/domain/work-access.rules.test.ts » việc Xong xếp CUỐI danh sách]
- Kịch bản: tab Tôi đã giao không gồm việc tự giao cho mình [test: apps/hub-api/src/modules/packs/contracts/domain/work-access.rules.test.ts » việc tính là «đã giao» khi người giao là mình]
- Kịch bản: query nhận chuỗi, có chip Trễ hạn và ô tìm theo tiêu đề [test: packages/contracts/src/pack-contracts/work-items.test.ts » query là chuỗi]
- Kịch bản: danh sách trả ngày hôm nay của máy chủ theo giờ Việt Nam [test: packages/contracts/src/pack-contracts/work-items.test.ts » danh sách trả ngày hôm nay]

#### Yêu cầu: Việc không bị xoá (BR-QV-5)Việc bị huỷ thì giữ lại. Role ứng dụng không xoá được; xoá việc còn lịch sử bị FK chặn; tenant-purge chạy bằng chủ bảng vẫn dọn được.- Kịch bản: role ứng dụng xoá việc bị từ chối, chủ bảng xoá việc còn lịch sử bị chặn [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » role ứng dụng xoá việc bị từ chối]
- Kịch bản: tenant-purge xoá lịch sử và tệp trước rồi mới xoá việc [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » tenant-purge (chạy bằng chủ bảng, con trước cha) vẫn xoá được]

#### Yêu cầu: Migration chỉ thêm, chạy lại được trên DB đã có dữ liệu
- Kịch bản: không ALTER bảng cũ; chạy lại giữ nguyên số hàng và policy, RLS và lịch sử bất biến vẫn đúng [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » chỉ thêm: không ALTER/DROP bảng cũ]

#### Yêu cầu: Mức Việc của người dùng lấy từ nhóm quyền, có hiệu lực ngay (BR-NQ-7)
hub-api đọc `admin.company_roles.task_level` mỗi request; `all` là Quản lý mọi việc.
- Kịch bản: DB all → Quản lý mọi việc, assign → Giao việc, own → Việc của mình; giá trị lạ hoặc chưa có nhóm → Việc của mình [test: apps/hub-api/src/modules/packs/contracts/domain/work-access.rules.test.ts » DB all → manage]
- Kịch bản: mức Việc của mình không giao cho người khác; Giao việc trở lên thì được [test: apps/hub-api/src/modules/packs/contracts/domain/work-access.rules.test.ts » mức Việc của mình không giao cho người khác]

#### Yêu cầu: Tạo việc (BR-GV-1…4, B1, B2)
- Kịch bản: mức Giao việc giao cho người khác thì lưu tiêu đề đã cắt khoảng trắng và ghi lịch sử «giao» [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » mức Giao việc giao cho người khác]
- Kịch bản: mức Việc của mình chỉ tạo cho chính mình, người khác bị từ chối [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » mức Việc của mình chỉ tạo cho chính mình]
- Kịch bản: không giao cho người đã nghỉ hoặc không thuộc công ty [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » không giao cho người đã nghỉ]
- Kịch bản: hạn không trước hôm nay, đúng ngày theo giờ Việt Nam quanh nửa đêm [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » hạn không trước hôm nay: hôm nay được]
- Kịch bản: hạn mặc định hôm nay cộng 3 ngày theo giờ Việt Nam [test: apps/hub-api/src/modules/packs/contracts/domain/work-time.rules.test.ts » hạn mặc định]
- Kịch bản: trễ hạn tính theo giờ Việt Nam, hạn hôm nay chưa trễ, Xong và đã huỷ không trễ [test: apps/hub-api/src/modules/packs/contracts/domain/work-time.rules.test.ts » hạn hôm nay chưa trễ]

#### Yêu cầu: Đổi trạng thái (BR-GV-5, BR-GV-6, B3)
Cần làm → Đang làm → Xong; Xong → Đang làm; «Báo xong» thẳng từ Cần làm. Người đổi: người làm, người giao, mức Quản lý mọi việc. Việc đã huỷ không đổi nữa.
- Kịch bản: người làm (không phải người giao) đổi từng bước và lịch sử ghi từng dòng [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » người làm (không phải người giao): Cần làm → Đang làm → Xong]
- Kịch bản: Báo xong thẳng từ Cần làm; Mở lại xoá mốc xong [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » «Báo xong» thẳng từ Cần làm]
- Kịch bản: bước không hợp lệ và việc đã huỷ bị chặn [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » bước không hợp lệ bị chặn]
- Kịch bản: người giao và mức Quản lý mọi việc đổi được; trưởng phòng và người chỉ xem thì không [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » người giao và mức Quản lý mọi việc đổi được]
- Kịch bản: bảng ai đổi được trạng thái, sửa, nhắc, huỷ theo người giao, người làm, trưởng phòng, mức [test: apps/hub-api/src/modules/packs/contracts/domain/work-access.rules.test.ts » ai làm được gì (người làm khác người giao)]

#### Yêu cầu: Sửa việc kiểu Jira có lịch sử cũ → mới (BR-QV-1, BR-QV-2, B4, B7)
- Kịch bản: người giao sửa hạn việc đã Xong, lưu được, lịch sử ghi hạn cũ → mới, việc vẫn Xong [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » người giao sửa hạn việc đã Xong]
- Kịch bản: người giao, người làm, trưởng phòng của người làm, mức Quản lý mọi việc sửa được; người chỉ xem thì không [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » người giao, người làm, trưởng phòng của người làm, mức Quản lý mọi việc sửa được]
- Kịch bản: đổi người làm đưa việc về Cần làm, người làm cũ và mới đều được báo [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » đổi người làm đưa việc về Cần làm]
- Kịch bản: mức Việc của mình chỉ chuyển việc cho chính mình; người nhận phải đang làm [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » mức Việc của mình chỉ chuyển việc cho chính mình]
- Kịch bản: đổi hạn về trước hôm nay bị chặn; giữ hạn đã trễ khi sửa trường khác thì không [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » đổi hạn về trước hôm nay bị chặn]
- Kịch bản: sửa không đổi gì thì báo không đổi; việc đã huỷ không sửa được [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » sửa không đổi gì]
- Kịch bản: tệp thêm lấy ô trống nhỏ nhất, bớt ghi tên, tối đa 5, tệp lạ bị từ chối [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » tệp: thêm lấy ô trống nhỏ nhất]

#### Yêu cầu: Nhắc một hoặc nhiều việc (BR-QV-3, BR-QV-4, B6)
- Kịch bản: trưởng phòng nhắc 3 việc của 3 người, mỗi người một chuông; nhắc lại ngay thì bỏ qua cả 3 [test: apps/hub-api/src/modules/packs/contracts/domain/work-remind-cancel.rules.test.ts » trưởng phòng nhắc 3 việc của 3 người]
- Kịch bản: nhiều việc của cùng một người gộp một chuông, đếm việc trễ hạn [test: apps/hub-api/src/modules/packs/contracts/domain/work-remind-cancel.rules.test.ts » nhiều việc của cùng một người gộp một chuông]
- Kịch bản: đúng 4 giờ thì nhắc được, 3 giờ 59 phút thì chưa [test: apps/hub-api/src/modules/packs/contracts/domain/work-remind-cancel.rules.test.ts » đúng 4 giờ kể từ lần nhắc trước]
- Kịch bản: bỏ qua việc Xong, đã huỷ, không đủ quyền, không tồn tại; id trùng tính một lần [test: apps/hub-api/src/modules/packs/contracts/domain/work-remind-cancel.rules.test.ts » bỏ qua việc Xong, đã huỷ, không đủ quyền]
- Kịch bản: người làm không tự nhắc; việc tự giao cho mình không có chuông [test: apps/hub-api/src/modules/packs/contracts/domain/work-remind-cancel.rules.test.ts » người làm (không phải người giao) không tự nhắc]
- Kịch bản: quá 50 việc một lần bị từ chối [test: apps/hub-api/src/modules/packs/contracts/domain/work-remind-cancel.rules.test.ts » tối đa 50 việc một lần]
- Kịch bản: nhắc một việc bị bỏ qua thì trả đúng mã lỗi [test: apps/hub-api/src/modules/packs/contracts/domain/work-remind-cancel.rules.test.ts » nhắc một việc bị bỏ qua]
- Kịch bản: yêu cầu nhắc 1–50 việc không trùng [test: packages/contracts/src/pack-contracts/work-items.test.ts » nhắc: 1–50 việc]

#### Yêu cầu: Huỷ việc và chuyển việc khi nghỉ việc (BR-QV-5, BR-NG-2)
- Kịch bản: người giao huỷ việc Cần làm hoặc Đang làm, ghi ai và lúc nào, có dòng lịch sử [test: apps/hub-api/src/modules/packs/contracts/domain/work-remind-cancel.rules.test.ts » người giao huỷ việc Cần làm/Đang làm]
- Kịch bản: trưởng phòng và mức Quản lý mọi việc huỷ được; người làm và người chỉ xem thì không [test: apps/hub-api/src/modules/packs/contracts/domain/work-remind-cancel.rules.test.ts » trưởng phòng của người làm và mức Quản lý mọi việc huỷ được]
- Kịch bản: không huỷ việc đã Xong và không huỷ lại việc đã huỷ [test: apps/hub-api/src/modules/packs/contracts/domain/work-remind-cancel.rules.test.ts » không huỷ việc đã Xong]
- Kịch bản: cho nghỉ việc thì lịch sử ghi chuyển người làm, không đổi trạng thái hay hạn [test: apps/hub-api/src/modules/packs/contracts/domain/work-remind-cancel.rules.test.ts » cho nghỉ việc: lịch sử ghi chuyển người làm]

#### Yêu cầu: Nút trên chi tiết việc và tab nào hiện cho ai (Màn 3, BR-GV-8, B5)
- Kịch bản: Cần làm — người làm thấy Bắt đầu làm, Báo xong, Sửa; người giao thêm Nhắc, Huỷ [test: apps/hub-api/src/modules/packs/contracts/domain/work-access.rules.test.ts » Cần làm: người làm thấy Bắt đầu làm]
- Kịch bản: Xong có Mở lại và Sửa, không Nhắc hay Huỷ [test: apps/hub-api/src/modules/packs/contracts/domain/work-access.rules.test.ts » Xong: có Mở lại và Sửa]
- Kịch bản: việc đã huỷ không nút nào; người chỉ xem luôn không nút [test: apps/hub-api/src/modules/packs/contracts/domain/work-access.rules.test.ts » Đã huỷ: không nút nào cho ai]
- Kịch bản: tab Việc được giao mọi người; Tôi đã giao ai từng giao; Việc của phòng trưởng phòng; Việc cả công ty mức Quản lý mọi việc [test: apps/hub-api/src/modules/packs/contracts/domain/work-access.rules.test.ts » Việc được giao: mọi người]
- Kịch bản: mở tab không được phép bị từ chối ở máy chủ [test: apps/hub-api/src/modules/packs/contracts/domain/work-access.rules.test.ts » mở tab không được phép bị từ chối ở máy chủ]

#### Yêu cầu: Kiểu dùng chung cho API và giao diện, không lộ email
- Kịch bản: người trong việc chỉ có id, tên, cờ đã nghỉ; email bị từ chối [test: packages/contracts/src/pack-contracts/work-items.test.ts » người trong việc chỉ có id, tên, cờ đã nghỉ]
- Kịch bản: bản sao domain khớp contracts từng giá trị và mã lỗi [test: apps/hub-api/src/modules/packs/contracts/domain/work-mirror.test.ts » trạng thái, mức, tab, nút, loại lịch sử, trường đổi khớp từng giá trị]

