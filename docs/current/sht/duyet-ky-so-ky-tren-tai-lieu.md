# Sổ Hợp Tác · Duyệt, ký số — bước duyệt/ký khi công ty bật «Ký trên tài liệu» (CR-181)

Cập nhật: 2026-12-01 · Nguồn: s13-sign-contract-ui, fix-cr181-approver, s9-sign-flow, s10-sign-record, fix-cr181-uat2 (đợt gop-2026-12-01-d4). Tách từ `duyet-ky-so.md` (giới hạn 400 dòng). Màn ký, bản đã ký: [../pack-contracts/ky-tren-tai-lieu.md](../pack-contracts/ky-tren-tai-lieu.md).

#### Yêu cầu: Đạt bước duyệt có bằng chứng khi công ty bật ký trên tài liệu (BR-D2, Q3, Q4) (nguồn: s9-sign-flow)
Đạt cần ý kiến và mỗi tệp cần ký có bản chưa bỏ do chính người duyệt Lưu trong lượt; thiếu ⇒ 409 SIGN_REQUIRED kèm danh sách tệp. Máy chủ gắn «Chữ ký của tôi» vào bằng chứng. Công ty tắt ⇒ như cũ. Trả lại / Từ chối bỏ các bản đã ký của lượt và mở lại chỗ ký (Q17).
- Kịch bản: khi người duyệt chưa ký đủ mà bấm Đạt thì bị chặn [test: apps/hub-api/src/modules/packs/sign-flow.int.test.ts » D2 · công ty bật, Đạt khi chưa ký thì thiếu tệp, ký đủ trong lượt thì không thiếu]
- Kịch bản: khi công ty tắt thì quyết định duyệt với chữ ký vẽ tay như cũ [test: apps/hub-api/src/modules/packs/sign-flow.int.test.ts » công ty TẮT thì không áp, quyết định với chữ ký vẽ tay như cũ]
- Kịch bản: khi Trả lại thì các bản đã ký của lượt bị bỏ và ô mở lại [test: apps/hub-api/src/modules/packs/sign-flow.int.test.ts » Q17 · Trả lại thì các bản của lượt void và ô mở lại]
- Kịch bản: khi Chưa đạt quay lại bước trước bước Ký thì phải ký lại [test: apps/hub-api/src/modules/packs/sign-flow.int.test.ts » Q17 · Chưa đạt quay lại bước trước bước Ký thì bỏ bản đã ký và phải ký lại]
- Kịch bản: khi quay lại một bước nằm sau bước Ký thì chữ ký của bước Ký giữ nguyên [test: apps/hub-api/src/modules/packs/sign-flow.int.test.ts » Q17 · back_to nằm sau bước Ký thì bản ký của bước Ký giữ nguyên]
- Kịch bản: khi phiếu Chưa đạt chưa làm lượt quay lại thì không bỏ chữ ký [test: apps/hub-api/src/modules/packs/sign-flow.int.test.ts » Q17 · phiếu Chưa đạt mà run chưa quay lại thì không bỏ bản đã ký]
- Kịch bản: khi HĐ không có tệp cần ký thì áp luật bằng chứng cũ [test: apps/hub-api/src/modules/packs/sign-flow.int.test.ts » D2 · HĐ không có tệp cần ký thì không coi là đã ký, áp luật bằng chứng cũ]
- Kịch bản: khi chọn Ký qua là ký trên tài liệu thì lưu quy trình không đòi nhà cung cấp ký số [test: apps/hub-api/src/modules/packs/sign-flow.int.test.ts » Q1 · lưu quy trình có Ký qua ondoc không đòi nhà cung cấp ký số]

#### Yêu cầu: Hồ sơ duyệt có hình chữ ký (nguồn: s10-sign-record)
Mỗi bước ghi người làm, bước, lúc, quyết định, ý kiến, hình chữ ký, loại chữ ký, số tệp đã ký, duyệt thay; cuối hồ sơ là danh sách tệp kèm dấu vân tay và mã kiểm tra. Hình chữ ký ai xem HĐ cũng thấy; ý kiến và tệp đính kèm chỉ người trong quy trình.
- Kịch bản: khi người xem HĐ ngoài quy trình mở hồ sơ thì thấy hình chữ ký nhưng không thấy ý kiến [test: apps/hub-api/src/modules/packs/contracts/adapters/approval-record-sign.int.test.ts » người xem HĐ ngoài quy trình thấy hình chữ ký nhưng KHÔNG thấy ý kiến (BR-X2)]
- Kịch bản: khi HĐ có bản đã ký thì hồ sơ ghi sha256 và mã kiểm tra của bản cuối [test: apps/hub-api/src/modules/packs/contracts/adapters/approval-record-sign.int.test.ts » hồ sơ có sha256 của bản cuối + mã kiểm tra]
- Kịch bản: khi PDF hồ sơ dựng thì có ảnh chữ ký nhúng và mã kiểm tra [test: apps/hub-api/src/modules/packs/contracts/adapters/approval-record.sign.pdf.test.ts » dựng PDF có XObject ảnh và mã kiểm tra, loại chữ ký, số tệp]
- Kịch bản: khi trang HĐ hiện hồ sơ duyệt thì ảnh chữ ký hiện thẳng trong dòng [test: thủ công — test gốc ApprovalRecord.sign.test.tsx đã đổi ở 7af593b1e (SSR không còn kiểm ảnh, chưa tìm thấy e2e), chưa có test tự động] ⚠ Thiếu test: ảnh chữ ký hiện thẳng trong dòng hồ sơ duyệt: test SSR đổi ở 7af593b1e không còn kiểm `<img>`, chưa tìm thấy e2e

#### Yêu cầu: Tự lập và lưu PDF hồ sơ duyệt khi HĐ ký đủ (nguồn: s10-sign-record)
- Kịch bản: khi HĐ ký đủ mà lưu lỗi lần đầu thì lần tải sau tự lưu được và người chỉ xem luôn nhận bản lập ngay [test: apps/hub-api/src/modules/packs/contracts/adapters/approval-record-sign.int.test.ts » HĐ ký đủ: lưu lỗi lần đầu thì lần tải sau tự lưu được, người chỉ xem luôn nhận bản lập ngay]
- Kịch bản: khi huỷ bản ký rồi ký lại thì lập bản lưu mới với sha256 mới [test: apps/hub-api/src/modules/packs/contracts/adapters/approval-record-sign.int.test.ts » huỷ bản ký rồi ký lại: lập bản lưu mới với sha256 mới (khoá theo tập bản cuối)]
- Kịch bản: khi bước là Toàn quyền duyệt thay thì hồ sơ ghi duyệt thay [test: apps/hub-api/src/modules/packs/contracts/adapters/approval-record-sign.int.test.ts » hồ sơ có sha256 của bản cuối + mã kiểm tra, và bước duyệt thay ghi override]

#### Yêu cầu: Hồ sơ duyệt có dòng cho bước Ký (nguồn: fix-cr181-uat2)
Hồ sơ duyệt (JSON và PDF) có mỗi bước một dòng: người ký trên tài liệu không có quyết định duyệt có dòng «Ký hợp đồng · Ký» với tên, lúc ký, hình chữ ký, loại chữ ký, số tệp. Người đã có dòng duyệt không lặp.
- Kịch bản: khi giám đốc chỉ ký (không có quyết định duyệt) thì hồ sơ có dòng ký của giám đốc [test: apps/hub-api/src/modules/packs/contracts/domain/approval-record.sign.test.ts » người ký không có quyết định duyệt có dòng riêng «Ký hợp đồng» (ai, lúc nào, loại, số tệp, hình)]
- Kịch bản: khi người đã có dòng duyệt thì không lặp dòng ký [test: apps/hub-api/src/modules/packs/contracts/domain/approval-record.sign.test.ts » người đã có dòng duyệt không bị lặp dòng ký, không có bản ký ⇒ không thêm dòng]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d5) — lát: cr182-admin, fix-cr182-j01

#### Yêu cầu: Gọn cấu hình bước Duyệt và bước Ký theo vai (nguồn: cr182-admin, fix-cr182-j01)
Quản trị nền tảng soạn bước Duyệt (kể cả nhóm cùng duyệt, chuyển cấp) có thể chọn «Theo vai» và nhập tên vai; khoá vai sinh từ tên, chọn lại được vai đã có. Bước Ký chọn «Người ký» theo vai (mặc định «Người ký hợp đồng») và công tắc «Cần chữ ký số» (tắt); «Ký qua» và «Người ký phía công ty» ẩn, quy trình cũ hiện dòng «Cấu hình cũ» với nút «Chuyển sang vai». DocuSign không còn trong danh sách chọn. Cần chữ ký số mà công ty chưa bật thì báo khi lưu.
Bổ sung (fix-cr182-j01): Công ty tắt ký trên tài liệu thì bước Ký mới dùng cách cũ («Ký qua» và «Người ký phía công ty») và không hiện ô Vai; công ty bật thì ô Vai có sẵn vai «Người ký hợp đồng». Cảnh báo khớp cách đang dùng.
- Kịch bản: khi chọn Theo vai thì bỏ phòng và người, khi chọn lại phòng thì bỏ vai [test: apps/admin-web/src/features/processes/lib/role-pick.test.ts » chọn «Theo vai» bỏ phòng/người, chọn lại phòng thì bỏ vai]
- Kịch bản: khi nhập tên vai thì khoá vai sinh từ tên [test: apps/admin-web/src/features/processes/lib/role-pick.test.ts » khoá vai sinh từ nhãn: bỏ dấu, đ ⇒ d, gạch ngang, ≤ 40]
- Kịch bản: khi chuyển cấp theo vai thì ghi vai vào quy trình [test: apps/admin-web/src/features/processes/lib/role-pick.test.ts » vai chưa đủ không ghi ra def, chuyển cấp theo vai ghi role]
- Kịch bản: khi nhiều bước dùng cùng một vai thì chỉ liệt kê một lần để chọn lại [test: apps/admin-web/src/features/processes/lib/role-pick.test.ts » gom vai đã có (Duyệt, cùng duyệt, chuyển cấp), một khoá một dòng]
- Kịch bản: khi bước Ký có vai người ký thì hợp lệ dù không chọn Ký qua và người ký cố định [test: packages/contracts/src/pack-contracts/esign-node.test.ts » CR-182 · vai người ký thay cho người ký cố định, need_digital=false không ghi ra args]
- Kịch bản: khi lưu bước Ký có vai thì máy chủ chấp nhận và vẫn kiểm theo công ty [test: apps/hub-api/src/modules/packs/contracts/adapters/esign-node.validator.test.ts » có signer_role (không «Ký qua», không người ký cố định) ⇒ hợp lệ, vẫn kiểm theo công ty]
- Kịch bản: khi công ty tắt ký trên tài liệu thì bước Ký mới hiện cách cũ chứ không hiện ô Vai [test: apps/admin-web/src/features/processes/lib/esign-role-ui.test.ts » tắt hoặc chưa biết, chưa có vai ⇒ hiện «Ký qua» + người ký công ty (cách cũ)]
- Kịch bản: khi công ty bật thì bước Ký mới có vai mặc định còn bước đã có vai giữ ô Vai [test: apps/admin-web/src/features/processes/lib/esign-role-ui.test.ts » bật ⇒ ô Vai (mặc định điền sẵn), đã có vai ⇒ ô Vai dù công ty tắt (kèm cảnh báo)]
