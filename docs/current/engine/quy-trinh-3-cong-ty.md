# Engine · Quy trình duyệt của evolu / nitigroup / preschool (CR-160)

Cập nhật: 2026-12-01 · Nguồn: cr160-starter-top-fact (đợt gop-2026-12-01-d2).

#### Yêu cầu: Quy trình duyệt của evolu / nitigroup / preschool dùng «Người gửi là cấp cao nhất» (nguồn: cr160-starter-top-fact)
HĐ gửi đi và phiếu mua hàng: cấp cao nhất (Thomas, Tiên, Dung) tự gửi thì không có bước duyệt; người khác qua trưởng phòng của mình (leo cấp). Phiếu nitigroup vẫn Phương kiểm rồi Phương ghi đã chi. Nhận HĐ không đổi.
⚠ Chờ gộp: cr159-flows-chain (có thể đổi chuỗi duyệt; đợt sau đối chiếu). cr182-seed đã gộp: chỉ seed demo/UAT, không đổi hành vi.
- Kịch bản: mỗi người tạo ra đúng chuỗi người duyệt, không còn nhánh theo phòng hay đích dự phòng [test: tools/scripts/src/tenant-flows.int.test.ts » CR-160 · mỗi người tạo của mỗi công ty ⇒ đúng chuỗi, cấp cao nhất bỏ duyệt, không còn nhánh theo phòng hay đích dự phòng]
- Kịch bản: nitigroup, bước Ghi đã chi của phiếu do Phương làm [test: tools/scripts/src/tenant-flows.int.test.ts » nitigroup: mọi người trừ Tiên đi qua Tiên, phiếu thêm Phương kiểm, Tiên tạo thì bỏ duyệt] ⚠ Test: tiêu đề không còn trong file
- Kịch bản: evolu, Thomas tự gửi HĐ hoặc phiếu thì không duyệt [test: tools/scripts/src/tenant-flows.int.test.ts » evolu: chuỗi người duyệt theo người tạo, Thomas tạo thì không duyệt]
- Kịch bản: nitigroup, Ngân gửi thì Tiên duyệt, Tiên gửi thì không duyệt và phiếu còn Phương kiểm [test: tools/scripts/src/tenant-flows.int.test.ts » nitigroup: mọi người trừ Tiên đi qua Tiên, phiếu thêm Phương kiểm, Tiên tạo thì bỏ duyệt] ⚠ Test: tiêu đề không còn trong file
- Kịch bản: preschool, Dung tự gửi thì không duyệt [test: tools/scripts/src/tenant-flows.int.test.ts » preschool: không bước Duyệt nào, Dung ký, có Gửi đối tác, Nhận HĐ Dung ký, không phiếu] ⚠ Test: tiêu đề không còn trong file
- Kịch bản: chạy lại script không đổi gì [test: tools/scripts/src/tenant-flows.int.test.ts » chạy lần 2: không đổi gì (unchanged, version giữ nguyên, không thêm dòng)]
