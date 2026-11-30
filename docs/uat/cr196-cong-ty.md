# UAT «CÔNG TY: Nhân viên, Chức danh, Nhóm quyền» (CR-196 đợt A)

Bản test (staging) https://app-test.evoluconsulting.com, công ty **Demo**. Mật khẩu KHÔNG ghi ở đây: người Demo dùng file `DEMO_OWNER.pw` trên máy chủ bản test (như `docs/uat/hop-dong-2-cong-ty.md`). Trang Admin: https://ai-test-admin.evoluconsulting.com.
Nghiệp vụ: `docs/specs/CR-196/nghiep-vu.md`. Mỗi ca: làm đúng người, đánh dấu Đạt / Không đạt, ghi chú nếu khó hiểu.

## 0. Sau khi lên bản mới (đã chạy 26/11)
Mọi người cũ đã được xếp vào nhóm quyền theo quyền đang có, **không ai đổi quyền**: kiểm `scripts/verify/cr196-perms.sql` trên bản test = P1 0 · V2 0 · V3 0 · V4 0 · V5 0.

| Người | Nhóm quyền sau khi chuyển | Ghi chú |
|---|---|---|
| `demo-owner` (Nguyễn Văn An, Giám đốc) | Quản lý (Hợp đồng Quản trị · Nhân viên Quản trị · Phân quyền Quản trị · Việc Quản lý mọi việc) | Quản trị công ty |
| `binh.tran` (Trưởng phòng Kinh doanh) và các người «editor» khác | Nhân viên (Hợp đồng Sửa · Nhân viên Xem · Phân quyền Không · Việc Giao việc) | |
| `hung.dinh` (Thủ quỹ) | Chỉ xem | |

## 1. Kịch bản
Làm U15–U19 **trước U10** (U10 cho «UAT Thử» nghỉ việc). Người có quyền cao hơn mình, quản trị công ty và người đã nghỉ: quản lý nhân viên không cấp lại mật khẩu hay tắt 2FA được, phải nhờ đội Evolu (BR-NV-8).

| Mã | Người | Bước bấm | Điểm cần nhìn | Đạt/Không |
|---|---|---|---|---|
| U01 | `demo-owner` | Đăng nhập. Nhìn thanh bên | Nhóm **CÔNG TY** đứng đầu: «Nhân viên & sơ đồ», «Nhóm quyền». Sổ Hợp Tác không còn «Sơ đồ tổ chức». | |
| U02 | `demo-owner` | CÔNG TY › Nhân viên & sơ đồ › tab **Chức danh** › «+ Thêm chức danh» «Phó giám đốc», nhóm quyền gợi ý «Quản lý» | Có trong danh sách. Chức danh cũ gõ tay trước đây đã tự thành danh sách. | |
| U03 | `demo-owner` | Tab **Nhân viên** › dòng Bình › «+ Kiêm nhiệm» › chọn «Phó giám đốc» | Dòng Bình hiện «Kiêm Phó giám đốc». Nhóm quyền của Bình **không đổi** (chức danh không cho quyền). | |
| U04 | `demo-owner` | Tab Chức danh › Sửa một chức danh đang có người giữ, đổi tên | Người giữ đổi theo ngay. Hợp đồng đã ký trước đó vẫn in tên cũ. | |
| U05 | `demo-owner` | Tab Nhân viên › «+ Thêm nhân viên» «UAT Thử», chọn chức danh có nhóm gợi ý | Tên đăng nhập tự gợi ý; nhóm quyền tự điền theo chức danh. Bấm Tạo ⇒ mật khẩu tạm hiện **một lần**, có nút Chép. Dòng mới «Chưa đăng nhập». | |
| U06 | UAT Thử | Đăng nhập bằng **email** (nếu đã nhập email ở U05) + mật khẩu tạm | Bắt đổi mật khẩu; vào được; dòng chuyển «Đang làm». | |
| U07 | `demo-owner` | CÔNG TY › **Nhóm quyền** › «+ Tạo nhóm quyền» «Kế toán» (Hợp đồng Xem, Việc Giao việc), gán cho một người | Người đó thấy thay đổi ngay ở thao tác kế tiếp, không cần đăng nhập lại; nhận chuông «Nhóm quyền của bạn đã đổi thành Kế toán». | |
| U08 | `binh.tran` | Mở CÔNG TY › Nhóm quyền | Chỉ xem, câu «Chỉ xem. Nhóm của bạn không có Phân quyền: Quản trị.»; không đổi được nhóm của ai. | |
| U09 | `demo-owner` | Nhóm «Quản lý» › bỏ Phân quyền: Quản trị (khi An là người duy nhất có) | Bị chặn, báo cần ít nhất một người có Phân quyền: Quản trị. | |
| U10 | `demo-owner` | Dòng «UAT Thử» › ⋯ › «Cho nghỉ việc…» (nếu UAT Thử có hợp đồng: tạo 1 HĐ Nháp do UAT Thử phụ trách trước) | Hộp nói rõ hậu quả, đếm hợp đồng/bước duyệt/uỷ quyền; người nhận mặc định = cấp quản lý. Xác nhận ⇒ UAT Thử bị đăng xuất, hợp đồng sang người nhận, người nhận có **một** chuông gộp. | |
| U11 | `demo-owner` | Chip «Đã nghỉ» › UAT Thử › «Mở lại tài khoản» | Mật khẩu tạm mới, nhóm «Nhân viên»; việc đã chuyển không quay về. | |
| U12 | `demo-owner` | Trang Admin (ai-test-admin) › Công ty Demo | Không còn tab Thành viên (người, nhóm, cơ cấu…); có dòng chỉ sang mục CÔNG TY. Nhóm mặc định tên «Quản lý», không còn «Toàn quyền». | |
| U13 | `hung.dinh` | Mở CÔNG TY › Nhân viên & sơ đồ | Xem được danh sách, **không** thấy email, không có nút Thêm/Sửa. | |
| U14 | Mọi người | Lặp U02, U05, U10 trên điện thoại | Đủ thao tác, nút bấm dễ chạm, không tràn ngang. | |
| U15 | `demo-owner` | Menu tài khoản › Cài đặt Sổ Hợp Tác › **Công ty** › cuộn xuống «Phạm vi xem hợp đồng». Ghi lại mức đang chọn, đổi sang mức kia, tải lại trang rồi mở lại | Vẫn là mức vừa chọn. Câu mô tả dễ hiểu. Menu tài khoản không còn «Thành viên & điểm đối tác». **Xong thì đổi về mức đã ghi.** | |
| U16 | `demo-owner` và `binh.tran` | Đặt «Theo cơ cấu»; Bình mở danh sách hợp đồng. Đổi sang «Mọi người thấy toàn bộ»; Bình tải lại. **Xong thì đổi về mức ban đầu.** | «Theo cơ cấu»: Bình chỉ thấy hợp đồng mình phụ trách, của cấp dưới, của phòng mình làm trưởng, hợp đồng chưa giao do mình tạo, và hợp đồng mình tham gia duyệt hoặc đang chờ ký. «Mọi người…»: thấy tất cả. Bình không có mục «Công ty» trong Cài đặt. | |
| U17 | `demo-owner` | Dòng «UAT Thử» (đã đăng nhập ở U06, chưa cho nghỉ) › ⋯ › «Cấp lại mật khẩu tạm». Bấm Huỷ; làm lại rồi xác nhận | Hộp xác nhận nêu tên và hậu quả. Huỷ thì không có gì đổi. Xác nhận thì mật khẩu tạm hiện một lần; UAT Thử bị đăng xuất, mật khẩu cũ không dùng được, đăng nhập bằng mật khẩu tạm phải đổi mật khẩu. | |
| U18 | `demo-owner` | Mở ⋯ của «UAT Thử» (nhân viên thường) | **Không** có «Tắt 2FA»: hiện chỉ quản trị công ty và đội Evolu tự bật được 2FA. Mục này chỉ dành cho người đã bật 2FA khi còn là quản trị rồi bị hạ quyền; trường hợp đó do e2e kiểm, không cần thử tay. Quản trị công ty mất thiết bị 2FA thì nhờ đội Evolu. | |
| U19 | `demo-owner` | Mở ⋯ ở dòng của chính mình | Không có «Cấp lại mật khẩu tạm» và «Tắt 2FA». | |

## 2. Ngoài đợt này
Giao việc (tab «Tôi đã giao», «Việc của phòng»…) là **đợt B**, chưa có. Bảng tin chưa có quyền riêng.
