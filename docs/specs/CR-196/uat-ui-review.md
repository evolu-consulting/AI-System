# CR-196 đợt A — soát UI bản test (G4)

Môi trường: https://app-test.evoluconsulting.com (công ty `demo`) và https://ai-test-admin.evoluconsulting.com. Ngày 2026-11-26, giao diện sáng.
Vai: Quản lý = `demo-owner` (Nguyễn Văn An); Nhân viên = `cuong.le` (Lê Minh Cường, nhóm Nhân viên, chỉ xem). Màn hình 1440×900 và 390×844.
Ảnh: `docs/specs/CR-196/uat-ui/` (`<nn>-<vai>-<màn>-<desktop|mobile>.png`). Mật khẩu tạm của «UAT Tạm» trong ảnh 09 đã làm mờ.

Kết quả máy quét (mọi màn CÔNG TY, cả hai vai, cả hai cỡ): không có «Chức vụ», «Toàn quyền», «vai», `undefined`, khoá i18n lộ; không tràn ngang (scrollWidth = viewport); dấu tiếng Việt đúng. Thuật ngữ «Chức danh / Nhóm quyền / Nhân viên» nhất quán trong CÔNG TY.

| # | Mức | Màn | Vấn đề | Ảnh | Gợi ý sửa |
|---|---|---|---|---|---|
| 1 | Cao | Mobile · điều hướng | Điện thoại không có lối vào CÔNG TY: thanh dưới chỉ 5 mục, menu tài khoản chỉ có «Thành viên & điểm đối tác» (tên khác «Nhân viên & sơ đồ», phạm G2). «Nhóm quyền» không có lối nào, chỉ vào được bằng gõ URL. Kịch bản B8 (390px) không đạt với hai màn này. | 02-quanly-menu-tai-khoan-mobile, 02-nhanvien-menu-tai-khoan-mobile | Thêm nhóm CÔNG TY vào menu tài khoản (hoặc ngăn kéo) với đúng nhãn «Nhân viên & sơ đồ», «Nhóm quyền»; bỏ nhãn «Thành viên & điểm đối tác». |
| 2 | Trung | Nhân viên · sau «Tạo tài khoản» | Người mới tạo (trạng thái «Chưa đăng nhập») không xuất hiện ở chip mặc định «Đang làm»; hộp chỉ hiện mật khẩu rồi đóng, danh sách như không có gì xảy ra. Quản lý khó tin là đã tạo được. | 09-quanly-mat-khau-tam-desktop, 10-quanly-nhan-vien-loc-desktop | Sau khi tạo: chuyển sang chip «Chưa đăng nhập» và đánh dấu dòng mới; hoặc «Đang làm» gồm cả chưa đăng nhập. |
| 3 | Trung | Nhân viên · ô Chức danh | Ô «Chưa có chức danh» chữ mờ, vỡ 2-3 dòng, nét viền bị chữ cắt ngang, nhìn như ô bị khoá; lặp 15 lần khi công ty chưa có chức danh. | 04-quanly-nhan-vien-desktop | Ô rộng hơn hoặc chữ ngắn «Chọn chức danh»; không gạch viền; chữ vừa một dòng. |
| 4 | Trung | Nhóm quyền · người chỉ xem | Nhân viên mở nhóm thấy hộp tên «Sửa nhóm quyền» với nút mờ khó đọc; lý do chỉ xem nằm sau hộp (không thấy khi hộp mở). Danh sách người trong nhóm bị chân hộp cắt. | 17-nhanvien-sua-nhom-nhan-vien-desktop, 17-nhanvien-sua-nhom-nhan-vien-mobile | Tiêu đề «Nhóm quyền Nhân viên» chế độ xem; đưa câu «Chỉ xem…» vào trong hộp; nút chọn dùng màu chữ đủ tương phản. |
| 5 | Trung | Mobile · mọi hộp thoại | Nút đóng «×» cao 24px (< 44px, CR-180). | 11-quanly-kiem-nhiem-mobile, 17-quanly-sua-nhom-nhan-vien-mobile | Vùng bấm ≥ 44px cho «×». |
| 6 | Trung | Cho nghỉ việc | Bắt buộc chọn «Người nhận lại» dù ghi «Không có việc nào cần chuyển»; người chưa có cấp quản lý thì ô trống và nút đỏ vẫn bấm được nhưng không nói thiếu gì. Chưa kiểm hộp có số việc/hợp đồng/bước duyệt vì người demo không có việc nào. | 13-quanly-cho-nghi-viec-uat-desktop, 14-quanly-cho-nghi-viec-nguoi-that-desktop | Khi không có gì để chuyển: bỏ yêu cầu người nhận. Khi cần: báo rõ «Chọn người nhận để tiếp tục». |
| 7 | Trung | admin-web · banner | Banner «Nhân viên, chức danh, nhóm quyền giờ quản lý ở mục CÔNG TY trong trang làm việc» chỉ là chữ, không có nút/liên kết sang CÔNG TY; người dùng phải tự tìm. Tab «Thành viên» đã gỡ đúng, `?tab=members` mở Hồ sơ đúng. | 22-quanly-admin-cong-ty-desktop, 23-quanly-admin-tab-thanh-vien-cu-desktop | Thêm nút «Mở CÔNG TY» (SSO/link thẳng `/company/staff`). |
| 8 | Trung | admin-web · Tổng quan | Từ kỹ thuật và lệch từ: «đã tạo user», «xoá group», «đổi thành viên contracts-editor (Thêm 1 · Bớt 0)», «Reset mật khẩu», «Người dùng»; trong khi workspace dùng «Nhân viên». «Người dùng mới chưa đăng nhập» liệt kê khoa.bui, lan.ngo, trong khi workspace hiện họ «Đang làm»; số «21 người dùng» khác «15 nhân viên». Hai nguồn trạng thái lệch (G1). | 21-quanly-admin-sau-dang-nhap-desktop | Việt hoá câu nhật ký; thống nhất «Nhân viên»; một định nghĩa «chưa đăng nhập»; số đếm cùng nguồn. |
| 9 | Trung | Kiêm nhiệm | Dòng mô tả dính hai câu: «Chức danh chính: Phó giám đốc Chọn tối đa 5 chức danh kiêm nhiệm…» (thiếu dấu ngắt/xuống dòng). | 11-quanly-kiem-nhiem-desktop | Tách hai dòng hoặc thêm dấu chấm. |
| 10 | Thấp | Nhân viên · dòng tóm tắt quyền | «Hợp đồng Sửa · Nhân viên Xem · Phân quyền Không · Việc Giao việc» lặp mỗi dòng, 2-3 dòng chữ nhỏ; «Phân quyền Không» khó hiểu với người thường. | 04-quanly-nhan-vien-desktop, 04-nhanvien-nhan-vien-desktop | Chỉ hiện tên nhóm; chi tiết trong chú giải/popover. |
| 11 | Thấp | Ô chọn kiểu khác | «Cấp quản lý», «Người nhận lại» là ô chọn kiểu khác (không viền, mũi tên nhỏ) so với «Phòng ban», «Nhóm quyền» (viền, mũi tên lớn). | 08-quanly-them-nv-rong-desktop, 15-quanly-chuyen-phong-ban-desktop | Dùng cùng một Select. |
| 12 | Thấp | Nút «Huỷ» | «Huỷ» viền cam ở Thêm nhân viên, Cho nghỉ việc, Chuyển phòng ban; viền xám ở Kiêm nhiệm, Sửa nhóm quyền (RULES: hàng nút cùng kiểu). | 08, 11, 14, 17 (desktop) | Một kiểu «Huỷ» (outline xám). |
| 13 | Thấp | Hộp Sửa nhóm quyền | Dòng «Mức cho từng khu vực» sát nhãn «Tên nhóm quyền»; chân hộp che danh sách người (tên bị cắt nửa dòng). | 17-quanly-sua-nhom-nhan-vien-desktop, 19-quanly-sua-nhom-quan-ly-desktop | Thêm khoảng cách; vùng cuộn có đệm dưới. |
| 14 | Thấp | Ô chức danh hẹp | «Phó giám đốc» xuống 2 dòng trong ô; tiêu đề «Cấp quản lý» xuống dòng; có cột Email dài chiếm chỗ. | 11b-quanly-gan-chuc-danh-desktop, 04-quanly-nhan-vien-desktop | Chỉnh độ rộng cột; ẩn Email dưới 1440px. |
| 15 | Thấp | Tải trang trên điện thoại | Tải thẳng Sơ đồ / Nhóm quyền: trang trống trơn khoảng 2 giây, không có chỉ báo đang tải (ảnh t2s); Nhóm quyền lúc đó chỉ có khung xanh nhạt. | 03-quanly-so-do-mobile-t2s | Thêm khung chờ (skeleton) hoặc «Đang tải…». |
| 16 | Thấp | Chức danh · trống | «Chưa có chức danh nào.» không nói bước tiếp; người chỉ xem cũng thấy đúng câu đó. | 05-quanly-chuc-danh-desktop, 05-nhanvien-chuc-danh-desktop | «Chưa có chức danh. Bấm «+ Thêm chức danh»» (quản lý); «Công ty chưa đặt chức danh» (nhân viên). |
| 17 | Thấp | Thanh bên · chân trang | Vai trò của nhân viên bị cắt: «Demo Sổ Hợp Tác · Nhân …». | 04-nhanvien-nhan-vien-desktop | Xuống dòng hoặc tooltip. |
| 18 | Thấp | admin-web · điện thoại | Đường dẫn đầu trang bị cắt «Công t…» và lặp tên công ty; «Số nhân viên: Chưa có thông tin» đứng cạnh «15 thành viên» (lệch từ). | 22-quanly-admin-cong-ty-mobile | Rút gọn đường dẫn; dùng «nhân viên». |
| 19 | Thấp (ngoài phạm vi đợt A) | Chữ ký lần đầu | Ô «Dòng dưới chữ ký» gợi ý «Họ tên · **Chức vụ** · Phòng ban» (G2). Ngoài ra với `demo-editor` (Hồ Minh Quân, chưa tạo chữ ký) bấm «Lưu và vào Evolu» tab «Gõ họ tên» không chuyển trang, không thấy báo lỗi (không có yêu cầu mạng nào ra). Chưa xác định lỗi sản phẩm hay do headless; cần kiểm tay. | (không có; ảnh bị xoá vì trùng) | Đổi «Chức vụ» thành «Chức danh»; kiểm nút Lưu. |

Đếm: Cao 1 · Trung 8 · Thấp 10 (tổng 19).

## Giới hạn lần soát
- Chỉ giao diện sáng. Chưa đối chiếu từng điểm ảnh với `prototype.html`; chỉ đối chiếu nhãn và bố cục theo «Màn hình và luồng».
- Chưa ép được trạng thái lỗi mạng/đang tải dài. Các trạng thái rỗng chỉ có ở Chức danh (trước khi thêm).
- Hộp «Cho nghỉ việc» với số việc/hợp đồng/bước duyệt thật và khung chặn (blocker) chưa thấy: người demo không có việc đang dở.
- Màn «Tôi đã giao», «Việc của tôi» (đợt B) không thuộc phạm vi này.
- Dữ liệu đã thêm trên demo: chức danh «Phó giám đốc», «Kế toán trưởng»; nhân viên «UAT Tạm» (đã cho nghỉ, người nhận Bùi Văn Khoa, chức danh Phó giám đốc).
- Nhân viên dùng `cuong.le` vì `demo-editor` bị chặn ở bước tạo chữ ký lần đầu.

## Lượt 2 (2026-11-30, bản test c2e104549, Playwright thật)
Vai: `demo-owner` (Quản lý) và `cuong.le` (chỉ xem); 1440×900 và 390×844. Ảnh: `docs/specs/CR-196/uat-ui/r2-*.png`. Mật khẩu tạm đã che trước khi chụp.

| # | Kết quả | Bằng chứng | Ảnh |
|---|---|---|---|
| 1 | Chưa (một phần) | Menu tài khoản điện thoại đã có «Nhân viên & sơ đồ», «Nhóm quyền» cho cả hai vai. Nhưng mục cũ «Thành viên & điểm đối tác» vẫn còn và mở đúng cùng trang CÔNG TY (hai tên cho một chỗ, phạm G2) | r2-01-menu-tai-khoan-quanly-mobile, r2-01-menu-tai-khoan-nhanvien-mobile, r2-01-thanh-vien-diem-doi-tac-mobile |
| 2 | Đạt | Tạo «UAT R2 An»: hộp mật khẩu, đóng hộp thì chip tự sang «Chưa đăng nhập (1)» và dòng mới hiện | r2-02-sau-dong-hop-desktop, r2-02-sau-tao-desktop |
| 3 | Đạt | Ô «Chọn chức danh» một dòng, viền đủ, không còn vỡ chữ | r2-02-nhan-vien-desktop, r2-08-them-nv-desktop |
| 4 | Đạt | `cuong.le` mở nhóm: tiêu đề «Nhóm quyền Nhân viên», câu «Chỉ xem…» nằm trong hộp, nút «Đóng» rõ, các nút chọn khoá nhưng đọc được | r2-04-xem-nhom-nhan-vien-desktop |
| 5 | Đạt | Nút «Đóng» hộp thoại 44×44 trên 390px (Kiêm nhiệm, Thêm nhân viên); trên 1440px vẫn 24×24 | r2-05-kiem-nhiem-mobile |
| 6 | Đạt (ca không có việc) | Hộp «Cho nghỉ việc» với «Không có việc nào cần chuyển.»: không còn ô Người nhận, nút bấm được. Ca có việc/hợp đồng/bước duyệt: Chưa kiểm (người demo không có việc dở) | r2-06-cho-nghi-viec-desktop |
| 7 | Đạt | Admin › Công ty Demo có nút «Mở CÔNG TY»; bấm mở tab mới `app-test/company/staff`, đã đăng nhập sẵn | r2-18-admin-cong-ty-mobile |
| 8 | Đạt (còn sót) | Tổng quan admin: «đã tạo nhân viên an.uat», «Nhân viên mới chưa đăng nhập» chỉ còn an.uat (khớp chip workspace), «Đặt lại mật khẩu». Còn sót tên kỹ thuật «nhóm contracts-editor» trong nhật ký | r2-08-admin-tong-quan-desktop |
| 9 | Đạt | Hộp Kiêm nhiệm tách hai dòng: «Chức danh chính: …» / «Chọn tối đa 5…» | r2-09-kiem-nhiem-desktop |
| 11 | Đạt (đo style, chưa soi riêng ảnh Chuyển phòng) | «Cấp quản lý», «Cấp quản lý mới» nay có viền như «Phòng ban»; còn khác ở mũi tên «▾» ký tự nhỏ thay cho biểu tượng | r2-08-them-nv-desktop, r2-11-chuyen-phong-desktop |
| 12 | Đạt | «Huỷ» viền xám ở Thêm nhân viên, Cho nghỉ việc, Chuyển phòng ban, Kiêm nhiệm, Sửa nhóm quyền (đo `border-color` + ảnh) | r2-06, r2-09, r2-13-sua-nhom-nhan-vien-desktop |
| 13 | Đạt | Có khoảng cách giữa «Mức cho từng khu vực» và «Tên nhóm quyền»; danh sách người là hộp cuộn riêng, không bị chân hộp che | r2-13-sua-nhom-nhan-vien-desktop |
| 16 | Chưa kiểm | Công ty đang có 2 chức danh nên không thấy trạng thái trống; không xoá để dựng (không được đổi dữ liệu có sẵn) | r2-16-chuc-danh-desktop |
| 18 | Chưa | Điện thoại: đường dẫn đầu trang vẫn «Công t…» cạnh «Demo Sổ Hợp Tác» (cắt + lặp). Phần chữ đã sửa: «16 nhân viên đang làm» | r2-18-admin-cong-ty-mobile |

#10, #14, #15, #17 (còn, không nặng hơn): #10 dòng quyền tóm tắt 3 dòng vẫn lặp; #14 chữ «Cấp quản lý» xuống dòng ở 1440px; #17 vai trò chân thanh bên `cuong.le` vẫn «Nhân …»; #15 không đo lại.

### #19 chữ ký lần đầu
Kết luận: **không có lỗi nút lưu**. Dùng tài khoản `an.uat` («UAT R2 An», do tôi tạo; mật khẩu tạm cấp lại rồi đổi sang mật khẩu ngẫu nhiên, không ghi). Màn «Tạo chữ ký của bạn» hiện đúng ở lần đăng nhập đầu; tab «Gõ họ tên» bấm «Lưu và vào Evolu» ⇒ `POST /me/signature` 201, vào Sổ Hợp Tác (không lỗi console ngoài 401 refresh của lượt tải đầu). Nhãn: ô gợi ý nay «Họ tên · Chức danh · Phòng ban», không còn «Chức vụ». Ghi chú về lượt 1: `demo-editor` hiện đã có «Bản 1 tạo 26/11/2026» ⇒ lần bấm lượt 1 đã lưu được, chỉ là không thấy phản hồi trong headless. Ảnh: r2-19a-chu-ky-lan-dau, r2-19b-go-ho-ten, r2-19c-sau-luu.

### Lỗi mới
| # | Mức | Màn | Vấn đề | Ảnh |
|---|---|---|---|---|
| N1 | Trung | Nhóm quyền · Quản lý (demo-owner) | Khi mới mở (≈6 giây đầu) hiện câu «Chỉ xem. Nhóm của bạn không có Phân quyền: Quản trị.» cho chính Quản lý, rồi mới đổi thành danh sách có nút Sửa. Quyền chưa nạp mà đã kết luận «chỉ xem» | (chỉ có trong log; ảnh sau khi nạp: r2-13-nhom-quyen-quanly-desktop) |
| N2 | Thấp | Thêm nhân viên | Gõ họ tên rồi bấm «Tạo tài khoản» ngay: lỗi «Tên đăng nhập gồm chữ thường…» hiện dù gợi ý `an.uat` hợp lệ đã điền sau đó, lỗi không tự mất (bấm lần hai thì tạo được) | r2-02-sau-tao-desktop (ảnh ghi đè bằng hộp mật khẩu che; lỗi thấy ở lần chạy trước) |
| N3 | Thấp | Menu tài khoản · nhân viên chỉ xem | `cuong.le` thấy «Cài đặt Sổ Hợp Tác» và «Thành viên & điểm đối tác» (chưa kiểm họ vào được gì) | r2-01-menu-tai-khoan-nhanvien-mobile |
| N4 | Thấp | Cấp lại mật khẩu tạm | Bấm là cấp ngay, không hỏi xác nhận (mật khẩu cũ mất hiệu lực) | (không chụp) |
| N5 | Trung (tải) | Mọi màn app khi tải trực tiếp URL / sau đăng nhập | Trang trống 6–30 giây (đo thô: sau đăng nhập `demo-editor` trống > 16 giây; tải thẳng `/company/staff` trống > 7 giây) | r2-19a-editor-lan-dau |

| N6 | Cao | Sổ Hợp Tác · Cài đặt | (điều phối tìm khi đọc code, không phải từ ảnh) Mất ô «Phạm vi xem hợp đồng»: commit `5fc6c2e43` xoá `OrgPage` mà không chuyển ô này; `putVisibility` không còn nơi gọi. `nghiep-vu.md` (bảng 3 lớp, mức Hợp đồng: Quản trị) yêu cầu giữ. Chặn lên prod | (không có) |

Đếm lỗi mới: Cao 1 (N6) · Trung 2 (N1, N5) · Thấp 3.
Điều phối bổ sung 2026-11-30: N1 đã sửa trong code (cả tab Chức danh), chưa lên bản test. N5: HTML tĩnh đo trên máy chủ 8–13 ms; từ máy người soát 0,8–10,7 s, lần 7 s tăng ở bước kết nối TCP/TLS ⇒ ít nhất một phần do đường mạng; chưa đo JS/API sau đăng nhập. #1: `/contracts/settings` chuyển hướng sang CÔNG TY nên mục cũ là trùng; tên ca e2e có «không còn…» nhưng không có bước kiểm.
Đếm ý lượt 2: Đạt 11 (#2–#9, #11–#13; #6 và #8 kèm điều kiện) · Chưa 2 (#1, #18) · Chưa kiểm 1 (#16) · #19 đã xác định.

### Giới hạn và dữ liệu
- Không có Cao; không soi từng ảnh #11 riêng; #6 ca có việc, #16 trạng thái trống chưa kiểm. Chỉ giao diện sáng. N5 là số đo thô, mạng và máy chủ test có thể chậm.
- Phiên đăng nhập: mỗi vai một lần (owner 1 + admin 1 + cuong 1 + demo-editor 1 + an.uat 1, thêm vài lần thử đầu bị lỗi script). Phiên không dùng lại được qua file (refresh xoay vòng) nên chạy trong một tiến trình duy nhất.
- Dữ liệu tạo trên demo: nhân viên «UAT R2 An» (`an.uat`, chức danh chính Kế toán trưởng, đã có chữ ký «gõ họ tên»). Đã cho nghỉ việc qua UI (trạng thái «Đã nghỉ»). Không đổi dữ liệu có sẵn.
