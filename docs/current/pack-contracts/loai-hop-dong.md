# Loại hợp đồng · hướng mua/bán khi nhập tay Nhượng quyền / Hợp tác

Cập nhật: 2026-12-01 · Nguồn: fix-review-r3 (đợt gop-2026-12-01-d2).

#### Yêu cầu: Hợp đồng Nhượng quyền / Hợp tác bỏ qua `direction` khi nhập tay (nguồn: fix-review-r3)
Khi nhập tay hợp đồng Nhượng quyền hoặc Hợp tác, hướng mua/bán gửi lên bị bỏ qua (hướng lấy theo vai trong trường riêng); không bị từ chối vì lệch loại.
- Kịch bản: khi nhập tay Nhượng quyền hoặc Hợp tác kèm hướng bất kỳ thì được nhận [test: packages/contracts/src/pack-contracts/pack-contracts.test.ts » franchise/cooperation + direction bất kỳ ⇒ hợp lệ (direction lấy theo vai trong kind_terms)]
