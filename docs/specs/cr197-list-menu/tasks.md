---
id: cr197-list-menu
lát: cr197-list-menu
cr: CR-197
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Mục 9 + R9 của `docs/specs/CR-197/plan.md`: ba nút rời ở cột «Thao tác» (mắt, ⋯, thùng rác) gom vào một menu «⋯» dùng chung bảng và thẻ điện thoại.

## Làm
- [x] `lib/row-menu.ts` + unit: hàm thuần chọn mục (Xem · Kiểm tra tệp · đường ngăn · Xoá; ẩn/khoá).
- [x] `components/RowMenu.tsx` thay `MobileRowMenu` + `RowActions`; Xoá khoá bằng `aria-disabled` + lý do đọc được.
- [x] Sửa e2e dùng `row-view`/`row-delete` (R9) + e2e mới `e2e/contracts-web/cr197-row-menu.cw.ts`.

## Không làm / Chạm
Không đổi máy chủ, quyền xoá, hộp xác nhận xoá, dòng con (`ChildRows.tsx` giữ nút Xem). Chạm `features/contracts-list/**` và các e2e dùng `row-*`.

## Test tối thiểu
Unit `lib/row-menu.test.ts`; e2e `e2e/contracts-web/cr197-row-menu.cw.ts` (điều phối chạy cuối đợt).

## Quyết định trong lúc làm
- Nhãn nút ⋯: `«Thao tác với hợp đồng này» — <tên HĐ>` (dùng khoá cũ, không thêm khoá i18n); tooltip là nhãn ngắn.
- Mục Xem là `Link` (`asChild`) ⇒ giữ href, Ctrl/giữa bấm mở tab mới; không gọi `navigate` trong `onSelect`.
- Chọn Xoá ⇒ `onCloseAutoFocus` bị chặn một lần để hộp xác nhận giữ focus.
- Chặn nổi bọt click/keydown ở nút ⋯ và nội dung menu (React nổi qua portal) để không mở dòng.
- Không thêm test render: hạ tầng unit của gói không có DOM; hành vi khoá bằng e2e.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d9)

### ADDED web/danh-sach-hop-dong-menu.md
#### Yêu cầu: Menu «⋯» một nút mỗi dòng hợp đồng
Mỗi dòng danh sách hợp đồng (máy tính và điện thoại) có một nút «⋯» mở menu: Xem, Kiểm tra tệp (nếu có), Xoá (cuối, màu cảnh báo, có đường ngăn).
- Kịch bản: khi mở danh sách thì mỗi dòng có một nút ⋯ và chưa có nút Xem/Xoá rời [test: e2e/contracts-web/cr197-row-menu.cw.ts » mỗi dòng đúng một nút ⋯, chưa mở thì không có nút Xem/Xoá rời]
- Kịch bản: khi mở menu thì Xem đứng đầu, Xoá đứng cuối, mở và đóng không điều hướng [test: e2e/contracts-web/cr197-row-menu.cw.ts » thứ tự mục: Xem rồi Xoá (cuối), mở và đóng menu không điều hướng]
- Kịch bản: khi chọn Xem thì mở đúng hợp đồng và link có href đúng [test: e2e/contracts-web/cr197-row-menu.cw.ts » Xem mở đúng hợp đồng, link có href đúng]
- Kịch bản: khi hợp đồng nhiều phiên bản thì mục Xoá khoá, đọc được lý do bằng bàn phím, không gọi DELETE [test: e2e/contracts-web/cr197-row-menu.cw.ts » nhiều phiên bản: bàn phím tới mục Xoá, đọc được lý do, Enter không gọi DELETE]
- Kịch bản: khi chọn Xoá thì mở đúng một hộp xác nhận, Huỷ thì không gọi DELETE [test: e2e/contracts-web/cr197-row-menu.cw.ts » Xoá mở đúng một hộp xác nhận, Huỷ thì không gọi DELETE]
- Kịch bản: khi nhấn Esc thì menu đóng và focus về nút ⋯ [test: e2e/contracts-web/cr197-row-menu.cw.ts » Esc đóng menu và trả focus về nút ⋯]
- Kịch bản: khi người dùng không có quyền xoá thì menu không có mục Xoá [test: e2e/contracts-web/cr197-row-menu.cw.ts » người không có quyền xoá: menu chỉ có Xem]
- Kịch bản: thứ tự, ẩn và khoá mục được chọn bằng hàm thuần [test: apps/workspace-web/src/features/contracts-list/lib/row-menu.test.ts » đủ quyền ⇒ Xem, Kiểm tra tệp, đường ngăn, Xoá (cuối)]

## Việc còn lại
Chưa chạy e2e (điều phối chạy cuối đợt).
