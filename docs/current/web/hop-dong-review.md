# Web · Màn xác nhận hợp đồng (review)

Cập nhật: 2026-11-09 · Nguồn: cr120-contracts-flow (CR-120). Code: `apps/workspace-web/src/features/contract-review/`, `features/contract-approval/lib/moved-to`.

#### Yêu cầu: Màn xác nhận HĐ nói rõ bản nháp và bước kế (nguồn: cr120-contracts-flow)
Cạnh "Lưu nháp" có gợi ý "Bản nháp chỉ bạn thấy — bấm Xác nhận và lưu để chuyển duyệt"; sau Xác nhận và lưu thẻ báo "Đã chuyển: <bước kế>" (tên bước mở sau bước soạn đã Đạt). HĐ nháp/không quyền xem (404/403) hiện cùng một câu chung, không lộ HĐ có tồn tại.

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d3) — lát: fix-draft-submit

#### Yêu cầu: Nháp lần đầu luôn có «Gửi duyệt» hoặc lý do vì sao không (nguồn: fix-draft-submit)
Nháp lần đầu: lượt duyệt đã kết thúc (đọc AI hỏng / huỷ / xong) không tính là bật duyệt, nên «Gửi duyệt» bấm được. Không gửi được (chưa có quy trình, không phải người tạo/phụ trách, còn bước duyệt đang mở) thì «Gửi duyệt» vẫn là nút chính nhưng khoá, kèm lý do ngay cạnh nút; «Lưu nháp» và «Huỷ» nằm trong «Thao tác». Điều kiện: chỉ khi có lý do khoá (`pageConfirmWhy`); nếu không có lý do nào để nêu thì «Lưu nháp» là nút chính, menu còn «Huỷ» — xem [web-hop-nhat.md](web-hop-nhat.md) «Đầu trang HĐ nháp gọn» (test `head-rule.test.ts:194` ca `sticky` và `:242` ca `no_flow`).
- Kịch bản: khi thẻ duyệt báo bước đã kết thúc thì «Gửi duyệt» vẫn bấm được [test: apps/workspace-web/src/features/contract-review/lib/head-rule.test.ts » thẻ duyệt báo bước đã kết thúc]
- Kịch bản: khi nháp lần đầu không gửi duyệt được thì «Gửi duyệt» là nút chính bị khoá kèm lý do [test: apps/workspace-web/src/features/contract-review/lib/head-rule.test.ts » headActs: không Gửi duyệt được; e2e/cr127/j14-chua-co-quy-trinh.spec.ts]

#### Yêu cầu: Chuyển sang nhập tay bỏ lượt đọc AI đã hỏng (nguồn: fix-draft-submit)
Khi chuyển HĐ nháp đọc lỗi sang nhập tay, HĐ không còn gắn lượt đọc hỏng (lượt cũ giữ làm lịch sử) để thẻ duyệt không báo bước «huỷ». Lượt còn đang đọc (đua với job đọc) bị đóng luôn, để Gửi duyệt không báo bận mãi. Loại HĐ đang hiện trên màn hình (mặc định theo hướng) được ghi vào dữ liệu.
- Kịch bản: khi bấm Nhập tay đúng lúc lượt đọc chưa đóng thì lượt bị đóng, Gửi duyệt mở được lượt mới và deal được ghi [test: apps/hub-api/src/modules/packs/contracts/adapters/manual-entry.int.test.ts » lượt đọc còn extracting]
- Kịch bản: khi người dùng chuyển sang nhập tay thì HĐ không còn gắn lượt đọc hỏng và Gửi duyệt được [test: apps/hub-api/src/modules/packs/contracts/adapters/manual-entry.int.test.ts » lượt đọc AI đã hỏng không còn gắn HĐ]

#### Yêu cầu: Xem trước luồng đi đúng nhánh theo người gửi (nguồn: fix-draft-submit)
«Khi gửi, hợp đồng sẽ đi qua» tính dữ kiện lõi `starter_is_top` của người gửi: người đứng đầu sơ đồ thì bỏ bước duyệt của trưởng phòng; người khác thì vẫn nêu tên người duyệt.
- Kịch bản: khi người gửi là trưởng phòng gốc thì xem trước bỏ bước duyệt của trưởng phòng [test: apps/hub-api/src/modules/processes/library/flow-outline.int.test.ts » người gửi là trưởng phòng gốc]
- Kịch bản: khi người gửi thường thì xem trước vẫn có bước duyệt kèm tên người duyệt [test: apps/hub-api/src/modules/processes/library/flow-outline.int.test.ts » người gửi thường]
