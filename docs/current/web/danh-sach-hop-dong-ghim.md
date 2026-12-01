# Web · Cột «Thao tác» ghim mép phải danh sách hợp đồng (CR-198)

Cập nhật: 2026-12-01 · Nguồn: cr198-list-pin (đợt gop-2026-12-01-d9).

#### Yêu cầu: Cột «Thao tác» ghim mép phải danh sách hợp đồng (nguồn: cr198-list-pin)
Khi bảng danh sách hợp đồng rộng hơn khung, cột «Thao tác» (nút ⋯) luôn dính mép phải (nội dung menu ⋯: `web/danh-sach-hop-dong-menu.md`), nền đục khớp nền dòng (thường, hover, dòng con), không che cột liền trước và không che menu.
- Kịch bản: khi bảng tràn ngang thì nút ⋯ của dòng đầu nằm trọn trong khung và nhận được bấm [test: e2e/contracts-web/cr198-list-pin.cw.ts » bảng tràn ngang, ⋯ đầu dòng nằm trọn khung cuộn và không bị che]
- Kịch bản: khi cuộn hết sang phải thì cột cuối không che cột liền trước [test: e2e/contracts-web/cr198-list-pin.cw.ts » cuộn hết sang phải: cột cuối không che cột liền trước]
- Kịch bản: khi bấm ⋯ thì menu mở, không chuyển trang và không bị ô ghim che [test: e2e/contracts-web/cr198-list-pin.cw.ts » menu ⋯ mở được, bấm ⋯ không chuyển trang, tooltip/menu không bị ô ghim che]
- Kịch bản: khi nội dung trượt dưới cột ghim thì nền ô ghim đục ở sáng và tối, cả khi hover và ở dòng con [test: e2e/contracts-web/cr198-list-pin.cw.ts » ô ghim có nền đục (alpha 1), thường và hover, gồm dòng con]
