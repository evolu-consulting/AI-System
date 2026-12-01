# Sổ Hợp Tác · Loại HĐ Nhượng quyền và Thỏa thuận hợp tác: mốc theo kỳ (CR-152)

Cập nhật: 2026-12-01 · Nguồn: cr152a-kinds-api (đợt gop-2026-12-01-d2).

#### Yêu cầu: Bộ mốc tự sinh theo kỳ (nguồn: cr152a-kinds-api)
Khi HĐ vào DONE: Nhượng quyền sinh thu/trả phí ban đầu, phí định kỳ mỗi kỳ (tháng/quý) tới hết hạn, mốc «Báo cáo doanh thu kỳ» trước mỗi mốc phí khi phí theo % (hoặc có phí quảng cáo), nhắc gia hạn; Hợp tác có chia sinh «Đối soát» mỗi kỳ + nhắc gia hạn; không chia chỉ nhắc gia hạn.
- Kịch bản: khi bên nhượng quyền, theo %, hằng tháng thì có phí ban đầu + báo cáo + phí mỗi tháng + nhắc gia hạn [test: apps/hub-api/src/modules/packs/contracts/domain/kind-schedule.rules.test.ts » bên nhượng quyền, theo %, hằng tháng: phí ban đầu + (báo cáo, phí) mỗi tháng + gia hạn]
- Kịch bản: khi bên nhận quyền thì mình trả và mình báo cáo [test: apps/hub-api/src/modules/packs/contracts/domain/kind-schedule.rules.test.ts » bên nhận quyền: mình trả, mình báo cáo]
- Kịch bản: khi phí cố định theo quý không quảng cáo thì không có mốc báo cáo, số tiền có sẵn [test: apps/hub-api/src/modules/packs/contracts/domain/kind-schedule.rules.test.ts » theo quý, phí cố định không quảng cáo: không có mốc báo cáo, số tiền có sẵn]
- Kịch bản: khi Hợp tác có chia thì đối soát mỗi kỳ và nhắc gia hạn [test: apps/hub-api/src/modules/packs/contracts/domain/kind-schedule.rules.test.ts » có chia: đối soát mỗi kỳ + nhắc gia hạn]
- Kịch bản: khi Hợp tác không chia tiền thì chỉ nhắc gia hạn và không tính doanh thu [test: apps/hub-api/src/modules/packs/contracts/domain/kind-schedule.rules.test.ts » không chia: chỉ nhắc gia hạn, và không tính doanh thu]
- Kịch bản: khi HĐ vào DONE thì mốc được ghi một lần, người được giao khác người tạo vẫn ghi được, tenant khác không thấy [test: apps/hub-api/src/modules/packs/contracts/kind-terms.int.test.ts » Nhượng quyền theo %, hằng tháng: 8 mốc đúng loại/hướng, không đợt HD7 thừa, hook chạy lại không đôi]
- Kịch bản: khi người được giao khác người tạo, đối tác ngoài hoặc tenant khác gọi API thì ghi đúng quyền (403/404) [test: apps/hub-api/src/modules/packs/contracts/kind-terms.int.test.ts » N2: người được giao ghi được, người tạo (chỉ đọc) đọc được nhưng ghi 403, đối tác ngoài 403, tenant khác 404]
- Kịch bản: khi phí cố định theo quý thì mốc có sẵn số tiền, bên nhận quyền thì mình trả [test: apps/hub-api/src/modules/packs/contracts/kind-terms.int.test.ts » phí cố định theo quý không quảng cáo: không mốc báo cáo ⇒ ghi kỳ 422, số tiền có sẵn]
- Kịch bản: khi Hợp tác không chia thì chỉ nhắc gia hạn và bị loại khỏi điều kiện doanh thu/business [test: apps/hub-api/src/modules/packs/contracts/kind-terms.int.test.ts » Hợp tác «không chia»: chỉ nhắc gia hạn, không có kỳ, bị loại khỏi điều kiện doanh thu/business]

#### Yêu cầu: Ghi doanh thu kỳ / đối soát tính ra phí và phần chia (nguồn: cr152a-kinds-api)
`PUT /contracts/:id/periods/:key {figure}`: nhượng quyền ⇒ phí kỳ = (cố định hoặc % doanh thu) + % quảng cáo làm tròn nửa lên tới đồng, ghi lên mốc thu/trả còn mở; hợp tác ⇒ phần mình theo % và phần đối tác = phần còn lại.
- Kịch bản: khi doanh thu 820.000.000 và phí 5% thì phí kỳ 41.000.000 [test: apps/hub-api/src/modules/packs/contracts/domain/kind-schedule.rules.test.ts » làm tròn nửa lên tới đồng]
- Kịch bản: khi lợi nhuận 500.000.000 và phần mình 60% thì mình 300.000.000, đối tác 200.000.000 [test: apps/hub-api/src/modules/packs/contracts/domain/kind-schedule.rules.test.ts » chia: phần mình + phần đối tác = đúng tổng]
- Kịch bản: khi mốc thu/trả của kỳ đã xác nhận thì ghi lại bị 409 PERIOD_LOCKED [test: apps/hub-api/src/modules/packs/contracts/kind-terms.int.test.ts » ghi doanh thu kỳ ⇒ mốc báo cáo xong + phí kỳ đúng (5% + 1% quảng cáo), mốc phí đã xác nhận ⇒ 409, kỳ lạ ⇒ 404]
- Kịch bản: khi Hợp tác có chia theo quý ghi lợi nhuận thì phần mình 60%, đối tác 40% [test: apps/hub-api/src/modules/packs/contracts/kind-terms.int.test.ts » Hợp tác có chia theo quý: 4 đối soát + gia hạn, ghi lợi nhuận ⇒ phần mình 60%, đối tác 40%]

#### Yêu cầu: Gửi duyệt đòi đủ trường riêng của loại (nguồn: cr152a-kinds-api)
Nhượng quyền cần vai, thương hiệu, cách tính phí (+ tỷ lệ/số tiền), kỳ; bên nhượng quyền nước ngoài cần «Đã đăng ký Bộ Công Thương». Hợp tác cần mục tiêu, cách chia (+ phần của mình, kỳ đối soát khi có chia). Lưu nháp không đòi.
- Kịch bản: khi bấm Lưu (không nháp) mà thiếu trường thì chặn, nháp thì cho qua [test: apps/hub-api/src/modules/packs/contracts/domain/review.rules.test.ts » thiếu trường riêng bắt buộc thì chặn khi không phải nháp, nháp thì cho qua]
- Kịch bản: khi thiếu trường bắt buộc thì danh sách thiếu đúng khoá [test: apps/hub-api/src/modules/packs/contracts/domain/kind-schedule.rules.test.ts » thiếu gì thì báo thiếu đó]
