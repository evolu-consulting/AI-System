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

## 2. Ngoài đợt này
Giao việc (tab «Tôi đã giao», «Việc của phòng»…) là **đợt B**, chưa có. Bảng tin chưa có quyền riêng.
