# Sổ Hợp Tác · Duyệt, ký số — thẻ duyệt, đính tệp, băng đầu trang (CR-170…174)

Cập nhật: 2026-12-01 · Nguồn: cr170-approve-evidence-ux, cr173-attach-redesign, cr174-skipped-steps, fix-return-reason (đợt gop-2026-12-01-d3). Tách từ `duyet-ky-so.md` (giới hạn 400 dòng).

#### Yêu cầu: Bấm Duyệt khi bước đòi bằng chứng thì đưa người dùng tới ô bằng chứng (nguồn: cr170-approve-evidence-ux)
Bước duyệt vẫn bắt buộc ý kiến (và chữ ký hoặc tệp nếu bước đòi). Bấm «Duyệt» (hoặc Trả lại/Từ chối dùng cùng ô) ở đầu trang HĐ ⇒ trang cuộn mượt tới ô bằng chứng (tức thì nếu người dùng giảm chuyển động), con trỏ vào ô ý kiến, ô nổi viền vài giây, có câu «Ghi ý kiến và đính chữ ký hoặc tệp để duyệt». Nút xác nhận «Duyệt» (chính) tách khỏi «Huỷ». Thiếu bằng chứng mà bấm «Duyệt» ⇒ câu lỗi tại chỗ nói thiếu gì. Không đổi luật hay API.
- Kịch bản: khi mở ô bằng chứng thì cuộn tới ô và đặt con trỏ vào ô ý kiến [test: apps/workspace-web/src/platform/flow/lib/reveal.test.ts » cuộn mượt tới giữa khung nhìn và focus ô ý kiến]
- Kịch bản: khi người dùng giảm chuyển động thì cuộn tức thì [test: apps/workspace-web/src/platform/flow/lib/reveal.test.ts » giảm chuyển động ⇒ cuộn tức thì]
- Kịch bản: khi bấm Duyệt ở đầu trang thì ô bằng chứng trong khung nhìn, thiếu ý kiến báo thiếu, đủ thì duyệt xong [test: e2e/cr127/j11-nhan-viec-tat-ca.spec.ts » CR-170: Duyệt ở đầu trang ⇒ ô bằng chứng trong khung nhìn, con trỏ ở ô ý kiến, thiếu ý kiến báo thiếu, đủ thì duyệt xong]

#### Yêu cầu: Mọi ô «đính tệp» của Sổ Hợp Tác là một vùng kéo-thả chung (CR-173) (nguồn: cr173-attach-redesign)
Ô bằng chứng khi duyệt/ký, «Tài liệu kèm», trang tải HĐ, «Tải lên bản đã ký», tải phiên bản, Nâng thành HĐ, báo giá, ô tệp của form quy trình / phiếu yêu cầu dùng `AttachDropzone`: viền nét đứt bo góc, biểu tượng tải lên, «Kéo thả tệp vào đây hoặc **Chọn tệp**», dòng «Hỗ trợ PDF, DOCX · tối đa 20 MB mỗi tệp», đổi màu và chữ «Thả tệp để đính kèm» khi rê tệp. Tệp đã chọn là thẻ (biểu tượng theo loại, tên cắt giữa, dung lượng, tiến trình, ✕), lỗi sai loại/quá cỡ/quá số lượng hiện ngay dưới vùng. Ô một tệp (bản đã ký, phiên bản) thu thành một hàng khi đã có tệp.
- Kịch bản: vùng kéo-thả có câu «Kéo thả… Chọn tệp», gợi ý loại + dung lượng, ô tệp ẩn đúng accept [test: apps/chat-web/src/features/attachments/components/AttachDropzone.test.tsx » AttachDropzone]
- Kịch bản: một tệp ⇒ không `multiple`, nhiều tệp ⇒ có [test: apps/chat-web/src/features/attachments/components/AttachDropzone.test.tsx » AttachDropzone]
- Kịch bản: đang tải/khoá thì nút Chọn tệp khoá, lỗi hiện tại chỗ [test: apps/chat-web/src/features/attachments/components/AttachDropzone.test.tsx » AttachDropzone]
- Kịch bản: lỗi tại chỗ trên thẻ, đang tải có thanh tiến trình [test: apps/chat-web/src/features/attachments/components/AttachDropzone.test.tsx » thẻ tệp đã chọn (CR-173)]
- Kịch bản: sai loại, quá cỡ, quá số lượng tách đúng thứ tự [test: packages/web-kit/src/attach-layout.test.ts » CR-173 · validateFiles]
- Kịch bản: «Tài liệu kèm» hiện vùng nét đứt, rê tệp đổi trạng thái [test: e2e/contracts-web/cr173-attach-dropzone.cw.ts » CR173 · vùng đính tệp: viền nét đứt, câu kéo thả + nút Chọn tệp, rê tệp ⇒ đổi trạng thái]
- Kịch bản: thả tệp vào vùng thì gửi lên Tài liệu kèm [test: e2e/contracts-web/cr173-attach-dropzone.cw.ts » CR173 · thả tệp vào vùng ⇒ gửi tệp lên Tài liệu kèm]

#### Yêu cầu: Bước thuộc nhánh không đi vào hiện «Bỏ qua» (nguồn: cr174-skipped-steps)
Trong danh sách các bước duyệt, bước của nhánh không đi vào (nhánh rẽ khác được chọn, hoặc lượt đã kết thúc mà bước chưa chạy) hiện «Bỏ qua» bằng chữ mờ, không chấm chờ và không câu «đang chờ». Bước tương lai của lượt còn chạy hiện như cũ.
- Kịch bản: khi stage của nhánh không đi vào bị bỏ qua thì bước hiện Bỏ qua, không Đang chờ [test: apps/hub-api/src/modules/processes/runs/pack-runs-modules.test.ts » nhánh không đi vào]
- Kịch bản: khi lượt đã kết thúc mà bước chưa từng chạy thì bước hiện Bỏ qua [test: apps/hub-api/src/modules/processes/runs/pack-runs-modules.test.ts » lượt đã kết thúc mà bước chưa từng chạy]
- Kịch bản: khi lượt còn chạy thì bước tương lai vẫn Chưa tới và bước đang chờ vẫn Đang chờ [test: apps/hub-api/src/modules/processes/runs/pack-runs-modules.test.ts » lượt còn chạy]

#### Yêu cầu: Băng đầu trang HĐ nói rõ ai trả lại / từ chối và vì sao (nguồn: fix-return-reason)
Băng đầu trang (`head-banner`) khi HĐ về Nháp hoặc «Từ chối» hiện người làm, lúc làm và LÝ DO của bước quyết. Một nguồn mỗi loại: lý do người duyệt nhập nằm ở sự kiện `stage_decided`; ý kiến đi theo bằng chứng (`opinion_plus`) hub đưa sẵn ở `return_reason` của chi tiết HĐ (đã lọc BR-26, cho cả Trả lại lẫn Từ chối); lời đối tác nằm ở `partner_replied.reason`. Quyết định của đối tác hiện tên công ty đối tác, không lộ người bên kia, không dùng `return_reason` của vòng nội bộ cũ. «Lịch sử thay đổi» cũng kèm lý do dưới dòng Trả lại / Từ chối / đối tác trả lời.
- Kịch bản: khi trưởng phòng Trả lại với ý kiến đi theo bằng chứng thì băng hiện người quyết và lý do hub đưa sẵn [test: apps/workspace-web/src/features/contract-review/lib/head-banner.test.ts » nội bộ: sự kiện kết cục không có lý do]
- Kịch bản: khi trưởng phòng Từ chối thì băng cũng hiện lý do [test: apps/workspace-web/src/features/contract-review/lib/head-banner.test.ts » nội bộ: Từ chối cũng hiện lý do]
- Kịch bản: khi người duyệt tự nhập lý do thì lý do đó thắng return_reason [test: apps/workspace-web/src/features/contract-review/lib/head-banner.test.ts » lý do người duyệt nhập]
- Kịch bản: khi đối tác Trả lại thì băng hiện tên công ty đối tác và lý do đối tác nêu [test: apps/workspace-web/src/features/contract-review/lib/head-banner.test.ts » đối tác trả lại]
- Kịch bản: khi đối tác Từ chối thì băng hiện từ chối kèm lý do đối tác [test: apps/workspace-web/src/features/contract-review/lib/head-banner.test.ts » đối tác từ chối]
- Kịch bản: khi kết cục mới không có nguồn thì không mượn lý do của vòng cũ [test: apps/workspace-web/src/features/contract-review/lib/head-banner.test.ts » không ăn lý do của vòng cũ]
- Kịch bản: khi xem lịch sử thì dòng Trả lại / Từ chối / đối tác trả lời kèm lý do [test: apps/workspace-web/src/features/contract-review/lib/manage.test.ts » dòng kèm lý do]
- Kịch bản: khi HĐ bị Từ chối thì hub trả lý do của lần Từ chối (kể cả ý kiến ở bằng chứng) và chỉ người trong quy trình đọc được [test: apps/hub-api/src/modules/packs/contracts/adapters/expiry-outcome.int.test.ts » Từ chối ⇒ return_reason]
- Kịch bản: khi mở HĐ vừa bị Trả lại / Từ chối / đối tác trả lại thì băng đầu trang hiện lý do [test: e2e/contracts-web/fix-return-reason.cw.ts » Trưởng phòng Trả lại]
