# Community — ma trận hiển thị (R8) thành ca test

Nguồn: PDF 28/10/2026 bảng "Quy tắc hiển thị" + "Các case và ngoại lệ", D1–D5, `nghiep-vu.md`. Mỗi dòng = **một ca test** (HT-nn); C3/C4 viết **một int RLS mỗi ô** theo bảng này (nhẹ nhất: một int có tham số theo dòng). "Chưa làm" tới khi C3 merge.

## 0. Bố cục bảng tin (Phase A redesign — chỉ hiển thị, không đổi quy tắc)
⚠ Đã đổi tiếp (cr191-feed-ui, đã gộp): bảng tin nay MỘT cột (ô «Viết bài…», nút «Lọc», bài gộp công ty mình + đối tác); không còn cột phải «Bộ lọc/Đối tác trong chợ» và hàng tab; bảng dưới chỉ còn đúng cho thẻ bài. Code: `apps/workspace-web/src/modules/community/ui/FeedFilterSheet.tsx`.
Nguồn: `apps/community-web/src/ui/Feed.tsx` (FeedPage, FeedFilters, FeedList), `FeedRail.tsx`, `PostCard.tsx`, `Composer.tsx`, `useFeed.ts`, `src/lib/format.ts` (dealStrip), `src/styles/feed.css`. Quyền, che, lưu báo giá vẫn do server quyết; mục 1–7 là chuẩn.

| Vùng | Chủ quản (Admin / Thành viên) | Đối tác (NCC / người mua) |
|---|---|---|
| Cột trái (`.feedcol`) | Composer (chọn người xem) → thanh tab **sticky** (Tất cả · Cần bán · Cần mua · Thông báo · Đã lưu trữ, kèm số đếm) → danh sách bài | Composer (ghi chú thay cho người xem) → thanh tab sticky → danh sách bài |
| Cột phải (`.rail`, sticky) | Thẻ **Bộ lọc** (Nhóm hàng · Khu vực · Người đăng: tất cả / Chủ quản / từng đối tác · Xoá lọc) + thẻ **Đối tác trong chợ** (mọi đối tác; tag "đã rời") | Thẻ **Bộ lọc** (Nhóm hàng · Khu vực; không có Người đăng) + **Công ty của bạn** (chỉ khi có) + **Mẹo đăng bài** (3 mẹo tĩnh) |

- Bộ lọc dùng chung state với thanh tab (`useFeedFilters`: tab, nhóm hàng, khu vực, người đăng, ô tìm). Thẻ Bộ lọc chỉ hiện sau khi bảng tin đã tải.
- Danh sách công ty (`usePartners`): chủ quản gọi để lấy tất cả đối tác; đối tác nhận phạm vi do server trả (chỉ công ty của mình).
- Bố cục 2 cột chỉ ở `FeedPage` (route bảng tin). **Hồ sơ** dùng `FeedList`: chip lọc + ô lọc gọn (`selrow`), không có cột phải.
- Responsive: ≤ 900 px rail xuống dưới một cột; ≤ 460 px dải deal xếp dọc.

Thẻ bài (`PostCard`):
- **Vạch màu trái** theo loại: Cần bán = accent (`--accent`, indigo ở theme mặc định) · Cần mua = cam (`--buy`) · Thông báo = xám (`--note`).
- **Pill loại** cạnh nút ⋯ cùng màu. Nút **Lưu báo giá** (chủ quản, bài Cần bán của NCC) nằm trong header, sau pill; trên bình luận thì nằm trong luồng (xem mục 5–6).
- **Dải deal** (`.deal.<loại>`, dưới tiêu đề/nội dung): hero = "Giá chào" (Cần bán) hoặc "Ngân sách" (Cần mua), trống ⇒ "Liên hệ"; ô phụ: Hàng hoá (chỉ khi bài không có tiêu đề) · Số lượng / Cần · Khu vực / Giao tại · Cần trước (Cần mua, dd/mm/yyyy). Thông báo không có dải. Thay cho lưới facts cũ.
- Trạng thái lưu trữ / đã xong / hết hạn: thẻ mờ (`.muted`). Nhãn trong dòng meta dưới tên người đăng: đã sửa · Đã lưu trữ · Đã xong · Hết hạn · đã ẩn · đối tác đã rời · "Hết hạn sau N ngày" (≤ 3 ngày).
- Nhãn audience giữ nguyên: bài chủ quản "Bạn bè"; bài đối tác "Chỉ chủ quản".
- Khối "Đã lưu báo giá vào SP & Giá" và gợi ý của chủ quản: chỉ chủ quản thấy (`isHostViewer`).

Kiểm bố cục: chưa có ca HT riêng; e2e liên quan `e2e/community-web/feed.cm.ts`.

## Bộ nhân vật test (tenant `demo`)
| Ký hiệu | Là ai |
|---|---|
| **A** | Admin chủ quản (demo-owner Nguyễn Văn An) |
| **M** | Thành viên chủ quản (demo-editor Lê Quốc Cường) |
| **S1** | NCC, công ty ngoài #1 (vd Cơ sở Tân Phát), nhãn `supplier`; có 2 user S1a, S1b cùng công ty |
| **S2** | NCC, công ty ngoài #2 (vd Hãng NCCA), nhãn `supplier` |
| **B1** | Người mua, công ty ngoài #3, nhãn `buyer`, nhóm hàng quan tâm = đóng gói |
| **B2** | Người mua, công ty ngoài #4, nhóm hàng quan tâm = chữ ký số |
| **X** | Công ty nhãn `both` (vừa bán vừa mua), user X1 |
Mọi ca có hai biến thể khi nói "thành viên": A và M cho kết quả **giống nhau** trừ khi dòng ghi khác (HT-60…63). Kết quả "không thấy" = **0 hàng/404 từ API**, không phải ẩn ở UI; trường nhạy cảm **không có trong JSON**.

## 1. Bài của chủ quản (người xem được chọn — D2)
Bài P = bài chủ quản đăng, `audience` như ghi ở cột 3.
| # | Người xem | Bài / audience | Kết quả mong đợi |
|---|---|---|---|
| HT-01 | A, M | mọi bài P | Thấy (mọi trạng thái, kể cả lưu trữ) |
| HT-02 | S1 | P, audience = tất cả bạn bè | Thấy |
| HT-03 | B1 | P, audience = tất cả bạn bè | Thấy |
| HT-04 | S1 | P, audience = chỉ người mua | Không thấy |
| HT-05 | B1 | P, audience = chỉ NCC | Không thấy |
| HT-06 | B1 | P Cần bán, audience theo nhóm hàng = đóng gói | Thấy |
| HT-07 | B2 | P Cần bán, audience theo nhóm hàng = đóng gói | Không thấy |
| HT-08 | S1 | P, audience = từng công ty {S2} | Không thấy |
| HT-09 | S2 | P, audience = từng công ty {S2} | Thấy |
| HT-10 | X1 | P, audience = chỉ NCC | Thấy (công ty `both` có nhãn supplier) |
| HT-11 | X1 | P, audience = chỉ người mua | Thấy (có nhãn buyer) |
| HT-12 | đối tác bị huỷ kết bạn / vô hiệu | P, audience = tất cả | Không thấy; đăng nhập bị từ chối ở bề mặt khác (C2) |
| HT-13 | S1 | P, audience không đặt (mặc định Cần bán) | Không thấy (mặc định Cần bán = người mua nhóm hàng đó) |
| HT-14 | B1 | P Cần mua, audience mặc định | Không thấy (mặc định Cần mua = NCC nhóm hàng đó) |
| HT-15 | S1 | P, `archived` | Không thấy (lưu trữ ẩn khỏi bảng tin người khác) — kể cả khi audience gồm S1 |
| HT-16 | S1 | P, `hidden` (chủ quản ẩn) | Không thấy |
| HT-17 | S1 | P, audience gồm S1, bài **đã xoá** | Không thấy; chủ quản: bài biến mất, giá đã lưu còn |
| HT-18 | S1 | P, audience gồm S1, đã hết hạn 30 ngày (tự lưu trữ) | Không thấy |
| HT-19 | S1 | P, đã sửa | Thấy với nhãn "đã sửa" |

## 2. Bài của đối tác
| # | Người xem | Bài | Kết quả mong đợi |
|---|---|---|---|
| HT-20 | A, M | bài Cần bán của S1 | Thấy (kèm raw) |
| HT-21 | S1 (cả S1a, S1b) | bài Cần bán của chính S1 | Thấy (cả hai user cùng công ty) |
| HT-22 | S2 | bài Cần bán của S1 | Không thấy |
| HT-23 | B1 | bài Cần bán của S1 | Không thấy |
| HT-24 | B1 | bài Cần mua của B1 | Thấy |
| HT-25 | B2 | bài Cần mua của B1 | Không thấy |
| HT-26 | S1 | bài Cần mua của B1 | Không thấy |
| HT-27 | X1 | bài Cần bán của S1 | Không thấy |
| HT-28 | X1 | bài Cần bán / Cần mua của chính X (cả hai loại) | Thấy (vai theo bài) |
| HT-29 | A, M | bài của S1 đã `hidden` | Thấy (có nhãn "đã ẩn", có thể bỏ ẩn) |
| HT-30 | S1 | bài của chính S1 bị chủ quản `hidden` | Thấy theo chính sách C5: **chưa rõ** (xem Chưa rõ #1) |
| HT-31 | S1 | bài của chính S1 `archived` bởi S1 | Thấy ở "Bài của tôi/Lưu trữ", không ở bảng tin chung |
| HT-32 | S1 | bài của S1 sau khi S1 bị vô hiệu (đối tác rời) | A, M thấy nhãn "đối tác đã rời"; S1 không đăng nhập được |

## 3. Bình luận (D3 — luồng riêng bài × công ty)
> Đã chốt thay đổi ở CR-129 (chưa làm): ai thấy bình luận = chủ bài, người viết, người được tag, bạn bè của người viết (RLS); các dòng HT-41…HT-50 sẽ đổi theo. Xem `docs/CHANGE-REQUESTS.md`.
| # | Người xem | Bình luận | Kết quả mong đợi |
|---|---|---|---|
| HT-40 | A, M | mọi luồng trên bài P | Thấy tất cả luồng, tách theo công ty |
| HT-41 | S1a | bình luận của S1b (cùng công ty) trên bài P | Thấy (cùng luồng) |
| HT-42 | S1 | bình luận của S2 trên bài P | Không thấy |
| HT-43 | S1 | câu trả lời của chủ quản gửi S1 | Thấy |
| HT-44 | S1 | câu trả lời của chủ quản gửi S2 (cùng bài) | Không thấy |
| HT-45 | B1 | bình luận của S1 trên cùng bài P | Không thấy (NCC/mua không thấy nhau) |
| HT-46 | S1 | bình luận `hidden` của S1 do chủ quản ẩn | Không thấy sau khi ẩn, hoặc thấy nhãn: **chưa rõ** (Chưa rõ #2) |
| HT-47 | S1 | luồng trên bài P bị `archived` | Không thấy bài ⇒ không thấy luồng (HT-15); chủ quản giữ bình luận |
| HT-48 | S1 | luồng trên bài của chính S1 | Thấy luồng của S1 với chủ quản; S2 không thấy |
| HT-49 | A | tạo bình luận trong luồng của S1 | Ghi `ext_org_id = S1`; S2 không thấy |
| HT-50 | S1 | bình luận do chính S1 xoá | Biến mất ở cả hai phía |

## 4. Che liên hệ (D4 — masked)
| # | Người xem | Nội dung | Kết quả mong đợi |
|---|---|---|---|
| HT-51 | S1 viết bài/bình luận có SĐT, email, link Zalo/FB, website, MST | A, M | Thấy **raw** (nguyên văn) |
| HT-52 | cùng nội dung HT-51 | mọi user ngoài (kể cả chính S1 đọc lại, S1b, B1 nếu bài hiển thị cho B1) | Chỉ **masked**; JSON không có trường raw |
| HT-53 | S1 viết bài có tên công ty khác (vd "Hãng NCCA") | user ngoài | Tên công ty khác bị che; tên chính công ty S1 không che |
| HT-54 | S1 ghi SĐT trong nội dung | người đăng | Nhắc che; vẫn đăng được |
| HT-55 | A viết bình luận gửi S1 có SĐT chủ quản | S1 | Không che (nội dung chủ quản) |

## 5. Dấu hiệu Lưu báo giá — không bao giờ lộ cho đối tác (R16, R29)
| # | Người xem | Đối tượng | Kết quả mong đợi |
|---|---|---|---|
| HT-60 | A, M | bài Cần bán của S1 | Có nút "Lưu báo giá" |
| HT-61 | A, M | bài Cần mua của B1; bài của chủ quản; bài Thông báo | Không có nút |
| HT-62 | A, M | bình luận của NCC trên bài chủ quản | Có nút Lưu báo giá (Q3) |
| HT-63 | A, M | bài đã lưu | Thấy dòng "Đã lưu báo giá vào SP & Giá" + "đã lưu bởi … lúc …" + nút Xem. ⚠ Lệch code: `PostCard.tsx` hiện dòng và "đã lưu bởi", **chưa có nút Xem** (có từ trước redesign; xem Chưa rõ #7) |
| HT-64 | S1 | bài Cần bán của chính S1, **đã được lưu** | Không có nút, không dòng "Đã lưu", API **không có** trường `savedQuote`/`savedBy`/cờ tương đương; JSON giống hệt bài chưa lưu |
| HT-65 | B1, S2 | bài/bình luận bất kỳ | Không có nút, không dấu hiệu |
| HT-66 | S1 | bài sau khi chủ quản thay giá hoặc gỡ giá | Không thay đổi quan sát được (không thông báo) |
| HT-67 | A, M | gợi ý dưới bài (giá vốn BQ, hàng đang có, uy tín) | Thấy |
| HT-68 | mọi user ngoài | gợi ý dưới bài / SP & Giá / điểm uy tín | Không có trong JSON |

## 6. Bạn bè, hồ sơ, trang công ty
| # | Người xem | Nội dung | Kết quả mong đợi |
|---|---|---|---|
| HT-70 | A, M | danh sách bạn bè, nhãn, ghi chú đối tác, điểm uy tín | Thấy |
| HT-71 | S1, B1 | danh sách bạn bè của chủ quản | Không thấy (0 hàng) |
| HT-72 | A, M | hồ sơ công ty đối tác bất kỳ | Thấy |
| HT-73 | S1 | hồ sơ công ty S2 hoặc B1 | Không thấy |
| HT-74 | S1, B1 | hồ sơ chủ quản | Thấy (chỉ hồ sơ chủ quản) |
| HT-75 | S1 | hồ sơ công ty S1 (trang cá nhân) | Thấy; không có SHT |
| HT-76 | S1, B1 | mở SHT / contracts-web / `/contracts` API | Từ chối (RLS `kind=external` ⇒ 0 hàng; pack guard 403) |
| HT-77 | M | xoá đối tác / xuất DS đối tác / xuất SP & Giá | Không có chức năng (R4); A xoá = vô hiệu (Câu 9) |
| HT-78 | S1 | gọi chatbot / `/directory` / catalog app khác | Từ chối (C2) |

## 7. Thành viên so với Admin
| # | Người xem | Thao tác | Kết quả mong đợi |
|---|---|---|---|
| HT-80 | M | Lưu báo giá | Được (như A) |
| HT-81 | M | Tạo công ty / user đối tác ở ai-admin | Không (chỉ Admin; ADM-FR-75) |
| HT-82 | M | Sửa nhãn / nhóm hàng / liên kết SHT ở Community › Đối tác | Không (chỉ Admin chủ quản) |
| HT-83 | M | Ẩn bài / bình luận đối tác | Được (cả chủ quản) |
| HT-84 | A, M | Hai người cùng lưu một bài | Người sau thấy "đã lưu bởi … lúc …", vẫn lưu đè được |
| HT-85 | M bị gỡ | mọi thao tác | Mất quyền ngay |

## Chưa rõ
0. Gộp C3: các ca HT-01…50, HT-70…73 đã có int RLS (`visibility.rls.int.test.ts`); #1/#2 dưới đây chốt theo mặc định đề xuất.
1. HT-30: bài của S1 bị chủ quản ẩn — S1 thấy bài của mình (kèm nhãn) hay không? PDF: "ẩn bài" không nói rõ. Mặc định đề xuất: S1 **thấy** bài của mình, không biết bị ẩn (tránh lộ hành vi chủ quản); các người xem khác không thấy.
2. HT-46: bình luận bị ẩn trong luồng riêng: đối tác còn thấy không? Mặc định đề xuất: không thấy (không để lại dấu).
3. Phần thành viên chủ quản theo "quyền được giao" (PDF: "dùng SHT theo quyền được giao"): ca test SHT theo từng quyền thuộc `current/sht/cai-dat-va-quyen.md`, không lặp ở đây.
4. Bài Thông báo audience theo nhóm hàng: nhóm hàng của Thông báo lấy từ đâu (người đăng chọn)? Mặc định: người đăng chọn tay.
5. Mockup Community chưa nhận: Phase A đặt các nhãn "đã sửa", "đã ẩn", "đối tác đã rời" trong dòng meta dưới tên người đăng (mục 0); chờ mockup xác nhận.
6. HT-62: "bình luận của NCC trên bài chủ quản" có nút Lưu báo giá. Code (`PostCard.tsx`) chỉ bật trên bình luận của đối tác khi bài là Cần mua của chủ quản, khớp D12 (`nghiep-vu.md` §8). Chốt: giữ D12 hay mở rộng sang bài khác?
7. HT-63 / `nghiep-vu.md` §8: nút "Xem" trên bài đã lưu chưa được code. Chốt: làm (nút mở form/link SP & Giá) hay bỏ khỏi nghiệp vụ?

## CR-118 · Delta gộp 2026-11-04 (đợt cr118-r1)
Mục dưới đây thắng nội dung cũ cùng chủ đề ở trên (lát: cr118-community-files).

#### Yêu cầu: Tải tệp đính kèm theo quyền xem bài (CR-118 §11.1) (nguồn: cr118-community-files)
`GET /pack/community/files/:id` trả byte khi người xem THẤY bài chứa tệp (cùng luật bảng tin, gồm đối tác theo audience) hoặc là
CR-195 (nguồn: cr195-image-cache): Phản hồi 200 của `GET /pack/community/files/:id` (đã qua kiểm quyền) có `Cache-Control: private, max-age=86400`; lỗi (404) không cache. Web giữ byte tệp đã tải theo phiên (tối đa 80 tệp / 64 MB), không tải lại ảnh đã có; đăng xuất hoặc hết phiên thì xoá.
người tải lên; còn lại 404 giống hệt. Luôn `attachment` (ảnh raster `inline`), `X-Content-Type-Options: nosniff`, CSP `sandbox`.
- Kịch bản: khi thành viên cùng tenant hoặc đối tác trong audience tải thì 200 kèm attachment + nosniff [test: apps/hub-api/src/modules/packs/community/adapters/community-files.int.test.ts » [CR-118] thành viên cùng tenant + đối tác trong audience tải được: attachment + nosniff]
- Kịch bản: khi đối tác không thấy bài hoặc bài của đối tác khác thì 404 [test: apps/hub-api/src/modules/packs/community/adapters/community-files.int.test.ts » [CR-118] đối tác không thấy bài ⇒ 404; bài đối tác khác ⇒ 404; chủ quản thấy bài đối tác]
- Kịch bản: khi tenant khác hoặc tệp chưa gắn bài của người khác thì 404 [test: apps/hub-api/src/modules/packs/community/adapters/community-files.int.test.ts » [CR-118] tenant khác ⇒ 404; tệp chưa gắn bài của người khác ⇒ 404; id rác ⇒ 404]
- Kịch bản: khi tải tệp thành công thì header là private max-age 1 ngày [test: apps/hub-api/src/modules/packs/community/domain/file.rules.test.ts » [CR-195] tải tệp: Cache-Control private 1 ngày, không no-store, không public]
- Kịch bản: khi tải tệp thành công thì có max-age, khi người được giao không phải người tạo hoặc tệp ngoài tầm nhìn thì 404 không cache [test: apps/hub-api/src/modules/packs/community/adapters/community-files.int.test.ts » [CR-195] 200 có private max-age 1 ngày, 404 (không quyền / id rác) không có max-age]
- Kịch bản: khi mở lại ảnh đã tải thì không gọi mạng, sau đăng xuất thì tải lại [test: apps/workspace-web/src/modules/community/adapters/http.test.ts » [CR-195] ảnh đã tải thì lần mở lại không gọi mạng, đăng xuất (xoá cache) ⇒ tải lại]
- Kịch bản: khi vượt 80 mục thì đẩy mục cũ nhất ra [test: apps/workspace-web/src/shared/kernel/file-blob-cache.test.ts » [CR-195] vượt số mục ⇒ đẩy mục cũ nhất ra, mục vừa dùng được giữ]
- Kịch bản: khi hết phiên thì xoá hết và tải dở không ghi vào phiên mới [test: apps/workspace-web/src/shared/kernel/file-blob-cache.test.ts » [CR-195] xoá khi hết phiên: không còn mục nào, tải dở của phiên cũ không ghi vào phiên mới]


## Delta gộp 2026-11-09 (đợt cr125-wave)
Mục dưới thắng nội dung cũ cùng chủ đề ở trên (lát: cr120-one-shell).

#### Yêu cầu: COM-FR-43 Link sang Sổ Hợp Tác là link trong app, cách ly đối tác bằng route + chunk (nguồn: cr118-spec; cr120-one-shell)
Nhóm Sổ Hợp Tác trong menu trái là link trong app (`<Link>`), do manifest module contracts đóng góp và chỉ có khi gói contracts bật; không còn menu/topbar riêng
của Community.
- Kịch bản: khi chủ quản có quyền thì nhóm Sổ Hợp Tác có đúng 4 link trong app, không biểu tượng ngoài [test: e2e/community-web/shell.cm.ts » chủ quản có quyền (Admin)]
- Kịch bản: khi là đối tác hoặc thành viên không có quyền contracts thì DOM không có nhóm/đường dẫn Sổ Hợp Tác [test: e2e/community-web/shell.cm.ts » cách ly đối tác]
## CR-110/120/121 · Delta gộp 2026-11-09 (đợt cr125-wave)
Các mục dưới thắng nội dung cũ cùng chủ đề ở trên. Chi tiết kịch bản và test: `docs/specs/<lát>/tasks.md`.

### Lớp vỏ, điều hướng, SSO (cr110-shell, cr110-sso, cr121-c6-shell-visual-parity)
- Topbar hiện logo + tên công ty chủ quản (từ `GET /pack/community/brand`, cả với đối tác), ô tìm, chuông, avatar mở user-menu (Tường nhà · Cài đặt chung · Đăng xuất); không navtab, không bánh răng. Sidebar cố định (≤ 900 px là drawer) có nhóm Community (Bảng tin, Bài đăng của tôi) và nhóm Sổ Hợp Tác xổ/gập (nhớ trong localStorage, chịu lỗi localStorage). `#/settings` = Bảng tin + hộp thoại Cài đặt; hồ sơ `#/profile[/orgId][/section]`.
- Nhóm Sổ Hợp Tác (4 link ngoài, cùng tab) chỉ có khi `caps.contracts` và có `contractsUrl`; đối tác và chủ quản thiếu quyền không có nhóm này trong DOM (không ẩn bằng CSS). Chưa có brand ⇒ chữ cái đầu + indigo.
- Bấm link Sổ Hợp Tác xin mã SSO một lần rồi mở `<contracts>/sso#code=…&next=<đường dẫn>` (giữ `?sec=`); lỗi xin mã ⇒ mở URL thẳng; không có quyền contracts thì không làm gì.
- Khung nhìn thống nhất giữa các module: icon menu trái cùng cỡ 20 px/nét 1.8 do Sidebar quyết; cụm nút phải của thanh trên (ô tìm theo khe, chuông + badge, góp ý) cùng testid ở mọi module; chỉ một nút trợ lý nổi tròn, tooltip "Hỏi trợ lý AI"; đệm vùng nội dung do khung cấp.

### Cổng viewer và brand (cr110-ports, cr110-lowfix)
- `GET /pack/community/viewer` trả `caps.contracts` (true chỉ khi chủ quản có quyền đọc gói contracts) và `contractsUrl` (gốc contracts-web khi `caps.contracts`, còn lại null). Đối tác luôn false/null.
- `GET /pack/community/brand` trả brand công ty chủ quản của tenant trong token cho mọi account (cả đối tác), đúng 4 trường `{name, appName, logo, accent}` từ `/company`; chưa có ⇒ tên tenant + indigo; chặn chéo tenant. Có ETag mạnh + `Cache-Control: private, max-age=300`; `If-None-Match` khớp ⇒ 304.
- Tiêu đề HTML tĩnh của community-web là "Community" (không chứa tên Sổ Hợp Tác); tiêu đề runtime chuyển sang tên công ty.

### Hồ sơ công ty (cr110-profile-api, cr110-profile-ui)
> Đã chốt thay đổi ở CR-129 (chưa làm): hồ sơ account cá nhân = bảng tin của chính account + tab «Bài đăng của tổ chức»; thông tin công ty là phần phụ.
- Hero (cover, logo, tên, dòng phụ), số liệu, hàng tab theo registry section. Chủ quản 4 tab (Giới thiệu, Bài đăng, Đối tác, Ảnh & tệp); đối tác 3 tab, không tab Đối tác, không số Bạn bè, không câu về Sổ Hợp Tác. Section lạ về Bài đăng; `files` mở Ảnh & tệp.
- `GET /pack/community/profile/:orgId/media`: đính kèm của bài công ty `orgId` mà người xem được thấy theo luật bảng tin (RLS), mới nhất trước, phân trang con trỏ. Đối tác chỉ xem hồ sơ công ty mình + chủ quản; công ty khác ⇒ 404; không bao giờ lộ media đối tác khác.
- `GET /pack/community/partners?rep=1` gắn `reputation` (qua cổng `HostBookReader`) cho đối tác đã liên kết SHT khi người xem là chủ quản có quyền contracts; đối tác không nhận uy tín và không gọi cổng sổ. Tab Đối tác có cột Uy tín.

### Cài đặt, màu (cr110-settings)
- Hộp thoại Cài đặt 3 nhóm: Cá nhân (thông báo, ngôn ngữ), Công ty (màu chủ đạo, chỉ Admin chủ quản), Sổ Hợp Tác (deep-link contracts-web `sec=co|rep|biz|scout|flow`, flow chỉ xem; chỉ khi có quyền contracts). Đối tác chỉ có Cá nhân.
- Màu chủ đạo thuộc công ty, không còn màu theo người dùng; server nhận `accent` cũ nhưng bỏ qua.

### Bảng tin (cr110-feed, e2e-wave-fix)
- Đối tác không bao giờ có trong DOM: nút Lưu báo giá, form báo giá, callout giá vốn, callout báo giá đã lưu, rail Đối tác. Chủ quản thấy nút Lưu báo giá và mở được form.
- Composer + tab chỉ sticky khi composer thu gọn; composer mở rộng cuộn cùng trang. Màn Cài đặt canh giữa trong vùng chính, không bị sidebar cố định (≥ 1224 px) che.

### Giao diện Tối (cr120-dark-tokens)
- Mọi màu CSS Community lấy từ token shell (sáng + tối), màu thương hiệu từ `--brand-*`; không hex/rgb cứng ngoài `globals.css` (test chặn). Chữ bảng tin và trang Sổ Hợp Tác đạt tương phản AA (4.5:1; chữ lớn 3:1) ở Sáng và Tối.
## CR-120 · Delta gộp 2026-11-09 (đợt cr125-wave)

#### Yêu cầu: Thanh tab bảng tin không che bài đầu (nguồn: cr120-handson-fixes)
Thanh tab sticky dính sát mép vùng cuộn, không đè thẻ bài đầu (dòng tác giả bài đầu luôn thấy) và không để khoảng trống lớn trên composer.
CR-186 (nguồn: cr186-composer): Ô đăng bài + thanh tab dính đầu vùng cuộn khi ô thu gọn, nền đặc, có bóng nhẹ dưới khi đang dính (bài cuộn bên dưới không lộ phía trên). Trên điện thoại (≤ 640px) loại bài trong ô đăng mở là MỘT hàng nút cuộn ngang, cao ≥ 44px, không tràn; khi cuộn xuống (và chưa có nháp) ô thu thành một dòng «Viết bài…», bấm ⇒ cuộn về đầu và mở đầy đủ.
⚠ Đã đổi tiếp (cr191-composer-audience, cr191-feed-ui, đã gộp): ô đăng là dòng «Viết bài…» mở hộp thoại, không còn nút «Nhắc tên» riêng ở ô đăng (nhắc bằng «@» trong thân bài); bảng tin một cột, không còn hàng tab sticky. Xem các mục cuối file.
- Kịch bản: khi mở ô đăng ở 390px thì ba nút loại bài cùng một hàng, cao ≥ 44px, trang không cuộn ngang [test: e2e/community-web/cr186-composer.cm.ts » hộp «Viết bài…»: loại bài là một hàng nút ≥ 44px, không tràn ngang]
- Kịch bản: khi cuộn xuống ở 390px thì ô đăng thành «Viết bài…» dính dưới thanh trên; bấm thì mở đầy đủ [test: thủ công — luật đã được CR-193 thay (ô đăng bài không dính khi cuộn, e2e/community-web/cr191-feed-ui.cm.ts)] ⚠ Đã đổi tiếp (CR-193)
- Kịch bản: khi mở Nhắc tên ở 390px thì dòng người cao ≥ 44px và ô lọc không tràn [test: e2e/community-web/cr186-composer.cm.ts » danh sách thả «@»: dòng cao ≥ 44px, không tràn ngang] ⚠ Thiếu test: ô lọc nhóm ở 390px không có e2e (code còn: usePeople.ts:14)

## CR-129/130/UAT · gộp 2026-11-12 (đợt cr132)
Nguồn: cr130-p1, cr129-media, fix-uat-community.

#### Yêu cầu: Cài đặt Bảng tin nằm trong hộp thoại Cài đặt chung
Ngăn «Bảng tin ▸ Thông báo» là một nhóm của Cài đặt Sổ Hợp Tác; không có trang/nút cài đặt thứ hai. `/community?settings=1` và `/contracts/settings?sec=feed` mở thẳng ngăn đó; tắt cờ `community` thì không có nhóm (và `/community` hiện `EmptyState kind="off"`).
- Kịch bản: `?sec=feed` mở ngăn Bảng tin [test: apps/workspace-web/src/features/settings/lib/section-key.test.ts » navFromKey]
- Kịch bản: cờ community tắt ⇒ không có nhóm Bảng tin [test: apps/workspace-web/src/features/settings/components/SettingsNav.test.ts » cờ community tắt]

#### Yêu cầu: Ảnh trong bài dạng lưới thu nhỏ, bấm xem phóng to (nguồn: cr164-attach-layout)
Lưới theo số ảnh (1 lớn giữ tỉ lệ · 2 ngang · 3 = 1 lớn + 2 nhỏ · ≥ 4 lưới 2×2, ô cuối «+N» khi ≥ 5); bấm mở hộp phóng to, qua lại, Esc đóng, «Tải về». Tệp là thẻ xếp dọc (icon theo loại, tên dài cắt giữa, dung lượng, nút tải; PDF thêm «Xem»). Lúc soạn: ảnh thu nhỏ / thẻ tệp, nút ✕ bỏ, thanh tải lên. Cùng bộ hiển thị với Chat (`@ai/web-kit`).
Giữ nguyên (CR-129): ảnh chỉ tải khi cuộn tới; «qua lại» đi vòng tròn.
- Kịch bản: Ảnh sau đi vòng tròn [test: apps/workspace-web/src/modules/community/domain/media.test.ts » stepImage đi vòng tròn]
- Kịch bản: khi bài có 1, 2, 3, 4 hoặc 7 ảnh thì bố cục lần lượt một, hai, ba, bốn và 7 ảnh chỉ hiện 4 ô, ô cuối «+3» [test: apps/chat-web/src/features/attachments/components/AttachGallery.test.tsx » 7 ảnh]
- Kịch bản: khi bài có ảnh lẫn tệp thì ảnh vào lưới, tệp thành thẻ, PDF có Xem [test: apps/chat-web/src/features/attachments/components/AttachGallery.test.tsx » ảnh + tệp lẫn]
- Kịch bản: khi tên tệp dài thì cắt giữa và giữ đuôi [test: packages/web-kit/src/attach-layout.test.ts » tên dài cắt giữa]
- Kịch bản: khi đang soạn thì mỗi tệp có nút bỏ và thanh tải lên [test: apps/chat-web/src/features/attachments/components/AttachGallery.test.tsx » mỗi mục có nút bỏ]
- Kịch bản: khi đăng 5 ảnh thì thấy 4 ô và «+1», bấm mở hộp phóng to, qua lại, Esc đóng [test: e2e/community-web/cr129-media.cm.ts » bài 5 ảnh]
- Kịch bản: khi mở tin chat có 3 ảnh thì lưới 1 lớn + 2 nhỏ, ảnh tải bằng fetch có Authorization [test: e2e/chat/x1-attachments.chat.ts » CR-164 · lịch sử]

#### Yêu cầu: Số lượng/tồn kho theo locale, bỏ số 0 thừa
"320.0000" ⇒ «320»; "1250.5000 kg" ⇒ «1.250,5 kg» (vi); chuỗi người dùng gõ giữ nguyên.
- Kịch bản: gợi ý chủ quản «đang có 320 cuộn» [test: apps/workspace-web/src/modules/community/domain/quote.test.ts » gợi ý: Cần mua có hàng]
- Kịch bản: formatQty [test: apps/workspace-web/src/modules/community/domain/format.test.ts » formatQty]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d2) — lát: cr147a-feed-ux, fix-e2e-community

#### Yêu cầu: Màn quản trị «Yêu cầu tham gia» và «Báo cáo vi phạm» không lặp tên tab bằng tiêu đề (nguồn: cr147a-feed-ux)
- Kịch bản: khi quản trị mở hai màn này thì không có dòng tiêu đề lặp tên tab [test: thủ công — chưa viết]

#### Yêu cầu: Nút thu gọn ô đăng thẳng hàng với nút loại bài (nguồn: cr147a-feed-ux)
- Kịch bản: khi ô đăng mở thì nút thu gọn cùng hàng, cùng cao, căn giữa dọc [test: thủ công — luật đã được cr186-composer thay (ô đăng là dòng «Viết bài…» mở hộp thoại soạn, không còn nút thu gọn)] ⚠ Đã đổi tiếp (cr186-composer)

#### Yêu cầu: Bình luận mặc định hiện 2 mới nhất (nguồn: cr147a-feed-ux)
- Kịch bản: khi bài có > 2 bình luận thì hiện 2 mới nhất và nút «Xem thêm N bình luận» mở phần còn lại [test: thủ công — số 2 bình luận mới nhất đã được cr186-composer thay bằng 3 (community/nghiep-vu.md:303); e2e/community-web/cr186-composer.cm.ts » 3 bình luận mới nhất: bài 4 bình luận hiện 3 + «Xem thêm 1 bình luận»] ⚠ Đã đổi tiếp (cr186-composer): 3 bình luận
- Kịch bản: khi cắt danh sách thì giữ 2 cuối, ≤ 2 hiện hết [test: thủ công — luật đã được cr186-composer thay (cắt giữ 3 bình luận cuối thay vì 2)] ⚠ Đã đổi tiếp (cr186-composer)

#### Yêu cầu: Bảng tin tải lại từ đầu khi đổi người xem (nguồn: fix-e2e-community)
Đổi người xem, vai hoặc bộ lọc thì danh sách bị bỏ và nạp lại từ trang đầu; chỉ khi cùng phạm vi (đăng, thích…) mới gộp để giữ phần đã tải dần.
- Kịch bản: khi người xem đổi sang vai không được thấy bài «chỉ dành cho người mua» thì danh sách không còn bài đó [test: apps/workspace-web/src/modules/community/domain/feed-merge.test.ts » đổi người xem/bộ lọc]; [test: e2e/community-web/feed.cm.ts]

#### Yêu cầu: Ảnh đại diện nén tới ≤ 150 KB (nguồn: fix-e2e-community)
Ảnh đại diện cắt vuông ≤ 256 px, xuất WebP rồi JPEG nhẹ dần tới ≤ 150 KB; không đạt thì báo «Chưa lưu được ảnh», không gửi tệp gốc.
- Kịch bản: khi trình duyệt chỉ trả PNG to thì chọn bản JPEG ≤ 150 KB, không có thì không lưu [test: apps/workspace-web/src/shared/image-crop/avatar-encode.test.ts » encodeAvatar]; [test: apps/workspace-web/src/shared/image-crop/image.test.ts » pickAvatarBlob]

#### Yêu cầu: Nút thu gọn ô đăng luôn ở hàng đầu (nguồn: fix-e2e-community)
Nút thu gọn đứng ở góc phải hàng đầu của ô đăng, cùng cao với nút loại bài, với mọi vai.
- Kịch bản: khi chủ quản mở ô đăng thì nút thu gọn cùng hàng với nút loại bài [test: thủ công — luật đã được cr186-composer thay (ô đăng là dòng «Viết bài…» mở hộp thoại soạn, không còn nút thu gọn)] ⚠ Đã đổi tiếp (cr186-composer)

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d3) — lát: cr164-attach-layout, cr166-ui-fix, cr172-ui-align, cr173-attach-redesign, fix-community-delete

#### Yêu cầu: Ảnh và tệp trong bài căn giữa, lề đồng đều với chữ (nguồn: cr166-ui-fix)
Khối ảnh/tệp của bài nằm giữa thẻ, lề hai bên cùng chữ của bài; một ảnh giữ tỉ lệ, cao tối đa 360px.
- Kịch bản: khi lưới ảnh của bài căn giữa thì có lề tự động hai bên [test: packages/web-kit/src/attach-layout.test.ts » tên dài cắt giữa]

#### Yêu cầu: Bảng tin — ô đăng bài thẳng mép với cột (CR-172) (nguồn: cr172-ui-align)
Ô đăng bài không có đệm ngang riêng của khối dính: mép trái/phải trùng thanh tab và thẻ bài cùng cột (thẳng hàng với khối «Bộ lọc» bên phải).
- Kịch bản: ô đăng bài và thanh tab có cùng mép trái/phải [test: e2e/community-web/composer.cm.ts » CR172 · ô đăng bài thẳng mép trái/phải với thẻ bài đầu của bảng tin] ⚠ Đã đổi tiếp (cr191-feed-ui): không còn thanh tab, ô đăng thẳng mép với thẻ bài đầu (community/hien-thi.md:288)

#### Yêu cầu: Đính tệp lúc soạn bài/tin dùng nút kẹp giấy chung và thẻ tệp nhỏ (CR-173) (nguồn: cr173-attach-redesign)
Ô soạn bài (Bảng tin, sửa bài), Tin nhắn (Sổ Hợp Tác + Chat AI) và Chat AI dùng MỘT nút icon kẹp giấy (`AttachPickButton`, web-kit, có tên + chú thích) và thẻ tệp bản gọn (`AttachDraftList compact`): biểu tượng theo loại, tên cắt giữa, ✕ bỏ, thanh tiến trình. Luật loại/cỡ giữ ở hàng đợi của từng ô soạn.
- Kịch bản: nút kẹp giấy có tên + chú thích, ô tệp ẩn giữ testid cũ [test: apps/chat-web/src/features/attachments/components/AttachDropzone.test.tsx » AttachDropzone]
- Kịch bản: thẻ tệp có biểu tượng theo loại, tên cắt giữa, đuôi + dung lượng, ✕ có tên [test: apps/chat-web/src/features/attachments/components/AttachDropzone.test.tsx » thẻ tệp đã chọn (CR-173)]

#### Yêu cầu: Xoá bài đăng (nguồn: fix-community-delete)
- Kịch bản: khi xoá bài ở trang đã tải dần thì bài mất ngay, không cần tải lại [test: apps/workspace-web/src/modules/community/domain/feed-merge.test.ts » withoutGone]
- Kịch bản: khi bấm Xoá bài thì hiện hộp thoại xác nhận, Huỷ giữ bài, Xoá làm bài mất ngay [test: e2e/community-web/feed.cm.ts » chủ quản: đăng Cần bán, sửa (đã sửa), lưu trữ, xoá có xác nhận]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d6) — lát: cr191-feed-ui, cr191-composer-audience, cr191-cross-comment, fix-cr191-community-e2e, fix-cr191-feed-mobile

#### Yêu cầu: Bảng tin một cột có nút Lọc, tải dần và icon thao tác (nguồn: cr191-feed-ui)
Bảng tin là MỘT cột: ô đăng bài, thanh dính có nút «Lọc», rồi các bài gộp (không còn cột phải «Bộ lọc/Đối tác» và hàng chip loại bài). Đầu bài: avatar, tên, chức vụ, công ty + nhãn «Công ty mình»/«Đối tác», thời gian, ai thấy. Tải 20 bài mỗi lần khi cuộn. «Lọc» mở sheet (từ phải ở máy tính; từ dưới ở điện thoại, nút nổi đáy): loại bài, nguồn (Tất cả / Công ty mình / Đối tác / từng công ty đã kết nối), nhóm hàng, khu vực, «Xoá lọc»; nút «Lọc» hiện số lọc đang bật; số đếm chỉ hiện khi nguồn là «Công ty mình». Sửa/Xoá/Ẩn (⚠ Đã đổi tiếp cr198-post-author: «Sửa» chỉ hiện cho người đăng; Xoá/Ẩn theo luật cũ, `community/nghiep-vu.md` mục 4)... là icon nhỏ sát nhau ở thẻ bài (28px cách 2px; điện thoại 44px). Bài «Đối tác» chỉ xem: không có ô bình luận, không có thao tác.
⚠ Đã đổi tiếp (cr191-cross-comment, BR-191-12, đã gộp): bài «Đối tác» KHÔNG còn «chỉ xem», có nút và ô bình luận cùng 3 bình luận mới nhất (bằng chứng: `docs/specs/cr191-cross-comment/tasks.md:17`, `:34`; xem `ai-thay-bai-ket-noi.md`). Câu «chỉ xem, không có ô bình luận» ở mục này là luật cũ của cr191-feed-ui.
- Kịch bản: khi cuộn bảng tin thì tải 20 bài mỗi lần và dừng khi hết [test: e2e/community-web/cr191-feed-ui.cm.ts » cuộn tải 20 bài mỗi lần, hết bài thì dừng]
- Kịch bản: khi xem đầu bài thì có nhãn Công ty mình / Đối tác, chức vụ; bài Đối tác chỉ xem [test: e2e/community-web/cr191-feed-ui.cm.ts » đầu bài: tên, chức vụ, công ty, nhãn Công ty mình / Đối tác, bài Đối tác chỉ xem, không có ô bình luận]
- Kịch bản: khi lọc loại và nguồn thì danh sách đúng, nút Lọc hiện số, «Xoá lọc» trả về ban đầu [test: e2e/community-web/cr191-feed-ui.cm.ts » lọc loại + nguồn, số lọc đang bật, «Xoá lọc»]
- Kịch bản: khi lọc theo một công ty đã kết nối thì chỉ bài công ty đó [test: e2e/community-web/cr191-feed-ui.cm.ts » lọc theo một công ty đã kết nối]
- Kịch bản: khi đổi lọc thì cột bài và nút Lọc không nhảy [test: e2e/community-web/cr191-feed-ui.cm.ts » đổi lọc: cột bài và nút Lọc không nhảy (đo bounding box)]
- Kịch bản: khi xem thẻ bài ở máy tính thì icon thao tác 28px cách 2px, có tên đọc được [test: e2e/community-web/cr191-feed-ui.cm.ts » icon Sửa/Xoá/Ẩn ở thẻ bài: 28px cách 2px trên máy tính, có tên đọc được]
- Kịch bản: khi xem ở điện thoại thì icon 44px sát nhau và nút Lọc nổi đáy mở sheet từ dưới [test: e2e/community-web/cr191-feed-ui.cm.ts » điện thoại: thẻ bài có một nút ⋯ 44px (không còn icon rời), nút Lọc nổi đáy mở sheet từ dưới] ⚠ Đã đổi tiếp (CR-195): icon rời thay bằng một nút ⋯ 44px
- Kịch bản: khi chọn nguồn thì gửi đúng tham số lọc, đếm và nhãn nguồn đúng [test: apps/workspace-web/src/modules/community/domain/feed-source.test.ts » nguồn ⇒ query: tất cả không gửi gì, mình/đối tác gửi source, một công ty gửi authorOrgId]
- Kịch bản: khi nguồn là Đối tác thì ẩn số đếm (máy chủ chỉ đếm bài công ty mình) [test: apps/workspace-web/src/modules/community/domain/feed-source.test.ts » đếm: chỉ «Công ty mình» có số theo tab, nguồn đối tác và «Tất cả» ẩn số]
- Kịch bản: khi đếm bộ lọc đang bật thì không tính «Tất cả» [test: apps/workspace-web/src/modules/community/domain/feed-source.test.ts » đếm số lọc đang bật: loại ≠ Tất cả, nhóm hàng, khu vực, nguồn]
- Kịch bản: khi bài thiếu nguồn thì coi là Công ty mình [test: apps/workspace-web/src/modules/community/domain/feed-source.test.ts » nhãn nguồn: bài kết nối = Đối tác, còn lại (kể cả vắng source) = Công ty mình]
- Kịch bản: khi lọc nguồn «Công ty mình» thì máy chủ không kèm bài công ty kết nối [test: apps/hub-api/src/modules/packs/community/adapters/post.service.test.ts » lọc nguồn «Công ty mình» không kèm bài công ty kết nối, «Đối tác» vẫn gọi]

#### Yêu cầu: Hộp «Viết bài…», hàng hoá và «Ai thấy bài» (nguồn: cr191-composer-audience)
Đầu bảng tin chỉ có dòng «Viết bài…» (avatar + ô giả); bấm mở hộp thoại (điện thoại toàn màn) với loại bài Thông báo / Cần bán / Cần mua. Thông báo không có phần hàng hoá. Cần bán/Cần mua: ô Hàng hoá gõ được có gợi ý thả xuống (Sản phẩm & Giá của công ty + hàng công ty đã đăng), chọn gợi ý điền sẵn đơn vị và đơn giá; số lượng, đơn vị, đơn giá không bắt buộc; không còn nhãn «Gợi ý mẫu». Ô «Ai thấy bài»: Tất cả đối tác (mặc định) · Chỉ nội bộ · Nhà cung cấp · Khách hàng · Chọn công ty…; dưới ô «n/N công ty đối tác thấy bài». Không còn nút «Nhắc tên» riêng và ô chọn khách.
- Kịch bản: khi xem đầu bảng tin thì chỉ có dòng «Viết bài…», bấm mở hộp có 3 loại bài và Thông báo không có hàng hoá [test: e2e/community-web/cr191-composer-audience.cm.ts » đầu bảng tin chỉ dòng «Viết bài…», bấm ⇒ hộp thoại có 3 loại bài, Thông báo không có hàng hoá]
- Kịch bản: khi gõ hàng hoá thì có gợi ý và chọn gợi ý điền sẵn đơn vị + đơn giá [test: e2e/community-web/cr191-composer-audience.cm.ts » Cần bán: gõ hàng hoá có gợi ý thả xuống, chọn gợi ý ⇒ điền sẵn đơn vị + đơn giá, số lượng/đơn vị/đơn giá không bắt buộc]
- Kịch bản: khi mở «Ai thấy bài» thì mặc định Tất cả đối tác và có «n/N công ty đối tác thấy bài» [test: e2e/community-web/cr191-composer-audience.cm.ts » «Ai thấy bài»: mặc định Tất cả đối tác, dưới ô có «n/N công ty đối tác thấy bài», Chỉ nội bộ ⇒ 0]
- Kịch bản: khi xem ở điện thoại thì hộp soạn bài toàn màn [test: e2e/community-web/cr191-composer-audience.cm.ts » điện thoại: hộp soạn bài toàn màn]
- Kịch bản: khi bài chỉ có tên hàng thì đăng được (số lượng, đơn vị, đơn giá gộp, không bắt buộc) [test: apps/workspace-web/src/modules/community/domain/composer-audience.test.ts » hàng hoá: chỉ bắt buộc tên hàng, số lượng + đơn vị gộp «100 cuộn», Thông báo không gửi hàng]
- Kịch bản: khi đếm công ty thấy bài thì tính đối tác chưa rời + công ty kết nối [test: apps/workspace-web/src/modules/community/domain/composer-audience.test.ts » n/N: đối tác chưa rời + công ty kết nối, chỉ nội bộ ⇒ 0/N]
- Kịch bản: khi chọn gợi ý hàng thì đơn vị lấy từ số lượng đã đăng, Sản phẩm & Giá trước, khử trùng, tối đa 8 [test: apps/hub-api/src/modules/packs/community/adapters/goods-suggest.service.test.ts » Sản phẩm & Giá trước, hàng đã đăng sau, khử trùng theo tên không phân biệt hoa/thường, ≤ 8]
- Kịch bản: khi cổng Sản phẩm & Giá lỗi thì vẫn gợi ý hàng đã đăng, đối tác ngoài không có gợi ý [test: apps/hub-api/src/modules/packs/community/adapters/goods-suggest.service.test.ts » cổng Sản phẩm & Giá lỗi ⇒ vẫn trả hàng đã đăng, đối tác ngoài ⇒ rỗng]
- Kịch bản: khi gợi ý hàng đã đăng thì kèm đơn vị và đơn giá, một dòng mỗi tên, gõ để lọc [test: apps/hub-api/src/modules/packs/community/adapters/post-mention-connected.int.test.ts » gợi ý hàng hoá: hàng công ty đã đăng kèm đơn vị + đơn giá, khử trùng, gõ để lọc, đối tác ngoài ⇒ rỗng]
- Kịch bản: khi xem n/N thì máy chủ trả công ty kết nối và cờ thấy bài theo chế độ [test: apps/hub-api/src/modules/packs/community/adapters/post-mention-connected.int.test.ts » «n/N công ty đối tác»: audience-connected trả công ty kết nối + cờ thấy theo chế độ, đối tác ngoài ⇒ rỗng]

#### Yêu cầu: Ẩn và xoá bình luận trên bài công ty mình (nguồn: cr191-cross-comment)
Trên bài của công ty mình, người đăng bài và quản trị Sổ Hợp Tác ẩn/hiện và xoá được mọi bình luận (của đồng nghiệp hoặc người công ty đã kết nối); nút Ẩn chỉ hiện với họ. Người khác chỉ sửa/xoá bình luận của chính mình.
- Kịch bản: khi người đăng hoặc quản trị (không phải người viết) ẩn/xoá bình luận trên bài nội bộ thì được [test: apps/hub-api/src/modules/packs/community/adapters/cross-comment.int.test.ts » bài nội bộ: người đăng (hM) ẩn + xoá bình luận của người khác, quản trị (hA, không phải người đăng) ẩn + xoá bình luận của nhân viên]
- Kịch bản: khi người xem không phải người đăng/quản trị thì không có nút Ẩn [test: apps/workspace-web/src/modules/community/domain/thread.test.ts » người viết sửa/xoá — chỉ chủ quản ẩn và chỉ trên bài chủ quản]

#### Yêu cầu: Bài của công ty đã kết nối không có «Báo cáo» (nguồn: fix-cr191-community-e2e)
Bài «Đối tác» (công ty đã kết nối) chỉ có bình luận; không có Báo cáo, Sửa, Xoá.
- Kịch bản: khi xem bài công ty đã kết nối thì không có «Báo cáo» [test: apps/workspace-web/src/modules/community/domain/feed-source.test.ts » bài công ty đã kết nối ⇒ không «Báo cáo» (kiểm duyệt thuộc công ty đăng), bài đối tác cộng đồng ⇒ có, bài công ty mình ⇒ không]
- Kịch bản: khi mã bài không hợp lệ thì không chạy câu SQL vỡ [test: apps/hub-api/src/modules/packs/community/adapters/post-write.repo.test.ts » id không phải UUID (undefined / chuỗi rỗng / chữ) ⇒ null, không gọi SQL]

#### Yêu cầu: Bảng tin điện thoại không che thao tác và nhãn Chỉ nội bộ (nguồn: fix-cr191-feed-mobile)
Trên điện thoại nút nổi «Lọc» nằm trên thanh điều hướng đáy, cuối danh sách chừa chỗ cho nút nổi; không có thanh trống dưới ô đăng bài. Nhãn «Ai thấy bài» của bài chủ quản dành cho đối tác ghi «Chỉ nội bộ».
- Kịch bản: khi xem bảng tin ở điện thoại thì không có thanh trống và nút Lọc nằm trên thanh đáy [test: e2e/community-web/cr191-feed-ui.cm.ts » điện thoại: không còn thanh bo tròn trống dưới ô đăng bài, nút Lọc nằm trên thanh đáy]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d7) — lát: cr195-dialog, cr195-postcard-mobile, cr195-image-cache, cr195-audience-picker

#### Yêu cầu: Hộp Viết bài trên điện thoại (nguồn: cr195-dialog)
Toàn màn hình, ô viết giãn, «Ai thấy bài» một hàng, thanh dưới dính đáy.
- Kịch bản: khi mở ở 390px thì nút Đăng bài nằm trong khung nhìn, sát đáy [test: e2e/community-web/cr195-composer-dialog.cm.ts » hộp Viết bài 390px: nền trắng, không có thẻ lồng, nút Đăng bài trong khung nhìn]

#### Yêu cầu: Đầu thẻ bài trên điện thoại (nguồn: cr195-postcard-mobile)
Ở ≤ 640px đầu thẻ 3 dòng (tên · chức vụ / công ty + nguồn / thời gian · phạm vi · loại bài), thao tác gom vào một nút «⋯»; không có dấu «·» đầu/cuối dòng; phạm vi người/nhóm dùng biểu tượng người, ổ khoá chỉ cho «Chỉ nội bộ».
- Kịch bản: khi mở bảng tin ở 390px thì đầu thẻ ≤ 3 dòng và có một nút «⋯» [test: e2e/community-web/cr195-postcard-mobile.cm.ts » đầu thẻ bài ≤ 3 dòng, một nút «⋯», không «·» đầu/cuối dòng]
- Kịch bản: khi phạm vi không phải nội bộ thì không dùng ổ khoá [test: apps/workspace-web/src/modules/community/domain/scope-icon.test.ts » «Tất cả đối tác»/«Nhà cung cấp» ⇒ biểu tượng người/nhóm]

#### Yêu cầu: Tệp đính kèm trong bài (nguồn: cr195-postcard-mobile)
Tên tệp dài cắt ở giữa, luôn giữ đuôi; .txt/.csv/.md/.log có nút «Xem» như PDF.
- Kịch bản: khi tên tệp dài thì phần đuôi gồm đuôi mở rộng luôn hiện [test: packages/web-kit/src/attach-name.test.ts » tên dài ⇒ đuôi gồm 3 ký tự cuối tên + phần mở rộng]
- Kịch bản: khi tệp là txt/csv/md thì có «Xem» [test: packages/web-kit/src/attach-name.test.ts » txt/csv/md và PDF có «Xem»]
- Kịch bản: khi bấm «Xem» tệp .txt thì thấy chữ [test: e2e/community-web/cr195-postcard-mobile.cm.ts » tệp .txt trong bài có nút «Xem», mở ra thấy chữ, tên tệp dài giữ đuôi]

#### Yêu cầu: Hộp chọn công ty cho Ai thấy bài (nguồn: cr195-audience-picker)
Chọn «Chọn công ty…» mở hộp chọn có ô tìm, danh sách ô chọn, «Xong (n)»; trong form chỉ tóm tắt và «Sửa».
- Kịch bản: khi chọn công ty qua hộp thì form chỉ có tóm tắt và bài đăng hiện [test: e2e/community-web/cr195-composer-dialog.cm.ts » hộp Viết bài 1280px: chọn công ty qua hộp chọn, đăng bài, bài hiện]

#### Yêu cầu: Hàng loại bài Viết bài điện thoại (nguồn: cr195-audience-picker)
Chip canh trái không bị cắt, ô viết sát ngay dưới và giãn.
- Kịch bản: khi mở ở 390px thì chip đầu trọn khung và ô viết sát dưới [test: e2e/community-web/cr195-composer-dialog.cm.ts » hộp Viết bài 390px: chip loại bài canh trái trọn khung, ô viết sát ngay dưới]
