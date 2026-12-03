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

## Lượt 3 (2026-11-30, bản test 971ff705e, Playwright thật, Công ty Demo)
Vai: `demo-owner` (Nguyễn Văn An, Quản lý) và nhân viên mới «UAT R3 Bình» (`binh.uat`). 1440×900 và 390×844; sáng, tối ở mục a, b (và thêm ở c, e). Ảnh: `docs/specs/CR-196/uat-ui/r3-*.png`. Mật khẩu (tạm và mới) che trước khi chụp; ảnh «tạo tài khoản» và «cấp lại» chỉ còn dấu chấm. Script: `.data/r3/srv.mjs` (máy chủ lệnh một tiến trình, git bỏ qua).

| Mục | Kết quả | Bằng chứng | Ảnh |
|---|---|---|---|
| a1 Tạo «UAT R3 Bình» | Đạt | Hộp «Đã tạo tài khoản»: tên đăng nhập, «Chỉ hiện một lần…», Chép/Đóng; đóng hộp thì chip «Chưa đăng nhập (1)» | r3-a-them-nv-desktop, r3-a-mat-khau-tam-tao-desktop, r3-a-mat-khau-tam-tao-mobile |
| a2 Bình đăng nhập, đổi mật khẩu | Đạt | Bắt «Đặt mật khẩu mới», vào được; dòng chuyển «Đang làm» | r3-a-doi-mat-khau-bat-buoc (lần sau) |
| a3 Hộp xác nhận | Đạt | «Cấp lại mật khẩu tạm cho UAT R3 Bình?» «Mật khẩu hiện tại của UAT R3 Bình hết hiệu lực và UAT R3 Bình bị đăng xuất mọi nơi. Ở lần đăng nhập kế … phải đổi mật khẩu. Mật khẩu tạm chỉ hiện một lần.» Nêu đúng tên và hậu quả, dễ hiểu. Sáng/tối, 1440/390 đều đọc rõ, nút «Cấp lại mật khẩu» nổi bật | r3-a-hop-xac-nhan-desktop, -mobile, -desktop-toi, -mobile-toi |
| a4 Huỷ không đổi gì | Đạt | Hộp đóng; Bình tải lại vẫn ở trong (không bị đăng xuất); dòng vẫn «Đang làm» | r3-a-sau-huy-desktop |
| a5 Xác nhận: hiện một lần | Đạt | Toast «Đã cấp lại mật khẩu tạm cho UAT R3 Bình.»; hộp «Mật khẩu tạm mới của UAT R3 Bình»; Đóng thì mật khẩu không còn trong trang | r3-a-mat-khau-moi-desktop/-mobile/-desktop-toi/-mobile-toi, r3-a-sau-dong-desktop |
| a6 Phiên cũ bị đăng xuất | Đạt | Tải lại tab của Bình ⇒ `/login` | r3-a-phien-cu-bi-dang-xuat |
| a7 Mật khẩu cũ không dùng được | Đạt | 1 lần thử: «Sai thông tin đăng nhập.» | r3-a-mat-khau-cu-khong-dung-duoc |
| a8 Mật khẩu tạm buộc đổi | Đạt | Màn «Đặt mật khẩu mới»; không đổi tiếp | r3-a-doi-mat-khau-bat-buoc |
| a9 Dòng chính owner không có mục này | Đạt | Menu ⋯ của owner chỉ «Chuyển phòng ban» (1440 và 390); Bình có «Chuyển phòng ban / Cấp lại mật khẩu tạm / Cho nghỉ việc…» | r3-a-menu-chinh-owner-desktop, -mobile, r3-a-menu-binh-mobile(-toi) |
| a10 Không «Tắt 2FA» ở CÔNG TY | Đạt | Không có trong menu ⋯ | như trên |
| a11 Cho nghỉ việc | Đạt | Hộp «Không có việc nào cần chuyển.»; toast «UAT R3 Bình đã nghỉ việc…»; chip «Đã nghỉ (3)» có Bình | r3-a-cho-nghi-viec-desktop, r3-a-sau-nghi-viec-desktop |
| b «Phạm vi xem hợp đồng» | Đạt (có nợ đã biết) | Cài đặt › Công ty có ô, mức hiện «Theo cơ cấu (người phụ trách, cấp dưới, phòng ban)»; mô tả dễ hiểu. Không bấm đổi, đóng hộp không lưu. 390px: ô và mô tả không tràn; hộp Cài đặt rộng 406/356 và thanh nút trên cùng bị cắt («Lưu c…») = nợ TECH-DEBT #313–#317. Sáng và tối đọc rõ | r3-b-pham-vi-desktop(-toi), r3-b-pham-vi-mobile(-toi) |
| c1 Menu tài khoản không còn «Thành viên & điểm đối tác» | Đạt | 1440: Đổi mật khẩu, Xác thực hai bước, Chữ ký của tôi, Hồ sơ của tôi, Cài đặt Sổ Hợp Tác; 390: thêm «Nhân viên & sơ đồ», «Nhóm quyền» | r3-c-menu-tai-khoan-desktop, -mobile, -mobile-toi |
| c2 `/contracts/settings/members` | Đạt | Chuyển sang `/company/staff?tab=members`, mở tab «Nhân viên» (sáng, 1440 và 390) | r3-c-dia-chi-cu-desktop, -mobile |
| d N1 không thoáng «Chỉ xem…» | Đạt | Theo dõi DOM từ trước khi tải (MutationObserver, 3 lần tải mới): Nhóm quyền, Chức danh, Nhân viên: 0 lần xuất hiện câu «Chỉ xem. Nhóm của bạn không có…» trong suốt quá trình | r3-d-nhom-quyen-desktop, r3-d-chuc-danh-desktop, r3-d-nhan-vien-desktop |
| e demo-viewer | Chưa kiểm | `demo-viewer` (Phan Thị Yến) bị chặn ở màn «Tạo chữ ký của bạn» lần đầu, không vượt được nếu không lưu chữ ký (đổi dữ liệu, ngoài phép). Chưa có tài khoản `hung.dinh`/chỉ xem khác trong tệp tài khoản. Chưa soi: không thấy email, không Thêm/Sửa/⋯, Nhóm quyền chỉ xem | r3-e-viewer-chan-chu-ky-lan-dau |

Đếm: Đạt 15 (a1–a11, b, c1, c2, d) · Không 0 · Chưa kiểm 1 (e).

### Lỗi mới (lượt 3)
| # | Mức | Màn | Vấn đề và bước tái hiện | Ảnh |
|---|---|---|---|---|
| N7 | Trung | Đăng nhập lần đầu · `demo-viewer`, `demo-editor` | Cả hai tài khoản demo bị chặn ở «Tạo chữ ký của bạn» sau đăng nhập (đi tới `/company/staff` cũng về màn này, không có «Để sau»). Không thể kiểm vai chỉ xem bằng tài khoản smoke. Tái hiện: đăng nhập `demo-viewer` mã công ty `demo` | r3-e-viewer-chan-chu-ky-lan-dau |
| N8 | Thấp | Nhân viên · chip trạng thái | Sau «Cấp lại mật khẩu tạm» cho người đã đăng nhập, dòng vẫn «Đang làm» và chip «Chưa đăng nhập (0)» dù người đó phải đổi mật khẩu lại. Có thể là chủ ý; ghi để quyết. Tái hiện: bước a5 | r3-a-sau-dong-desktop |
| N9 | Thấp | Cài đặt › Công ty › Phạm vi xem hợp đồng | Mô tả chỉ giải thích mức đang chọn («Theo cơ cấu: …»), không nói mức kia khi chưa chọn; nhãn và mô tả cùng cỡ chữ, dày đặc (6 dòng ở 390px) | r3-b-pham-vi-desktop, r3-b-pham-vi-mobile |
| N10 | Thấp | Cổng vào «Tìm đường» `/contracts/settings/members` | Đích cuối là `?tab=members` (tên tab không có trên giao diện, tab «Nhân viên» vẫn sáng): không ảnh hưởng người dùng | r3-c-dia-chi-cu-desktop |
Ghi chú (không phải lỗi): menu tài khoản của owner vẫn có «Xác thực hai bước» (2FA cá nhân của tài khoản, ngoài CÔNG TY); không đề xuất gì thêm. Đếm lỗi mới: Cao 0 · Trung 1 · Thấp 3.

### Đo tải (N5, chỉ đo, ghi từ lúc `goto` tới khi có nội dung; mạng người soát, tải trực tiếp URL)
| Trang | Lần đo (ms) |
|---|---|
| Nhân viên (owner) | 2674, 2621, 2654, 2834 |
| Chức danh (owner) | 2674, 2535 |
| Nhóm quyền (owner) | 4927, 2364, 2336 |

### Giới hạn và dữ liệu (lượt 3)
- Mục e chưa kiểm (N7). Không soi ca có việc dở ở «Cho nghỉ việc» (Bình không có việc). Tối chỉ mô phỏng bằng đặt `data-theme=dark` và class `dark` lên `<html>` (không đụng tuỳ chọn lưu của người dùng); không dùng nút giao diện của menu tài khoản.
- Đăng nhập: owner 1, `demo-viewer` 1, `binh.uat` 3 (lần đầu, 1 sai mật khẩu cũ, 1 bằng mật khẩu tạm). Trình duyệt tắt khi xong.
- Dữ liệu tạo trên demo: nhân viên «UAT R3 Bình» (`binh.uat`, nhóm Nhân viên, không email): trạng thái cuối «Đã nghỉ» (qua giao diện). Không đổi cài đặt, nhóm quyền, chức danh, hợp đồng hay người có sẵn.

Điều phối bổ sung 2026-11-30 (lượt 3): N7 KHÔNG phải lỗi: CR-181 bắt buộc tạo chữ ký ở lần đăng nhập đầu (`docs/specs/CR-181/nghiep-vu.txt:7`, `:279`). Mục e chọn sai vai: ảnh r3-a-hop-xac-nhan-desktop cho thấy `demo-viewer` thuộc nhóm «Nhân viên», không phải «Chỉ xem»; người «Chỉ xem» là `hung.dinh` (U13). Mục e vẫn CHƯA KIỂM trên bản test. N10 không phải lỗi. Sau khi xét: Cao 0 · Trung 0 · Thấp 2 (N8, N9).

## Lượt 4 (2026-11-30, bản test 5b6f5fbda, Playwright thật, Công ty Demo, CHỈ ĐỌC)
Vai: `demo-owner` (Nguyễn Văn An, Quản lý). 1440×900 và 390×844, chế độ sáng. Một lần đăng nhập. Mọi POST/PUT/PATCH/DELETE ngoài đăng nhập bị chặn trong trình duyệt: **0 request ghi bị chặn** (không có gì cố ghi). Không lộ mật khẩu (không chụp trang đăng nhập, không trace/video/HAR; ảnh đã mở xem). Script: `.data/r4/` (git bỏ qua). Ảnh: `docs/specs/CR-196/uat-ui/r4-*.png`.

| Ý | Kết quả | Bằng chứng | Ảnh |
|---|---|---|---|
| 1a Menu ⋯ người thường có «Cấp lại mật khẩu tạm» | Đạt | 13/13 người «Đang làm» (nhóm Nhân viên; Hợp đồng Sửa, Việc Giao việc, đã có mức cao nhất trong Demo): «Chuyển phòng ban / Cấp lại mật khẩu tạm / Cho nghỉ việc…», cả 1440 và 390 | r4-menu-desktop, r4-menu-mobile |
| 1b Người chưa đăng nhập | Chưa kiểm | Chip «Chưa đăng nhập (0)», Demo không có | r4-nhan-vien-desktop |
| 1c Hộp xác nhận + Huỷ | Đạt | «Cấp lại mật khẩu tạm cho Bùi Văn Khoa?» nêu tên, đăng xuất mọi nơi, phải đổi mật khẩu ở lần kế, chỉ hiện một lần; Huỷ đóng hộp, 0 request ghi | r4-hop-xac-nhan-desktop, r4-hop-xac-nhan-mobile |
| 1d Dòng của mình | Đạt | Nguyễn Văn An: chỉ «Chuyển phòng ban» | (bảng menu trong log) |
| 1e Quản trị công ty khác | Chưa kiểm | Demo chỉ có 1 người Quản lý (chính owner) | |
| 1f Người đã nghỉ | Đạt | UAT R2 An, UAT R3 Bình, UAT Tạm: chỉ «Mở lại tài khoản», không có «Cấp lại…» | r4-da-nghi-desktop, r4-da-nghi-mobile |
| 2 `hung.dinh` «Chỉ xem» | Chưa kiểm | Tệp tài khoản chỉ có demo-owner, demo-editor, demo-viewer, không có `hung.dinh`. Thấy có đúng 1 người nhóm «Chỉ xem» trong danh sách (tên không xác nhận được ở bước này); vai này không đăng nhập được | |
| 3 Chữ dễ hiểu, không tràn, vùng bấm | Đạt | Không có từ kỹ thuật ở các màn trên; scrollWidth = clientWidth (1440, 390); 390px: nút ⋯ 44×44, nút Thêm nhân viên 44, mục menu 44, nút hộp xác nhận 44 (1440: 40) | r4-nhan-vien-mobile |
| 4 Người chỉ có Nhân viên: Quản trị | Chưa kiểm trên bản test | Không có tài khoản phù hợp dùng được; không tạo người hay nhóm | |

Đếm: Đạt 5 · Lỗi 0 · Chưa kiểm 4 (1b, 1e, 2, 4). Lỗi mới: Cao 0 · Trung 0 · Thấp 0.
Ghi chú (không phải lỗi): cột «Chức danh» mọi người đều «Chọn chức danh» (chưa gán). Vai «Chỉ xem» (BR-NV-8 ngược, ý 2) và ý 4 vẫn cần tài khoản `hung.dinh` / người Nhân viên: Quản trị đã qua bước tạo chữ ký.

## Lượt 5 (2026-11-30, bản test 3b2630535, Playwright thật, Công ty Demo, CHỈ ĐỌC)
Vai: `demo-owner` (1440×900 và 390×844, sáng), `demo-editor`, `demo-viewer`. Mọi POST/PUT/PATCH/DELETE ngoài đăng nhập bị chặn trong trình duyệt: **0 request ghi bị chặn**. **4 request giả lập** (`page.route`, không tới máy chủ): 2 × POST tạo nhân viên trả 409 `STAFF_LEFT_EXISTS` (ý 3, 1440 và 390), 2 × POST reset-password trả 403 `ACCOUNT_ACTION_DENIED` reason `was_admin` (ý 4, 1440 và 390). Không chụp trang đăng nhập, không có mật khẩu trong ảnh. Script: `.data/r5/run.mjs`. Ảnh: `uat-ui/r5-*.png`.

| Ý | Kết quả | Bằng chứng | Ảnh |
|---|---|---|---|
| 1 Người thường đã nghỉ | Đạt | 3 người (UAT R2 An, UAT R3 Bình, UAT Tạm): menu ⋯ chỉ «Mở lại tài khoản» (không bấm); 390px mục cao 44; không tràn | r5-y1-menu-da-nghi-desktop/-mobile, r5-y1-da-nghi-* |
| 2 Người đang làm | Đạt | Bùi Văn Khoa: «Chuyển phòng ban / Cấp lại mật khẩu tạm / Cho nghỉ việc…»; hộp nêu tên, đăng xuất mọi nơi, đổi mật khẩu lần kế; Huỷ ⇒ 0 request ghi (cả 2 cỡ); dòng của mình chỉ «Chuyển phòng ban»; 390px nút hộp 44 | r5-y2-menu-*, r5-y2-hop-* |
| 3 Trùng người đã nghỉ (PHẢN HỒI GIẢ) | Đạt có lỗi N11, N12 | Hiện «Tài khoản này đã nghỉ việc. Mở lại tài khoản cũ?» + nút «Mở lại tài khoản» (không bấm); không tràn; nút 44 ở 390px (1440: 32) | r5-y3-hoi-mo-lai-desktop/-mobile |
| 4 Từng là quản trị (PHẢN HỒI GIẢ) | Đạt | Route giả chạy 1 lần mỗi cỡ, 0 request tới máy chủ; toast «Người này là hoặc từng là quản trị công ty. Nhờ đội Evolu.»; hộp đóng; không có mật khẩu; 390px toast 16–374 trong 390, không tràn | r5-y4-loi-quan-tri-desktop/-mobile |
| 5a `demo-editor` | Đạt | `/company/staff`: «Bạn chỉ có quyền xem.», không Thêm, không ⋯, không cột Email; Nhóm quyền: «Chỉ xem. Nhóm của bạn không có Phân quyền: Quản trị.», không nút sửa (chỉ 3 thẻ nhóm, chưa bấm) | r5-y5-demo-editor-* |
| 5b `demo-viewer` | Chưa kiểm | Bị chặn ở «Tạo chữ ký của bạn» (không làm, đổi dữ liệu); trang không có nội dung công ty | r5-y5-demo-viewer-nhan-vien-desktop |
| 6 Chữ, tràn, vùng bấm | Đạt trừ N12 | Không từ kỹ thuật; scrollWidth = clientWidth ở mọi trang; 390px: ⋯, nút, mục menu đều 44 | như trên |

Đếm: Đạt 6 · Lỗi 0 (ý) · Chưa kiểm 1 (5b).

### Lỗi mới (lượt 5)
| # | Mức | Màn | Vấn đề | Ảnh |
|---|---|---|---|---|
| N11 | Trung | Thêm nhân viên trùng người đã nghỉ | Cùng lúc với lời hỏi mở lại hiện thêm toast «Dữ liệu vừa được người khác cập nhật — tải lại để xem.» (khoá `contracts.errors.conflict`, không liên quan). Máy chủ thật cũng trả 409 nên có thể xảy ra thật; chưa tìm ra chỗ gắn toast, cần kiểm lại với phản hồi thật | r5-y3-hoi-mo-lai-desktop/-mobile |
| N12 | Trung | Thêm nhân viên ở 390px | Khung lời hỏi nằm sát đáy hộp: nút «Mở lại tài khoản» bị nút «Tạo tài khoản» che nửa, hộp không tự cuộn tới | r5-y3-hoi-mo-lai-mobile |
Đếm lỗi mới: Cao 0 · Trung 2 · Thấp 0. Ghi chú: toast ở 390px đè thanh dưới và nút trợ lý, không chặn thao tác (không tính lỗi).

### Giới hạn (lượt 5)
Ý 3, 4 dùng phản hồi giả (chỉ kiểm giao diện, không kiểm máy chủ). Không bấm «Mở lại tài khoản», không đổi nhóm. Ý 5b chưa kiểm. Đăng nhập 3 lần (owner, editor, viewer), trình duyệt đã tắt.

## Lượt 6 (2026-12-01, bản test a2b1a7831, Playwright thật, Công ty Demo, CHỈ ĐỌC) — kiểm lại N11, N12
Vai `demo-owner`. **Dùng phản hồi giả**: POST tạo nhân viên trả 409 `STAFF_LEFT_EXISTS` bằng `page.route` (3 request giả lập, không tới máy chủ). **0 request ghi bị chặn.** MutationObserver đặt trước khi gửi, ghi mọi nút/toast thêm vào trang. Không bấm «Mở lại tài khoản». Không chụp trang đăng nhập, không có mật khẩu. Script `.data/r6/run.mjs`; ảnh `uat-ui/r6-hoi-mo-lai-{desktop,mobile,ban-phim}.png`.

| Lỗi | Cỡ | Kết quả | Số đo |
|---|---|---|---|
| N11 toast lạ | 1440 / 390 / 390×500 | Hết | Câu «Dữ liệu vừa được người khác cập nhật…» xuất hiện 0 lần ở cả 3 cỡ; không toast nào khác; lời hỏi «Tài khoản này đã nghỉ việc. Mở lại tài khoản cũ?» vẫn hiện |
| N12 nút bị che | 390×844 | Hết | Nút top 650, bottom 694, cao 44, ngang 46–168; nút «Tạo tài khoản» top 723 ⇒ nút nằm trên chân hộp (cách 29px); trong màn hình; scrollWidth = clientWidth = 390 |
| N12 giả lập bàn phím | 390×500 | Đạt | Viewport thu về 500 (chỉ giả lập, không phải bàn phím thật): lời hỏi top 280, nút top 306 / bottom 350 (cao 44), «Tạo tài khoản» top 379; hiện trọn, không tràn |
| Tham chiếu | 1440×900 | Đạt | Nút cao 32 (cỡ desktop, như lượt 5), trên chân hộp, không tràn |

Đếm: N11 đã hết · N12 đã hết · Lỗi mới: 0. Giới hạn: 390×500 là thu viewport, không có bàn phím ảo thật.
