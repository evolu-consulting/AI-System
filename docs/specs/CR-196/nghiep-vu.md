# CR-196 — Nhân viên & Giao việc — Tài liệu nghiệp vụ

Duyệt 2026-11-26 (người dùng: «theo mặc định»). **File này là nguồn** (G1); bản trên Claude Docs https://claude.ai/artifact/3f9wq6uWukAU4dUNj6yK8c chỉ để đọc, có 2 sơ đồ. Quyết định: `decisions.md`.

## Tóm tắt

Công ty tự quản lý nhân viên, chức danh, nhóm quyền và việc giao nhau ngay trong trang làm việc, không phải nhờ Evolu hay vào trang Admin. Mọi thứ nằm ở mục menu mới **CÔNG TY**, dùng chung cho mọi app (Sổ Hợp Tác, Bảng tin, Tin nhắn…). Bản này cập nhật ngày 26/11 theo mọi điểm đã chốt.

**Mục tiêu**

- Quản lý biết ai ở phòng nào, chức danh gì, ai quản lý, được làm gì.
- Công ty tự tạo nhóm quyền và gán cho nhân viên, không phụ thuộc 3 vai cố định.
- Ai cũng giao việc được; việc sửa được như Jira nhưng luôn có lịch sử thay đổi.
- Nhân viên nghỉ việc không để rơi việc: khoá đăng nhập và chuyển hết việc dở trong một lần bấm.

**Làm trong đợt này**, chia hai đợt phát hành, mỗi đợt dùng được ngay:

| Đợt | Nhóm | Nội dung |
|---|---|---|
| A | Nhân viên | Danh sách nhân viên trong mục CÔNG TY; thêm bằng mật khẩu tạm; chuyển phòng; cho nghỉ việc (khoá + chuyển hết việc); mở lại tài khoản |
| A | Chức danh | Danh sách chức danh do công ty quản lý; mỗi người 1 chức danh chính + nhiều kiêm nhiệm; nhóm quyền gợi ý |
| A | Nhóm quyền | 3 nhóm mặc định + công ty tự tạo; mỗi nhóm chọn mức cho 4 khu vực |
| A | Đăng nhập | Nhận cả tên đăng nhập và email |
| A | Trang Admin | Chỉ còn cho đội Evolu; bỏ màn trùng, giữ «cứu hộ» có nhật ký |
| B | Giao việc | Tạo, giao, sửa (có lịch sử), nhắc, huỷ; 3 trạng thái Cần làm → Đang làm → Xong |
| B | Theo dõi | Tab «Tôi đã giao», «Việc của phòng», «Việc cả công ty» trong «Việc của tôi» |
| B | Thông báo | Chuông khi được giao, khi việc đổi, khi được nhắc, khi xong |

**Không làm trong đợt này:** việc con, việc lặp lại, bình luận trong việc, chấm công, nghỉ phép, lương, KPI, lời mời qua email, quyền riêng cho Bảng tin, app điện thoại riêng.

**Bản mẫu bấm được:** [Nhân viên & Giao việc](https://claude.ai/artifact/ADYwjZJufW2F9dcSkqyTXy) (dữ liệu giả, đổi người xem ở thanh trên cùng).

## Khái niệm và từ ngữ

Luật G2: một khái niệm một tên. Có bốn khái niệm dễ lẫn, tách tên và tách chỗ sửa:

| Khái niệm | Trả lời câu hỏi | Sửa ở đâu | Có cho quyền không |
|---|---|---|---|
| **Chức danh** | Người này là ai trong công ty («Kế toán trưởng») | CÔNG TY › Nhân viên & sơ đồ › tab Chức danh | Không |
| **Nhóm quyền** | Người này được làm gì | CÔNG TY › Nhóm quyền | Có, nguồn quyền duy nhất có cài đặt |
| **Trưởng phòng** | Ai đứng đầu phòng trên sơ đồ | CÔNG TY › Nhân viên & sơ đồ › Sơ đồ | Có, tự động trong phòng mình |
| **Vai trong quy trình** | Ai duyệt, ký ở bước nào của hợp đồng | Sổ Hợp Tác › Cài đặt › Quy trình | Có, tự động trên đúng hợp đồng đó |

Từ ngữ thống nhất trên màn hình:

- «Nhân viên» cho người trong công ty; tab «Thành viên» đổi thành «Nhân viên»; menu «Sơ đồ tổ chức» thành «Nhân viên & sơ đồ».
- «Chức danh», không dùng «chức vụ». «Nhóm quyền», không dùng «vai» hay «role» (chữ «vai» để cho quy trình).
- Tên 3 nhóm mặc định: «Quản lý», «Nhân viên», «Chỉ xem» ở mọi nơi. Trang Admin hiện ghi «Toàn quyền», phải đổi theo.
- «Việc», không dùng «task», «nhiệm vụ». «Cho nghỉ việc» thay «vô hiệu hoá».
- Trạng thái nhân viên: «Đang làm», «Chưa đăng nhập», «Đã nghỉ». Trạng thái việc: «Cần làm», «Đang làm», «Xong», «Đã huỷ»; «Trễ hạn» là nhãn tính ra.

## Khung quyền: 3 lớp, 4 khu vực

Hệ thống xét quyền của một người qua 3 lớp. Trên cùng là **trần của Evolu**: công ty chỉ dùng được app Evolu đã bật, nhóm quyền không vượt trần.

| Lớp | Trả lời câu hỏi | Ai cài |
|---|---|---|
| 1. Nhóm quyền | Được dùng chức năng nào, ở mức nào | Người có Phân quyền: Quản trị |
| 2. Phạm vi | Thấy dữ liệu của ai | Nằm sẵn trong mức (VD «Quản lý mọi việc» = thấy việc cả công ty). Hợp đồng giữ ô «Phạm vi xem hợp đồng» đang có |
| 3. Tự động theo dữ liệu | Có liên quan trực tiếp tới việc, hợp đồng này không | Không ai cài: người phụ trách, người duyệt ở bước, người được uỷ quyền, người giao và người nhận việc, trưởng phòng |

Mỗi nhóm quyền chọn **một mức cho mỗi khu vực**, mức sau gồm mức trước:

| Khu vực | Các mức | Mức cao nhất cho làm gì |
|---|---|---|
| Hợp đồng | Không · Xem · Sửa · Quản trị | Cài đặt quy trình, chữ ký, phạm vi xem |
| Nhân viên | Xem · Quản trị | Thêm người, sửa chức danh, phòng ban, cấp quản lý, cho nghỉ việc |
| Phân quyền | Không · Quản trị | Tạo, sửa, xoá nhóm quyền; đổi nhóm quyền của người khác |
| Việc | Việc của mình · Giao việc · Quản lý mọi việc | Sửa, huỷ mọi việc; xem tab «Việc cả công ty» |

3 nhóm mặc định (không đổi tên, không xoá, chỉnh mức được):

| Nhóm | Hợp đồng | Nhân viên | Phân quyền | Việc |
|---|---|---|---|---|
| Quản lý | Quản trị | Quản trị | Quản trị | Quản lý mọi việc |
| Nhân viên | Sửa | Xem | Không | Giao việc |
| Chỉ xem | Xem | Xem | Không | Việc của mình |

**Phân quyền tách khỏi Nhân viên** để người lo nhân sự không tự nâng quyền mình. **Bảng tin** chưa có khu vực riêng: giữ như hiện nay (mọi nhân viên đọc, đăng, bình luận; quản trị gỡ bài).

Ví dụ: chị Lan nhóm «Kế toán» (Hợp đồng Xem, Nhân viên Xem, Phân quyền Không, Việc Giao việc) đọc được hợp đồng nhưng không sửa; vẫn duyệt được hợp đồng A vì là người duyệt bước 2 (lớp 3); giao việc được cho bất kỳ ai; không vào được màn Nhóm quyền.

## Ai quản trị gì

Có hai loại quản trị, mỗi loại một trang. Mỗi cấu hình có đúng một chủ và một màn sửa.

> Sơ đồ: 3 tầng quản trị · nền tảng, công ty, người dùng (xem bản trên Claude Docs)

### Ai là quản trị

| Ai | Là ai | Vào đâu | Trong code |
|---|---|---|---|
| Quản trị nền tảng | Đội Evolu vận hành hệ thống | Trang Admin, thấy mọi công ty | platform_admin |
| Quản trị công ty | Người có **Phân quyền: Quản trị** (chốt Q4). Nhân viên: Quản trị chỉ quản lý nhân viên, chức danh, phòng ban; không sửa quy trình, trợ lý AI, bí mật, nguồn dữ liệu | Mục CÔNG TY trong trang làm việc, chỉ công ty mình | tenant_admin, nay **tính ra từ nhóm quyền**, không gán tay |
| Trưởng phòng | Người đứng đầu phòng trên sơ đồ | Không phải quản trị; thêm quyền trong phòng mình | admin.departments.head_user_id |
| Đối tác | Người của công ty đã kết nối | Không quản trị gì của công ty mình | Người dùng ngoài |

### Ai sở hữu cấu hình nào

| Cấu hình | Quản trị nền tảng | Quản trị công ty | Ghi chú |
|---|---|---|---|
| Tạo, khoá công ty | Sửa | Xem |  |
| Bật app, trần quyền mỗi app | Sửa | Xem | Đã có (CR-111) |
| Hạn mức, chi phí | Sửa | Xem |  |
| Quy trình mẫu | Sửa | Xem | CR-127 |
| Gán người vào vai trong quy trình | Cứu hộ | Sửa | Sổ Hợp Tác › Cài đặt (CR-182, CR-184) |
| Nhân viên: thêm, khoá, cho nghỉ | Cứu hộ | Sửa | Chuyển từ Admin lên mục CÔNG TY |
| Phòng ban, trưởng phòng, chức danh | Cứu hộ | Sửa | Chuyển từ Admin lên mục CÔNG TY |
| Nhóm quyền và người trong nhóm | Cứu hộ | Sửa | Chuyển từ Admin lên mục CÔNG TY |
| Cấp quản lý, phạm vi xem hợp đồng | — | Sửa | Đã ở trang làm việc |
| Kết nối đối tác | Cứu hộ | Sửa | Sổ Hợp Tác › Đối tác (CR-191); rà tab Đối tác ở Admin để không trùng |
| Chữ ký, cài đặt ký | — | Sửa | Đã ở Sổ Hợp Tác |
| Hồ sơ công ty, Nhật ký | Sửa / xem | Xem | Đợt sau đưa vào mục CÔNG TY |
| Trợ lý AI, bí mật hệ thống, máy chủ | Sửa | — | Chỉ nền tảng |

### Luật tránh xung đột

- **BR-QT-1 Một chủ, một màn.** Mỗi cấu hình chỉ có một màn sửa cho quản trị công ty. Chuyển màn thì ẩn màn cũ ở Admin trong cùng đợt.
- **BR-QT-2 Trần từ trên xuống.** Evolu đặt trần (app nào, mức cao nhất, hạn mức). Evolu hạ trần thì mức vượt trần hiện «tạm không hiệu lực», không tự sửa nhóm quyền.
- **BR-QT-3 Cứu hộ có dấu vết.** Evolu chỉ sửa cấu hình nội bộ công ty khi công ty nhờ hoặc tự khoá mình. Mỗi lần ghi Nhật ký «Thao tác hỗ trợ của Evolu», công ty xem được.
- **BR-QT-4 Không tự khoá.** Công ty luôn còn ít nhất một người đang làm có Phân quyền: Quản trị và một người có Nhân viên: Quản trị.
- **BR-QT-5 Một nguồn quyền.** Quyền chỉ đến từ nhóm quyền + phần tự động theo dữ liệu (lớp 3). tenant_admin tính ra từ nhóm quyền: tenant_admin ⇔ Phân quyền: Quản trị (chốt Q4). Chức danh không cho quyền.
- **BR-QT-6 Bốn khái niệm tách tên:** Chức danh · Nhóm quyền · Trưởng phòng · Vai trong quy trình, mỗi thứ sửa ở một chỗ.
- **BR-QT-7 Đích cuối.** Quản trị công ty không cần vào Admin.

## Màn hình và luồng

Mục menu mới **CÔNG TY** đứng đầu thanh bên, gồm «Nhân viên & sơ đồ» và «Nhóm quyền». «Việc của tôi» trong Sổ Hợp Tác thêm tab.

### Màn 1 — Nhân viên & sơ đồ

Ba tab: **Sơ đồ tổ chức** (như hiện nay, người có Nhân viên: Quản trị sửa thẳng) · **Nhân viên** · **Chức danh**.

Tab «Nhân viên»:

- Đầu trang: nút «+ Thêm nhân viên» (Nhân viên: Quản trị).
- Lọc: chip «Đang làm (n)» / «Đã nghỉ (n)», phòng ban, tìm theo tên hoặc tên đăng nhập.
- Bảng: Nhân viên (ảnh, tên, tên đăng nhập, nhãn «Trưởng phòng») · Phòng ban · Chức danh (chính + dòng «Kiêm …») · Cấp quản lý · Nhóm quyền (kèm mức Hợp đồng, Việc) · Trạng thái · «⋯».
- Chức danh chính: ô chọn từ danh sách, có mục «+ Thêm chức danh mới…». Nút «+ Kiêm nhiệm» mở hộp tick nhiều chức danh.
- Nhóm quyền: ô chọn trên dòng, chỉ người có Phân quyền: Quản trị; không có trên dòng của chính mình. Người khác thấy chữ.
- Menu «⋯»: «Chuyển phòng ban» và «Cho nghỉ việc…» cần Nhân viên: Quản trị; «Cấp lại mật khẩu tạm» (hỏi xác nhận) chỉ quản trị công ty thấy (BR-NV-8). Dòng của mình chỉ có «Chuyển phòng ban».
- Điện thoại: bảng thành thẻ, mỗi thẻ một người.

Tab «Chức danh»: bảng Chức danh · Đang dùng (số người, tính cả kiêm nhiệm) · Nhóm quyền gợi ý · «Sửa», «Xoá».

**Hộp «Thêm nhân viên»:** Họ và tên · Tên đăng nhập (gợi ý từ họ tên) · Email (không bắt buộc) · Phòng ban · Chức danh chính · Nhóm quyền (tự điền theo gợi ý của chức danh; ai không có Phân quyền: Quản trị thì không đổi được) · Cấp quản lý → «Tạo tài khoản». Mật khẩu tạm hiện một lần kèm nút «Chép».

**Hộp «Cho nghỉ việc»:** nói rõ hậu quả, đếm việc đang làm, hợp đồng đang phụ trách, bước duyệt đang chờ. «Người nhận lại» mặc định là cấp quản lý trực tiếp. Nút đỏ «Khoá đăng nhập & chuyển việc».

### Màn 2 — Nhóm quyền

Bảng: Nhóm quyền (nhãn «Mặc định» hoặc «Công ty tạo») · Hợp đồng · Nhân viên · Phân quyền · Việc · Đang dùng. Người có Phân quyền: Quản trị bấm dòng để sửa, có nút «+ Tạo nhóm quyền». Người khác chỉ xem.

Hộp sửa nhóm: tên (nhóm mặc định không đổi tên) · mỗi khu vực một hàng nút chọn mức, dưới có một câu nói mức đó cho làm gì · danh sách người trong nhóm · «Xoá nhóm» (chỉ nhóm công ty tạo, khi không còn ai).

### Màn 3 — Việc của tôi

Nút «+ Giao việc» ở đầu trang. Các tab:

| Tab | Ai thấy | Nội dung |
|---|---|---|
| Chờ tôi duyệt / ký | Mọi người | Đã có, giữ nguyên |
| Việc được giao | Mọi người | Việc mình là người làm |
| Tôi đã giao | Ai đã từng giao việc | Ô số (Đang chờ · Trễ hạn · Xong tuần này), lọc theo người làm, tick nhiều việc để nhắc |
| Việc của phòng | Trưởng phòng | Việc có người làm thuộc phòng mình |
| Việc cả công ty | Việc: Quản lý mọi việc | Mọi việc, lọc theo phòng |

**Hộp «Giao việc»:** Việc cần làm (bắt buộc) · Người làm (mức Việc của mình chỉ chọn được chính mình) · Hạn (mặc định hôm nay + 3 ngày) · Mô tả · Đính kèm tệp.

**Chi tiết việc** (khung trượt phải): trạng thái, tiêu đề, người giao, người làm, hạn, mô tả, tệp và **Lịch sử thay đổi** (ai, lúc nào, cũ → mới). Nút «Bắt đầu làm», «Báo xong», «Mở lại», «Sửa», «Nhắc», «Huỷ việc» hiện theo quyền.

## Luật nghiệp vụ

Mã NV = nhân viên, CD = chức danh, NQ = nhóm quyền, GV = giao việc, QV = quản lý việc, NG = nghỉ việc. Mọi luật máy chủ kiểm lại khi lưu, không chỉ ẩn nút.

### Nhân viên

- **BR-NV-1** Mỗi nhân viên thuộc đúng một phòng ban, có một chức danh chính, có thể kiêm nhiệm thêm, tối đa một cấp quản lý. Phòng ban lấy từ sơ đồ, không tạo danh sách thứ hai.
- **BR-NV-2** Thêm người, chuyển phòng, đổi chức danh, đổi cấp quản lý, cho nghỉ việc: cần Nhân viên: Quản trị. Mở lại tài khoản: chỉ quản trị công ty (Phân quyền: Quản trị); người từng là quản trị công ty thì chỉ đội Evolu mở lại được (Q12 `decisions.md`).
- **BR-NV-3** Thêm nhân viên = tạo tài khoản với mật khẩu tạm, hiện một lần. Lần đầu đăng nhập bắt buộc đổi. «Cấp lại mật khẩu tạm» huỷ mật khẩu cũ. Không gửi email đợt này.
- **BR-NV-4** Tên đăng nhập hoặc email trùng nhân viên đang làm ⇒ «Người này đã có trong công ty». Trùng người đã nghỉ ⇒ quản trị công ty được hỏi «Mở lại tài khoản người này?»; người khác thấy lời nhắc nhờ quản trị công ty.
- **BR-NV-5** Tên đăng nhập gợi ý từ họ tên không dấu (trang.pham), trùng thì thêm số. Đăng nhập nhận cả tên đăng nhập và email; email không được trùng trong công ty.
- **BR-NV-6** Chuyển phòng không đổi người làm của việc dở và người phụ trách hợp đồng.
- **BR-NV-7** Cấp quản lý phải đang làm, không tạo vòng. Luật này đã có, giữ nguyên.
- **BR-NV-8** Chỉ quản trị công ty (Phân quyền: Quản trị) dùng được «Cấp lại mật khẩu tạm», cho nhân viên nội bộ đang làm, kể cả người chưa từng đăng nhập. Người chỉ có Nhân viên: Quản trị không dùng được. Không áp dụng cho chính mình, người đang là hoặc từng là quản trị công ty (nhờ đội Evolu), người đã nghỉ, đối tác. Người được cấp lại bị đăng xuất mọi nơi và phải đổi mật khẩu ở lần đăng nhập kế. Mỗi lần ghi nhật ký, không ghi mật khẩu (Q5, Q7, Q9, Q11, Q13 `decisions.md`).

### Chức danh

- **BR-CD-1** Chức danh là danh sách của công ty; gán cho người chỉ chọn từ danh sách. Tên không trùng (không phân biệt hoa thường), tối đa 80 ký tự.
- **BR-CD-2** Mỗi người đúng 1 chức danh chính, kiêm nhiệm tối đa 5. Kiêm nhiệm không trùng chức danh chính.
- **BR-CD-3** Đổi tên chức danh ⇒ mọi người đang giữ (chính hoặc kiêm nhiệm) đổi theo. Chữ ký đã đóng trên giấy tờ giữ tên lúc ký.
- **BR-CD-4** Xoá chức danh đang có người giữ ⇒ phải chọn chức danh thay thế.
- **BR-CD-5** Chức danh không cho quyền. «Nhóm quyền gợi ý» chỉ điền sẵn khi thêm người; đổi gợi ý không ảnh hưởng người đã có.
- **BR-CD-6** Chỗ hiển thị một chức danh (sơ đồ, hồ sơ, nhắc tên, dấu ký) dùng chức danh chính; danh sách nhân viên hiện cả kiêm nhiệm.

### Nhóm quyền

- **BR-NQ-1** Mỗi người thuộc đúng một nhóm quyền (chốt Q2).
- **BR-NQ-2** 3 nhóm mặc định không đổi tên, không xoá, chỉnh mức được. Công ty tạo thêm nhóm; tên không trùng.
- **BR-NQ-3** Tạo, sửa, xoá nhóm và đổi nhóm của người khác: cần Phân quyền: Quản trị. Không đổi nhóm của chính mình.
- **BR-NQ-4** Không lưu thay đổi làm công ty còn 0 người có Phân quyền: Quản trị hoặc 0 người có Nhân viên: Quản trị (BR-QT-4).
- **BR-NQ-5** Xoá nhóm chỉ khi không còn ai trong nhóm.
- **BR-NQ-6** Mức không vượt trần Evolu đặt cho app. Mức Hợp đồng khác Không ⇒ vào được Sổ Hợp Tác.
- **BR-NQ-7** Đổi mức hoặc đổi nhóm có hiệu lực từ thao tác kế tiếp, không cần đăng nhập lại. Mỗi lần đổi ghi nhật ký: ai, nhóm nào, cũ → mới.

### Giao việc

- **BR-GV-1** Mỗi việc có một người giao, một người làm, một hạn (ngày). Tiêu đề ≤ 200 ký tự, mô tả ≤ 2.000, tối đa 5 tệp.
- **BR-GV-2** Mức Giao việc trở lên giao được cho bất kỳ nhân viên đang làm. Mức Việc của mình chỉ tạo việc cho chính mình.
- **BR-GV-3** Không giao cho người đã nghỉ.
- **BR-GV-4** Hạn không trước hôm nay khi tạo hoặc khi đổi hạn.
- **BR-GV-5** Trạng thái: Cần làm → Đang làm → Xong; Xong → Đang làm («Mở lại»); được «Báo xong» thẳng từ Cần làm. Người đổi được: người làm, người giao, mức Quản lý mọi việc.
- **BR-GV-6** «Báo xong» là xong luôn, không chờ người giao xác nhận.
- **BR-GV-7** Trễ hạn = chưa Xong và hạn trước hôm nay (giờ Việt Nam).
- **BR-GV-8** Ai xem được việc (chốt Q1): mọi nhân viên đang làm mở xem được mọi việc của công ty qua link hoặc tìm kiếm. Tab «Việc cả công ty» chỉ hiện với mức Quản lý mọi việc để danh sách gọn. Đối tác không bao giờ thấy.
- **BR-GV-9** Lịch sử thay đổi ghi mọi thao tác: giao, đổi trạng thái, sửa (cũ → mới từng trường), nhắc, chuyển người làm, huỷ. Không ai sửa hay xoá được lịch sử.

### Quản lý việc (kiểu Jira)

- **BR-QV-1** Sửa được mọi trường (tiêu đề, mô tả, hạn, người làm, tệp), kể cả khi việc đã Xong: người giao, người làm, trưởng phòng của người làm, mức Quản lý mọi việc. Mỗi lần sửa ghi lịch sử.
- **BR-QV-2** Đổi người làm đưa việc về Cần làm; người làm cũ và mới đều nhận chuông.
- **BR-QV-3** Nhắc: người giao, trưởng phòng của người làm, mức Quản lý mọi việc. Mỗi việc tối đa 1 lần mỗi 4 giờ.
- **BR-QV-4** Nhắc nhiều việc: tối đa 50 việc một lần; bỏ qua việc Xong hoặc vừa nhắc; mỗi người làm nhận một chuông gộp.
- **BR-QV-5** Huỷ việc: cùng người như BR-QV-3, hỏi xác nhận. Việc huỷ thành «Đã huỷ», không xoá, ẩn khỏi danh sách mặc định.
- **BR-QV-6** Ô số và bộ lọc đếm trên toàn bộ việc của tab. Danh sách tải dần 20 việc (CR-151).

### Nghỉ việc

- **BR-NG-1** Cho nghỉ việc làm trong một lần, đủ hoặc không gì cả: khoá đăng nhập + đăng xuất mọi phiên + chuyển việc dở + chuyển hợp đồng đang phụ trách + chuyển bước duyệt đang chờ.
- **BR-NG-2** Việc dở sang người nhận, giữ trạng thái và hạn, lịch sử ghi «Chuyển từ A sang B (nghỉ việc)». Việc người nghỉ đã giao cho người khác vẫn chạy, hiện «A (đã nghỉ)».
- **BR-NG-3** Người nhận lại mặc định là cấp quản lý trực tiếp; phải đang làm.
- **BR-NG-4** Dữ liệu cũ giữ tên người nghỉ. Không xoá tài khoản.
- **BR-NG-5** Người đã nghỉ không có trong ô chọn người, vẫn tìm thấy ở chip «Đã nghỉ».
- **BR-NG-6** «Mở lại tài khoản» (ai được làm: BR-NV-2): dùng lại tài khoản cũ, nhóm Nhân viên, mật khẩu tạm mới; việc đã chuyển không tự quay về.
- **BR-NG-7** Không cho nghỉ chính mình; không cho nghỉ người cuối cùng có Phân quyền: Quản trị hoặc Nhân viên: Quản trị.

## Bảng quyền

Nguồn để viết test quyền. Mỗi dòng có test ở máy chủ, gồm ca «người được giao, không phải người tạo» (luật N2). Cột là mức, không phải nhóm, vì công ty tự tạo nhóm.

| Thao tác | Cần mức | Thêm theo dữ liệu (lớp 3) |
|---|---|---|
| Xem danh sách nhân viên, sơ đồ, chức danh | Nhân viên: Xem |  |
| Thêm, chuyển phòng, đổi chức danh, cấp quản lý, cho nghỉ | Nhân viên: Quản trị | Không cho nghỉ chính mình |
| Mở lại tài khoản | Phân quyền: Quản trị | Người từng là quản trị công ty: chỉ đội Evolu |
| Cấp lại mật khẩu tạm | Phân quyền: Quản trị | BR-NV-8 |
| Tạo, sửa, xoá chức danh | Nhân viên: Quản trị |  |
| Xem bảng Nhóm quyền | Nhân viên: Xem |  |
| Tạo, sửa, xoá nhóm; đổi nhóm của người khác | Phân quyền: Quản trị | Không đổi nhóm của mình |
| Tạo việc cho chính mình | Việc: Việc của mình |  |
| Giao việc cho người khác | Việc: Giao việc |  |
| Xem một việc | Mọi nhân viên đang làm |  |
| Đổi trạng thái việc | Việc: Quản lý mọi việc | Người làm, người giao |
| Sửa việc | Việc: Quản lý mọi việc | Người giao, người làm, trưởng phòng của người làm |
| Nhắc, huỷ việc | Việc: Quản lý mọi việc | Người giao, trưởng phòng của người làm |
| Tab «Việc của phòng» | — | Trưởng phòng |
| Tab «Việc cả công ty» | Việc: Quản lý mọi việc |  |
| Mọi thao tác hợp đồng | Như hiện nay theo mức Hợp đồng | Người phụ trách, người duyệt ở bước, người được uỷ quyền |

## Trạng thái và vòng đời

> Sơ đồ: vòng đời · nhân viên 3 trạng thái, việc 4 trạng thái (xem bản trên Claude Docs)

Đổi trạng thái việc: người làm, người giao, mức Quản lý mọi việc. Việc Đã huỷ và nhân viên Đã nghỉ vẫn giữ để tra lại.

## Thông báo

Mọi thông báo qua chuông đã có; bấm chuông mở thẳng chi tiết. Người tự làm thao tác không nhận chuông của chính mình.

| Khi nào | Ai nhận | Câu mẫu |
|---|---|---|
| Được giao việc mới | Người làm | Trần Thị Bình giao bạn: Chuẩn bị báo giá Logistics · hạn 28/11 |
| Việc bị sửa hạn, tiêu đề, mô tả | Người làm và người giao (trừ người sửa) | Trần Thị Bình đổi hạn việc … sang 30/11 |
| Đổi người làm | Người làm mới + người làm cũ | Việc … đã chuyển cho Hồ Minh Quân |
| Được nhắc | Người làm (gộp) | Bạn được nhắc 3 việc, 2 việc đã trễ hạn |
| Báo xong | Người giao | Hồ Minh Quân đã xong: Gọi lại khách Cà Phê Mẫu |
| Việc bị huỷ | Người làm | Việc … đã bị huỷ bởi Trần Thị Bình |
| Nhận lại việc vì đồng nghiệp nghỉ | Người nhận lại (gộp) | Bạn nhận lại 4 việc và 2 hợp đồng từ Lý Thu Hà |
| Nhóm quyền của mình đổi | Người bị đổi | Nhóm quyền của bạn đã đổi thành Kế toán |

## Đánh giá theo code hiện có

Rà code ngày 26/11/2026 trên nhánh `staging`. Khoảng một nửa đã có; phần mới lớn nhất là nhóm quyền theo khu vực, chức danh dạng danh sách và bảng việc.

### Đã có và dùng lại

| Phần | Đang ở đâu | Dùng thế nào |
|---|---|---|
| Phòng ban, trưởng phòng | admin.groups, admin.departments.head_user_id | Nguồn duy nhất cho phòng ban và trưởng phòng |
| Cấp quản lý | admin.user_managers + user_reports | Giữ nguyên, đã chặn vòng |
| Nhóm quyền theo app | admin.app_roles (CR-112), trần CR-111, packGuard ~108 chỗ | Mở rộng thêm 3 khu vực; mức Hợp đồng giữ nguyên cách kiểm |
| Khoá đăng nhập | POST /admin/users/:id/lock | Bước đầu của Cho nghỉ việc |
| Chuyển phụ trách, bước duyệt | PUT /contracts/:id/owner, POST /review-tasks/:id/reassign | Gom thành một lần chuyển |
| Uỷ quyền | hub.delegations | Lớp 3, giữ nguyên |
| Chuông | hub.notifications, notify.enqueue | Loại chuông mới không cần migration |
| Tệp | contracts.files (20 MB) | Thêm bảng nối tệp với việc |
| «Việc của tôi» | ApprovalsInboxPage | Thêm tab |

### Phải làm mới

- **Chức danh:** bảng danh sách chức danh theo công ty (kèm nhóm quyền gợi ý) + bảng gán người với chức danh (chính / kiêm nhiệm). Backfill từ chức danh gõ tay hiện có (hub.people_profiles.job_title, lấy các tên khác nhau). Chuyển mọi chỗ đọc sang bảng mới trong cùng đợt (G1); cột cũ bỏ ở migration sau khi prod ổn.
- **Nhóm quyền theo khu vực:** thêm mức Nhân viên, Phân quyền, Việc; tenant_admin tính ra từ nhóm quyền. Backfill sao cho **không ai đổi quyền** (Rủi ro 1).
- **API mục CÔNG TY** trong trang làm việc: danh sách nhân viên gộp (một lần gọi), thêm, chuyển phòng, chức danh, nhóm quyền, cho nghỉ một lần. Hiện các thao tác này chỉ có ở /admin/* cho tenant_admin.
- **Đăng nhập bằng email:** hiện chỉ nhận tên đăng nhập.
- **Bảng việc** trong gói Hợp đồng: việc, tệp của việc, lịch sử, có RLS. Không dùng lại followups và review_tasks; không dùng flow engine vì việc chỉ 3 trạng thái, một người làm, không rẽ nhánh.
- **Trang Admin:** ẩn các màn trùng với quản trị công ty; ghi nhật ký «Thao tác hỗ trợ của Evolu».

### Rủi ro cần quyết trước khi code

1. **Backfill nhóm quyền.** Có người đang có quyền Hợp đồng cao nhất nhưng không phải quản trị công ty. Chuyển thẳng vào nhóm «Quản lý» thì họ được thêm quyền Nhân viên và Phân quyền. Mặc định: tạo nhóm công ty-tạo «Quản lý hợp đồng» (Hợp đồng Quản trị, Nhân viên Xem, Phân quyền Không, Việc Quản lý mọi việc) cho đúng những người này; quản trị công ty hiện có vào «Quản lý». Nhóm tự tạo ở CR-112 giữ mức Hợp đồng, khu vực khác lấy như nhóm «Nhân viên».
2. Đổi quyền và cho nghỉ việc chạm dữ liệu khách thật trên prod: soát Opus mọi lát quyền, RLS, migration; test int có ca lỗi giữa chừng; migration chỉ thêm.
3. Email đăng nhập phải không trùng trong công ty trước khi bật đăng nhập bằng email; kiểm dữ liệu prod (chỉ đếm, không hiện giá trị) trước khi chạy.
4. Đổi nhãn «Thành viên», «Chức vụ», «Toàn quyền» chạm e2e và ảnh mẫu cũ; QC sửa cùng lát.
5. Trưởng phòng của nhiều phòng: «Việc của phòng» gộp các phòng.

### Chia việc dự kiến

Số migration giao khi chia lát (kế tiếp: admin 0041, hub 0173, contracts 0130).

| Đợt | Lát | Soát |
|---|---|---|
| A | (1) Bảng chức danh + backfill · (2) Nhóm quyền 3 khu vực mới + backfill + tenant_admin tính ra · (3) Đăng nhập bằng email | (1)(2) soát Opus |
| A | (4) API mục CÔNG TY · (5) Cho nghỉ việc một lần · (6) Ẩn màn trùng ở Admin + nhật ký cứu hộ | (4)(5) soát Opus |
| A | (7) Màn Nhân viên & sơ đồ (3 tab) · (8) Màn Nhóm quyền · e2e hành trình đợt A | Soát UI |
| B | (9) Bảng việc + RLS + luật quyền (hàm thuần) · (10) API việc + lịch sử + nhắc + chuông | (9) soát Opus |
| B | (11) Tab Việc của tôi + hộp Giao việc · (12) Chi tiết việc + Tôi đã giao + sửa có lịch sử · e2e hành trình đợt B | Soát UI |

Mỗi đợt: lên bản test (staging) → UAT trên công ty demo → sửa → lên prod khi chủ sản phẩm đồng ý.

## Kịch bản nghiệm thu

Chạy trên công ty demo. Mỗi bước do đúng người làm, khác người tạo dữ liệu. Người tham gia: An (Giám đốc, nhóm Quản lý), Bình (Trưởng phòng Kinh doanh, nhóm Nhân viên), Quân (Kinh doanh, nhóm Nhân viên), Khoa (Kế toán, nhóm tự tạo «Kế toán»), Tùng (Thực tập, nhóm Chỉ xem).

| # | Ai | Làm gì | Kết quả đúng | Luật |
|---|---|---|---|---|
| A1 | An | Tab Chức danh: thêm «Phó giám đốc», gợi ý nhóm Quản lý | Có trong danh sách | CD-1 |
| A2 | An | Gán Bình kiêm nhiệm «Phó giám đốc» | Dòng Bình hiện «Kiêm Phó giám đốc»; quyền Bình không đổi | CD-2, CD-5 |
| A3 | An | Đổi tên «Kế toán viên» thành «Chuyên viên kế toán» | Khoa đổi theo | CD-3 |
| A4 | An | Thêm «Phạm Thu Trang», chức danh «Kế toán trưởng» | Nhóm quyền tự điền «Kế toán»; mật khẩu tạm hiện một lần | CD-5, NV-3 |
| A5 | Trang | Đăng nhập bằng email + mật khẩu tạm, đổi mật khẩu | Vào được; trạng thái «Đang làm» | NV-3, NV-5 |
| A6 | An | Tạo nhóm «Kinh doanh cấp cao» (Hợp đồng Sửa, Việc Quản lý mọi việc), gán cho Bình | Bình thấy tab «Việc cả công ty» ngay, không đăng nhập lại | NQ-2, NQ-7 |
| A7 | Bình | Mở Nhóm quyền; gọi thẳng API đổi nhóm của Quân | Chỉ xem; API từ chối | NQ-3 |
| A8 | An | Tắt Phân quyền ở nhóm Quản lý (An là người duy nhất có) | Từ chối, báo cần ít nhất một người | NQ-4 |
| A9 | Khoa | Mở hợp đồng; duyệt HĐ A nơi Khoa là người duyệt bước 2 | Không sửa được hợp đồng; duyệt HĐ A được | Lớp 3 |
| A10 | An | Cho Quân nghỉ, người nhận lại = Bình | Quân bị đăng xuất; việc, hợp đồng, bước duyệt sang Bình; một chuông gộp | NG-1, NG-2 |
| A11 | Bình | Mở ô chọn Phụ trách hợp đồng | Không có Quân | NG-5 |
| A12 | An | Chip «Đã nghỉ» → Mở lại tài khoản Quân | Quân đăng nhập lại, nhóm Nhân viên | NG-6 |
| A13 | Người dùng cũ trên bản sao dữ liệu kiểu prod | Đăng nhập sau backfill | Quyền Hợp đồng và quyền quản trị không đổi | Rủi ro 1 |
| B1 | Quân | Giao việc cho Khoa (phòng khác) | Khoa có chuông; việc ở «Tôi đã giao» của Quân | GV-2 |
| B2 | Tùng | Mở «Giao việc» | Ô Người làm chỉ có Tùng | GV-2 |
| B3 | Khoa | Bắt đầu làm → Báo xong | Quân nhận chuông «đã xong»; lịch sử 2 dòng | GV-5, GV-6 |
| B4 | Quân | Sửa hạn việc đã Xong | Lưu được; lịch sử ghi hạn cũ → mới | QV-1, GV-9 |
| B5 | Tùng | Mở link việc của Quân | Xem được, không có nút sửa | GV-8 |
| B6 | Bình | Tab «Việc của phòng»: tick 3 việc → Nhắc; nhắc lại ngay | Mỗi người một chuông; lần 2 bỏ qua cả 3 | QV-3, QV-4 |
| B7 | An | Đổi người làm một việc Bình giao | Về Cần làm; hai người nhận chuông | QV-2 |
| B8 | Mọi người | Lặp A1, A4, B1, B3 trên điện thoại 390px | Đủ thao tác, vùng bấm ≥ 44px, không tràn ngang | CR-180 |

**Đạt** khi đủ các bước, e2e hành trình xanh và đã soát UI góc giám đốc và nhân viên (luật G4).

## Câu hỏi đã chốt và việc để sau

**Đã chốt 26/11:** nhóm quyền công ty tự tạo theo 4 khu vực · ai cũng giao việc · Báo xong là xong · nghỉ việc chuyển ngay · đăng nhập nhận cả email · sửa việc như Jira, có lịch sử · bật cho mọi công ty · mật khẩu tạm, chưa gửi email · chức danh dạng danh sách, chính + kiêm nhiệm, không mang quyền, có nhóm quyền gợi ý · mục CÔNG TY trong trang làm việc, Admin chỉ cho Evolu · Bảng tin chưa có quyền riêng.

Ba câu dưới đây **đã chốt theo mặc định** ngày 26/11. **Q4** (chốt 26/11): chỉ người có Phân quyền: Quản trị là quản trị công ty (tenant_admin); Nhân viên: Quản trị không kèm quyền quy trình, AI, bí mật.

| # | Câu hỏi | Chốt | Phương án đã bỏ | Luật |
|---|---|---|---|---|
| 1 | Ai xem được việc? | Mọi nhân viên mở xem được mọi việc (kiểu Jira) | Chỉ người giao, người làm, trưởng phòng, mức Quản lý mọi việc | GV-8 |
| 2 | Một người có mấy nhóm quyền? | Một nhóm | Nhiều nhóm, lấy mức cao nhất mỗi khu vực | NQ-1 |
| 3 | Người có quyền Hợp đồng cao nhất nhưng chưa là quản trị công ty | Nhóm riêng «Quản lý hợp đồng», không thêm quyền | Cho vào nhóm Quản lý (được thêm quyền nhân sự) | Rủi ro 1 |

**Việc để sau:** quyền riêng cho Bảng tin · việc con · việc lặp lại · bình luận trong việc · gắn việc với hợp đồng hoặc đối tác · tự nhắc trước hạn, email báo việc · nhập nhân viên từ Excel · lời mời qua email · nghỉ phép, đề xuất nội bộ · hồ sơ công ty và nhật ký vào mục CÔNG TY.
