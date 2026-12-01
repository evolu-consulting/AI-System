# Sổ Hợp Tác · Người ký theo vai được giao việc (CR-182)

Cập nhật: 2026-12-01 · Nguồn: fix-cr182-final (đợt gop-2026-12-01-d5).

#### Yêu cầu: Người ký theo vai là người được giao việc (uỷ quyền «Ký hợp đồng», danh sách người ký bên nhận) (nguồn: fix-cr182-final)
Bước Ký dùng vai thì người ký là người/nhóm được giao vai ấy (giải vai như lúc chạy); người ký cấu hình cũ trước khi giao việc không còn là người ký. Vai chưa giao mà còn cấu hình cũ thì giữ như trước.
- Kịch bản: khi vai «Người ký hợp đồng» giao nhóm X thì thành viên X là người ký, người ký cũ thì không [test: apps/hub-api/src/modules/packs/contracts/adapters/receive-flow.int.test.ts » soát #2 · bước Ký theo VAI: giải vai như lúc chạy ⇒ người ký = người được giao (isSigner + danh sách uỷ quyền), người ký cũ thì không]

#### Yêu cầu: Chuông «Chưa giao người» dùng nhãn vai Ký đã đặt (nguồn: fix-cr182-final)
- Kịch bản: khi vai Ký có nhãn thì chuông ghi nhãn đó, ưu tiên quy trình đang Bật [test: apps/hub-api/src/modules/processes/roles/roles-migrate.int.test.ts » đọc `signer_role_label` trước tên bước, cùng khoá ở nhiều quy trình ⇒ lấy quy trình đang Bật của công ty]

#### Yêu cầu: Tắt «ký trên tài liệu» giữa lượt thì bước Ký chưa mở trở lại cách ký của quy trình (nguồn: fix-cr182-final)
- Kịch bản: khi tắt giữa lượt thì mở bước khôi phục provider của quy trình [test: apps/hub-api/src/modules/processes/roles/roles.int.test.ts » soát #9: công ty tắt «ký trên tài liệu» giữa lượt, bản chụp còn provider=ondoc ⇒ mở bước khôi phục provider của def]
