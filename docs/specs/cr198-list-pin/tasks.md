---
id: cr198-list-pin
lát: cr198-list-pin
cr: CR-198
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
CR-198 ý 2 (L2 của `docs/specs/CR-197/uat-ui-review.md`): ở 1280 và 1440 bảng rộng hơn khung nên nút ⋯ nằm ngoài tầm nhìn. Ghim cột «Thao tác» vào mép phải, chỉ bằng CSS.

## Làm
- [x] `lib/pin-cell.ts`: ba lớp dùng chung (tiêu đề, ô dòng, ô dòng con): `sticky right-0`, nền đục `bg-panel`, hover `group-hover:bg-sunk`, viền trái bằng bóng trong `--rule-soft`.
- [x] `ContractsListPage.tsx` (th, tr `group`), `ContractCells.tsx` (ActionsCell), `ChildRows.tsx` (ô cuối dòng con); sửa chú thích đầu file về cột «Thao tác».
- [x] e2e `e2e/contracts-web/cr198-list-pin.cw.ts` (1280 và 1440, sáng và tối).

## Không làm / Chạm
Không đổi cột, thứ tự, độ rộng, thẻ điện thoại, quyền. Chạm `features/contracts-list/**`.

## Test tối thiểu
Thay đổi chỉ bằng class nên không có unit mới; e2e `e2e/contracts-web/cr198-list-pin.cw.ts` (điều phối chạy cuối đợt).

## Quyết định trong lúc làm
- Viền ngăn dùng `shadow-[inset_1px_0_0_var(--rule-soft)]` vì bảng `border-collapse` làm viền thật trôi theo cuộn; viền luôn hiện (không cần JS biết lúc nào nội dung đang trượt).
- Dòng con: ô ghim `bg-panel` + lớp phủ `before:bg-sunk/40` ở z âm trong ngữ cảnh chồng của ô, để nút Xem không bị phủ tint.
- Ảnh baseline có thể đổi (chưa cập nhật): `s03-list` sáng/tối và mọi ảnh chụp bảng `/contracts/list` có cột Thao tác (nay có viền trái và nền đục).

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d9)

### ADDED web/danh-sach-hop-dong-ghim.md
#### Yêu cầu: Cột «Thao tác» ghim mép phải danh sách hợp đồng
Khi bảng danh sách hợp đồng rộng hơn khung, cột «Thao tác» (nút ⋯) luôn dính mép phải, nền đục khớp nền dòng (thường, hover, dòng con), không che cột liền trước và không che menu.
- Kịch bản: khi bảng tràn ngang thì nút ⋯ của dòng đầu nằm trọn trong khung và nhận được bấm [test: e2e/contracts-web/cr198-list-pin.cw.ts » bảng tràn ngang, ⋯ đầu dòng nằm trọn khung cuộn và không bị che]
- Kịch bản: khi cuộn hết sang phải thì cột cuối không che cột liền trước [test: e2e/contracts-web/cr198-list-pin.cw.ts » cuộn hết sang phải: cột cuối không che cột liền trước]
- Kịch bản: khi bấm ⋯ thì menu mở, không chuyển trang và không bị ô ghim che [test: e2e/contracts-web/cr198-list-pin.cw.ts » menu ⋯ mở được, bấm ⋯ không chuyển trang, tooltip/menu không bị ô ghim che]
- Kịch bản: khi nội dung trượt dưới cột ghim thì nền ô ghim đục ở sáng và tối, cả khi hover và ở dòng con [test: e2e/contracts-web/cr198-list-pin.cw.ts » ô ghim có nền đục (alpha 1), thường và hover, gồm dòng con]

## Việc còn lại
Chưa chạy e2e (điều phối chạy cuối đợt); xem ảnh baseline có thể đổi ở trên.
