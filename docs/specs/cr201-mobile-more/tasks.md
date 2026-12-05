---
id: cr201-mobile-more
lát: cr201-mobile-more
cr: CR-201
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Điện thoại: ô cuối thanh dưới «Thêm» mở khung từ dưới lên liệt kê ĐỦ mục thanh trái (cùng nguồn buildShellNav, theo nhóm, có số đỏ). Bỏ 2 mục Công ty mobileOnly khỏi menu tài khoản.

## Làm
- [x] Ô cuối thanh dưới «Thêm» (☰) mở khung từ dưới lên (`Sheet` của web-kit), liệt kê đủ nhóm thanh trái bằng `Group` của Sidebar (cùng `buildShellNav` + `hasCap`/`badgeOf`); bấm mục ⇒ đóng khung — `BottomNav.tsx`
- [x] Thanh dưới còn 3 mục + «Chờ tôi» + «Thêm» (có Sổ Hợp Tác) hoặc 4 + «Thêm» (đối tác) — `bottom-nav.ts` `bottomSlots`
- [x] Bỏ `accountMenu` Công ty và cờ `mobileOnly` (G1) — `modules/company/manifest.ts`, `module-manifest.ts`, `UserMenu.tsx`
- [x] Nhãn `contracts.shell.navMore` vi/en

## Không làm / Chạm
Không đổi thanh trái desktop, nhãn mục. Chạm: shell + manifest Công ty + i18n + e2e mới.

## Test tối thiểu
`bun test apps/workspace-web/src/shell apps/workspace-web/src/features/shell`; e2e `e2e/cr196/mobile-more.spec.ts` viết, chưa chạy (cuối đợt).

## Quyết định trong lúc làm
- Khung «Thêm» liệt kê TẤT CẢ mục (kể cả mục đã có ở thanh dưới) để khớp thanh trái, mục đang ở có đánh dấu.
- `useFlowCaps` gọi thêm ở BottomNav: cùng `/pack/nav` như Sidebar (không thêm loại API); thanh dưới giờ cũng theo quyền động.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-05 (đợt cr201)

### MODIFIED sht/thanh-duoi-dien-thoai.md
#### Yêu cầu: «Thêm» ở thanh dưới điện thoại mở đủ mục thanh trái
Ô cuối thanh dưới là «Thêm»: bấm mở khung từ dưới lên liệt kê đủ mục thanh trái theo nhóm (cùng quyền, cùng số đỏ), mục đang ở được đánh dấu, bấm mục thì khung đóng. Thanh dưới còn tối đa 4 ô chính + «Thêm» (Sổ Hợp Tác: 3 mục + «Chờ tôi» + «Thêm»). Hai mục Công ty (Nhân viên, Nhóm quyền) chỉ vào qua «Thêm», không còn ở menu tài khoản. Đối tác thấy đủ mục của họ.
- Kịch bản: khi công ty có Sổ Hợp Tác + Bảng tin thì Đối tác, Nhân viên, Nhóm quyền chỉ có trong «Thêm» và tổng ô thanh dưới ≤ 5 [test: apps/workspace-web/src/shell/bottom-nav.test.ts » công ty có Sổ Hợp Tác + Bảng tin: Đối tác và Nhân viên chỉ còn ở khung Thêm]
- Kịch bản: khi chỉ Sổ Hợp Tác, hoặc là người ngoài, thì khung «Thêm» đủ mục buildShellNav và tổng ô ≤ 5 [test: apps/workspace-web/src/shell/bottom-nav.test.ts » công ty có Sổ Hợp Tác + Bảng tin: Đối tác và Nhân viên chỉ còn ở khung Thêm]
- Kịch bản: khi xem ở 390px thì mở «Thêm» thấy Đối tác và Nhân viên, bấm Nhân viên vào được và khung đóng [test: e2e/cr196/mobile-more.spec.ts » khung Thêm liệt kê Đối tác và Nhân viên, bấm Nhân viên thì vào trang và khung đóng]
- Kịch bản: khi mở menu tài khoản thì không còn lối Công ty [test: apps/workspace-web/src/shell/nav.test.ts » CR-201 · hai lối CÔNG TY không còn ở menu tài khoản (vào qua ô «Thêm» thanh dưới, một chỗ vào)]

## Việc còn lại
- Chạy e2e `e2e/cr196/mobile-more.spec.ts` cuối đợt; soát UI khung «Thêm» ở 390px.
