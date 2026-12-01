# Sổ Hợp Tác · Nhập tay Nhượng quyền / Hợp tác (CR-152d)

Cập nhật: 2026-12-01 · Nguồn: cr152d-manual-kinds (đợt gop-2026-12-01-d2).

#### Yêu cầu: Nhập tay Nhượng quyền / Hợp tác (nguồn: cr152d-manual-kinds)
Khi nhập tay HĐ Nhượng quyền hoặc Hợp tác, hệ thống lưu trường riêng cùng lúc tạo HĐ rồi sinh mốc từng kỳ như khi HĐ vào hiệu lực; thiếu trường bắt buộc của loại thì không tạo và báo rõ trường thiếu.
- Kịch bản: khi nhập tay Nhượng quyền theo % doanh thu thì HĐ có trường riêng và mốc từng kỳ [test: apps/hub-api/src/modules/packs/contracts/manual-kinds.int.test.ts » Nhượng quyền % doanh thu ⇒ HĐ done + kind_terms + mốc kỳ]
- Kịch bản: khi bên nhận quyền nhập tay thì hướng tiền là mua vào [test: apps/hub-api/src/modules/packs/contracts/manual-kinds.int.test.ts » bên nhận quyền ⇒ direction purchase theo vai]
- Kịch bản: khi thiếu trường bắt buộc thì báo lỗi kèm khoá thiếu và không tạo HĐ [test: apps/hub-api/src/modules/packs/contracts/manual-kinds.int.test.ts » thiếu trường bắt buộc ⇒ 422 KIND_TERMS_INCOMPLETE + khoá thiếu, không tạo HĐ]
- Kịch bản: khi Hợp tác không chia thì chỉ có nhắc gia hạn [test: apps/hub-api/src/modules/packs/contracts/manual-kinds.int.test.ts » Hợp tác «không chia» ⇒ chỉ nhắc gia hạn, không mốc kỳ]
- Kịch bản: khi người chỉ đọc nhập tay thì bị từ chối, tenant khác không thấy HĐ [test: apps/hub-api/src/modules/packs/contracts/manual-kinds.int.test.ts » N2 + chéo tenant: editor chỉ đọc ⇒ 403, tenant B tạo HĐ riêng, A không thấy]
- Kịch bản: khi form gửi Nhượng quyền thì thân có trường riêng, loại khác không có [test: apps/workspace-web/src/features/contract-form/lib/form-model.test.ts » Nhượng quyền: gửi ô có giá trị (số/đúng kiểu), bỏ ô rỗng, loại khác không gửi]
