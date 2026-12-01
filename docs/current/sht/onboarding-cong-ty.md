# onboarding cong ty

> **CR-127 (2026-11-11) — phần Thư viện/khe/sao chép/mẫu/máy duyệt cũ trong file này ĐÃ THAY THẾ:** xem [engine/quy-trinh-cr127.md](../engine/quy-trinh-cr127.md). Giữ làm lịch sử; chỗ mâu thuẫn thì file CR-127 thắng.

Cập nhật: 2026-11-08 · Nguồn: CR-125.

## CR-125 · Delta gộp 2026-11-08 (đợt cr125-docs-sync)

#### Yêu cầu: Quản trị công ty đầu tiên dùng được mọi app đã bật ngay sau onboarding (nguồn: cr125-ux-s1-onboard, onboard-groups)
Khi platform bật một app cho công ty (bước Ứng dụng của wizard), mọi quản trị công ty nội bộ của công ty đó tự vào vai Chủ gói của app; người dùng thường không được thêm. Bỏ qua bước Phân quyền không làm quản trị mất quyền.
Ngoài đường wizard, onboarding bằng file yaml (`deploy/tenants/*.yaml`, có `users:`) cũng đưa người dùng vào nhóm vai của mọi gói đã bật: quản trị công ty vào nhóm Chủ gói; người thường vào nhóm Nhân viên, hoặc nhóm khai ở `pack_role` (`owner`, `editor`, `viewer`). Chạy lại không nhân đôi và không xoá ai.
- Kịch bản: khi platform bật app `pkdemo` cho công ty có quản trị `admin-a` và người dùng `lan` thì `admin-a` ở nhóm Chủ gói với đủ 3 mã gói còn `lan` không có vai nào [test: apps/admin-api/src/modules/packs/packs.first-admin.int.test.ts » C1 · bật app bằng đường wizard]
- Kịch bản: khi công ty B bật app thì quản trị công ty A không bị đổi [test: apps/admin-api/src/modules/packs/packs.first-admin.int.test.ts » C1 · công ty B bật app]
- Kịch bản: khi platform lập công ty mới, bật Sổ Hợp Tác, bỏ qua bước Phân quyền thì quản trị công ty vào Sổ Hợp Tác thấy danh sách hợp đồng, không gặp "chưa có quyền dùng gói Hợp đồng" [test: e2e/journey-approval/cr125-s1-onboard.spec.ts » platform admin lập công ty]
- Kịch bản: khi yaml có một quản trị và hai người thường thì quản trị ở nhóm Chủ gói, người thường ở nhóm Nhân viên, người khai `pack_role: viewer` ở nhóm Người xem [test: apps/admin-api/src/modules/tenant-onboard/tenant-onboard.groups.int.test.ts » tenant mới]
- Kịch bản: khi chạy lại cùng file thì số thành viên các nhóm vai không đổi [test: apps/admin-api/src/modules/tenant-onboard/tenant-onboard.groups.int.test.ts » chạy lại]
- Kịch bản: khi thêm người mới vào yaml rồi chạy lại thì chỉ người mới được thêm và người đã bỏ khỏi file vẫn ở nhóm [test: apps/admin-api/src/modules/tenant-onboard/tenant-onboard.groups.int.test.ts » thêm người mới vào yaml]
- Kịch bản: khi quản trị khai `pack_role` thì file bị từ chối [test: apps/admin-api/src/modules/tenant-onboard/tenant-onboard.groups.int.test.ts » quản trị khai pack_role]

#### Yêu cầu: Bước Xem lại liệt kê việc còn thiếu kèm nút Sửa (nguồn: cr125-ux-s1-onboard)
Bước Xem lại của wizard hiện danh sách: chưa bật app nào; app chưa ai có vai; chưa có người dùng ngoài quản trị công ty; việc quy trình đang tắt của app đang dùng. Mỗi mục có liên kết "Sửa" tới đúng bước/tab. Không còn mục thì hiện "Công ty dùng được ngay".
- Kịch bản: khi chưa bật app thì chỉ có mục "chưa bật ứng dụng"; khi app đã bật mà chưa ai có vai thì có mục theo app đó; đủ trọn thì danh sách rỗng [test: apps/admin-web/src/features/tenants/lib/review-checklist.test.ts » reviewChecklist]
- Kịch bản: khi quản trị vừa lập công ty và bỏ qua phân quyền thì Xem lại báo chưa có người dùng khác nhưng không báo "chưa ai có vai" [test: e2e/journey-approval/cr125-s1-onboard.spec.ts » platform admin lập công ty]

#### Yêu cầu: Gán quy trình ngay trong wizard (nguồn: cr125-ux-s1-onboard)
Trong wizard, nút "Gán" ở dải "Cần xử lý" mở hộp chọn quy trình Thư viện (kèm kiểm dùng được ở công ty chưa) và gán xong ở lại bước, không thoát sang tab Quy trình.
- Kịch bản: khi bấm "Gán" trong wizard thì hộp "Gán quy trình cho công ty" mở tại bước [test: thủ công — UI hộp thoại tái dùng AssignFlow đã có e2e ở cr122-flows]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d3) — lát: onboard-groups, cr165-tenant-flows, cr165b-recv-owner, onboard-complete, tenant-connect

#### Yêu cầu: Bộ quy trình mẫu 3 công ty có bước «Nhờ đối tác ký?» sau Ký (CR-165) (nguồn: cr165-tenant-flows)
Mỗi công ty có đúng 2 quy trình: «Duyệt hợp đồng gửi đi» và «Nhận hợp đồng từ đối tác». Sau «Ký hợp đồng» và «Chờ ký xong», người ký chọn «Nhờ đối tác ký / xác nhận trên hệ thống?»: Có ⇒ chọn đối tác và người nhận, gửi kèm đề nghị ký cùng lúc, chờ trả lời; Không ⇒ kết thúc «Đã duyệt» (hợp đồng có hiệu lực nội bộ). Chạy lại script trên công ty đã có quy trình cũ thì thay sơ đồ cùng tên và tắt quy trình không còn trong bộ.
- Kịch bản: nhân viên NitiGroup tạo, Tiên duyệt và ký, chọn Không thì kết thúc «Đã duyệt» [test: tools/scripts/src/tenant-flows.int.test.ts » CR-165 (a) nitigroup: nhân viên tạo ⇒ Tiên duyệt ⇒ Tiên ký ⇒ chọn Không ⇒ Kết thúc «Đã duyệt» (nội bộ)]
- Kịch bản: Tiên tự tạo thì không có bước duyệt, ký xong chọn Có thì tới bước chọn đối tác kèm đề nghị ký cùng lúc [test: tools/scripts/src/tenant-flows.int.test.ts » CR-165 (b) nitigroup: Tiên tự tạo ⇒ không bước duyệt ⇒ ký ⇒ chọn Có ⇒ tới bước chọn đối tác, gửi kèm đề nghị ký cùng lúc]
- Kịch bản: Dung (Preschool) tạo, ký, chọn Có thì tới bước chọn đối tác; Julian (evolu) tạo, Thomas duyệt, chọn Không [test: tools/scripts/src/tenant-flows.int.test.ts » CR-165 (c) preschool: Dung tạo ⇒ chuẩn bị ký ⇒ ký ⇒ chọn Có ⇒ tới bước chọn đối tác · evolu: Julian tạo ⇒ Thomas duyệt ⇒ chọn Không]
- Kịch bản: Nhận hợp đồng từ đối tác không có bước «Nhờ đối tác ký?» [test: tools/scripts/src/tenant-flows.int.test.ts » CR-165: Nhận hợp đồng từ đối tác không có bước «Nhờ đối tác ký?» và vẫn kết thúc Đồng ý]
- Kịch bản: chạy lại trên công ty có quy trình cũ thì thay sơ đồ cùng tên, tắt quy trình thừa, lần sau không đổi [test: tools/scripts/src/tenant-flows.int.test.ts » CR-165: chạy lại trên công ty có quy trình cũ ⇒ thay sơ đồ cùng tên (không trùng), tắt quy trình thừa (không xoá), lần sau không đổi]

#### Yêu cầu: Người phụ trách «Nhận hợp đồng từ đối tác» theo công ty và hồ sơ công ty trong yaml (CR-165b) (nguồn: cr165b-recv-owner)
Người phụ trách nhận: Evolu là Julian (Thomas duyệt và ký), NitiGroup là Tiên, Preschool là Dung; Tiên và Dung là cấp cao nhất nên chỉ «Chuẩn bị ký» rồi «Ký», không có bước duyệt không người. Hồ sơ yaml của Evolu và Preschool có tên pháp lý và mã số thuế 10 số (tạm, chờ xác nhận) và onboarding ghi đúng vào cột hồ sơ công ty.
- Kịch bản: Tiên phụ trách nhận hợp đồng NitiGroup thì chuẩn bị ký rồi ký, không bước duyệt treo; Julian phụ trách ở Evolu thì Thomas duyệt [test: tools/scripts/src/tenant-flows.int.test.ts » CR-165b nhận HĐ · Tiên phụ trách ⇒ Chuẩn bị ký rồi Ký không bước duyệt · Julian ⇒ Thomas duyệt]
- Kịch bản: file yaml Evolu và Preschool có tên pháp lý và mã số thuế, onboarding tách đúng vào cột [test: apps/admin-api/src/modules/tenant-onboard/domain/onboard.rules.test.ts » CR-165b · hồ sơ công ty evolu / preschool trong yaml]

#### Yêu cầu: Công ty tạo bằng onboarding có danh bạ bật sẵn và AI cài sẵn (nguồn: onboard-complete)
- Kịch bản: Hồ sơ có tên pháp lý và MST ⇒ danh bạ công ty được bật, chạy lại không đổi gì [test: apps/admin-api/src/modules/tenant-onboard/tenant-onboard.directory.int.test.ts » đủ tên pháp lý + MST ⇒ bật danh bạ, chạy lại không đổi (version, audit)]
- Kịch bản: Thiếu MST hoặc khai không bật ⇒ danh bạ không bật [test: apps/admin-api/src/modules/tenant-onboard/tenant-onboard.directory.int.test.ts » thiếu MST hoặc khai `directory: unlisted` ⇒ không bật, không lỗi]
- Kịch bản: Công ty mới được cài trợ lý AI và gói tri thức, chạy lại không đổi [test: tools/scripts/src/tenant-ai-setup.int.test.ts » chạy thử không ghi, --apply cài đủ, chạy lại không đổi]

#### Yêu cầu: Evolu được kết nối sẵn với NitiGroup và Preschool sau khi dựng (nguồn: tenant-connect)
- Kịch bản: chạy kết nối cho hai công ty đã bật Danh bạ ⇒ có kết nối hai chiều, không cần mời/đồng ý tay [test: tools/scripts/src/tenant-connect.int.test.ts » chạy thử không ghi, kết nối hai chiều, chạy lại already, công ty thứ ba không bị đụng]
- Kịch bản: chạy lại khi đã kết nối ⇒ báo already và không đổi gì [test: tools/scripts/src/tenant-connect.int.test.ts » chạy thử không ghi, kết nối hai chiều, chạy lại already, công ty thứ ba không bị đụng]
- Kịch bản: công ty chưa bật Danh bạ hoặc chưa có người Toàn quyền ⇒ báo lỗi rõ, không ghi [test: tools/scripts/src/tenant-connect.int.test.ts » thiếu Danh bạ, thiếu người Toàn quyền, thiếu công ty ⇒ báo lỗi rõ, không ghi]
- Kịch bản: ghi thật vào DB ngoài máy dev/test thiếu cờ xác nhận ⇒ từ chối [test: tools/scripts/src/tenant-connect.int.test.ts » guard prod: DB ngoài máy dev/test hoặc APP_ENV=production cần --i-know-prod]
