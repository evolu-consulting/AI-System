# Dấu ký và dòng dưới chữ ký (CR-188)

Cập nhật: 2026-12-01 · Nguồn: cr188-sign-caption-stamp (đợt gop-2026-12-01-d6).

#### Yêu cầu: Dấu ký trên tài liệu (nguồn: cr188-sign-caption-stamp)
Dấu ký in chữ ký + dòng «Họ tên · Chức vụ · Phòng ban» (bản lưu theo phiên bản chữ ký; chưa lưu thì dựng từ hồ sơ lúc ký) + dòng riêng «Ký ngày dd/mm/yyyy hh:mm» theo giờ Việt Nam, giờ máy chủ, LUÔN in; công ty không còn tuỳ chọn tắt ngày.
- Kịch bản: khi ký thì dấu luôn có dòng «Ký ngày …» giờ VN [test: apps/hub-api/src/modules/packs/contracts/domain/sign.rules.test.ts » signedOnLine (BR-188-2)]
- Kịch bản: khi dấu một phần thì in hai dòng và co chữ cho vừa khung [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-stamp.pdf.test.ts » CR-188 · dấu một phần in HAI dòng]
- Kịch bản: khi dấu nhiều phần thì «Ký ngày …» in ở phần cuối [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-stamp.pdf.test.ts » CR-188 · dấu nhiều phần (giáp lai/xoè quạt)]
- Kịch bản: khi lưu ký thì dòng caption đã lưu được in và ghi vào dấu [test: apps/hub-api/src/modules/packs/contracts/adapters/sign-save.int.test.ts » N2: người có lượt KHÁC người tạo HĐ Lưu được, dấu mang user_signature_id = chữ ký đang dùng (K3), ô đã ký, còn ô ⇒ my_open_fields_left > 0]
