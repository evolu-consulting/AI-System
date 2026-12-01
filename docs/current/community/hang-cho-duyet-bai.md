# hang cho duyet bai

Cập nhật: 2026-11-08 · Nguồn: CR-125.

## CR-125 · Delta gộp 2026-11-08 (đợt cr125-docs-sync)

#### Yêu cầu: Bài không kẹt "đang kiểm tra" khi flow không mở được lượt (nguồn: cr125-ux-s5-community-queue)
Cờ FLOW_TRIGGERS bật mà sự kiện `post.created` chốt không mở được lượt (chưa gán flow, thiếu nhóm duyệt, hết lượt thử) ⇒ bài chuyển ngay sang người duyệt với lý do "AI chưa kiểm được — chuyển người duyệt"; lượt AI treo quá 60 giây cũng vào hàng chờ.
- Kịch bản: sự kiện không mở được lượt ⇒ bài `mod_screen = error`, hàng chờ có Duyệt/Ẩn, gọi lại không đổi [test: apps/hub-api/src/modules/packs/community-flow-events.int.test.ts » UX-S5 · cờ bật, sự kiện chốt mà không mở được lượt ⇒ bài sang người duyệt NGAY (không kẹt 'đang kiểm tra'), duyệt/ẩn được]
- Kịch bản: lý do hiển thị cho quản trị và tác giả [test: apps/workspace-web/src/modules/community/domain/flows.test.ts » UX-S5 · tác giả: AI chưa kiểm được ⇒ nói rõ lý do chuyển người duyệt và biết còn bài chờ]

#### Yêu cầu: Quản trị Community có hàng "Bài chờ duyệt" (Duyệt / Ẩn) và tác giả thấy trạng thái bài (nguồn: cr125-ux-s5-community-queue)
Menu quản trị có "Bài chờ duyệt" kèm số bài chờ; mở bài ⇒ Duyệt (hiện) hoặc Ẩn kèm lý do; tác giả thấy "Đang chờ duyệt", "Đã đăng", "Đã ẩn — lý do".
- Kịch bản: đăng → quản trị Duyệt → bài hiện, tác giả thấy "Đã đăng" [test: e2e/community-web/flows.queue.cs.ts » 1 · đăng ⇒ Đang chờ duyệt ⇒ quản trị Duyệt ở Bài chờ duyệt ⇒ bài hiện, tác giả thấy Đã đăng]
- Kịch bản: đăng → quản trị Ẩn kèm lý do → bài không lên bảng tin, tác giả thấy "Đã ẩn — lý do" [test: e2e/community-web/flows.queue.cs.ts » 2 · đăng ⇒ quản trị Ẩn kèm lý do ⇒ bài không lên bảng tin, tác giả thấy Đã ẩn — lý do]

#### Yêu cầu: Gợi ý hàng hoá trong khung đăng bài ghi rõ là gợi ý mẫu (nguồn: cr125-ux-s5-community-queue)
Danh sách gợi ý của chủ quản ghi "Gợi ý mẫu (chưa phải sản phẩm của công ty)" để không bị hiểu là dữ liệu công ty khác.
- Kịch bản: nhãn ô gợi ý [test: thủ công — nhãn i18n, kiểm bằng ảnh chụp UAT cuối CR-125]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d1) — lát: cr137-community-admin

#### Yêu cầu: Yêu cầu tham gia và Báo cáo vi phạm là bảng, bấm dòng xem chi tiết (nguồn: cr137-community-admin)
Người duyệt thấy bảng (công ty/bài, ngày, trạng thái, tóm tắt) có lọc trạng thái; bấm dòng mở khung chi tiết đủ thông tin kèm nút xử lý hiện có (Duyệt/Từ chối/gắn đối tác; Ẩn bài/Cảnh báo/Bỏ qua). Chưa có mục nào ⇒ màn trống nói rõ vì sao. Quyền không đổi.
- Kịch bản: khi lọc «Chờ duyệt» thì chỉ còn dòng chờ, và chờ xử lý luôn lên đầu, mới nhất trước [test: apps/workspace-web/src/modules/community/domain/admin-list.test.ts » chờ xử lý lên đầu]
- Kịch bản: khi lọc theo trạng thái thì chỉ còn đúng dòng đó [test: apps/workspace-web/src/modules/community/domain/admin-list.test.ts » lọc theo trạng thái]
- Kịch bản: khi bấm dòng yêu cầu thì khung chi tiết có nút Duyệt, Từ chối [test: e2e/community-web/cr130-journey.cs.ts » CR130-J2 · duyệt đơn tham gia]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d2) — lát: cr151b-list-paging

#### Yêu cầu: Hàng đợi duyệt bài, bài của tôi, yêu cầu tham gia và báo cáo vi phạm phân trang ở máy chủ (nguồn: cr151b-list-paging)
- Kịch bản: khi xem trang 2 hàng đợi duyệt và bài của tôi thì đúng thứ tự, không trùng, quá trần 100 bị từ chối [test: apps/hub-api/src/modules/packs/community/adapters/community.flows-paging.int.test.ts » hàng đợi duyệt + bài của tôi: trang 2 đúng thứ tự, không trùng, trần 100, người đăng ≠ người duyệt]
- Kịch bản: khi xem trang 2 yêu cầu tham gia thì đúng, đối tác chỉ thấy của công ty mình [test: apps/hub-api/src/modules/packs/community/adapters/community.flows-paging.int.test.ts » yêu cầu tham gia: trang 2 đúng, đối tác chỉ thấy của công ty mình, trần 100]
- Kịch bản: khi xem trang 2 báo cáo vi phạm thì đúng, đối tác chỉ thấy báo cáo của mình [test: apps/hub-api/src/modules/packs/community/adapters/community.flows-paging.int.test.ts » báo cáo vi phạm: trang 2 đúng, đối tác chỉ thấy báo cáo của mình, trần 100]
- Kịch bản: khi hồ sơ gom các trang bài của tôi thì đi hết theo nextOffset, mỗi trang một lời gọi [test: apps/workspace-web/src/modules/community/domain/flows.test.ts » gom mọi trang theo nextOffset, mỗi trang một lời gọi, dừng khi nextOffset rỗng]
