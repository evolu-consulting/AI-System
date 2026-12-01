# CR-197 — soát UI bản test (G4)

Bản test https://app-test.evoluconsulting.com, commit `9576efaa9`, công ty Demo, 2026-12-01. Playwright (1 Chromium, không trace/video/HAR). Vai: `demo-owner` (Nguyễn Văn An), `demo-editor` (Hồ Minh Quân, chỉ xem). Mỗi tài khoản đăng nhập 1 lần. Ảnh: `docs/specs/CR-197/uat-ui/` (không có mật khẩu, không commit). Chế độ tối dùng `data-theme=dark` + class `dark`.

**CHỈ XEM.** Chặn mọi POST/PUT/PATCH/DELETE sau đăng nhập. Bị chặn: `POST /auth/refresh` 5 (lúc đầu, trước khi cho qua), `POST /pack/contracts/flow/contracts.approval/summary` 3, `POST /pack/contracts/messages/conversations` 2 (có vẻ là mở/tạo cuộc trò chuyện khi bấm một người; chưa xác định). Cho qua: chỉ `POST /auth/refresh` (38 lần; xoay phiên, cần để tải lại trang, không đổi dữ liệu Demo). 1 request giả (page.route, không tới máy chủ): POST tạo nhân viên trả 500. Không có PUT/PATCH/DELETE nào cố gửi. Không bấm mục nào trong menu nào.

## Bảng 14 mục
| # | Mục | Kết quả | Ghi chú / ảnh |
|---|---|---|---|
| 1 | Cấp lại mật khẩu: lý do | Đạt | julian.bui: mục mờ (`aria-disabled`), lý do «Tài khoản này đang hoặc từng là quản trị công ty. Nhờ đội Evolu.» hiện trong menu, bấm không làm gì; Khoa: bình thường; An: không có. `03-owner-menu-julian-pc-dark`, `03-owner-xac-nhan-cap-lai-mk-pc-dark` |
| 2 | Cảnh báo nhóm quản trị | Đạt | Thêm: chọn «Quản lý» hiện cảnh báo; đổi trong bảng: hộp «Đổi Bùi Văn Khoa sang nhóm quản trị?», Huỷ ⇒ ô về «Nhân viên», 0 request. `09-owner-them-nv-canh-bao-quan-tri-pc-dark`, `04-owner-xac-nhan-doi-nhom-pc-dark`. Chưa kiểm câu lỗi `EMAIL_REQUIRED` |
| 3 | Bảng nhân viên cuộn riêng | Đạt (có lỗi L1, L2) | 1440×900 và 1280×720: trang không cuộn dọc (900/900, 720/720), chỉ `staff-scroll` cuộn, tiêu đề dính, vùng cuộn có tabindex. Điện thoại cuộn cả trang. `01-owner-nhan-vien-pc-*`, `02-owner-nhan-vien-cuon-ngang-pc-dark` |
| 4 | Dòng, bỏ dòng mức quyền | Đạt (L1) | Không còn dòng mức quyền; dòng căn giữa |
| 5 | Chip cùng hàng Thêm | Đạt | Cả hai vai; editor thấy chip + «Bạn chỉ có quyền xem.», không Thêm/⋯. 390px chip xuống dòng, không tràn. `18-editor-nhan-vien-*`, `01-owner-nhan-vien-dt-*` |
| 6 | Ô chọn người | Đạt (một phần chưa kiểm) | Không viền, tìm có icon, ✓, 44px; Cấp quản lý chỉ trưởng phòng; «binh» ra Trần Thị Bình; «Không có kết quả»; ↑↓ Enter Esc đúng, Esc không đóng hộp và trả focus; cuộn chuột trong hộp. Chưa kiểm: trạng thái lỗi + Thử lại, tải dần (Demo ít người), ô ở 390px. `06-*`, `07-owner-cho-nghi-viec-o-nguoi-nhan-pc-dark` |
| 7 | Form Thêm nhân viên | Đạt | Trống ⇒ 3 ô lỗi, focus «Họ và tên»; gõ thì lỗi ô đó mất; lỗi 500 giả ⇒ «Có lỗi xảy ra. Thử lại sau.» trong hộp, dữ liệu giữ. 390px: nút 44, đóng 44, không che. `08-owner-them-nv-*` |
| 8 | Chức danh | Đạt | Icon, tooltip «Sửa»/«Xoá», Xoá đỏ, 40px (1440), 44px (390); Huỷ/Lưu cách 8px, khoảng cách đều. `10-*`, `11-*` |
| 9 | `/contracts/list` menu ⋯ | Đạt (L3) | 1 nút ⋯/dòng; Xem hợp đồng · Kiểm tra tệp với hợp đồng này · Xoá hợp đồng (đỏ, cuối); mở menu không đổi URL. 390px mục 44. `12-owner-hop-dong-*` |
| 10 | Sửa «Ai thấy bài» | Đạt | Có ô «Ai thấy bài»; chọn «Chỉ nội bộ» ⇒ Lưu ⇒ «Đổi người xem bài?… không còn trong phạm vi mới…», Huỷ ⇒ 0 request. `13-owner-sua-bai-*` |
| 11 | Ảnh khi sửa bài | Đạt (L4) | 1 ảnh thật, 1 ×, 📎 «Đính kèm» bên trái cùng hàng Huỷ/Lưu; thẻ ẩn ảnh chỉ xem. Chưa kiểm: điện thoại (script bấm nhầm, không mở được form), tệp không phải ảnh, thêm ảnh mới |
| 12 | «Ảnh & tệp» | Đạt một phần | 2 tab bằng nhau (194px), icon, đậm + gạch cam. Tab Tệp trống (Demo không có tệp) ⇒ chưa kiểm dòng tệp, nút icon. Điện thoại: không tìm thấy nút mở (chưa kiểm). `17-owner-anh-tep-*-pc-dark` |
| 13 | Thẻ khi rê vào tên | Đạt | Không thấy ở 250 và 500 ms, thấy ở ~800 ms, nằm bên phải dòng (không che), rời chuột là ẩn. Chưa kiểm: gõ đang có con trỏ, bàn phím, reduced-motion. `14-owner-the-ten-hover-*` |
| 14 | Mở cuộc trò chuyện | Đạt một phần | Lần đầu: vòng tải ở giữa từ 66 ms đến ~500 ms, không khung xám; mở lại ⇒ không vòng tải. Menu ⋯ 10/10 lần luôn mở (trễ 0–1200 ms, kể cả lúc thẻ hiện) tới 1,5 s. Chưa kiểm: chớp nội dung và cuộn tới tin mới (mọi cuộc trò chuyện Demo rỗng). `15-owner-mo-chat-*`, `16-*` |

## Lỗi
**Cao:** không.

**Trung**
- **L1. Cột chữ xuống dòng xấu ở bảng nhân viên.** demo-owner, 1280 và 1440, sáng/tối: «Phòng ban» (VD «Phòng Kinh doanh» thành 3 dòng), «Cấp quản lý» («Hoàng Văn Em» 2 dòng), «Phòng Kế toán – Tài chính» 3 dòng; dòng cao thấp lệch nhau. Ở 1280 phải cuộn ngang mới thấy «Trạng thái» (bảng 1116 > vùng 988); ngay 1440 cũng dư 28px. Ảnh: `01-owner-nhan-vien-pc1280-light`, `01-owner-nhan-vien-pc-light`. Sửa nhỏ: cột Phòng ban/Cấp quản lý `min-width` ~160px + `whitespace-nowrap`, ẩn cột Email dưới 1440 (như CR-196 #14). Còn từ trước (CR-196 #14), CR-197 mục 4/5 chưa xử lý.
- **L2. Danh sách hợp đồng: nút ⋯ nằm ngoài tầm nhìn.** owner, 1440 và 1280: cột «Thao tác» ở x=1709 (> 1440), bảng 1508px trong vùng 1158/998 ⇒ phải cuộn ngang mới thấy ⋯, cột «Trạng thái» bị cắt. Ảnh: `12-owner-hop-dong-pc-light`, `12-owner-hop-dong-pc1280-dark`. Sửa nhỏ: ghim cột Thao tác bên phải (`sticky right-0` có nền) như bảng nhân viên, hoặc bớt cột. Chưa xác định có từ trước không; CR-197 gộp 3 nút thành 1 nhưng chưa cứu được bố cục.

**Thấp**
- **L3.** Nút ⋯ hợp đồng 32px ở máy tính (390px thì 44).
- **L4. Form sửa bài 1440:** «Huỷ» cao 40, «Lưu thay đổi» cao 32 (cùng hàng nhưng lệch cỡ); nhãn nút × đọc là «Bỏ <mã>.jpg» (tên tệp là UUID) ⇒ khó hiểu với người đọc màn hình. Ảnh: `13-owner-sua-bai-pc-dark`.
- **L5.** Nút chức danh 40px, nút ⋯ nhân viên 40px ở 1440 (đúng quy ước máy tính; ghi để biết).
- **L6.** Bảng nhân viên 1440×900 không dùng hết chiều cao (còn trống ~125px dưới bảng).
- **L7.** Tooltip «Xoá» che chữ «Thao tác» ở tiêu đề (chức danh, 1440).
- **L8.** Gõ họ tên rồi tên đăng nhập vẫn đỏ ~0,5 s trước khi gợi ý điền (không tái hiện ổn định).
- **L9.** Chân thanh bên của editor: «Demo Sổ Hợp Tác · Nhân …» bị cắt (từ trước, CR-196 #17). Ảnh `18-editor-nhan-vien-pc-dark`.

## Lượt 2 (2809dc6c9, 2026-12-01) — ảnh `r2-*`
Dữ liệu: **T** = thật, **G** = giả (page.route trong trình duyệt, không tới máy chủ). Chặn mọi ghi sau đăng nhập; cho qua chỉ `POST /auth/refresh`. Đăng nhập: 3 tài khoản (owner có `hasTouch`, editor không dùng, viewer) + 3 lần nữa vì tiến trình chạy bị đổ giữa chừng (lỗi script, phải đăng nhập lại; ghi để biết). Ảnh có email cá nhân của julian.bui đã được che trước khi chụp (thay bằng «•••@•••»); không mở hộp mật khẩu tạm.

| Mục | Kết quả | Dữ liệu | Chi tiết, ảnh |
|---|---|---|---|
| 1 Bảng nhân viên | **1440 Đạt; 1280 Không đạt** | T | 1440 (sáng, tối): trang 1440/1440, vùng cuộn 1088/1088 (không cuộn ngang), Phòng ban tối đa 2 dòng, Cấp quản lý 1 dòng, không đè nhãn. 1280: trang 1280/1280, vùng cuộn 1066/988 (cuộn ngang), nút ⋯ ghim **che nhãn «Trạng thái» ở 15/15 dòng** khi chưa cuộn (L10). Form sửa bài: Huỷ và Lưu cùng chiều cao (40/40 ở 1440, 44/44 ở 390) ⇒ L4 đã sửa. `r2-01-nhan-vien-pc*-{light,dark}`, `r2-02-sua-bai-pc-*` |
| 2 390 cảm ứng | Đạt trừ cuộn danh sách | T | Sửa bài qua «Thao tác khác» ⇒ «Sửa bài»: có ảnh, ×, «Đính kèm», «Ai thấy bài», Huỷ/Lưu, nút 44, không tràn (390/390), sáng và tối. Ô Cấp quản lý trong hộp Thêm: mở, tìm «binh», chọn bằng chạm, không tràn, mục 44. **Vuốt cảm ứng không cuộn danh sách** (scrollTop 0 sau 2 lần vuốt, 7 mục 331/240; CDP giả lập) ⇒ L11. «Ảnh & tệp» mở từ khung chat (`chat-attach`) rồi tab Tệp: Đạt. `r2-02-sua-bai-dt-*`, `r2-03-*`, `r2-07-anh-tep-co-tep-dt-*` |
| 3 Tin nhắn có nội dung | Đạt một phần | G (GET chi tiết + tin, 60 tin; dùng cuộc nhóm thật làm dòng bấm) | Độ trễ 100 ms: vòng tải 0 đến ~440 ms (≥ 400), rồi nội dung, không khung xám (nền = nền trang), không nội dung cuộc khác. Trễ 1500 ms: vòng tải giữ tới khi có dữ liệu. Sáng và tối như nhau. Cuối cuộn: cách đáy 11px. Mở lại: không vòng tải (0 ms). Lỗi 500: nút «Thử lại» hiện sau 247 ms, hết vòng tải, bấm thì tải được. **Chưa kiểm A→B→A** (không có cuộc thứ hai để bấm: danh sách lấy từ `/directory` chưa giả được, bấm người sẽ tạo cuộc = ghi). `r2-04-khung-*`, `r2-04-xong-*`, `r2-04-loi-tai-500-pc-dark` |
| 4 «Ảnh & tệp» có tệp | Đạt (L12) | G | PDF/Word/Excel/ZIP/CSV/tên rất dài: tên cắt «…», 3 nút trong khung, không tràn (390/390); nút 36 (1440) / 44 (390); tooltip «Xem»; nhãn kèm tên tệp. Icon: chỉ 3 kiểu, PDF và Word cùng icon, Excel và CSV cùng icon. `r2-07-anh-tep-co-tep-*` |
| 5 Ô chọn người | Đạt | G (GET `/admin/org/members`, 120 người) | «Xem thêm» 50 ⇒ 100; lỗi 500 ⇒ «Không tải được danh sách / Thử lại», bấm lại tải 50. Không bấm xác nhận. `r2-05-xem-them-pc-dark`, `r2-05-loi-thu-lai-pc-dark` |
| 6 `EMAIL_REQUIRED` | Đạt | G (PUT `…/members/:id/role` 400, 1 request giả, không tới máy chủ) | Đổi Bùi Văn Khoa sang Quản lý ⇒ «Còn 1 người trong nhóm chưa có email. Thêm email cho họ trước.»; nhóm vẫn «Nhân viên». `r2-06-email-required-pc-dark` |
| 7 Thẻ tên | Đạt | G (tin nhắn) | Đang gõ trong ô soạn: thẻ hiện ở ~1 s, ô soạn giữ focus, chữ và con trỏ nguyên (20/20), rời chuột thì ẩn. Bàn phím (Tab tới dòng người, focus-visible): thẻ hiện ~1 s, Esc ẩn. reduced-motion: animation 0,00001 s (bình thường 0,15 s). Click chuột không hiện thẻ. `r2-08-*` |
| 8 `demo-viewer` | **Chưa kiểm** | — | Kẹt ở «Tạo chữ ký của bạn», không vượt (đổi dữ liệu). `r2-09-viewer-*` không tạo được. |
| 9 Tương phản (WCAG, đã tính opacity + nền thật) | Đạt | T | Sáng/tối: lý do không cấp lại 5,33/7,04 (tiêu đề mục mờ 5,25/6,07); cảnh báo quản trị 18,2/13,8; chữ lỗi form 8,15/9,22; tab Ảnh & tệp chọn 18,1/16,2, chưa chọn 4,86/7,65; nút × 19,8/14,9 |

**Cập nhật bảng 14 mục:** 1, 2, 5, 7, 8, 9, 10 giữ Đạt; 3-4 đổi thành «1440 Đạt, 1280 Không đạt» (L1 còn lại ở 1280, L10); 6 Đạt (L2 chưa kiểm lại); 11 Đạt (L4 đã sửa, thêm chạm 390 Đạt); 12 Đạt có L12; 13 Đạt (thêm: bàn phím, gõ dở, reduced-motion); 14 Đạt có dữ liệu giả (trừ A→B→A). **L1 đã sửa ở 1440** (bảng không cuộn ngang). **L4 đã sửa** (Huỷ/Lưu cùng cao).

**Lỗi mới (lượt 2)**
- **Trung L10.** owner, 1280×720, sáng và tối: ⋯ ghim đè nhãn «Trạng thái» (và tiêu đề cột) ở mọi dòng, nhìn như cột bị cụt; cuộn ngang mới thấy đủ. Ảnh `r2-01-nhan-vien-pc1280-dark`. Sửa nhỏ: chừa `padding-right` bằng bề rộng cột ⋯ cho ô «Trạng thái», hoặc ghim ⋯ chỉ khi đã cuộn ngang, hoặc ẩn cột Email dưới 1440.
- **Trung L11.** owner, 390×844 cảm ứng, sáng: danh sách ô Cấp quản lý (7 mục, cao hơn khung 240) không cuộn khi vuốt (scrollTop luôn 0); chuột (1440) cuộn được. Tái hiện: Nhân viên ⇒ Thêm nhân viên ⇒ chạm «Cấp quản lý» ⇒ vuốt. Ảnh `r2-03-o-chon-nguoi-vuot-dt-light`. Chưa chắc 100% (vuốt giả lập bằng CDP, không có thiết bị thật). Sửa nhỏ: cho vùng danh sách `touch-action: pan-y` / `overscroll-behavior: contain` và kiểm khoá cuộn của hộp thoại.
- **Thấp L12.** «Ảnh & tệp»: PDF và Word dùng chung icon, Excel và CSV chung icon (so sánh mã SVG). Ảnh `r2-07-anh-tep-co-tep-dt-light`.

**Request (lượt 2, từ bộ đếm của tiến trình; bộ đếm trước lần đổ giữa chừng mất, số đó lấy từ log)**
- Chặn: `POST /pack/contracts/messages/conversations/:id/read` 12; trước khi đổ có thêm vài POST `…/conversations` do bấm người (chưa đếm lại).
- Giả: `GET …/conversations/:id` 14, `…/:id/messages` 14, `…/:id/attachments` 8; `GET /admin/org/members` khoảng 6; `PUT /admin/company/members/:id/role` 1 (400 `EMAIL_REQUIRED`).
- Cho qua: `POST /auth/refresh` 23 (sau khi khởi động lại; lần trước ~38).

## Lượt 3 (1b8b9fc09, 2026-12-01) — ảnh `r3-*`
Chỉ `demo-owner`, đăng nhập 1 lần (script kiểm cú pháp trước, không phải đăng nhập lại). Chặn mọi ghi; cho qua chỉ `POST /auth/refresh`.

| Việc | Kết quả | Dữ liệu |
|---|---|---|
| 1 Bảng nhân viên | **L10 đã sửa ở 1280 và 1440; còn lỗi mới L13 ở 1399.** Số dòng ⋯ che nhãn trạng thái = 0 ở mọi cỡ. 1280 (sáng, tối): trang 1280/1280, vùng cuộn 988/988 (không cuộn ngang), email hiện dưới tên (1 lần/dòng), cột Email không hiện, dòng cao 70–71 đều nhau; email bị cắt «khoa.bui@example.in…» (L14). 1440 (sáng, tối): 1440/1440, vùng cuộn 1088/1088, cột Email hiện, email không lặp dưới tên, dòng 56–57. 1400: 1088/1088, email 1 chỗ (cột). **1399: email hiện 2 chỗ (dưới tên và cột Email) ở cả 15 dòng, vùng cuộn 1089/1088 (cuộn ngang 1px).** `r3-01-nhan-vien-pc1280-*`, `pc-*`, `pc1399-light`, `pc1400-light` | Thật |
| 2 «Ảnh & tệp» | **L12 đã sửa.** Nhãn đúng PDF, DOC, XLS, CSV, PPT, ZIP; tệp không có đuôi hiện «TXT» (theo loại nội dung), không để khoảng trống (tên cùng cột lề 48px như dòng khác); dòng cao đều (59 ở 1440, 65 ở 390), 3 nút trong khung, không tràn (390/390; 1440/1440). Chữ nhãn **9px, đậm**: tương phản 16,19 (tối) và 18,06 (sáng), đọc được trên ảnh nhưng nhỏ; nên 10–11px. `r3-02-anh-tep-{pc,dt}-*`, `r3-02-nhan-pc-*` | Giả (GET conversations, messages, attachments) |

**Cập nhật lỗi:** L10 **Đã sửa** (1280 và 1440). L12 **Đã sửa** (nhãn loại khác nhau). **L11 sửa thành «không phải lỗi app trong Chromium mô phỏng điện thoại»**: e2e `99d9ac826` cho thấy `synthesizeScrollGesture` không cuộn được cả trang thường (0px), còn chuỗi chạm thật cuộn danh sách 115px; chưa kiểm trên điện thoại thật.

**Lỗi mới (lượt 3)**
- **Trung L13.** 1399×800 (sáng): email lặp 2 chỗ + cuộn ngang 1px ở điểm chuyển. Ảnh `r3-01-nhan-vien-pc1399-light`. Sửa nhỏ: dùng cùng một ngưỡng (1400px) cho «ẩn email dưới tên» và «hiện cột Email» (hiện cột ⇒ ẩn dòng dưới tên, và ngược lại).
- **Thấp L14.** Email bị cắt «…» ở 1280 (dưới tên) và ở cột Email 1440; khó đọc đủ. Cách nhỏ nhất: `title` có đủ email hoặc nới cột.
- **Thấp L15.** Nhãn loại tệp 9px. Sửa: `text-[10px]` hoặc `text-micro`.

Request lượt 3: chặn `POST …/conversations/:id/read` 6; giả `GET …/conversations/:id` 6, `…/:id/messages` 6, `…/:id/attachments` 12; cho qua `POST /auth/refresh` 12. Đăng nhập: 1.

## Lượt 4 (cd1d01b9a, 2026-12-01) — ảnh `r4-*`
Chỉ `demo-owner`, đăng nhập 1 lần; chặn mọi ghi, cho qua chỉ `POST /auth/refresh`.

| Lỗi | Kết quả | Số đo | Dữ liệu |
|---|---|---|---|
| **L13 Đã sửa** | Đạt | Sáng 1398/1399/1400/1401 và tối 1399: trang bằng nhau (cw = sw); vùng cuộn 1088/1088 ở cả 5 ca (không lệch 1px); email 1 chỗ/dòng; 0 dòng bị ⋯ che trạng thái. Dưới 1400 email dưới tên (dòng cao 70–71), từ 1400 email ở cột (56–57). `r4-01-nhan-vien-{1398,1399,1400,1401}-light`, `r4-01-nhan-vien-1399-dark` | Thật |
| **L14 Đã có tooltip, giữ nguyên** | Đạt | 1280 và 1440: 14 email bị cắt; rê vào thì tooltip hiện đủ «khoa.bui@example.invalid». Ở 1280 tooltip phủ một phần tên đăng nhập của dòng đó (nhỏ, tạm thời). `r4-02-tooltip-email-1280`, `r4-02-tooltip-email-1440` | Thật |
| **L15 Đã sửa** | Đạt | Nhãn PDF/DOC/XLS/CSV/PPT/ZIP/TXT: **10px**, đậm; rộng 16,7–23,1px trong khung icon 36px (vừa khung); dòng cao 59 (1440) và 65 (390) như lượt 3; không có nút ra ngoài; không tràn (1440/1440, 390/390). `r4-03-anh-tep-{pc-dark,pc-light,dt-light}` | Giả |

Lỗi mới: không có. Request: chặn `POST …/conversations/:id/read` 3; giả `GET …/conversations/:id` 3, `…/:id/messages` 3, `…/:id/attachments` 6; cho qua `POST /auth/refresh` 10. Đăng nhập: 1.

## Giới hạn của lần chạy
- Ảnh sáng của form sửa bài lần 1 bị lẫn nền do đổi giao diện khi đang mở; đã chụp lại bằng tải trang ở chế độ sáng (`13-owner-sua-bai-pc-light`). Chưa mở lại mọi màn ở cả hai nền: mỗi màn có ít nhất 1 ảnh ở mỗi kích thước và mỗi nền theo bảng trên, trừ tin nhắn (1440 tối, 390 sáng) và sửa bài (390 chưa có).
- Chưa kiểm: sửa bài trên điện thoại, «Ảnh & tệp» trên điện thoại, ô chọn người ở 390px, trạng thái lỗi/tải dần của ô chọn người, tương phản chữ bằng số đo (chỉ nhìn ảnh), vùng bấm ≥ 44px ở 1440, lỗi `EMAIL_REQUIRED`, `demo-viewer`.
- Console: 10 lỗi do chính request tôi chặn (không tính), 3 lỗi 401 của editor (`/me/stream`, `/notifications` trước khi refresh xong; chưa rõ nguyên nhân), 1 lỗi 500 do giả lập. Không có lỗi mạng khác.
- Ảnh `03-owner-menu-julian-*` có email cá nhân của julian.bui (dữ liệu Demo); không commit ảnh.
- Dữ liệu Demo: không đổi gì.
