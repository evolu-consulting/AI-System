# Community — nghiệp vụ

Nguồn: PDF 28/10/2026 (`docs/intake/community/source-pdf.txt`), Intake (`.../2026-10-28-intake.md`), CR-102/102a/102b. Trạng thái: đã chạy trên `platform/gd0` (c2d8eebf, đợt Community C1–C12, gộp 2026-10-28); **chưa deploy production**. Dòng "Gộp" ở từng mục = hành vi thực tế từ Delta các lát.

## 1. Nguyên tắc (kim chỉ nam)
1. Mọi thông tin chảy về chủ quản; NCC và người mua không thấy nhau, không liên hệ trực tiếp (R1).
2. Lưu giá phải nhanh hơn chép Zalo: bấm "Lưu báo giá" trên bài Cần bán của NCC là giá vào SP & Giá của Sổ Hợp Tác (SHT).
3. Hỏi là có câu trả lời (chatbot tra giá từ SP & Giá, luôn kèm nguồn + ngày).
Đo thành công: số báo giá lưu/tuần, tỉ lệ bài Cần bán của NCC được lưu giá, số câu hỏi giá chatbot trả lời được.

## 2. Vai và quyền (R2, R3, R5, R6; lát C1/C3)
Mỗi tài khoản thuộc một công ty; quyền gắn với công ty (nhân viên nghỉ không mang theo khách).
| Vai | Là ai | Được | Không được |
|---|---|---|---|
| Admin chủ quản | `role=tenant_admin` của tenant chủ quản (seed: demo-owner) | Mọi thứ: tạo công ty + user đối tác, gắn nhãn, Lưu báo giá, dùng SHT, cài đặt | — |
| Thành viên chủ quản | `role=member` (seed: demo-editor) | Đăng bài, bình luận, Lưu báo giá, hỏi chatbot, SHT theo quyền | Xoá đối tác; xuất DS đối tác / SP & Giá (R4: hiện không có route xuất, giữ nguyên) |
| Nhà cung cấp (NCC) | user `kind=external` của công ty đối tác nhãn NCC | Đăng bài Cần bán, bình luận trên bài chủ quản, xem bài chủ quản được chia sẻ | Thấy NCC/người mua khác; kết bạn; thấy giá đã lưu / điểm uy tín / SHT |
| Người mua | user `kind=external`, nhãn người mua | Đăng bài Cần mua, bình luận, xem bài chủ quản được chia sẻ | như NCC |
- Một công ty có thể mang nhãn `supplier | buyer | both`; **vai tính theo từng bài**, không cố định theo công ty (R5).
- Nhiều nhân viên của một công ty đối tác cùng thấy **một** luồng trao đổi (R6, D3). GĐ1 chỉ Admin chủ quản thêm/khoá user đối tác; công ty đối tác tự quản lý thành viên = GĐ2 (Câu 3).
- Gộp C1: bảng `admin.external_orgs`; cột `admin.users.kind` (`internal`|`external`), `external_org_id`, `deactivated_at`; `/auth/me` trả `kind`, `ext_org_id`; route `/admin/external-orgs*` + menu admin-web "Đối tác". `POST /admin/groups/:id/members` với user ngoài ⇒ 422; `PATCH /admin/users/:id` đặt role ≠ member cho user ngoài ⇒ 422; `unlock` user đã vô hiệu ⇒ 409; `PUT /admin/org/managers|departments/:id` với user ngoài ⇒ 422; tạo công ty đối tác ở tenant platform ⇒ 422. Vô hiệu công ty ghi audit từng user; `POST /admin/external-orgs/:id/reactivate` + nút "Mở lại" (C2).
- D1: đối tác = user trong tenant chủ quản với `admin.users.kind='external'` + `external_org_id` (CR-102a); mọi tra "user thuộc công ty đối tác nào" qua MỘT port `ExternalOrgResolver`.

## 3. Mạng hình sao và kết bạn (R7, R9–R13; lát C1/C3)
- Chỉ chủ quản kết bạn; không có nút kết bạn phía đối tác. Không có kết nối trực tiếp đối tác–đối tác (GĐ3 ghi ý tưởng).
- Admin tạo công ty đối tác ở trang quản trị ai-admin (ADM-FR-75): tên công ty, người dùng, tên đăng nhập, mật khẩu tạm. **ai-admin chỉ tạo công ty + user** (Câu 2); nhãn NCC/mua/cả hai, nhóm hàng quan tâm, liên kết đối tác SHT đặt ở **Community › Đối tác** (chỉ Admin chủ quản).
- Tạo xong là bạn bè ngay (R11), không mời/chấp nhận. Admin tự gửi thông tin đăng nhập ngoài app; lần đầu đăng nhập đổi mật khẩu (`must_change_password`, R12).
- Quên mật khẩu: Admin đặt lại mật khẩu tạm (⚠ Đã đổi tiếp cr196-reset-admin-only, cr196-reopen-admin-only: quản trị công ty hoặc Evolu; người từng là quản trị chỉ Evolu). Khoá tạm: dùng khoá user có sẵn.
- **Xoá/rời (Câu 9, R13):** không xoá cứng; vô hiệu user + huỷ kết bạn; đối tác mất quyền xem bài; bài/bình luận của họ giữ, hiện "đối tác đã rời"; giá đã lưu giữ nguyên.
- Mời qua SĐT/email/link = GĐ2 (R14).

## 4. Loại bài và thao tác (R31–R35; lát C5)
| Loại | Ai đăng | Trường bắt buộc | Ai thấy |
|---|---|---|---|
| Cần bán | chủ quản, NCC | sản phẩm, số lượng, giá hoặc "liên hệ" | bài chủ quản: bạn bè được chọn; bài NCC: chỉ chủ quản |
| Cần mua | chủ quản, người mua | sản phẩm, số lượng, khu vực, ngày cần | bài chủ quản: bạn bè được chọn; bài người mua: chỉ chủ quản |
| Thông báo | chỉ chủ quản | nội dung | bạn bè được chọn |
Không có loại "Cần giá" (Q3). Tạo bài: form ngắn + nội dung tự do + tối đa 10 ảnh (Filebox; video bỏ khỏi v1 — CR-129 f). "Dán mô tả, AI điền form" = COULD cuối đợt (Câu 7).
- Gộp C5: app `apps/community-web` (dev cổng 3400, prod `:18435` → host community) + contract `@ai/contracts/community`; đối tác vào bằng SSO app `community` (cookie `ai_rt_community`), không dùng phiên Sổ Hợp Tác (C3). Bản build production không chứa dữ liệu mẫu (`__COMMUNITY_MOCK__`, `check:bundle` báo lỗi). **[Thay bởi CR-118: Community là module của web gộp `workspace-web`, đăng nhập/phiên `contracts` chung, không còn app/SSO/login riêng — xem mục "CR-118" cuối file.]**
- **Đăng nhập (fix-community-login):** community-web có màn Đăng nhập riêng (Mã công ty / Tên đăng nhập / Mật khẩu; đổi mật khẩu lần đầu). `/sso` chưa có phiên ⇒ `/login?next=/sso?…` (chỉ đường dẫn cùng origin, không open redirect) ⇒ xin mã ⇒ đích = `target_url` catalog admin-api. Chủ quản phải thuộc Group `community-owner`, thiếu ⇒ 403 `PACK_FORBIDDEN`. **[Thay bởi CR-118: Community là module của web gộp `workspace-web`, đăng nhập/phiên `contracts` chung, không còn app/SSO/login riêng — xem mục "CR-118" cuối file.]**
- **Bảng tin** là trang đầu: chủ quản thấy cung cầu tổng hợp từ mọi bạn bè; đối tác thấy bài chủ quản được chia sẻ + bài của mình.
- Sửa (CR-198, cr198-post-author): CHỈ người đăng sửa bài của mình (mọi trường, «Ai thấy bài», tệp đính kèm), cả bài công ty chủ quản lẫn bài đối tác; hiện nhãn "đã sửa"; nếu chủ quản đã lưu báo giá từ bài ⇒ báo chủ quản (R27, mục 7). Đồng nghiệp cùng công ty, quản trị công ty, người duyệt, đối tác và công ty kết nối KHÔNG sửa nội dung, «Ai thấy bài» hay tệp bài người khác (không có thao tác sửa; sửa qua API ⇒ 404, bài không đổi). Lưu trữ, đánh dấu xong, xoá: xem mục «Lưu trữ, đánh dấu xong, xoá» ngay dưới (CR-200). Hệ quả: người đăng nghỉ việc thì không ai sửa được bài đó. Chi tiết: `community/sua-bai.md`.
- Kịch bản: đồng nghiệp, quản trị, đối tác hoặc công ty kết nối không thấy thao tác sửa, sửa tiêu đề, «Ai thấy bài» hoặc tệp đều bị 404 và bài không đổi, người đăng sửa được cả tệp [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » đồng nghiệp (uA2), quản trị (hA), đối tác (s1a) và công ty kết nối (hB) không sửa bài của hM: không có `edit`, PATCH title/audience/media 404, bài không đổi]
#### Yêu cầu: Lưu trữ, đánh dấu xong, xoá chỉ cho người đăng và quản trị công ty (CR-200, nguồn: cr200-post-manage)
Chỉ người đăng và quản trị công ty (Phân quyền: Quản trị) của công ty đăng bài được lưu trữ, bỏ lưu trữ, đánh dấu xong và xoá bài; đồng nghiệp khác không có các thao tác này (qua API ⇒ 404, bài không đổi). Quản trị không sửa được nội dung. Bài của công ty đối tác: chỉ người đăng (đối tác không có vai quản trị). Chủ quản trên bài đối tác giữ như cũ: ẩn/bỏ ẩn, Lưu báo giá. Ẩn/bỏ ẩn, bình luận, Sửa (chỉ người đăng) không đổi. Người đăng đã nghỉ: quản trị công ty vẫn lưu trữ/xoá được; không ai sửa được bài đó.
- Kịch bản: đồng nghiệp không lưu trữ, bỏ lưu trữ, đánh dấu xong, xoá bài của người đăng (404, bài không đổi) [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » CR-200: đồng nghiệp (uA2) KHÔNG lưu trữ/bỏ lưu trữ/xong/xoá bài của hM (404, bài không đổi, không có trong actions)]
- Kịch bản: quản trị (không phải người đăng) lưu trữ, bỏ lưu trữ, đánh dấu xong, xoá; người đăng vẫn làm được [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » CR-200: quản trị (hA, không phải người đăng) lưu trữ, bỏ lưu trữ, đánh dấu xong và xoá bài của hM, người đăng vẫn làm được]
- Kịch bản: người đăng đã nghỉ thì quản trị vẫn xoá được [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » CR-200: người đăng đã bị khoá ⇒ quản trị công ty vẫn lưu trữ và xoá được bài]
- Kịch bản: vai quản trị đọc từ DB, không từ token (hạ quyền có hiệu lực ngay, nâng quyền cũng vậy) [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » CR-200: vai quản trị lấy từ DB, không từ token — token tenant_admin nhưng DB member ⇒ 404, bài không đổi]
- Kịch bản: token member nhưng DB tenant_admin thì xoá được [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » CR-200: token member nhưng DB tenant_admin (vừa được nâng quyền) ⇒ xoá được bài người khác]
- Kịch bản: đối tác và công ty kết nối không thao tác bài [test: apps/hub-api/src/modules/packs/community/adapters/post-audience-edit.int.test.ts » CR-200: đối tác (s1a) và công ty kết nối (hB) không thao tác bài của hM (404)]
- Kịch bản: đồng nghiệp cùng công ty đối tác không lưu trữ/xoá bài [test: apps/hub-api/src/modules/packs/community/adapters/community.review.int.test.ts » CR-200: đồng nghiệp cùng công ty đối tác (s1b) không lưu trữ/xoá bài của s1a: không có trong actions, 404]
- Kịch bản: luật thao tác theo người đăng, quản trị, đồng nghiệp, đối tác, trạng thái, loại bài [test: apps/hub-api/src/modules/packs/community/domain/audience.rules.test.ts » CR-200 · ai lưu trữ/xoá bài]
- Kịch bản: mock web chỉ người đăng có thao tác [test: apps/workspace-web/src/modules/community/adapters/mock.test.ts » bài chủ quản: chỉ người đăng có `edit` và lưu trữ/xoá, đồng nghiệp không có (CR-200)]
- Kịch bản: đồng nghiệp không thấy «Lưu trữ»/«Xoá bài» ở bài người khác (1440 và 390) [test: e2e/community-web/feed.cm.ts » đồng nghiệp không thấy «Lưu trữ»/«Xoá bài» ở bài người khác đăng (1440px)]
- Kịch bản: mock web chặn người khác sửa bài [test: apps/workspace-web/src/modules/community/adapters/mock.test.ts » mock · CR-198 updatePost chỉ người đăng]
- Kịch bản: đồng nghiệp cùng công ty đối tác không sửa được bài [test: apps/hub-api/src/modules/packs/community/adapters/community.review.int.test.ts » Thấp2: đồng nghiệp cùng công ty không có `edit` và PATCH 404]
- Kịch bản: giao diện chỉ hiện «Sửa» cho người đăng [test: apps/workspace-web/src/modules/community/adapters/mock.test.ts » mock · CR-198 chỉ người đăng sửa bài]
- Kịch bản: đồng nghiệp không thấy nút «Sửa bài» ở bài người khác [test: e2e/community-web/feed.cm.ts » đồng nghiệp cùng công ty không thấy «Sửa bài» ở bài người khác đăng]
- Lưu trữ / bỏ lưu trữ: ẩn khỏi bảng tin người khác, giữ bình luận. Đánh dấu đã xong: Cần mua có hàng / Cần bán hết; tự lưu trữ.
- Xoá: vĩnh viễn bài + bình luận, có bước xác nhận; giá đã lưu giữ, link ghi "bài đã xoá".
- Tự hết hạn: mặc định 30 ngày; trước 3 ngày hỏi người đăng gia hạn hay lưu trữ.
- Chủ quản ẩn được bài/bình luận của đối tác (spam, sai), không sửa nội dung họ (R36).
- Lọc: Cần bán / Cần mua / Lưu trữ, nhóm hàng, khu vực, khoảng giá, người đăng. Tìm chữ thường; "tên gọi khác" (AI ghép) = GĐ2 (R40, Câu 7).
- Đăng trùng một hàng nhiều lần ⇒ gợi ý cập nhật bài cũ: COULD (Câu 8).
- Trang công ty (icon user, R41; đã chốt thay đổi ở CR-129, chưa làm: account cá nhân hiện bảng tin của chính mình + tab «Bài đăng của tổ chức»): chủ quản = SHT (5 trang, chỉ chủ quản, mở sang contracts-web, D5/Câu 6) + Bài của tôi; đối tác = hồ sơ công ty + bài + bình luận của họ, không có SHT.

## 5. Người xem bài chủ quản (D2, R32; lát C3/C5)
Khi chủ quản đăng, chọn người xem: tất cả bạn bè / chỉ NCC / chỉ người mua / theo nhóm hàng / từng công ty. Mặc định: Cần bán ⇒ người mua quan tâm nhóm hàng đó; Cần mua ⇒ NCC nhóm hàng đó; Thông báo ⇒ tất cả bạn bè. **Trần = bạn bè của chủ quản** (không bao giờ vượt). Bài lưu trữ/ẩn: xem `hien-thi.md`. Gộp C3: RLS thực thi ở DB (`visibility.rls.int.test.ts`, HT-01…50, HT-70…73).

## 6. Bình luận riêng theo đối tác (D3, R37, R38; lát C6)
> Đã chốt thay đổi ở CR-129 (chưa làm): chủ bài bình luận thường (bỏ bước ẩn «Nhắn riêng»), @tag đối tác, ai thấy bình luận theo bạn bè + RLS. Xem `docs/CHANGE-REQUESTS.md`.
- Trên bài chủ quản, mỗi cặp (bài × công ty đối tác) là **một luồng riêng** như nhắn tin gắn bài; RLS theo `external_org_id`. Đối tác chỉ thấy bình luận của công ty mình và câu trả lời gửi cho mình; chủ quản thấy tất cả.
- Chủ quản hỏi thêm giá/số lượng ngay trong bình luận; giá NCC trả lời trong bình luận lưu được bằng nút Lưu báo giá trên bình luận (Q3, thay "qua chatbot").
- Người viết sửa/xoá bình luận của mình; chủ quản ẩn mọi bình luận trên bài của mình.
- Bài của NCC/người mua (do đối tác đăng): luồng gồm chủ quản + chính công ty đó.

## 7. Che liên hệ và chống đi tắt (D4, R39, R46; lát C4, C11)
- Bài và bình luận do đối tác viết được dò **lúc ghi**: SĐT, email, link Zalo/Facebook, website, MST, **tên công ty khác** (khác với đối tác đó). Lưu **raw + masked**; đường đọc của user ngoài chỉ lấy masked; chủ quản thấy raw. Nhắc người đăng khi dò thấy (không chặn đăng).
- Che áp dụng cho mọi người trừ chủ quản. Nội dung do chủ quản viết gửi đối tác không bị che (chủ quản tự chịu trách nhiệm).
- Ảnh NCC: AI kiểm logo/tên/SĐT in trên ảnh; chủ quản được cảnh báo trước khi dùng lại ảnh (C11, cảnh báo, không chặn).
- Chủ quản không chia sẻ/chuyển tiếp nguyên bài đối tác; chỉ có "Đăng lại dưới tên mình": nội dung chuẩn hoá, không tên người đăng gốc, giá do chủ quản đặt (C11).
- Nút Lưu báo giá, dòng "Đã lưu báo giá", gợi ý dưới bài (giá vốn, uy tín, hàng đang có) **chỉ chủ quản**; API user ngoài **không trả cờ** nào (R16, R29). Xuất dữ liệu: chưa có route; thêm sau thì ghi nhật ký mọi lần xuất.
- Gộp C3/C4: cả trường form (giá, SL…) của đối tác cũng được che. Audience tính **động lúc đọc** (đổi nhãn ⇒ đổi người xem ngay).
- Gỡ thành viên chủ quản ⇒ mất quyền ngay; bạn bè, bài, giá thuộc công ty (R47, đã có).

## 8. Lưu báo giá (R15–R28; lát C7, CR-102b)
**Nút**: góc trên phải bài, cạnh nhãn "Cần bán"; chỉ trên bài Cần bán của NCC (và trên bình luận của NCC, Q3); chỉ chủ quản thấy (Admin và thành viên). Không có trên bài Cần mua, bài của chính chủ quản, hoặc phía đối tác.
**Luồng** (R17): bấm Lưu báo giá ⇒ form mở dưới nội dung bài, điền sẵn từ bài: sản phẩm (gợi ý SP khớp = tìm chữ, GĐ1), NCC, giá, đơn vị, VAT, loại (Mua mới / Gia hạn), ngày. Sửa nếu cần; đổi SP hoặc "Tạo sản phẩm mới". Form so với giá đã ghi nhận của SP: bằng / rẻ hơn / đắt hơn bao nhiêu, hoặc "giá đầu tiên". Bấm Lưu ⇒ giá vào "Các giá đã ghi nhận" (nguồn **Báo giá**, `product_supplier_prices.source='quote'`) kèm link về bài. Bài hiện "Đã lưu báo giá vào SP & Giá" + nút Xem (chỉ chủ quản).
| R | Quy tắc |
|---|---|
| R15 | Một cách thu giá duy nhất, dùng cổng `SupplierQuoteWriter` (ADR-0031) vào `suppliersUsecase.save`; community không import contracts |
| R18 | So giá cùng đơn vị; cảnh báo khi lệch > 30% so với giá đang có; cảnh báo khi khác VAT |
| R19 | Cột `vat_included` trên từng giá (CR-102b). Đơn vị khác (thùng/lốc/kg): chủ quản sửa trong form, **chưa tự quy đổi** |
| R20 | Giá không hạn mặc định; tự đặt `expires_on`; quá hạn ⇒ nhãn "Đã hết hạn", chatbot/so sánh bỏ qua |
| R21 | Gỡ giá bất cứ lúc nào = gỡ **mềm** (`removed_at`), vẫn trong lịch sử, chatbot bỏ qua |
| R22 | Cùng NCC + cùng SP đã có giá nguồn Báo giá ⇒ giá mới thay (`replaced_at` ở giá cũ), cũ vào lịch sử; màn SHT chỉ thêm nhãn "Đã thay" |
| R23 | `origin_ref` = id bài + mặt hàng; bài xoá ⇒ link ghi "bài đã xoá", giá giữ nguyên |
| R24 | NCC chưa có trong Đối tác ⇒ tạo đối tác vai NCC, điểm MỚI (qua cùng cổng ghi) |
| R25 | Lưu báo giá **không** đổi kho, giá vốn, điểm uy tín (bảng giá NCC tách khỏi `stock_moves`); chỉ HĐ và mốc trong SHT làm việc đó |
| R26 | Bài nhiều mặt hàng: lưu từng mặt hàng một giá; nút đổi thành "Lưu thêm báo giá" |
| R27 | NCC sửa giá bài đã lưu ⇒ báo chủ quản (chuông); giá cũ giữ tới khi chủ quản lưu lại |
| R28 | Hai thành viên cùng lưu một bài: người sau thấy "đã lưu bởi … lúc …", vẫn lưu đè được |
| R29 | NCC **không biết** bài đã được lưu: không thông báo, không dấu hiệu, API không trả |
- Bài Cần bán thiếu giá ("liên hệ"): vẫn đăng; nút vẫn có; chủ quản hỏi trong bình luận rồi tự nhập giá.
- Tên hàng khác danh mục: gợi ý SP khớp nhất; chủ quản chọn hoặc tạo SP mới.
- Gộp C7b (migration community `0004_quote_saves`): route `POST /posts/:id/quote/preview`, `POST /posts/:id/quote`, `GET /quote/match`; gợi ý `hostHint` + `quotes` ở feed chỉ cho chủ quản (một `HostBookReader.read` mỗi trang; không quyền đọc contracts ⇒ bỏ gợi ý, không lỗi). Ghi qua `packs/community-wire.mount.ts` (`communityPorts`, ADR-0031).
  - D10 dấu "đã lưu" = bảng `community.quote_saves` (RLS RESTRICTIVE chỉ chủ quản), JSON đối tác y hệt trước/sau lưu. D11 `posts.edited_at`, `posts.price_edited_at`; chuông R27 khi `price_edited_at` đổi và `quote_saves.notify_price_edit`. D12 NCC do server suy (công ty đăng bài / công ty luồng + `party_key`); nguồn hợp lệ: Cần bán của đối tác, hoặc bình luận đối tác trên Cần mua của chủ quản (khác ⇒ 422). D13 khoá lưu đè `(post, item_idx, comment)`; preview trả `existing {by, at}`; cổng ghi và dấu lưu là hai tx. D14 VAT mặc định form = "đã gồm VAT"; `item_idx` mặc định 0.
  - R18 so với giá đã lưu rẻ nhất cùng loại + đơn vị (D4); R22 thay theo NCC + loại (D2); R24 vai NCC `manual` (D5). SHT SP & Giá: xem `sht/sp-va-gia.md`.
- CR-102b: migration contracts 0066 cộng cột (`vat_included`, `expires_on`, `replaced_at`, `removed_at`, `origin_ref`); không thêm màn mới.

## 9. Đọc từ SHT (R45, D5; lát C8)
Gộp C8: lô ≤ 50 gợi ý (id/tên) ⇒ SP khớp (đúng → tiền tố) + tồn + BQ + giá ghi nhận + band uy tín; chỉ `kind=internal` có quyền đọc gói. `stockHolders(tenant, product)` = 1 tx sổ (2 câu) + 1 câu quyền đọc theo tập, không vòng từng chủ quản; hạn giá theo ngày tenant (`timeZoneOf`), không `current_date`; tab NCC & giá trần 200 dòng ưu tiên dòng còn hiệu lực.
Community **đọc** (qua cổng `HostBookReader`): hàng đang giữ, giá vốn bình quân, giá đã ghi nhận, điểm uy tín — để gợi ý dưới bài và cho chatbot; **chỉ chủ quản**. Community **ghi** vào SHT chỉ một chỗ: Lưu báo giá. SHT giữ nguyên nghiệp vụ.

## 10. Thông báo (R44; lát C9)
Chỉ trong app (chuông kit `notify.enqueue`), không Zalo/SMS/email. Bấm thông báo mở đúng chỗ (bài với bình luận đã mở, hoặc form Lưu báo giá). Mỗi người bật/tắt từng loại ở Cài đặt (bảng tuỳ chọn trong community).
| Sự kiện | Ai nhận | Mặc định |
|---|---|---|
| Có bình luận trên bài của mình | người đăng | Bật |
| Có người trả lời bình luận của mình | người bình luận | Bật |
| NCC đăng bài Cần bán mới | chủ quản | Bật |
| Người mua đăng bài Cần mua mới | chủ quản | Bật |
| Bài Cần mua khớp sản phẩm đang có | chủ quản | Bật |
| NCC sửa giá trên bài đã lưu báo giá | chủ quản | Bật |
| Bài sắp tự hết hạn (3 ngày) | người đăng | Bật |
| Tổng hợp hằng ngày 8:00 (bài mới, Cần bán chưa lưu) | chủ quản | Tắt, bật được (COULD) |
Gộp C9/fix-review: chuông phát **sau commit** (`communityEvents.emit*` mở tx hệ thống riêng; lỗi phát chỉ log `community-notify-failed`). Chuông bình luận: chủ quản còn quyền gói, đối tác thuộc công ty còn hiệu lực; vòng nhắc hết hạn lọc tương tự. Migration community `0003` (notify).
Nhắc "đối tác chưa đăng nhập 7 ngày" cho Admin: COULD (Câu 8).

## 11. Chatbot (R42, R43; lát C10)
- **Chủ quản**: tool community trên cùng trợ lý `assistant` (một trợ lý chung), surface `community` + dock; nút nổi mọi trang, biết ngữ cảnh trang (bài/SP đang xem). Việc: tra giá ("Giá chữ ký số USB Token?": liệt kê NCC, giá, nguồn Đã mua/Báo giá/Giá thị trường, ngày, uy tín); so sánh (cùng đơn vị, ghi rõ VAT); lưu báo giá (GĐ1 chỉ **dán văn bản Zalo** ⇒ bóc tách ⇒ mở form điền sẵn; ảnh/PDF = GĐ2, Câu 4); tóm tắt ("Hôm nay có gì mới?"); tìm đối tác theo nhóm hàng/khu vực/uy tín.
- Quy tắc chung: mọi con số có nguồn + ngày; không có dữ liệu ⇒ "chưa có giá", không đoán; bỏ giá hết hạn/gỡ; chỉ soạn, lưu giá/đăng bài luôn cần người bấm xác nhận; câu hỏi ngoài phạm vi chuyển cho chủ quản; bóc tách không chắc ⇒ đánh dấu trường chưa chắc trong form.
- **Đối tác: không có chatbot ở GĐ1** (Câu 5; C2 chặn). Thiết kế GĐ2: đăng bài bằng lời, hỏi "bài của tôi có ai hỏi chưa?", không bao giờ nói về đối tác khác / giá vốn / giá đã lưu / SP & Giá.

## 12. Ngoài phạm vi GĐ1 (R14, ghi để khỏi nhầm)
Mời qua SĐT/email/link; kết nối trực tiếp trả phí; nhiều chủ quản; thu phí thuê bao / gói AI theo lượng; hỏi giá nhiều NCC cùng lúc; gửi báo giá cho khách; tự quản lý thành viên của công ty đối tác; lưu giá từ ảnh/PDF; chatbot đối tác; tự ghép tên SP; giao hàng/hoá đơn (quy trình của chủ quản). Ngành GĐ1: chữ ký số + vật tư đóng gói (seed trên tenant `demo`).

## 13. Bề mặt phải chặn user ngoài (C2, mỗi dòng một int)
Gộp C2: tường lửa hub-api trả 403 `FORBIDDEN` ngoài `/pack/community*` và `/notifications`; admin-api cho đối tác chỉ: hồ sơ, đổi mật khẩu, đăng xuất, mã SSO, app/portal của mình; `/directory`, `GET /pack/<k>/members`, người được giao HĐ không liệt kê user ngoài; `GET /me/apps` + `/me/portal` của đối tác chỉ Community, `chat=false`; GUC `app.user_kind` trong `withPackScope`; contracts 0067 policy `ext_deny`; admin 0029 trigger. Bảng contracts mới sau 0067 phải có policy `ext_deny`. Danh sách:
pack guard (chỉ gói trong `EXTERNAL_PACKS={community}`, bỏ qua Group) · `chat-gate` (không Chat App) · agent grants `tenant` + agent mặc định/dự phòng · `/directory` · kit members/pickers · portal/app catalog + `default_app` · admin-web/admin-api (chỉ `/me`, đổi mật khẩu) · RLS `contracts` phòng thủ (`kind=external` ⇒ 0 hàng) · quota/usage tính vào tenant chủ quản (ghi nhận, không chặn).

## Chưa rõ
1. Nhãn "đã hết hạn" cho giá **thay** vs **hết hạn** cùng lúc: mặc định đề xuất "Đã thay" thắng.
2. Thông báo cho "chỉ NCC": mặc định hợp lệ (D2).
3. Đối tác thấy bài của mình khi chủ quản ẩn? Xem `hien-thi.md` Chưa rõ #1.
4. Tên công ty "khác" để che: chỉ `external_orgs` hay cả danh sách đối tác SHT? (C4 chưa chốt).
5. **SSO login-CSRF nonce:** luồng `/sso` chưa có nonce chống login-CSRF (review security cuối đợt; chưa làm).
6. **C11b vision:** kiểm logo/tên/SĐT trên ảnh NCC chờ `ai-client` hỗ trợ ảnh (vision); chưa làm.
7. **HD-NFR-01:** facets danh sách đo 52–54 ms so với ngưỡng 50 ms (ngoài ngân sách nhẹ).
8. **Host community:** tên miền/DNS/TLS chưa có; `APP_URL_COMMUNITY` đặt khi deploy.
9. **Hưng Thịnh:** ánh xạ `party_key` cho đối tác Hưng Thịnh chưa được xác nhận.
10. Mở lại công ty đã vô hiệu có (C2); tự quản lý thành viên đối tác = GĐ2. Điều hướng "mở SHT" từ community-web sang contracts-web (phiên) chưa chốt. Mockup Community của người dùng chưa có.

## CR-118 · Delta gộp 2026-11-04 (đợt cr118-r1)
Mục dưới đây thắng nội dung cũ cùng chủ đề ở trên (lát: cr118-spec, cr118-auth, cr118-community-module, cr118-community-files).

#### Yêu cầu: COM-FR-31 Routing feed/profile theo đường dẫn (thay hash) (nguồn: cr118-spec)
Community chạy như module của web gộp `workspace-web`: Bảng tin `/community`, hồ sơ `/community/profile/<orgId>/<section>`, Cài đặt chung là dialog mở bằng `/community?settings=1`; đóng dialog giữ route nền. Link cũ dạng hash được ánh xạ một lần: `#/feed`→`/community`, `#/profile/<o>/<s>`→`/community/profile/<o>/<s>`, `#/settings`→`/community?settings=1`.
- Kịch bản: khi mở link cũ `#/profile/<org>/<section>` thì vào đúng `/community/profile/<org>/<section>` [test: thủ công — unit legacy-hash + e2e ở lát cr118-community-module]
- Kịch bản: khi chuyển giữa Community và Sổ Hợp Tác trong sidebar thì không tải lại trang (dấu `window` còn nguyên) [test: thủ công — e2e unified-nav ở lát cr118-e2e]

#### Yêu cầu: COM-FR-43 Link sang Sổ Hợp Tác là link trong app, cách ly đối tác bằng route + chunk (nguồn: cr118-spec)
4 link SHT là điều hướng nội bộ tới đường dẫn gốc của contracts (`/overview`, `/contracts/$id`, `/partners`, `/products`), không còn deep-link `?sec=` sang web khác. Đối tác: DOM không có nhóm SHT, gõ `/contracts` ⇒ về `/community`, 0 request tới chunk contracts và 0 lời gọi `/pack/contracts/*`; server `external-deny` giữ nguyên.
- Kịch bản: khi chủ quản bấm link SHT trong Community thì điều hướng trong cùng app, không đổi host [test: thủ công — e2e unified-nav ở lát cr118-e2e]
- Kịch bản: khi đối tác gõ `/contracts` thì về `/community` và không tải chunk contracts [test: thủ công — e2e partner-isolation ở lát cr118-e2e]

#### Yêu cầu: Đăng nhập Community nằm trong web gộp (nguồn: cr118-spec)
Login gộp (form contracts + đổi mật khẩu bắt buộc lần đầu + TOTP) thay màn đăng nhập riêng của community-web; path `/community*` không tự dội sang AI System (đối tác không có chat-web); path SHT giữ dội như nay. `community.<d>/*` trả 301 về `app.<d>/community`.
- Kịch bản: khi đối tác lần đầu đăng nhập thì buộc đổi mật khẩu rồi vào `/community` [test: thủ công — unit login outcome + e2e ở lát cr118-auth]

#### Đã bỏ: COM-FR-44 SSO hand-off Community → Sổ Hợp Tác (nguồn: cr118-spec)
Lý do: cùng một web và một phiên `contracts` nên không còn hand-off giữa hai app; xoá `contracts-link.ts`, `api/session.ts`, `api/auth.ts` phía community-web. Endpoint `/auth/sso/code` + `/sso` giữ cho admin-web/chat-web vào app (catalog `community`: url `https://app.<d>/community`, `sso=false`).

#### Yêu cầu: Đăng nhập Community nằm trong web gộp (nguồn: cr118-auth)
Login gộp của `workspace-web` (`platform/auth`) có ba bước: mật khẩu → đổi mật khẩu bắt buộc (lần đầu) → mã TOTP (khi đã bật 2FA), rồi
vào home theo quyền: đối tác → `/community`, người có Sổ Hợp Tác → `/overview` (hoặc `next` nội bộ nếu được mở). Path `/community*`
không tự dội sang AI System; path SHT giữ dội như nay. Đối tác gõ path SHT ⇒ về `/community`, không render trang SHT.
- Kịch bản: khi đối tác lần đầu đăng nhập thì buộc đổi mật khẩu rồi vào `/community` [test: e2e/workspace-web/auth.ss.ts » đối tác lần đầu: buộc đổi mật khẩu rồi vào /community, gõ /overview về /community]
- Kịch bản: khi đăng nhập TOTP với X-App contracts thì cookie là `ai_rt_contracts` [test: apps/admin-api/src/modules/auth/auth.unified-web-totp.int.test.ts » TOTP: login ⇒ totp_required (chưa cookie) ⇒ verify ⇒ cookie ai_rt_contracts]
- Kịch bản: khi trả lời đăng nhập là `totp_required` thì hiện bước nhập mã, mã đúng thì vào home theo quyền [test: apps/workspace-web/src/platform/auth/domain/login-machine.test.ts » password → change → TOTP → home theo vai]
- Kịch bản: khi người dùng đã bật 2FA đăng nhập web gộp thì phải nhập mã TOTP mới có phiên `contracts` [test: e2e/workspace-web/auth.ss.ts » TOTP: đăng nhập phải qua bước mã]
- Kịch bản: khi chưa có phiên mà mở `/community` thì vào `/login` của web gộp, không dội sang AI System [test: apps/workspace-web/src/platform/auth/domain/login-machine.test.ts » bouncesToSso]
- Kịch bản: khi thành viên SHT đăng nhập thì vào `/overview` [test: e2e/workspace-web/auth.ss.ts » thành viên SHT: đăng nhập vào /overview, đăng xuất xoá phiên]

#### Yêu cầu: COM-FR-31 Routing feed/profile theo đường dẫn `/community/*` (thay hash) (nguồn: cr118-community-module)
Module Community khai báo route dưới `/community/*` dạng dữ liệu (manifest) và ánh xạ hash cũ bằng hàm thuần `mapLegacyHash`: `#/feed`→`/community`, `#/profile/<o>/<s>`→`/community/profile/<o>/<s>`, `#/settings`→`/community?settings=1`. Module chỉ nói chuyện với host qua cổng `RouterPort`; không đọc `location`.
- Kịch bản: khi hash cũ `#/profile/<org>/<section>` thì `mapLegacyHash` trả `/community/profile/<org>/<section>` và `parsePath` đọc lại đúng route [test: thủ công — test đã đổi tên/gộp sau lát, xem lịch sử git]
- Kịch bản: khi `#/settings` thì ra `/community?settings=1` (Bảng tin + hộp thoại Cài đặt) [test: thủ công — test đã đổi tên/gộp sau lát, xem lịch sử git]
- Kịch bản: khi dựng cây route cho router của host thì mỗi route con Community được tạo đúng một lần dưới route cha, trang tải lười [test: thủ công — test đã đổi tên/gộp sau lát, xem lịch sử git]

#### Yêu cầu: Đính kèm tệp vào bài (CR-118 §11.1) (nguồn: cr118-community-files)
Người đăng tải tệp lên `POST /pack/community/files` (thân thô, header `X-Filename`), nhận `CommunityFile {id,name,mime,size}`, rồi
gửi bài với media `{kind:"file", fileId}`. Loại/trần theo cấu hình upload hiện có; nội dung phải khớp đuôi.
- Kịch bản: khi tải PDF thật thì 201, `mime` theo nội dung, tên đã làm sạch [test: apps/hub-api/src/modules/packs/community/adapters/community-files.int.test.ts » [CR-118] PDF thật ⇒ 201 {id,name,mime,size}; mime theo nội dung]
- Kịch bản: khi exe/html đội lốt .pdf, html đội lốt .txt hoặc đuôi lạ thì 415 [test: apps/hub-api/src/modules/packs/community/adapters/community-files.int.test.ts » [CR-118] exe/html đội lốt .pdf, html đội lốt .txt, đuôi lạ ⇒ 415]
- Kịch bản: khi tệp vượt `ATTACH_MAX_BYTES` thì 413; thiếu tên thì 400 [test: apps/hub-api/src/modules/packs/community/adapters/community-files.int.test.ts » [CR-118] quá ATTACH_MAX_BYTES ⇒ 413; thiếu tên ⇒ 400]
- Kịch bản: khi đăng bài kèm tệp của mình thì media mang fileId/name/size/mime; tệp của người khác hoặc thiếu fileId thì 400 [test: apps/hub-api/src/modules/packs/community/adapters/community-files.int.test.ts » [CR-118] media kind=file mang fileId/name/size/mime; dùng fileId của người khác ⇒ 400]
- Kịch bản: khi sniff tên/nội dung thì đội lốt, markup, file chạy được bị chặn [test: apps/hub-api/src/modules/packs/community/domain/file.rules.test.ts » đội lốt / chạy được / markup / đuôi lạ / rỗng ⇒ null]


## Delta gộp 2026-11-09 (đợt cr125-wave)
Mục dưới thắng nội dung cũ cùng chủ đề ở trên (lát: cr121-f4-review-mediums).

#### Yêu cầu: Admin công ty khác không xem/quyết được hàng đợi duyệt, yêu cầu tham gia, báo cáo (nguồn: cr121-f4-review-mediums)
Người gọi thuộc công ty B (kể cả admin đủ quyền gói) không thấy hàng của công ty A trong hàng đợi/danh sách và không quyết được (403/404); dữ liệu công ty A không đổi.
- Kịch bản: khi admin công ty B quyết bài/yêu cầu tham gia/báo cáo của công ty A thì 403 hoặc 404 và dữ liệu A giữ nguyên [test: apps/hub-api/src/modules/packs/community/adapters/community.cross-tenant.int.test.ts » admin công ty B: không thấy hàng đợi của A, quyết bài/yêu cầu tham gia/báo cáo của A ⇒ 403/404 và dữ liệu A không đổi]
## CR-118/120/121 · Delta gộp 2026-11-09 (đợt cr125-wave)
Mục dưới thắng nội dung cũ cùng chủ đề ở trên. Kịch bản/test: `docs/specs/<lát>/tasks.md`.

### Trần lượt tải tệp bài (cr118-files-quota)
`POST /pack/community/files` giữ một lượt trước khi đọc thân: vượt trần tenant/ngày, toàn hệ thống/ngày hoặc người/phút ⇒ 429 `UPLOAD_QUOTA` `{scope, limit, resets_at}`; tải hỏng sau khi giữ lượt được hoàn; tenant khác không bị ảnh hưởng. Chưa làm: web map 429/503 `UPLOAD_QUOTA_UNAVAILABLE` thành thông báo; Admin "Đặt lại hôm nay" chưa tính khoá `q:community:`.

### Community trong web gộp (cr118-shell)
- COM-FR-43: Community chạy dưới `/community/*` của web gộp; mục Community ở sidebar chỉ hiện khi `/pack/me` bật module `community`; link Sổ Hợp Tác là điều hướng nội bộ (không SSO). Đối tác (contracts tắt) chỉ thấy Community, gõ đường dẫn Sổ Hợp Tác thì về `/community`. Route Community tải lười (chunk riêng); hash cũ `/community#/profile/<o>/<s>` chuyển về `/community/profile/<o>/<s>`.
- COM-FR-27: ô đăng bản tin thu gọn/mở, trạng thái nhớ theo người dùng (storage bị chặn không gây lỗi); nút Ảnh và Video gộp thành "Đính kèm" nhận nhiều tệp lên FileBox, hiện thẻ tệp có Tải về; lỗi 413/415/503 có thông điệp riêng.
- COM-FR-41: mục Sổ Hợp Tác nằm trong dialog Cài đặt Community, chỉ khi contracts bật và có quyền; không đổi URL ngoài `?settings=`; đối tác không có nhóm này trong DOM.
- Web hợp nhất (i18n một instance, CSS không rò): xem `docs/current/web/web-hop-nhat.md`.

### Ba luồng Community (cr120-community-flows, cr120-review-fixes, cr120-community-flow-ui)
- **Duyệt bài trước khi đăng** (khe `community.post-moderation`, opt-in): chỉ bật khi platform admin gán quy trình cho khe; bỏ gán ⇒ tắt và hub không cấp lại (backfill 0094 gỡ luật tự cấp, giữ luật admin sửa; gán khi đủ 50 luật ⇒ 409 `ROUTING_RULES_FULL`). Bài mới ở trạng thái chờ, chỉ người đăng và chủ quản thấy; agent sàng lọc chạy nền: sạch ⇒ đăng ngay; gắn cờ/lỗi/sai hình ⇒ vào hàng đợi Admin chủ quản (duyệt/từ chối, một lần); quá 2 phút chưa xong coi như lỗi. Từ chối ⇒ không lên bảng tin, tác giả vẫn thấy trạng thái và lý do. Tác giả sửa tiêu đề/nội dung/tệp bài đã duyệt hoặc đang chờ ⇒ mở lại lượt với task mới, bỏ kết quả sàng lọc cũ, quyết định theo task cũ bị 409; sửa không đổi nội dung thì giữ. Đối tác không tự đặt approved (trigger `posts_moderation_guard`). Tenant chưa gán khe: bài đăng như cũ.
- **Đối tác xin tham gia** (khe `community.partner-join`): người công ty đối tác gửi form (công ty, liên hệ, email, lý do, nhãn); mỗi công ty một yêu cầu chờ (trùng 409). Tenant admin duyệt ⇒ liên kết đối tác với nhãn đã xin; từ chối ⇒ không liên kết, được gửi lại. Chủ quản không gửi form; thành viên thường không xem danh sách.
- **Báo cáo vi phạm** (khe `community.report`): người xem thấy bài báo cáo được (mỗi người một lần mỗi bài, trùng 409). Agent phân loại (loại, mức) chạy nền; lỗi ⇒ vẫn xử lý tay. Admin chủ quản chọn ẩn bài / cảnh báo / bỏ qua, một lần (ẩn và ghi quyết định cùng thao tác). Đối tác chỉ xem báo cáo của mình.
- `join_requests` và `reports` có RLS chặn chéo tenant.
- UI: Hàng chờ duyệt bài (duyệt/từ chối kèm lý do; người khác đã xử lý ⇒ 409, báo và làm mới), trạng thái duyệt + lý do + gợi ý sửa trên "Bài đăng của tôi", form xin tham gia, báo cáo từ menu ⋯. Mục menu chỉ hiện đúng vai và khi khe bật.
- Menu hàng việc (cr121-c7): Duyệt bài, Yêu cầu tham gia, Báo cáo vi phạm hiện badge số hàng chờ (0 ẩn, >99 hiện "99+"), server tính cùng lần gọi quyền menu, chỉ cho người duyệt trong công ty của họ; tải lại khi quay lại tab và sau mỗi thao tác duyệt.
- Flow engine hiển thị bước `agent` và chiếu 3 khe sang FlowView: xem `docs/current/engine/flow-engine.md`.

### Thanh trái theo đích điều hướng (cr121-c8-nav-flash)
Ngay lúc bấm menu (trang đích còn tải lười), thanh trái chỉ sáng mục đích và khe tìm của thanh trên đổi theo module đích (Sổ Hợp Tác để trống). Mọi chỗ của khung đọc đường dẫn đích từ MỘT nguồn (lịch sử router), không từ route đã commit.

### Dữ liệu mẫu dev/test (seed-refresh)
Máy dev/test dựng mới có sẵn: chủ quản là owner gói, thương hiệu công ty (tên/tên ứng dụng/màu), đối tác + bài mẫu có đính kèm (tab "Ảnh & tệp" không rỗng), URL catalog điền sẵn. Không seed khi `appEnv=production` hoặc thiếu `HUB_SEED_FIXTURES`; seed cộng đồng demo chạy lại không trùng, liên hệ bị che, mật khẩu dev chỉ ở file.
## CR-118 · Delta gộp 2026-11-09 (đợt cr125-wave)

#### Yêu cầu: Dọn tệp đính kèm không dùng (nguồn: cr118-r2-server)
Vòng nền Community xoá tệp không nằm trên bài nào sau 24 h (gồm tệp của bài đã xoá): xoá byte FileBox rồi mới xoá hàng; xoá byte lỗi ⇒ giữ hàng (đã đánh dấu, không tải/gắn được) để lượt sau làm lại. Lô ≤ limit, số câu SQL cố định mỗi lô, chạy lại không đổi kết quả; tệp < 24 h hoặc đang gắn được giữ. Gắn tệp và vòng dọn không cùng thắng: đã claim rồi gắn ⇒ 400; đang gắn (tx ghi bài khoá hàng `FOR KEY SHARE`) ⇒ claim bỏ qua. User không xoá cứng được tệp (RLS). Code: `packs/community/adapters/community-files-sweep`.

## CR-130 · Bảng tin trong gói Sổ Hợp Tác (ADR-0044; gộp 2026-11-12, đợt cr132) — THẮNG mục 2 (vai), 4 (video) và 6 (Nhắn riêng) ở trên
Nguồn: cr130-p3a/p3b/p3c, fix-join-admin, fix-j2-partners, cr129-media. Phía quản trị nền tảng: [admin/bang-tin-add-on.md](../admin/bang-tin-add-on.md).

#### Yêu cầu: Quyền theo gói Sổ Hợp Tác, không quyền riêng
Mặt `/pack/community/*` bật khi công ty có gói Sổ Hợp Tác và add-on `contracts-community` (mặc định tắt; chỉ admin nền tảng bật; chưa bật ⇒ `/community` nói «Bảng tin chưa được bật cho công ty — liên hệ quản trị nền tảng»). Mọi nhân viên có quyền gói SHT xem/đăng/bình luận, ẩn bài của đối tác; người đăng bài và quản trị Sổ Hợp Tác ẩn được bình luận trên bài đó (CR-191, BR-191-12; fix-int-red-1203). Mọi nhân viên nội bộ là thành viên chủ quản. Đối tác dùng đúng mặt Bảng tin (đọc, bình luận, đăng), không có quyền `contracts`, không vào `/pack/contracts/*`.
- Kịch bản: chỉ có quyền Sửa SHT ⇒ đăng bài được, thấy hàng báo cáo [test: apps/hub-api/src/modules/packs/community/adapters/community.surface-access.int.test.ts » nội bộ chỉ có contracts-write]
- Kịch bản: đối tác đọc/bình luận được, không vào hàng duyệt [test: apps/hub-api/src/modules/packs/community/adapters/community.surface-access.int.test.ts » đối tác: đọc + bình luận]
- Kịch bản: ẩn bình luận là chủ bài hoặc quản trị Sổ Hợp Tác; đối tác ⇒ 404, công ty khác ⇒ 403 [test: apps/hub-api/src/modules/packs/community/adapters/community.surface-access.int.test.ts » ẩn bình luận = chủ bài hoặc quản trị Sổ Hợp Tác]
- Kịch bản: add-on tắt ⇒ 403 PACK_DISABLED cho cả nhân viên và đối tác [test: apps/hub-api/src/modules/packs/community/adapters/community.surface-access.int.test.ts » add-on contracts-community tắt]
- Kịch bản: đối tác không có quyền gói SHT, mặt community không có admin [test: apps/hub-api/src/modules/packs/kit/adapters/external-access.test.ts » ADR-0044 · đối tác]
- Kịch bản: đối tác gọi `/pack/contracts/*` ⇒ 403 [test: apps/hub-api/src/modules/packs/kit/adapters/external-deny.int.test.ts » mọi bề mặt ngoài gói]
- Kịch bản: chủ quản dùng dữ liệu mẫu ⇒ cả hai nhân viên là thành viên và vào được SHT [test: apps/workspace-web/src/modules/community/domain/logic.test.ts » audience]

#### Yêu cầu: Không còn feature/Group `community-*`
DB không còn feature `community-read|write|admin` và Group `community-owner|editor|viewer`; công ty đang có Bảng tin giữ add-on; danh mục app Cộng đồng đòi add-on này; seed/dev demo gán nhóm `contracts-*` và bật add-on; mẫu duyệt bài dùng nhóm `contracts-admin` khớp chủ gói `contracts-owner`.
- Kịch bản: seed demo có add-on và nhóm `contracts-owner/editor` [test: tools/scripts/src/seed-community-demo.int.test.ts » com-c12 · seed-community-demo]
- Kịch bản: seed fixture chỉ có Group `contracts-*` [test: apps/hub-api/src/modules/seed/seed.tenant-fixtures.int.test.ts » seed.tenant-fixtures]
- Kịch bản: mẫu duyệt bài khớp nhóm chủ gói [test: apps/hub-api/src/modules/processes/library/flow-templates.community.test.ts » công ty chỉ có nhóm chủ gói]
- Kịch bản: nhân viên nội bộ mở hàng đợi duyệt bài/báo cáo được xem [test: apps/hub-api/src/modules/packs/community/adapters/community.flows.int.test.ts » khe community.post-moderation]
- Kịch bản: khe duyệt bài gán được theo add-on [test: apps/hub-api/src/modules/processes/library/slot-assigned.int.test.ts » slotAssigned]

#### Yêu cầu: Duyệt đơn xin tham gia cần quyền QUẢN TRỊ Sổ Hợp Tác (chốt B 2026-11-12)
Duyệt đơn ghi hồ sơ đối tác ở SHT nên chỉ quản trị SHT xem danh sách và duyệt; nhân viên chỉ có quyền Sửa không thấy đơn, không có mục menu (`joinReview=false`), nhận 403 khi quyết. Ẩn bài/báo cáo đối tác, đăng bài, bình luận vẫn cho mọi nhân viên nội bộ.
- Kịch bản: quyền Sửa xem/quyết đơn ⇒ 403; quản trị duyệt được và liên kết công ty đối tác [test: apps/hub-api/src/modules/packs/community/adapters/community.flows.int.test.ts » khe community.partner-join]
- Kịch bản: menu không có mục đơn tham gia với quyền Sửa [test: apps/hub-api/src/modules/packs/community/adapters/community.flows-nav.int.test.ts » GET /flows/nav]

#### Yêu cầu: «Gắn với đối tác có sẵn» chọn từ sổ đối tác
Liệt kê sổ đối tác SHT mà người duyệt được thấy (`GET /pack/contracts/partners/search`), gồm đối tác nhập tay chưa có HĐ; không lấy từ bảng điểm uy tín.
- Kịch bản: đối tác nhập tay chưa có HĐ có trong sổ của người thêm, không có trong bảng điểm [test: apps/hub-api/src/modules/packs/contracts/adapters/partner-book-list.int.test.ts » «Chọn đối tác»]

#### Yêu cầu: Đính kèm chỉ nhận ảnh và tài liệu; lỗi 415 nói rõ định dạng
Bài không nhận video (đã bỏ khỏi §4); tệp sai định dạng báo «Chỉ nhận: PDF, PNG, JPG, …» theo danh sách hệ thống.
- Kịch bản: sai định dạng ⇒ liệt kê định dạng nhận được, không có video [test: apps/workspace-web/src/modules/community/domain/media.test.ts » 415 nêu định dạng]

#### Yêu cầu: Bình luận thường, không còn bước «Nhắn riêng» (CR-129)
Chủ bài và đối tác bình luận trực tiếp; @ nhắc NGƯỜI (xem dưới, CR-186; không còn nhắc công ty); ai thấy bình luận: chủ bài, người viết, người được tag, bạn bè của người viết (RLS).
CR-186 (nguồn: cr186-comment-mention): «@» trong ô bình luận (hoặc nút «Nhắc tên») mở CHUNG hộp «Nhắc tên» của ô đăng bài và nhắc NGƯỜI: gửi `mentionUserIds` (≤ 10), chỉ người thấy được bài (đối tác: chỉ đồng nghiệp công ty mình), ngoài tập ⇒ 422 `MENTION_USER_NOT_ALLOWED`. Người được nhắc nhận chuông «X nhắc bạn trong một bình luận» trỏ đúng bình luận; người viết không nhận. Không còn gợi ý nhắc công ty (`GET /posts/:id/mentionables` bỏ); bình luận cũ nhắc công ty vẫn hiện như cũ (chỉ đọc).
CR-186 (nguồn: cr186-mention-store): Bình luận lưu danh sách NGƯỜI được nhắc (`mention_people`, chụp tên lúc nhắc) và trả `mentionedUsers` như bài đăng; đối tác chỉ nhận người chủ quản hoặc công ty mình. Bình luận hiển thị «Nhắc: …» và «@Tên» tô đậm. Sửa chữ bình luận giữ lời nhắc và không gửi lại chuông. Bình luận cũ (không có danh sách) hiện như cũ.
- Kịch bản: chủ bài bình luận không cần bước ẩn nào [test: e2e/community-web/cr129-mention.cs.ts » M1]
- Kịch bản: khi chủ quản khác người tạo bài nhắc người thấy được bài thì 201 và người đó nhận chuông trỏ đúng bình luận [test: apps/hub-api/src/modules/packs/community/adapters/post-mention.int.test.ts » N2 · chủ quản KHÁC người tạo bài nhắc người thấy được bài ⇒ 201, người đó nhận chuông trỏ đúng bình luận, người viết không nhận]
- Kịch bản: khi nhắc người ngoài quyền xem bài thì 422 và không ghi bình luận, không chuông [test: apps/hub-api/src/modules/packs/community/adapters/post-mention.int.test.ts » người NGOÀI quyền xem bài (khách mua, bài chỉ cho NCC) ⇒ 422 MENTION_USER_NOT_ALLOWED, không ghi bình luận, không chuông, người tenant khác ⇒ 422]
- Kịch bản: khi gõ «@» ở ô bình luận thì mở hộp «Nhắc tên» có lọc nhóm + tìm, chọn người thì «@Tên» vào chữ [test: e2e/community-web/cr186-comment-mention.cm.ts » gõ «@» ở ô bình luận ⇒ danh sách thả tại chỗ] ⚠ Chưa rõ: hộp «Nhắc tên» (community/nghiep-vu.md:264) hay danh sách thả tại chỗ (e2e cr186-comment-mention.cm.ts:5) ⚠ Thiếu test: lọc nhóm trong hộp ở ô bình luận (e2e chỉ kiểm danh sách thả, chọn, gửi)
- Kịch bản: khi chủ quản nhắc người thì chủ quản thấy đủ, đối tác chỉ thấy chủ quản và công ty mình, sửa chữ giữ lời nhắc và không chuông mới [test: apps/hub-api/src/modules/packs/community/adapters/post-mention.int.test.ts » lưu + đọc: người được nhắc theo bình luận, che theo người xem (đối tác chỉ thấy chủ quản + công ty mình), sửa chữ giữ lời nhắc, không chuông mới, bình luận cũ không có trường]
- Kịch bản: khi bình luận có người được nhắc thì hiện «Nhắc: …» và «@Tên» tô đậm [test: e2e/community-web/cr186-mention-store.cm.ts » bình luận có người được nhắc hiện dòng «Nhắc: …» và «@Tên» tô đậm, bình luận cũ không có dòng này]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d1) — lát: cr143-ux-fixes, cr145-post-mention

#### Yêu cầu: Màn «Yêu cầu tham gia» và «Báo cáo vi phạm» của quản trị không có đoạn mô tả đầu trang (nguồn: cr143-ux-fixes)
- Kịch bản: khi quản trị mở hai màn này thì chỉ thấy tiêu đề, còn đối tác vẫn thấy hướng dẫn gửi yêu cầu [test: packages/i18n/src/cr143-copy.test.ts » Bảng tin quản trị bỏ mô tả đầu trang, giữ hướng dẫn cho đối tác]

#### Yêu cầu: Chủ quản mặc định đăng loại «Thông báo» (nguồn: cr145-post-mention)
⚠ Đã đổi tiếp (cr191-composer-audience, đã gộp): ô soạn bài là hộp «Viết bài…» (loại mặc định vẫn theo vai); xem `ai-thay-bai-ket-noi.md`. cr186-composer đã gộp (hien-thi.md).
- Kịch bản: khi chủ quản mở ô soạn bài thì loại bài mặc định là «Thông báo», còn đối tác thì là loại đầu tiên công ty được phép đăng [test: apps/workspace-web/src/modules/community/domain/post-mention.test.ts » chủ quản (được đăng «Thông báo») ⇒ note]

#### Yêu cầu: Nhắc tên người trong bài đăng, chỉ người xem được bài (nguồn: cr145-post-mention)
⚠ Đã đổi tiếp (cr186-comment-mention, cr186-mention-store, đã gộp): bình luận cũng nhắc NGƯỜI qua cùng hộp «Nhắc tên» và lưu `mention_people`; xem «Bình luận thường, không còn bước «Nhắn riêng»».
- Kịch bản: khi chủ quản đăng bài và nhắc người thuộc nhóm xem bài thì bài đăng được và người được nhắc nhận chuông, người đăng không nhận [test: apps/hub-api/src/modules/packs/community/adapters/post-mention.int.test.ts » chủ quản nhắc người thấy được bài ⇒ 201]
- Kịch bản: khi nhắc người của công ty không thuộc nhóm xem bài thì bị từ chối 422 và bài không được tạo [test: apps/hub-api/src/modules/packs/community/adapters/post-mention.int.test.ts » nhắc người của công ty KHÔNG thuộc nhóm người xem bài ⇒ 422 MENTION_USER_NOT_ALLOWED]
- Kịch bản: khi đối tác nhắc người thì chỉ nhắc được đồng nghiệp công ty mình [test: apps/hub-api/src/modules/packs/community/adapters/post-mention.int.test.ts » đối tác chỉ nhắc đồng nghiệp công ty mình: nhắc chủ quản]
- Kịch bản: khi người công ty khác hoặc tenant khác đọc danh sách người được nhắc thì không thấy [test: apps/hub-api/src/modules/packs/community/adapters/post-mention.int.test.ts » RLS post_mentions: người công ty khác]
- Kịch bản: khi người dùng tìm người để nhắc thì chỉ thấy người trong phạm vi được phép [test: apps/hub-api/src/modules/packs/community/adapters/post-mention.int.test.ts » gợi ý người: chủ quản thấy chủ quản]

#### Yêu cầu: Chuông «X nhắc bạn trong một bài» (nguồn: cr145-post-mention)
- Kịch bản: khi sửa bài thêm người mới thì chỉ người mới nhận chuông [test: apps/hub-api/src/modules/packs/community/adapters/post-mention.int.test.ts » sửa bài thêm người mới ⇒ chỉ người MỚI nhận chuông]
- Kịch bản: khi bài chờ duyệt thì chưa báo, được duyệt mới báo và người đăng không nhận [test: apps/hub-api/src/modules/packs/community/adapters/post-mention.int.test.ts » bài chờ duyệt: chưa báo]
- Kịch bản: khi chuông được gửi thì chữ là «X nhắc bạn trong một bài» và bấm mở đúng bài [test: apps/hub-api/src/modules/packs/community/domain/post-mention.rules.test.ts » không tiêu đề ⇒ «X nhắc bạn trong một bài»]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d2) — lát: cr147a-feed-ux, cr147c-mention-comments, fix-review-r1, fix-269-community-partners

#### Yêu cầu: Sửa bài thêm / bớt / thay tệp đính kèm (CR-147; mở rộng «Đính kèm tệp vào bài») (nguồn: cr147a-feed-ux)
Người đăng sửa bài được thêm tệp (cùng luật tải lên) và bỏ tệp; lưu thay toàn bộ danh sách. Tệp bị bỏ vào cơ chế dọn tệp không dùng.
- Kịch bản: khi sửa bài, bỏ một tệp, thêm một tệp, lưu thì thẻ tệp đổi theo [test: e2e/community-web/cr147-feed.cm.ts » sửa bài: bớt một tệp, thêm một tệp, lưu ⇒ thẻ tệp đổi theo]
- Kịch bản: khi PATCH có `media` thì thay toàn bộ, vắng `media` thì giữ nguyên [test: apps/workspace-web/src/modules/community/adapters/mock.test.ts » PATCH media thay toàn bộ]

#### Yêu cầu: Bảng tin trả kèm bình luận mới nhất và tổng số (nguồn: cr147c-mention-comments; số bình luận nay là 3 — CR-186)
⚠ Đã đổi tiếp (cr186-composer, đã gộp): số bình luận kèm bài là 3 (`post.sql.ts:122` `limit 3`), tổng số `comment_count` giữ (`feed-connected.sql.ts:59`); xem «Bảng tin trả kèm 3 bình luận mới nhất (CR-186…)» ở đợt d5 cuối file.
- Kịch bản: khi bấm Xem thêm thì tải bình luận cũ hơn theo trang [test: apps/hub-api/src/modules/packs/community/adapters/comments.routes.int.test.ts » GET /comments?dir=desc&before=<id>]

#### Yêu cầu: Gợi ý người Nhắc tên tải dần (nguồn: cr147c-mention-comments)
- Kịch bản: khi tải theo cursor thì ghép lại đủ danh sách, không lọt người ngoài phạm vi [test: apps/hub-api/src/modules/packs/community/adapters/post-mention.int.test.ts » CR-147c · tải dần theo cursor]

#### Yêu cầu: Thẻ người theo lô không lộ nhân viên chủ quản cho đối tác (nguồn: fix-review-r1)
`GET /people?ids=`: nhân viên thấy mọi người cùng công ty; đối tác chỉ thấy người cùng tổ chức đối tác của mình (cờ đối tác lấy từ DB, không tin token); công ty khác không bao giờ lọt vào.
- Kịch bản: khi đối tác xin thẻ của nhân viên chủ quản thì không lộ tên, chức vụ, phòng ban, avatar, chỉ thấy người cùng tổ chức [test: apps/hub-api/src/modules/people/people.int.test.ts » đối tác chỉ thấy thẻ người cùng tổ chức đối tác]

#### Yêu cầu: Ảnh đại diện tối đa 150 KB ở server (nguồn: fix-review-r1)
Client cắt vuông ≤ 256 px WebP trước khi gửi; server (zod và CHECK 0144) từ chối ảnh lớn hơn 150 KB.
- Kịch bản: khi gửi avatar 200 KB thì bị từ chối ở biên (422) [test: packages/contracts/src/people.test.ts » avatar 200 KB bị từ chối]
- Kịch bản: khi ghi thẳng avatar 200 KB vào DB thì CHECK chặn, 100 KB vẫn được [test: apps/hub-api/src/modules/people/people.int.test.ts » avatar 200 KB bị CHECK 0144 chặn]

#### Yêu cầu: Bình luận mốc `before` sai thì báo lỗi rõ (nguồn: fix-review-r1)
`GET /posts/:id/comments?dir=desc&before=<id>`: id không tồn tại hoặc không thấy được trên bài này ⇒ 400 `COMMENT_BEFORE_NOT_FOUND`, không trả danh sách rỗng.
- Kịch bản: khi `before` không có hoặc thuộc bài khác thì 400 đúng mã [test: apps/hub-api/src/modules/packs/community/adapters/comments.routes.int.test.ts » before không tồn tại]

#### Yêu cầu: Đổi ảnh bìa công ty ghi người đổi (nguồn: fix-review-r1)
`PUT /brand/cover` ghi `company_settings.updated_by` = chủ sở hữu vừa đổi.
- Kịch bản: khi chủ sở hữu đổi ảnh bìa thì người cập nhật là chính họ [test: apps/hub-api/src/modules/packs/contracts/company-cover.int.test.ts » ghi người đổi]

#### Yêu cầu: Danh sách đối tác cộng đồng chỉ đọc hồ sơ của công ty trong trang (nguồn: fix-269-community-partners)
- Kịch bản: khi xem trang 2 đối tác thì giống đoạn tương ứng của danh sách đầy đủ, tìm không khớp thì rỗng, tenant khác bị chặn [test: apps/hub-api/src/modules/packs/community/adapters/community.routes.int.test.ts » #269 · trang chỉ mang hồ sơ của công ty trong trang, q không khớp thì rỗng, tenant khác bị chặn]
- Kịch bản: khi lọc và cắt trang thì đối tác chỉ thấy công ty mình, tìm không phân biệt hoa thường [test: apps/hub-api/src/modules/packs/community/adapters/views.page.test.ts » đối tác chỉ thấy công ty mình]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d3) — lát: CR-161, CR-169

#### Yêu cầu: Công ty đã kết nối xem bài công khai của nhau (nguồn: CR-161, CR-169)
Ngoại lệ có chủ ý với «không kết nối trực tiếp giữa công ty»: người Toàn quyền của công ty đã kết nối (CR-161) xem được mọi bài chủ quản đang hiệu lực có người xem «tất cả» của công ty kia, bản đã che liên hệ, chỉ đọc; ngắt kết nối thì mất ngay.
Như CR-161 nhưng mọi nhân viên nội bộ có quyền Sổ Hợp Tác (không chỉ Toàn quyền) xem được, và xem trong «Tin nhắn» thay vì trang đối tác.
- Kịch bản: khi chưa hoặc đã ngắt kết nối thì xem bài bị 404 [test: apps/hub-api/src/modules/packs/community/adapters/connected-posts.int.test.ts; apps/hub-api/src/modules/packs/community/adapters/connected-posts.int.test.ts » ngắt kết nối ⇒ biến mất ở lần gọi kế; apps/hub-api/src/modules/packs/community/adapters/connected-posts.int.test.ts » công ty thứ ba / một chiều / bị chặn ⇒ không thấy gì] ⚠ Thiếu test: «xem bài bị 404»: route trực tiếp đã gỡ ở CR-191, test chỉ khẳng định bảng tin gộp trả rỗng
- Kịch bản: khi bài có số điện thoại thì công ty kết nối chỉ thấy bản đã che [test: apps/hub-api/src/modules/packs/community/adapters/connected-posts.int.test.ts; apps/hub-api/src/modules/packs/community/adapters/connected-posts.int.test.ts » che trường nội bộ]
- Kịch bản: khi nhân viên thường gọi xem bài công ty đã kết nối thì 200 bản đã che; user external thì 403 [test: apps/hub-api/src/modules/packs/community/adapters/connected-posts.int.test.ts » che trường nội bộ; apps/hub-api/src/modules/packs/community/adapters/connected-posts.int.test.ts » người dùng ngoài ⇒ 42501] ⚠ Thiếu test: mã HTTP ở route (200 cho nhân viên thường, 403 cho external); test hiện có chỉ kiểm tầng dữ liệu (bản che, 42501)

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d5) — lát: cr186-composer, fix-cr186-ui, cr186-comment-mention, cr186-mention-store

#### Yêu cầu: Hộp «Nhắc tên» lọc theo nhóm, tải dần (CR-186) (nguồn: cr186-composer)
Ngoài ô tìm tên, chủ quản có ô lọc nhóm «Tất cả · Nội bộ · Đối tác · Khách hàng» (`group` ở `GET /pack/community/mentionable-people`). Nội bộ = chủ quản; Đối tác = công ty có vai nhà cung cấp (hoặc chưa có vai); Khách hàng = công ty có vai mua. Lọc chỉ thu hẹp tập người xem được bài. Mỗi dòng: avatar, họ tên, công ty (nội bộ: «Nội bộ»), cao ≥ 44px; danh sách tải dần.
⚠ Đã đổi tiếp (cr191-composer-audience, đã gộp): ô đăng bài không còn nút «Nhắc tên» riêng; hộp này còn dùng cho «@» trong bình luận.
- Kịch bản: khi lọc nhóm thì chỉ người đúng nhóm, vẫn trong phạm vi người xem bài; group sai thì 400 [test: apps/hub-api/src/modules/packs/community/adapters/post-mention.int.test.ts » CR-186 · lọc nhóm: Nội bộ = chủ quản, Đối tác = công ty NCC, Khách hàng = công ty có vai mua, chỉ thu hẹp (không mở thêm quyền), group sai ⇒ 400]
- Kịch bản: khi chọn «Khách hàng» ở hộp Nhắc tên thì chỉ hiện người công ty khách hàng [test: apps/hub-api/src/modules/packs/community/adapters/post-mention.int.test.ts » Khách hàng = công ty có vai mua, chỉ thu hẹp] ⚠ Thiếu test: e2e giao diện ô lọc nhóm (e2e gốc đã gỡ)

#### Yêu cầu: Bảng tin trả kèm 3 bình luận mới nhất (CR-186, thay 2 của CR-147) (nguồn: cr186-composer, fix-cr186-ui)
`recentComments` = 3 bình luận mới nhất người xem được (cũ → mới); «Xem thêm» tải phần cũ hơn như CR-147.
Tổng số bình luận (`comment_count`) vẫn trả như CR-147.
Bổ sung (fix-cr186-ui): Thẻ bài có ≥ 1 bình luận hiển thị sẵn khối bình luận (3 bình luận mới nhất + «Xem thêm» nếu còn); bài chưa có bình luận gập, bấm «Bình luận» để mở ô viết. Bấm nút «Bình luận» ở bài đã mở sẵn thì gập lại.
- Kịch bản: khi lấy bảng tin thì mỗi bài có đúng 3 bình luận mới nhất người xem được, bình luận riêng tư không lộ [test: apps/hub-api/src/modules/packs/community/adapters/comments.routes.int.test.ts » CR-147c · bảng tin trả kèm 3 bình luận mới nhất + tổng số, tải dần phần cũ hơn]
- Kịch bản: khi bài có 4 bình luận thì hiện 3 + «Xem thêm 1 bình luận» [test: e2e/community-web/cr186-composer.cm.ts » 3 bình luận mới nhất: bài 4 bình luận hiện 3 + «Xem thêm 1 bình luận»]
- Kịch bản: khi mở Bảng tin thì bài p1 hiện sẵn 3 bình luận, bấm «Bình luận» thì gập [test: e2e/community-web/fix-cr186-ui.cm.ts » bài p1 (3 bình luận) hiện sẵn cả 3, nút «Bình luận» đang mở, bấm thì gập]
- Kịch bản: khi bài chưa có bình luận thì gập, bấm «Bình luận» mới hiện ô viết [test: e2e/community-web/fix-cr186-ui.cm.ts » bài chưa có bình luận vẫn gập, bấm «Bình luận» mới mở ô viết]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d6)

«Ai thấy bài» (mức «Chỉ nội bộ», chọn công ty), bảng tin gộp công ty đã kết nối, «@» trong thân bài, bình luận chéo công ty (cr191-audience-schema, cr191-feed-merge-rls, cr191-composer-audience, cr191-cross-comment): xem [ai-thay-bai-ket-noi.md](ai-thay-bai-ket-noi.md) (file này gần 400 dòng).
