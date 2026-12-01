# CR-198 — soát UI bản test

## Lượt 5 (c632665f3) · CR-198
Bản test https://app-test.evoluconsulting.com, công ty Demo, 2026-12-01. Playwright, 1 Chromium, không trace/video/HAR. `demo-owner` (Nguyễn Văn An) và `demo-editor` (Hồ Minh Quân), mỗi tài khoản đăng nhập 1 lần. Ảnh `uat-ui/r5-*` (không commit); email cá nhân của julian.bui che trước khi chụp. Chặn mọi ghi; cho qua chỉ `POST /auth/refresh`. Không chọn mục nào trong menu ⋯, không bấm Xoá/Lưu trữ/Ẩn/Lưu.

| # | Mục | Kết quả | Dữ liệu |
|---|---|---|---|
| 1 | Quyền sửa bài | **Đạt cho nhóm có dữ liệu; có 1 điểm cần xác nhận (L1)** | Thật |
| 2 | Ghim cột ⋯ hợp đồng | Đạt | Thật |
| 3 | Menu ⋯ Tin nhắn | Đạt | Thật |
| 4 | Vòng tải ảnh trong chat | Đạt | Giả |
| 5 | Câu chữ i18n | Đạt (xác nhận gói chữ) | Thật (mã nguồn bản test) |

## 1. Quyền sửa bài (GET `/pack/community/feed`, so với giao diện; 1440 và 390)
| Tài khoản | Của mình | Của đồng nghiệp | Của đối tác | Có `edit` (API) | Có «Sửa» (giao diện) |
|---|---|---|---|---|---|
| owner | 5 | **0 (không có dữ liệu để kiểm)** | 3 | 5/5 bài của mình; 0/3 đối tác | 5 thẻ, tất cả tác giả «Nguyễn Văn An»; 0 thẻ của người khác |
| editor | **0 (không có dữ liệu để kiểm «bài của mình»)** | 5 | 3 | 0/8 | 0 thẻ |

- Bài có `edit` mà không phải của mình: 0 (owner và editor). `authorUserId` của các bài có `edit` của owner là một giá trị duy nhất, trùng `authorUserId` của 5 bài của mình.
- Đồng nghiệp nhìn bài của người khác (editor, bài của An): API còn `delete` ở **5/5** và `archive` ở **5/5**; giao diện 1440: 5 thẻ có «Xoá bài», 5 có «Lưu trữ»; 390: menu «Thao tác khác» của bài An là «Lưu trữ / Xoá bài» (hoặc «Lưu trữ / Đã bán hết / Xoá bài»). Bài đối tác: chỉ «Ẩn bài / Báo cáo» (đúng, không Sửa/Xoá). Không chọn mục nào. Ảnh `r5-01-bang-tin-{owner,editor}-pc-light`, `r5-01-menu-dong-nghiep-editor-dt-light`.
- **L1 (Trung, cần đối chiếu spec).** Một người ở nhóm «Nhân viên» (`demo-editor`) vẫn thấy Xoá bài và Lưu trữ trên bài của đồng nghiệp (5/5). Nếu CR-198 chỉ bỏ «Sửa» thì đúng; nếu quy tắc là «chỉ người đăng hoặc quản trị mới Xoá/Lưu trữ» thì đây là lỗi. Không kiểm được quyền thực của máy chủ vì không bấm. Không biết ở máy chủ có chặn hay không (chưa kiểm).

## 2. Ghim cột ⋯ danh sách hợp đồng (owner)
1280×720 (sáng, tối) và 1440×900 (sáng, tối): bảng 1508px trong khung 998 (1280) và 1158 (1440).
- `scrollLeft`=0: ⋯ của mọi dòng đang thấy nằm trong khung (5/5 ở 1280, 8/8 ở 1440); ô ghim `position: sticky`, nền đục (alpha 1: trắng `255,255,255` / tối `23,24,42`), tiêu đề «Thao tác» cũng sticky, rộng 83px = ô (thẳng cột, mép phải 1251 và 1411 như nhau).
- Cuộn giữa (255 / 175px) và hết (510 / 350px): mép phải tiêu đề = mép phải ô, 5/5 và 8/8 ⋯ vẫn trong khung, nền vẫn đục (chữ không lộ). Ảnh `r5-02-hop-dong-{pc1280,pc}-{light,dark}-{trai,giua,het}`.
- Hover: nền hàng và ô ghim cùng màu nhìn bằng mắt (`…-hover`; số đo nền của hàng hover bị lệch do script đo hàng đầu, không dùng). Đường kẻ trái của ô ghim gọn (không đậm, dark có vạch mảnh). Dòng con: không có dòng con trong dữ liệu (`child-row` = 0) ⇒ không có dữ liệu để kiểm.
- Menu ⋯ (3 mục) mở trong màn hình, không bị che, Esc đóng, URL không đổi (4/4 ca). 390: không tràn (390/390), 20 thẻ có ⋯. Ảnh `…-menu`, `r5-02-hop-dong-dt-light`.

## 3. Menu ⋯ Tin nhắn (owner, 1440, sáng và tối; chuột và bàn phím thật)
Cả hai nền giống nhau: bấm ⋯ mở; bấm lại đóng; mở rồi bấm ra ngoài đóng; Esc đóng và focus về ⋯; Enter mở và mục đầu được chọn; ↓ sang mục 2, ↑ về mục 1; Esc đóng. Sau Esc, bấm lại ⋯ ngay: **10/10 lần mở được ở cả sáng và tối** (trễ 7–16 ms). Thẻ tên: rê tên ~0,9 s thẻ hiện; khi bấm ⋯ thẻ ẩn (0), không chồng lên menu. Menu 160×70, nằm trong khung danh sách. Ảnh `r5-03-menu-tin-nhan-mo-{light,dark}`, `r5-03-menu-the-ten-{light,dark}`.

## 4. Vòng tải ảnh trong chat (giả GET: cuộc, tin 28 dòng, 3 ảnh, link ảnh trễ 700 ms)
Sáng và tối giống nhau. Đo `attach-frame-spin` bằng `document.getAnimations()`: mở cuộc 0,6 s: 3 vòng quay; sau 3 s (ở đáy): ảnh trong vùng nhìn đã tải xong (`complete`, 1/1) và còn 2 vòng quay ở ảnh ngoài vùng nhìn (`loading="lazy"`); vừa cuộn lên đầu: 2; sau 2,5 s: **0 vòng quay, 3/3 ảnh tải xong**. Đạt đúng mô tả. Ảnh `r5-04-anh-chat-o-{day,dau}-{light,dark}` (ảnh giả là khối đỏ 1×1 phóng to).

## 5. Câu chữ
Quét 66 tệp JS của bản test: «vừa được đổi ở nơi khác» có trong `od.2cccc4ff84.js`; «Người khác vừa đổi» **không còn** ở tệp nào. Không tái hiện được câu trong giao diện (cần ghi dữ liệu).

## Lỗi
- **Cao:** không.
- **Trung L1:** xem mục 1 (editor vẫn có Xoá/Lưu trữ trên bài đồng nghiệp; cần đối chiếu spec). Cách sửa nhỏ nhất nếu là lỗi: chỉ trả `delete`/`archive` khi người xem là tác giả hoặc quản trị.
- **Thấp:** không thêm.

## Không có dữ liệu / chưa kiểm
- Owner: không có bài của đồng nghiệp (mục 1). Editor: không có bài của mình. Dòng con hợp đồng: không có.
- Bấm thật Xoá/Lưu trữ/Ẩn/Sửa không làm; không kiểm máy chủ chặn gì.
- Mục 4 dùng ảnh giả; chưa thử trên cuộc thật có ảnh (Demo không có).

## Request
Chặn: `POST …/conversations/:id/read` 2; `POST /pack/contracts/flow/contracts.approval/summary` 5. Giả (GET): `…/conversations/:id` 2, `…/:id/messages` 2, `…/:id/files/:id/link` 6, `/mock-img/:id.png` 6. Cho qua: `POST /auth/refresh` owner 17, editor 2. Đăng nhập: owner 1, editor 1.

## Điều phối đối chiếu (2026-12-01)
- **L1 không phải lỗi:** CR-198 chỉ đổi quyền «Sửa»; lưu trữ, đánh dấu xong, xoá, ẩn giữ như cũ (dòng CR-198 trong `docs/CHANGE-REQUESTS.md`). Đưa người dùng quyết có siết tiếp Xoá/Lưu trữ không.
- QC tự xem 6/33 ảnh, điều phối xem thêm 4 ảnh quan trọng (cột ghim ở 1280 sáng khi cuộn giữa, 1440 tối khi rê chuột; menu Tin nhắn 1440 sáng; Bảng tin 390 của `demo-editor`): không thấy lỗi. Có thể trùng ảnh QC đã xem; các ảnh còn lại chỉ có số đo.
