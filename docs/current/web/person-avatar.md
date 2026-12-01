# Avatar người dùng chung (CR-185)

Cập nhật: 2026-12-01 · Nguồn: cr185-avatar (đợt gop-2026-12-01-d5).

#### Yêu cầu: Avatar người dùng chung (nguồn: cr185-avatar)
Mọi avatar người dùng `PersonAvatar`: rê chuột, focus bàn phím hoặc chạm (điện thoại) chỉ hiện HỌ TÊN; thiếu ảnh ⇒ chữ cái đầu; `aria-label` là họ tên; trạng thái thể hiện bằng viền, dấu hoặc chữ cạnh avatar.
- Kịch bản: khi vẽ avatar người không có ảnh thì hiện chữ cái đầu và nhãn là họ tên [test: apps/workspace-web/src/shared/ui/person-avatar.test.tsx » aria-label = họ tên, thiếu ảnh ⇒ chữ cái đầu, focus được]
- Kịch bản: khi avatar có viền và dấu thì trong DOM không có chữ trạng thái [test: apps/workspace-web/src/shared/ui/person-avatar.test.tsx » viền và dấu nhỏ hiện ra, không có chữ trạng thái nào trong DOM của avatar]
- Kịch bản: khi chạm xong rồi nhận click đi kèm thì tooltip không đóng ngay [test: packages/web-kit/src/ui/kit/touch-tip.test.ts » đóng ngay sau chạm bị bỏ qua, đóng muộn hơn thì cho phép]
