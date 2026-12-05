# Thanh dưới điện thoại (CR-125)

Nguồn: lát cr125-fix-bottomnav (gộp 2026-11-09, đợt cr125-wave).

Thanh dưới ở 375 px xếp mục `primary` (Hợp đồng, Bảng tin) trước, rồi các mục còn lại; mục `more` (Tạo yêu cầu) không chiếm cột. Người dùng có cả hai gói thấy Hợp đồng và Bảng tin trên thanh, không có Tạo yêu cầu.

#### Yêu cầu: «Thêm» ở thanh dưới điện thoại mở đủ mục thanh trái (CR-201, nguồn: cr201-mobile-more)
Ô cuối thanh dưới là «Thêm»: bấm mở khung từ dưới lên liệt kê đủ mục thanh trái theo nhóm (cùng quyền, cùng số đỏ), mục đang ở được đánh dấu, bấm mục thì khung đóng. Thanh dưới còn tối đa 4 ô chính + «Thêm» (Sổ Hợp Tác: 3 mục + «Chờ tôi» + «Thêm»). Hai mục Công ty (Nhân viên, Nhóm quyền) chỉ vào qua «Thêm», không còn ở menu tài khoản. Đối tác thấy đủ mục của họ. Code chính: `apps/workspace-web/src/shell/bottom-nav.ts`. Thay quy tắc «mục `more` không chiếm cột» ở trên.
- Kịch bản: khi công ty có Sổ Hợp Tác + Bảng tin thì Đối tác, Nhân viên, Nhóm quyền chỉ có trong «Thêm» và tổng ô thanh dưới ≤ 5 [test: apps/workspace-web/src/shell/bottom-nav.test.ts » công ty có Sổ Hợp Tác + Bảng tin: Đối tác và Nhân viên chỉ còn ở khung Thêm]
- Kịch bản: khi chỉ Sổ Hợp Tác, hoặc là người ngoài, thì khung «Thêm» đủ mục buildShellNav và tổng ô ≤ 5 [test: apps/workspace-web/src/shell/bottom-nav.test.ts » công ty có Sổ Hợp Tác + Bảng tin: Đối tác và Nhân viên chỉ còn ở khung Thêm]
- Kịch bản: khi xem ở 390px thì mở «Thêm» thấy Đối tác và Nhân viên, bấm Nhân viên vào được và khung đóng [test: e2e/cr196/mobile-more.spec.ts » khung Thêm liệt kê Đối tác và Nhân viên, bấm Nhân viên thì vào trang và khung đóng]
- Kịch bản: khi mở menu tài khoản thì không còn lối Công ty [test: apps/workspace-web/src/shell/nav.test.ts » CR-201 · hai lối CÔNG TY không còn ở menu tài khoản (vào qua ô «Thêm» thanh dưới, một chỗ vào)]
