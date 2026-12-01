# Tên công ty — một nguồn (CR-121 C-20)

Nguồn: lát cr121-c20-company-name (gộp 2026-11-09, đợt cr125-wave).

## Tên công ty chỉ có một nguồn là hồ sơ công ty ở Admin
Tên công ty hiển thị trong ứng dụng (thanh trên, logo chữ cái đầu, brand của Sổ Hợp Tác và Community) luôn lấy từ tên công ty ở Admin (Công ty › Hồ sơ). Cài đặt công ty của Sổ Hợp Tác không còn lưu tên riêng; chỉ giữ tên ứng dụng, logo, màu, giao diện, tên pháp nhân và mã số thuế. Lưu cài đặt có kèm tên thì tên bị bỏ qua, phản hồi vẫn là tên ở Admin.
- Nâng cấp dữ liệu (migration 0076): công ty có tên trống ở Admin mà Sổ Hợp Tác có thì chép sang Admin; hai bên lệch thì giữ tên Admin; cột tên cũ bị gỡ; chạy lại không đổi gì. Trước khi deploy chạy thử trên bản sao prod và đọc NOTICE (số tenant lệch tên).
- Đổi tên ở Admin ⇒ nhận diện của phiên đổi theo (mã phiên bản/ETag brand đổi, `config.changed` chỉ tới phiên công ty đó); công ty khác không ảnh hưởng. `tenant_name()` chỉ trả tên tenant của phiên.
- Ops-watch báo đỏ (crit, nêu key) khi có công ty tên rỗng hoặc cột tên cũ quay lại.

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d2) — lát: cr158-tenant-favicon

#### Yêu cầu: Icon tab trình duyệt theo logo công ty (nguồn: cr158-tenant-favicon)
- Kịch bản: khi công ty có logo thì icon tab dùng logo đó, đổi logo thì icon đổi theo [test: apps/workspace-web/src/features/settings/lib/favicon.test.ts » logo: tạo link icon theo logo, đổi logo thì thay href, hết logo thì gỡ]
- Kịch bản: khi công ty không có logo hoặc chưa đăng nhập thì giữ icon mặc định [test: apps/workspace-web/src/features/settings/lib/favicon.test.ts » chưa đăng nhập, không logo: không đụng gì]
- Kịch bản: khi mở Sổ Hợp Tác của công ty có logo thì icon tab là logo [test: e2e/contracts-web/cr158-tenant-favicon.cw.ts » Công ty có logo: icon tab dùng logo đó]
