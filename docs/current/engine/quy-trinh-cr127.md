# Engine · Quy trình theo CR-127 (mô hình hiện hành)

Cập nhật: 2026-11-11 · Nguồn: CR-127 (`docs/specs/CR-127/spec.md` §3–§5, §12 "Quyết định trong lúc làm"; tiến độ `progress.md`). Code còn ở working tree `staging-improve`, chưa commit. **File này thắng** các file `engine/*`, `admin/*`, `sht/*` còn nói về Thư viện, khe, sao chép, mẫu, máy duyệt cũ (các file đó có biểu ngữ trỏ về đây).

## Một nguồn: quy trình của công ty
| Chủ đề | Hiện hành (CR-127) | Đã gỡ (đừng làm theo file cũ) |
|---|---|---|
| Tạo quy trình | Chỉ từ **sơ đồ trống** (`blankStages(app)` ở hub); tên + app do admin nền tảng chọn (cách A: chọn app trước) | 11 mẫu Sổ Hợp Tác, mẫu Thư viện, sao chép/nhân bản/clone, "Sao chép để sửa", Quay về bản gốc |
| Ai soạn | **Chỉ platform_admin**, cho mọi app, ghi qua `/process-defs?tenant_id=<công ty>`; quản trị công ty **chỉ xem** (readOnly) | tenant_admin sửa/xuất bản bản công ty |
| Cài đặt vận hành | Quản trị công ty vẫn ghi `PUT /tenants/:tid/flow-settings` (`flow_triggers`, `claim_release_h`) — ngoại lệ có chủ ý (spec §12 E8) | — |
| Gán | Quy trình thuộc công ty, áp dụng từ màn soạn; **không tự gán mặc định** cho công ty mới | gán Thư viện theo khe, luật định tuyến, bản riêng nguồn thư viện |
| Khe duyệt HĐ | Không còn khe `contracts.approval`; node Duyệt/Ký số/Kết thúc trong sơ đồ; seed (`seed-niti.data.ts SLOT`, 11 int thư viện) dọn nốt ở Z3d | tool `contracts-route`/`contracts-finalize`, máy duyệt cũ, Mở lại/Thử lại (reopen/retry), thẻ «Xác nhận cấp 1/2» |
| Chưa có quy trình | **Chặn Gửi duyệt**: `409 NO_APPROVAL_FLOW`, chi tiết HĐ `submit_block: 'no_flow'`, `can.submit=false`; HĐ giữ `draft`, không tạo lượt/sự kiện. HĐ nhận từ đối tác không quy trình ⇒ người phụ trách quyết (`awaiting_decision`) | HĐ đi thẳng `done` khi không có quy trình |
| Thứ tự bước | **Nhận việc trước Duyệt** ở mọi quy trình (thẻ «Bạn đang giữ») | Duyệt không cần nhận việc |
| Màn soạn | Vẽ **theo khối** (outline, `setStages`): thêm/sắp bước bằng danh sách khối, `FinishFields`/menu theo app, thanh Lưu nói lý do bị chặn (`blocked-reasons`) | kéo thả palette/canvas làm đường tạo chính (hành vi canvas xem `engine/flow-web.md`, phần còn dùng được) |

## Hợp đồng
- Trạng thái HĐ: `draft | processing | reject | done` (không còn `active`/`needs_review`/`cancelled`…).
- HĐ `done` chỉ đọc; sửa = phiên bản mới (j05/j10). Tạm khoá, giao dịch chờ duyệt, ký cùng lúc, ủy quyền: xem spec §5–§7.
- Mốc: lấy từ trích xuất hoặc sửa ở `draft`; **HĐ thường không còn «+ Thêm mốc»** (kể cả Giao theo %); chỉ HĐ nguyên tắc còn (Nhắc gia hạn, Khác). Xác nhận mốc giao qua `FulfillDialog` (`POST /obligations/:id/fulfill`; vượt tồn ⇒ câu `STOCK_INSUFFICIENT`).
- «Tóm tắt hợp đồng»/«Tạo tóm tắt bằng AI» ⇒ **«Điều cần lưu ý»** (không còn `generate-summary`).
- PDF có dấu: [ADR-0042](../../adr/0042-pdf-viet-font-fontkit.md). Giao dịch (`doc_type='deal'`) không thuộc khoá nội dung.

## Việc của tôi / uỷ quyền
`/my-work` có `delegated_from`; web gọi `/me/delegations` (prod: nginx proxy `deploy/prod-sohoptac2/nginx.conf`).

## Bằng chứng, nhận việc, uỷ quyền — gộp 2026-11-12 (sec-fix-1112, fix-sec-seed)
- **Bằng chứng chỉ gắn tệp/chữ ký của chính người ghi.** Tệp của người khác ⇒ từ chối, không ghi gì, việc vẫn mở; API trả 422 `EVIDENCE_FILE_NOT_OWNED` (DB: 42501), cả khi duyệt qua cổng duyệt kèm tệp. Code: `apps/hub-api/src/modules/processes/gates/`. Web có câu cho mã này (`claim.ts`, `api-exec.ts`).
  - Kịch bản: A gắn tệp/chữ ký của B ⇒ từ chối; tệp của A thì ghi được [test: apps/hub-api/src/modules/processes/gates/evidence-owner.int.test.ts » A gắn tệp / chữ ký của B]
  - Kịch bản: duyệt qua cổng kèm tệp của B ⇒ 422, việc vẫn mở [test: apps/hub-api/src/modules/processes/gates/evidence-owner.int.test.ts » duyệt qua cổng duyệt kèm tệp của B]
- **Người gửi không nhận việc ở bước «loại người gửi».** Kể cả thành viên phòng hay nhóm Toàn quyền ⇒ 403 `STARTER_CANNOT_REVIEW`, việc vẫn chưa ai giữ; bước không bật cờ thì nhận bình thường.
  - Kịch bản: người gửi thuộc phòng [test: apps/hub-api/src/modules/processes/gates/claim-starter.int.test.ts » người gửi thuộc phòng]
  - Kịch bản: người gửi chỉ thuộc Group Toàn quyền [test: apps/hub-api/src/modules/processes/gates/claim-starter.int.test.ts » người gửi chỉ thuộc Group Toàn quyền]
  - Kịch bản: bước không bật exclude_starter [test: apps/hub-api/src/modules/processes/gates/claim-starter.int.test.ts » bước không bật exclude_starter]
- **Uỷ quyền chỉ giữa nhân viên nội bộ còn hoạt động**; user đối tác ⇒ `DELEGATE_NO_ACCESS`, không ghi.
  - Kịch bản: uỷ quyền cho user đối tác bị chặn [test: apps/hub-api/src/modules/processes/delegations/delegations-external.int.test.ts » A uỷ quyền cho user đối tác]
- Tin nhắn không gắn được tệp hợp đồng: [pack-contracts/tin-nhan.md](../pack-contracts/tin-nhan.md) mục 4.

## e2e hiện hành
Hành trình thật: `e2e/cr127/j01–j14` (soạn → áp dụng, uỷ quyền, thực hiện/giao thiếu/phạt, tạm khoá, giao dịch chờ duyệt, hai công ty gửi/nhận, ký cùng lúc, phiên bản, nhận việc, chưa có quy trình). Các e2e `cr121-*`/`cr122-*`/`cr123-*`/`cr124-q5,q6`/`cr125-*` (mẫu thư viện, sao chép, kéo thả, phiếu máy cũ…) **đã xoá** (progress.md Q9–Q11); các dòng Kịch bản trỏ tới chúng đã bị gỡ khỏi `docs/current`.

## Chưa rõ / còn hoãn
- Perf DOC-model list-frame (p95 51–100 ms > 50), `/payments` 158 ms, E6 sweep 60–76 ms: **chưa đạt, hoãn**.
- Các file cũ chỉ có biểu ngữ, **chưa viết lại từng mục** (đợt gộp riêng): `engine/thu-vien-quy-trinh.md`, `company-flows*.md`, `flow-templates.md`, `cong-ty-quy-trinh.md`, `seed-cau-hinh-cong-ty.md`, `manual-start-ui.md`, `admin/thu-vien-*.md`, `admin/trinh-sua-quy-trinh-chi-xem.md`, `sht/duyet-ky-so.md`, `sht/chung-tu.md`, `sht/onboarding-cong-ty.md`.

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d1) — lát: cr139a-starter-head, cr139b-ui

#### Yêu cầu: Bước Duyệt có kiểu người duyệt «Trưởng phòng của người đề xuất» (nguồn: cr139a-starter-head)
Bước Duyệt `approver_mode='starter_head'` giao cho trưởng phòng của người gửi, phân giải một lần khi mở việc: phòng không có trưởng hoặc trưởng là người gửi ⇒ lên phòng cha; không ai ⇒ giao quản trị công ty (không treo); uỷ quyền của người được chọn vẫn áp; không bao giờ lấy người của công ty khác; bước kiểu cũ chạy như cũ.
⚠ Chờ gộp: cr159-flows-chain (có nhắc `starter_head`; đợt sau đối chiếu).
- Kịch bản: nhân viên phòng A gửi ⇒ chỉ trưởng phòng A quyết được [test: apps/hub-api/src/modules/processes/core/starter-head.int.test.ts » NV phòng A gửi]
- Kịch bản: phòng không có trưởng ⇒ trưởng phòng cha [test: apps/hub-api/src/modules/processes/core/starter-head.int.test.ts » phòng không có trưởng]
- Kịch bản: trưởng phòng tự gửi ⇒ trưởng phòng cấp trên [test: apps/hub-api/src/modules/processes/core/starter-head.int.test.ts » trưởng phòng tự gửi]
- Kịch bản: không tìm được ai ⇒ giao quản trị công ty, việc không treo [test: apps/hub-api/src/modules/processes/core/starter-head.int.test.ts » không ai]
- Kịch bản: trưởng phòng đã uỷ quyền ⇒ người được uỷ quyền quyết thay [test: apps/hub-api/src/modules/processes/core/starter-head.int.test.ts » uỷ quyền của trưởng A]
- Kịch bản: người gửi công ty khác không lấy trưởng phòng công ty này [test: apps/hub-api/src/modules/processes/core/starter-head.int.test.ts » chéo tenant]
- Kịch bản: bước người duyệt cụ thể (kiểu cũ) chạy như cũ [test: apps/hub-api/src/modules/processes/core/starter-head.int.test.ts » hồi quy]
- Kịch bản: chọn trưởng gần nhất khi thuộc nhiều phòng, bỏ người gửi và người bị khoá [test: apps/hub-api/src/modules/processes/domain/tasks/starter-head.rules.test.ts » pickStarterHead]

#### Yêu cầu: Editor bước Duyệt chọn được «Trưởng phòng của người đề xuất» (nguồn: cr139b-ui)
Ô «Ai duyệt» có lựa chọn «Trưởng phòng của người đề xuất» (kể cả mẫu Thư viện): lưu `approver_mode='starter_head'` không phòng, hợp lệ không cần chọn phòng; chọn lại phòng/người thì bỏ kiểu này; thẻ và tóm tắt bước nói «trưởng phòng của người gửi».
- Kịch bản: chọn kiểu mới ⇒ bỏ phòng và người, chọn lại ⇒ bỏ kiểu mới [test: apps/admin-web/src/features/processes/lib/approve-panel.test.ts » CR-139 · Trưởng phòng của người đề xuất]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d4) — lát: cr184-deleg, cr184-deleg2, cr184-deleg3, cr182-roles

#### Yêu cầu: Form uỷ quyền khi vắng dùng nhãn nghiệp vụ (CR-184) (nguồn: cr184-deleg)
Form «Uỷ quyền khi vắng»: «Người vắng», «Giao việc cho», loại «Ký hợp đồng» (thay «Ký số»), câu phụ «Trong thời gian này, việc mới của người vắng tự chuyển sang người được giao»; «Ký hợp đồng» chỉ chọn được khi người được giao thuộc nhóm người ký hợp đồng (`DELEGATE_NOT_SIGNER`, luật không đổi).
⚠ Bố cục form đã đổi ở mục «Form uỷ quyền khi vắng là một câu và có lịch sử» (cr184-deleg2) bên dưới; nhãn «Ký hợp đồng» và `DELEGATE_NOT_SIGNER` giữ nguyên.
- Kịch bản: khi A đặt uỷ quyền cho B thì form dùng nhãn mới và B thấy việc của A [test: e2e/cr181/delegation-sign.spec.ts » trưởng phòng đặt uỷ quyền «Duyệt» cho kế toán]
- Kịch bản: khi người được uỷ quyền ký và Đạt thì hồ sơ duyệt ghi thay người vắng [test: e2e/cr181/delegation-sign.spec.ts » hồ sơ duyệt ghi người ký thật là kế toán và «thay» trưởng phòng]

#### Yêu cầu: Form uỷ quyền khi vắng là một câu và có lịch sử (CR-184) (nguồn: cr184-deleg2)
Form: «[Tôi ▾] vắng từ [ngày] đến hết [ngày] giao việc [Duyệt] [Ký hợp đồng] [Bổ sung thông tin] [Xác nhận mốc] cho [người ▾] [Lưu uỷ quyền]»; ô «Người vắng» chỉ hiện với quản trị công ty; mặc định bật «Duyệt»; «Ký hợp đồng» khoá kèm lý do khi người nhận không thuộc nhóm người ký. «Đang uỷ quyền» chỉ gồm bản chưa thu hồi và chưa hết hạn. «Lịch sử uỷ quyền» (thu gọn, tải dần): ai vắng → giao ai, ngày, loại việc, ai đặt, trạng thái (còn hiệu lực / hết hạn / đã thu hồi + ai thu hồi, lúc nào), số việc đã làm thay và danh sách việc. Người thường thấy uỷ quyền có mình; quản trị công ty thấy cả công ty.
- Kịch bản: khi A đặt uỷ quyền chọn «Duyệt» cho B thì form một câu lưu được và dòng hiện ở «Đang uỷ quyền» [test: e2e/cr181/delegation-sign.spec.ts » trưởng phòng đặt uỷ quyền «Duyệt» cho kế toán]
- Kịch bản: khi mở «Lịch sử uỷ quyền» thì thấy trạng thái, số việc đã làm thay và mở được hợp đồng [test: e2e/cr181/delegation-sign.spec.ts » Lịch sử uỷ quyền (thu gọn)]
- Kịch bản: khi uỷ quyền hết hạn, thu hồi hoặc quản trị đặt thay thì lịch sử ghi đúng trạng thái, người đặt, người thu hồi, số việc [test: apps/hub-api/src/modules/processes/delegations/delegations-history.int.test.ts » trạng thái, người đặt thay, người thu hồi]
- Kịch bản: khi người thường mở lịch sử thì chỉ thấy uỷ quyền có mình, quản trị thấy cả công ty [test: apps/hub-api/src/modules/processes/delegations/delegations-history.int.test.ts » phạm vi xem]
- Kịch bản: khi lịch sử dài thì tải dần theo trang [test: apps/hub-api/src/modules/processes/delegations/delegations-history.int.test.ts » tải dần]
- Kịch bản: khi người không liên quan mở việc làm thay của uỷ quyền thì bị từ chối, người thu hồi được ghi [test: apps/hub-api/src/modules/processes/delegations/delegations-history.int.test.ts » danh sách việc làm thay]
- Kịch bản: mặc định chỉ bật «Duyệt» và bỏ «Ký hợp đồng» khi người nhận không thuộc nhóm người ký [test: apps/workspace-web/src/features/settings/lib/delegation.test.ts » mặc định chỉ bật]

#### Yêu cầu: Lịch sử uỷ quyền tải dần theo con trỏ và không lộ mã hợp đồng (CR-184) (nguồn: cr184-deleg3)
Lịch sử và danh sách việc làm thay tải dần theo con trỏ (`next_cursor`); mã hợp đồng của việc làm thay chỉ hiện cho người vắng, người được giao và quản trị công ty. Hỏi «Ký hợp đồng» chọn được cho ai chỉ trả lời cho người có thể chọn làm người nhận.
- Kịch bản: khi lịch sử dài thì tải dần theo con trỏ, không trùng dòng, con trỏ sai bị từ chối [test: apps/hub-api/src/modules/processes/delegations/delegations-history.int.test.ts » tải dần theo con trỏ]
- Kịch bản: khi trưởng phòng xem việc làm thay thì không thấy mã hợp đồng [test: apps/hub-api/src/modules/processes/delegations/delegations-history.int.test.ts » việc làm thay: con trỏ]
- Kịch bản: khi hỏi người không thuộc công ty thì trả không chọn được [test: apps/hub-api/src/modules/processes/delegations/delegations-history.int.test.ts » esign-eligible]
- Kịch bản: con trỏ mã hoá giữ micro-giây [test: apps/hub-api/src/modules/processes/delegations/delegations.cursor.test.ts » mã hoá rồi giải mã]

#### Yêu cầu: Giao việc theo vai cho bước Duyệt và bước Ký (nguồn: cr182-roles)
Bước Duyệt (kể cả nhóm cùng duyệt, chuyển cấp) và bước Ký ghi vai; quản trị công ty giao nhóm hoặc một người cho vai, một vai nhiều bước giao một lần. Lúc bắt đầu lượt, vai được đổi thành người làm trong ảnh chụp; vai chưa giao thì lượt mở từ sự kiện không mở được và dừng chờ.
- Kịch bản: khi quản trị giao nhóm cho vai thì lượt mới của quy trình có nhóm đó ở bước Duyệt [test: apps/hub-api/src/modules/processes/roles/roles.int.test.ts » giao nhóm ⇒ lượt mới có group_id của nhóm, vai Ký chưa giao ⇒ unassigned chặn]
- Kịch bản: khi đổi giao việc thì ảnh chụp đã lấy giữ người cũ còn lượt mới dùng người mới [test: apps/hub-api/src/modules/processes/roles/roles.int.test.ts » BR-G2: đổi giao việc ⇒ ảnh chụp đã lấy giữ người cũ, lượt MỚI dùng người mới, bỏ giao ⇒ vai trống + chặn]
- Kịch bản: khi người thường ghi giao việc thì bị từ chối [test: apps/hub-api/src/modules/processes/roles/roles.int.test.ts » người thường gọi thẳng hub.role_assign (không cờ quản trị công ty) ⇒ 42501, không ghi gì]
- Kịch bản: khi công ty khác đọc giao việc thì không thấy [test: apps/hub-api/src/modules/processes/roles/roles.int.test.ts » công ty khác KHÔNG đọc giao việc của công ty A]
- Kịch bản: khi giao việc thì ghi nhật ký trước và sau [test: apps/hub-api/src/modules/processes/roles/roles.int.test.ts » quản trị giao NHÓM ⇒ ghi + audit role_assigned trước rỗng và sau nhóm, cả hai đích hay nhóm công ty khác ⇒ 22023]
- Kịch bản: khi quản trị gói Sổ Hợp Tác không phải tenant admin ghi giao việc thì được còn người thường bị 403 [test: apps/hub-api/src/modules/packs/contracts/adapters/approval-flow-roles.int.test.ts » quản trị gói Sổ Hợp Tác (vai member, KHÔNG phải tenant admin) PUT ⇒ 200, nhóm kèm thành viên, audit role_assigned]
- Kịch bản: khi đổi giao việc của vai bước sau thì bước đó mở ra cho người mới còn bước đã mở giữ người cũ [test: apps/hub-api/src/modules/processes/roles/roles.int.test.ts » BR-G2: lượt đang ở bước 1, đổi giao việc vai bước 2 ⇒ bước 2 mở ra cho người mới, bước 1 (đã mở) giữ người cũ, vai bỏ giao ⇒ giữ giá trị cũ]
- Kịch bản: khi vai chặn chưa giao thì không mở được lượt [test: apps/hub-api/src/modules/processes/roles/roles.int.test.ts » lượt mở (tay hay từ sự kiện) mà còn vai chặn chưa giao ⇒ từ chối 422 kèm tên vai]
- Kịch bản: khi người được giao bị khoá thì coi như chưa giao [test: apps/hub-api/src/modules/processes/roles/roles.int.test.ts » người được giao bị khoá sau khi giao ⇒ coi như chưa giao]
- Kịch bản: khi tính ra người làm từ vai thì đúng cho duyệt, cùng duyệt, chuyển cấp, ký [test: packages/contracts/src/flow/with-roles.test.ts » review: giao nhóm ⇒ group_id, giao người ⇒ approver_user_id, bỏ mã cũ]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d5) — lát: cr182-migrate, fix-cr182-role-save, fix-cr182-off-sign

#### Yêu cầu: Chuyển quy trình hiện tại sang giao việc theo vai (nguồn: cr182-migrate)
Khi triển khai, quy trình đang dùng được thêm vai theo nhóm/người đang chọn và quản trị giao sẵn đúng nhóm/người đó; mọi cấu hình cũ giữ nguyên, hợp đồng đang duyệt dở chạy tiếp theo ảnh chụp cũ, chạy lại không nhân đôi. Bước Ký nhiều người/nhóm không tự chuyển được nên giữ cấu hình cũ.
- Kịch bản: khi chuyển quy trình cũ thì có vai và giao việc đúng, giữ trường cũ, không đổi mẫu của Rowan, bước Ký nhiều người và lượt đang chạy [test: apps/hub-api/src/modules/processes/roles/roles-migrate.int.test.ts » def cũ (nhóm, nhóm cùng duyệt, chuyển cấp, người duyệt, Ký 1 nhóm) ⇒ có vai + giao việc đúng, trường cũ GIỮ, mẫu dlc, Ký nhiều người, lượt đang chạy không đổi]
- Kịch bản: khi mẫu Thư viện dùng mã nhóm thì công ty có nhóm cùng mã được giao còn công ty thiếu nhóm thì chưa giao [test: apps/hub-api/src/modules/processes/roles/roles-migrate.int.test.ts » def Thư viện theo MÃ nhóm: công ty có nhóm cùng mã ⇒ giao, công ty không có ⇒ chưa giao, bản xuất bản nhận cùng vai]
- Kịch bản: khi chạy chuyển lần hai thì không nhân đôi và hàng quản trị đã bỏ giao không hồi sinh [test: apps/hub-api/src/modules/processes/roles/roles-migrate.int.test.ts » chạy migration LẦN HAI ⇒ không nhân đôi, không đổi gì, hàng quản trị đã bỏ giao không hồi sinh]

#### Yêu cầu: Bước Ký có vai chạy theo công tắc ký trên tài liệu (nguồn: cr182-migrate)
Công ty bật «ký trên tài liệu»: bước Ký có vai ký trên tài liệu với người ký lấy từ vai, bỏ «Ký qua» cũ. Công ty tắt: chạy như cũ («Ký qua» và người ký phía công ty). Vai chưa có người thì không gửi ký.
- Kịch bản: khi công ty tắt thì giữ cách ký cũ còn khi bật thì ký trên tài liệu theo vai [test: apps/hub-api/src/modules/processes/roles/roles-migrate.int.test.ts » công ty TẮT ⇒ giữ provider cũ + người ký như cũ, BẬT ⇒ provider = ondoc, người ký từ vai (bỏ provider cũ)]
- Kịch bản: khi bước Ký có vai thì tool gửi ký chạy theo công tắc và không lùi về người bắt đầu lượt [test: apps/hub-api/src/modules/packs/contracts/adapters/intake.tools.esign-node.test.ts » công ty BẬT ⇒ ký trên tài liệu với người ký giải từ vai, BỎ provider cũ (kể cả docusign / trống)]
- Kịch bản: khi công ty tắt thì chạy như cũ và thiếu «Ký qua» thì báo lỗi rõ [test: apps/hub-api/src/modules/packs/contracts/adapters/intake.tools.esign-node.test.ts » công ty TẮT ⇒ chạy như cũ: gửi qua provider cũ, bước kiểu mới không có provider ⇒ ONDOC_NOT_ENABLED, provider ondoc ⇒ ONDOC_NOT_ENABLED]
- Kịch bản: khi vai ký chưa giao người thì báo thiếu người ký ở cả hai chế độ [test: apps/hub-api/src/modules/packs/contracts/adapters/intake.tools.esign-node.test.ts » vai chưa giao (không có company_signers) ⇒ ESIGN_NODE_NO_SIGNER ở cả hai chế độ, không lùi về người bắt đầu lượt]

#### Yêu cầu: Chuông «Chưa giao người» cho quản trị công ty (nguồn: cr182-migrate)
Hợp đồng mở lượt không được vì vai chưa giao người thì quản trị công ty nhận chuông «Hợp đồng <tên> đang chờ: vai <nhãn> chưa giao người» kèm đường dẫn tới Cài đặt › Quy trình duyệt; gửi lại không nhân đôi.
- Kịch bản: khi vai chưa giao thì quản trị nhận chuông đúng nội dung và đường dẫn, người thường không nhận, không nhân đôi [test: apps/hub-api/src/modules/processes/roles/roles-migrate.int.test.ts » vai chưa giao ⇒ chuông tới quản trị công ty (không tới người thường), nội dung + link đúng, gửi lại không nhân đôi, mã không phải vai ⇒ không chuông]

#### Yêu cầu: Vai chưa giao mà còn cấu hình cũ thì chạy như trước (nguồn: cr182-migrate)
Quy trình có vai mà vai chưa giao người, nhưng chỗ đó còn nhóm/người cũ (mẫu Thư viện dùng qua khe, công ty gán mẫu sau ngày chuyển, quy trình đã chuyển nhưng bỏ giao), thì chạy theo cấu hình cũ, không chặn, không chuông. Chỉ quy trình kiểu mới (không còn gì cũ) mới bị chặn khi vai chưa giao. Nhóm cùng lúc có người duyệt cụ thể thì giữ người cụ thể và không tự chuyển thành vai.
- Kịch bản: khi công ty dùng mẫu qua khe không có dòng gán thì việc vẫn tạo đúng nhóm như trước [test: apps/hub-api/src/modules/processes/roles/roles-migrate.int.test.ts » (a) công ty dùng mẫu Thư viện qua khe (không có company_flows, không hàng giao) ⇒ việc đúng nhóm như trước]
- Kịch bản: khi công ty được gán mẫu sau ngày chuyển thì việc vẫn tạo đúng nhóm như trước [test: apps/hub-api/src/modules/processes/roles/roles-migrate.int.test.ts » (b) công ty được gán mẫu SAU ngày migrate (có company_flows, chưa có hàng giao) ⇒ việc đúng nhóm như trước]
- Kịch bản: khi quy trình kiểu mới chưa giao vai thì vẫn bị chặn [test: apps/hub-api/src/modules/processes/roles/roles-migrate.int.test.ts » quy trình kiểu MỚI (vai, không còn cấu hình cũ) chưa giao ⇒ vẫn chặn ROLE_UNASSIGNED]
- Kịch bản: khi vai chưa giao mà còn cấu hình cũ thì giữ cũ và không chặn [test: packages/contracts/src/flow/with-roles.test.ts » Duyệt / cùng duyệt / Ký còn cấu hình cũ ⇒ giữ nguyên, báo không chặn, không còn gì cũ ⇒ chặn]
- Kịch bản: khi giao nhóm mà bước còn người duyệt cụ thể thì giữ người cụ thể [test: packages/contracts/src/flow/with-roles.test.ts » giao NHÓM mà bước còn người duyệt cụ thể ⇒ giữ người cụ thể (người thắng như engine cũ)]
- Kịch bản: khi bước có cả nhóm lẫn người duyệt cụ thể thì migration bỏ qua, không thêm vai [test: apps/hub-api/src/modules/processes/roles/roles-migrate.int.test.ts » def cũ (nhóm, nhóm cùng duyệt, chuyển cấp, người duyệt, Ký 1 nhóm) ⇒ có vai + giao việc đúng, trường cũ GIỮ, mẫu dlc, Ký nhiều người, lượt đang chạy không đổi]

#### Yêu cầu: Lưu và bật quy trình có bước chỉ dùng vai (nguồn: fix-cr182-role-save)
Bước Duyệt (kể cả nhóm cùng duyệt) chỉ khai vai, không chọn nhóm hay người, vẫn lưu và bật được; người làm do quản trị công ty giao cho vai và được giải khi mở lượt.
- Kịch bản: khi lưu quy trình bật có bước Duyệt chỉ có vai thì lưu được rồi giao người cho vai thì lượt chạy giải ra người đó [test: apps/hub-api/src/modules/processes/defs/defs-flow.int.test.ts » bước Duyệt chỉ có `role` ⇒ lưu 2xx (không PROCESS_DEF_INCOMPLETE), rồi giao người ⇒ lượt chạy giải được vai]
- Kịch bản: khi bước Duyệt hoặc nhóm cùng duyệt có vai thì luật đủ người làm coi là đủ [test: apps/hub-api/src/modules/processes/defs/def-group-keys.rules.test.ts » CR-182 · vai (`after.role`, nhóm cùng duyệt có `role`) tính là đã có người làm, vai rỗng/sai dạng thì không]
- Kịch bản: khi trình soạn chọn Theo vai đã nhập nhãn thì không báo thiếu nhóm [test: apps/admin-web/src/features/processes/lib/def-form.test.ts » CR-182 · bật khi bước Duyệt chỉ có vai ⇒ không báo thiếu Group, vai chưa nhập nhãn thì vẫn báo]

#### Yêu cầu: Bước Ký theo vai chỉ lưu được khi công ty bật ký trên tài liệu (nguồn: fix-cr182-off-sign)
Bước Ký chỉ có vai (không chọn cách ký cũ) bị chặn khi lưu hoặc bật quy trình nếu công ty chưa bật ký trên tài liệu, với câu «Công ty chưa bật ký trên tài liệu (Cài đặt › Chữ ký): bước Ký cần chọn cách ký cũ hoặc bật ký trên tài liệu». Công ty tắt thì bước Ký mới giữ cách cũ.
- Kịch bản: khi công ty tắt thì bước chỉ có vai bị chặn đúng mã còn công ty bật thì lưu được [test: apps/hub-api/src/modules/packs/sign-flow.int.test.ts » CR-182 · bước Ký chỉ có signer_role (không provider): công ty TẮT ký trên tài liệu ⇒ ONDOC_NOT_ENABLED, BẬT ⇒ lưu được, có provider cũ ⇒ vẫn lưu được, options báo cờ]
- Kịch bản: khi công ty tắt thì trình soạn không tự gán vai, ẩn nút chuyển sang vai và cảnh báo bước chỉ có vai [test: apps/admin-web/src/features/processes/lib/esign-role-ui.test.ts » công ty TẮT: không tự gán vai, không nút chuyển, bước chỉ có vai thì cảnh báo]
