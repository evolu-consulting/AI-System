# Giấy tờ đã ký bằng một phiên bản chữ ký (CR-188)

Cập nhật: 2026-12-01 · Nguồn: cr188-sig-docs-history (đợt gop-2026-12-01-d6).

#### Yêu cầu: Giấy tờ đã ký bằng chữ ký này (nguồn: cr188-sig-docs-history)
Từ một phiên bản chữ ký, xem HĐ / phụ lục / giấy tờ khác đã ký bằng nó (mới → cũ, 50 dòng một trang, một câu SQL), lọc theo loại và khoảng ngày, mỗi dòng có «Mở». Chỉ hiện giấy tờ người xem có quyền mở. Chỉ chính chủ và quản trị công ty xem được.
- Kịch bản: khi người khác không phải quản trị hỏi chữ ký của tôi thì nhận danh sách rỗng, giống hệt chữ ký chưa ai dùng [test: apps/hub-api/src/modules/packs/contracts/adapters/sig-docs.int.test.ts » người KHÁC (không phải quản trị) hỏi chữ ký của u1 hay chữ ký chưa ai dùng thì nhận kết quả GIỐNG HỆT, rỗng]
- Kịch bản: khi lọc ngày thì tính theo múi giờ công ty [test: apps/hub-api/src/modules/packs/contracts/adapters/sig-docs.int.test.ts » lọc ngày theo múi giờ công ty (giờ VN), không theo UTC]
- Kịch bản: khi quản trị hỏi chữ ký của người khác thì xem được [test: apps/hub-api/src/modules/packs/contracts/adapters/sig-docs.int.test.ts » quản trị xem được chữ ký của người khác]
- Kịch bản: khi người được giao (không phải người tạo) xem thì thấy HĐ của mình, HĐ không có quyền không hiện [test: apps/hub-api/src/modules/packs/contracts/adapters/sig-docs.int.test.ts » N2: người được giao (không phải người tạo) thấy HĐ giao cho mình, HĐ không có quyền mở KHÔNG hiện]
- Kịch bản: khi lọc theo loại thì chỉ ra đúng loại [test: apps/hub-api/src/modules/packs/contracts/adapters/sig-docs.int.test.ts » lọc theo loại]
- Kịch bản: khi lọc theo khoảng ngày thì gồm cả ngày cuối [test: apps/hub-api/src/modules/packs/contracts/adapters/sig-docs.int.test.ts » lọc theo khoảng ngày (gồm cả ngày cuối)]
- Kịch bản: khi xem trang sau thì tiếp ngay sau dòng cuối trang trước [test: apps/hub-api/src/modules/packs/contracts/adapters/sig-docs.int.test.ts » con trỏ: trang sau bắt đầu sau dòng cuối của trang trước]
- Kịch bản: khi tải danh sách thì chỉ một câu SQL [test: apps/hub-api/src/modules/packs/contracts/adapters/sig-docs.int.test.ts » perf: mỗi lần gọi đúng MỘT câu SQL (cả lọc + con trỏ)]
- Kịch bản: khi trang đầy 50 dòng thì cắt và có con trỏ [test: apps/hub-api/src/modules/packs/contracts/domain/sig-docs.rules.test.ts » trang đầy 50 + 1 dòng thừa ⇒ cắt 50 và có con trỏ, ít hơn thì hết]
