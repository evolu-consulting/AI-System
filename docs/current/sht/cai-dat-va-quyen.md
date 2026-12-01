# Sổ Hợp Tác · Cài đặt, quyền, cờ

Cập nhật: 2026-10-27 · Gộp từ: V2-L (Cài đặt), DOC-legal, delivery-opts, contract-flow, cf-esign-docusign, REP-v3(-ui), K4, engine-flag-tenant, chat-api-gate.

## 1. Quyền trong gói `contracts`
- Ba mức guard: `read` (xem), `write` (ghi), `admin` (quản lý = Group vai `contracts-owner`). Vai editor tương ứng `write` (tên Group `contracts-editor` có trong mẫu duyệt mặc định; ánh xạ đầy đủ xem "Chưa rõ"). Viewer ghi ⇒ 403 `PACK_FORBIDDEN` (kiểm trước khi đọc thân, 0 SQL). Guard: `packGuard(view, "contracts", action)`, luật `checkPackAccess` (`kit/domain/pack-access.rules.ts`).
- Hiển thị theo RLS tenant + visibility (M1/M1b): chứng từ không thấy ⇒ 404; HĐ NT cha không thấy ⇒ `frame.restricted`.
- Việc cần quyền `admin` (owner gói): xoá chứng từ; mở lại HĐ (hoặc người phụ trách, `chung-tu.md` §4); `PUT /company`; `PUT /esign/settings`; `PUT /esign/anchors`; `PUT /approval-settings` (`PUT /approval-flow` đã bỏ, CR-105); `POST /contracts/:id/approval/reopen`; gỡ cờ đỏ (`partner-events/:id/void` dòng nghiêm trọng); `switch-preview`; bước Dify catalog (`/dify-workflows`).
- Việc `write`: tải lên/tạo giao dịch, sửa trường (HĐ chưa khoá), mốc, settle, ghi sao/việc với đối tác, ghi cờ đỏ, attach/gỡ HĐ NT, nâng thành HĐ, quyết bước duyệt (theo `can_act` của engine).
- Dock trợ lý Sổ Hợp Tác: chỉ vào hội thoại `surface=contracts`; hub-api trả 403 `CHAT_APP_DISABLED` khi Chat App tắt (chat-api-gate). Nguồn: `docs/specs/chat-api-gate/tasks.md`.

- User ngoài (`kind=external`, Community): contracts 0067 policy `ext_deny` ⇒ 0 hàng ở mọi bảng gói; người được giao HĐ, `/directory`, members-pickers không liệt kê họ; guard gói chỉ cho `community` (gộp com-c2-ext-deny, `current/community/nghiep-vu.md` §13). Chủ quản dùng Community qua Group `community-owner`.

## 2. Màn Cài đặt (contracts-web, `/settings`, `SettingsDialog.tsx`; năm mục `SECTIONS` = co, rep, biz, scout, flow)
| Mục | Nội dung | Ghi |
|---|---|---|
| Công ty (`CompanyPane.tsx`) | thông tin công ty (`GET|PUT /company`); cờ duyệt `approval_enabled`; **Kho & giao hàng**: `allow_negative_stock` (mặc định tắt); **Ngưỡng cảnh báo pháp lý** `legal_warn_threshold` (mặc định 5.000.000, 0 = tắt) | chỉ `admin` ghi; nhật ký `approval_settings_audit` |
| Quy trình duyệt | CR-105: chỉ hiện quy trình đang dùng + link editor ai-admin (§3b); ô bật ký số (`esign_enabled`) | `duyet-ky-so.md` |
| Điểm uy tín (`ScoringPane`/`ScoringV2EPane`) | theo cờ engine: HD8 hai tab theo vai; V2-E 5 ô × 3 tab + Mức & đánh giá + thử tính; ô khoá khi không phải chủ sở hữu | `doi-tac-uy-tin.md` |
| Điểm kinh doanh (`BizPane`) | chấm điểm SP | nền |
| Scout (`ScoutPane`) | tìm giá/nguồn | nền |
| Thành viên (`/settings/members`) | thành viên + vai | `manage.members.ts` ⚠ Đã đổi tiếp (cr196-visibility): `/contracts/settings*` chuyển sang CÔNG TY › Nhân viên & sơ đồ |
Các mục tuỳ chọn theo vai: owner/editor thấy "Quy trình duyệt"; nút "Chỉnh quy trình duyệt" trên thẻ duyệt engine trỏ link editor ai-admin (CR-105).

## 3. Cờ và công tắc
| Cờ | Loại | Giá trị | Tác dụng |
|---|---|---|---|
| `REPUTATION_ENGINE` | env hub-api, đọc mỗi yêu cầu | `v2e` \| (vắng/lạ = `hd8`) | engine điểm hiện hành, ghi V2-E/HD8, ±10, vòng chốt tháng, nguồn "Đánh giá đối tác", lưu delta khi xác nhận mốc |
| `CONTRACTS_APPROVAL_ENGINE` | env | `on` \| khác = tắt | tắt hết = máy 2 bước; `on` + feature theo công ty = engine |
| feature `contracts-approval-engine` | Admin › Features (entitlement theo công ty) | còn hiệu lực/không `off` | cổng mở lượt duyệt engine mới |
| `ESIGN_PROVIDERS` | env | danh sách `docusign,selfsign,misa` (thắng `ESIGN_PROVIDER`) | nhà cung cấp ký số chạy song song; `ESIGN_PROVIDER` (`none` mặc định \| `selfsign` \| `docusign`) vẫn đọc khi vắng danh sách; thêm env DocuSign (key, user, account, base URI, oauth host, private key file, HMAC) khi có `docusign` |
| `CONTRACTS_ESIGN_SWEEP` / `_SWEEP_EVERY_MS` / `CONTRACTS_ESIGN_SYNC_MAX` / `_SYNC_MIN` | env | `off`; ms (300 000); 0–200 (20); phút (15) | vòng nền bước Ký số + đồng bộ phong bì (`duyet-ky-so.md` §4b) |
| `approval_settings.esign_enabled` | theo công ty | bool | bật ký số cho công ty |
| `approval_settings.esign_default_provider` | theo công ty | khoá nhà cung cấp | mặc định khi Gửi ký (owner đổi qua `PUT /esign/settings`) |
| `approval_settings.esign_anchors` | theo công ty | danh sách cụm Bên A/B | cụm chữ đặt ô ký DocuSign (`PUT /esign/anchors`, owner; `duyet-ky-so.md` §4c) |
| `approval_settings.allow_negative_stock` | theo công ty | mặc định false | giao vượt tồn |
| `approval_settings.legal_warn_threshold` | theo công ty | mặc định 5.000.000 | ngưỡng pháp lý |
| `approval_settings.approval_enabled` | theo công ty | bool | tắt ⇒ xác nhận một lần là khoá, không lượt duyệt |
Ngưỡng/Group duyệt máy cũ: `approval_settings.threshold`, `level1_group_key`, `level2_group_key` (`PUT /approval-settings`).

## 3b. Quy trình duyệt: chỉ đọc + gán khi onboarding (CR-105)

### Yêu cầu: Cài đặt › Quy trình duyệt chỉ hiện quy trình đang dùng
Bỏ form thiết kế luồng; mục hiện "Quy trình duyệt đang dùng: <tên> · v<N>" (sơ đồ chỉ xem + xem trước đường đi) và link sang editor ai-admin; `GET /approval-flow` chỉ đọc; `PUT /approval-flow` bỏ. Ô bật ký số và `PUT /approval-settings` (máy 2 bước) giữ.
- Kịch bản: khi owner mở Cài đặt › Quy trình duyệt thì thấy tên + phiên bản quy trình đang dùng và không có nút lưu luồng [test: e2e/contracts-web/approval-current.cw.ts » Cài đặt hiện quy trình đang dùng, không có form sửa]
- Kịch bản: khi gọi `GET /approval-flow` thì nhận tên, bản, cờ mặc định và các bước có tên phòng ban; `PUT /approval-flow` trả 404 [test: apps/hub-api/src/modules/packs/contracts/adapters/approval-flow-current.int.test.ts » GET chỉ đọc quy trình đang dùng, PUT không còn]

### Yêu cầu: Gán quy trình khi onboarding tenant
Yaml tenant có `approval_process: <ký hiệu>` ⇒ gán khe `contracts.approval` sau khi bật gói; không có ⇒ chạy mặc định. Onboarding gán qua route nội bộ của hub `PUT /internal/tenants/:tid/process-slots/:slot`, xác thực bằng `HUB_INTERNAL_TOKEN` (không dùng token platform_admin tĩnh).
- Kịch bản: khi yaml có `approval_process` hợp lệ thì tenant mới có một gán tới quy trình đó [test: apps/admin-api/src/modules/tenant-onboard/application/onboard-approval-process.int.test.ts » approval_process trong yaml ⇒ gán khe]
- Kịch bản: khi yaml ghi ký hiệu không tồn tại hoặc chưa xuất bản thì báo lỗi bước gán, tenant vẫn tạo xong [test: apps/admin-api/src/modules/tenant-onboard/application/onboard-approval-process.int.test.ts » ký hiệu sai ⇒ lỗi bước, tenant vẫn tạo]

## 4. Ghi nhật ký
`approval_settings_audit` ghi trước/sau đổi ở `PUT /company` (cờ duyệt, tồn âm, ngưỡng pháp lý) và bật/tắt ký số.

## Chưa rõ
0. Bảng contracts mới sau 0067 cần policy `ext_deny` (hoặc `packs.secure_table`).
1. Ánh xạ chính xác vai ↔ guard cho mọi route (bảng §1 chỉ kê các route đã thấy trong lát CR-097/101): chưa quét toàn bộ.
2. Nhãn hiển thị của năm mục Cài đặt chưa đối chiếu locale; ô bật ký số nằm ở mục Quy trình duyệt theo spec cf-esign-docusign, chưa mở `FlowPane` để xác nhận. Nhật ký `approval_settings_audit` chắc chắn cho `PUT /company` và `esign`; `PUT /approval-settings` chưa kiểm.
3. Biến Trello/quota admin (tenant-quotas, trello-config-ui) thuộc Admin, không ở khu vực này; chưa có `docs/current` cho Admin.

## CR-118 · Delta gộp 2026-11-04 (đợt cr118-r1)
Mục dưới đây thắng nội dung cũ cùng chủ đề ở trên (lát: cr118-flow-canvas, cr118-tenant-settings).

#### Yêu cầu: Sơ đồ quy trình duyệt đang dùng của tenant dùng gói sơ đồ chung (CR-106/108/113, UW-FR-14) (nguồn: cr118-flow-canvas)
Sơ đồ chỉ đọc trong Cài đặt › Quy trình duyệt do gói chung `@ai/flow-canvas` vẽ (chế độ chỉ xem), nạp lười; hình, chữ, nhánh bỏ qua, "(mặc định)" của nhóm chuyển cấp và cảnh báo cấu hình giữ nguyên như trước.
- Kịch bản: khi có ba bước và bước hai có điều kiện thì sơ đồ xếp dọc Bắt đầu → bước → Ghi Đã duyệt, kèm nhánh bỏ qua nét đứt [test: packages/flow-canvas/src/layout/vertical.test.ts » nhánh bỏ qua (CR-108): bước có điều kiện (không phải bước đầu) ⇒ cạnh nét đứt từ node liền trước sang node liền sau]
- Kịch bản: khi nhóm chuyển cấp là mặc định thì dòng chuyển cấp có chữ "(mặc định)", khi nhóm đã bị xoá thì hiện cảnh báo thay dòng chuyển cấp [test: packages/flow-canvas/src/layout/vertical.test.ts » chiều cao node theo số dòng thông tin (chuyển cấp / cảnh báo thiếu nhóm)]
- Kịch bản: khi mở Cài đặt › Quy trình duyệt thì sơ đồ vẫn hiện đủ Bắt đầu, bước và Ghi Đã duyệt, bước bị bỏ qua theo xem trước thì mờ [test: e2e/contracts-web/approval-current.cw.ts » Cài đặt hiện quy trình đang dùng, không có form sửa]
- Kịch bản: khi loại bước là loại lạ (DLC) hay `form` thì sơ đồ vẫn vẽ chung, không huy hiệu riêng, không lỗi [test: packages/flow-canvas/src/registry.test.ts » loại lạ (DLC) ⇒ vẽ chung, không huy hiệu]
- Kịch bản: khi mở sơ đồ quy trình ở Cài đặt thì chữ thẻ bước giữ cỡ thật (zoom 1) và sơ đồ dài cuộn trong khung [test: apps/workspace-web/src/features/settings/lib/flow-box.test.ts » sơ đồ dài]
- Kịch bản: khi mở `/contracts/verify` thì không bị chuyển thành `/contracts/c/verify` [test: apps/workspace-web/src/shared/kernel/legacy-routes.test.ts » quét cây route]
- Kịch bản: khi lưu chỗ ký mà màn gặp lỗi hiển thị thì hiện câu tiếng Việt kèm «Tải lại» [test: apps/workspace-web/src/features/doc-sign/components/sign-error-boundary.test.tsx » màn thay thế]
- Kịch bản: khi một nhóm có nhiều người ký thì mỗi avatar có tooltip đúng tên người đó [test: apps/workspace-web/src/features/doc-sign/lib/contract-view.test.ts » mỗi avatar một tooltip] ⚠ Test: tiêu đề không còn trong file

#### Yêu cầu: Cài đặt › Ứng dụng & quy trình (tenant tự sửa luật chọn quy trình) (nguồn: cr118-tenant-settings)
Quản trị công ty + chủ gói thấy mục "Ứng dụng & quy trình": mức, add-on, mỗi khe các quy trình đã gán (tên, phiên bản, sơ đồ chỉ đọc) và bộ sửa luật
chọn quy trình theo phòng ban (thêm/xoá/đổi thứ tự, nhiều phòng ban, chỉ chọn trong số đã gán, một mặc định, lưu cả danh sách theo `version`). Không
gán thêm, không sửa nội dung quy trình. Thành viên/đối tác không thấy mục.
- Kịch bản: tenant admin thêm luật theo phòng ban, chọn quy trình, đặt mặc định, Lưu ⇒ PUT đúng thân và luật khớp phòng ban chọn quy trình đó [test: e2e/contracts-web/tenant-routing.cw.ts » tenant admin thêm luật theo phòng ban ⇒ người phòng đó khởi tạo đúng quy trình]
- Kịch bản: lưu lệch `version` (409) ⇒ báo "đã có người sửa", giữ bản nháp, có nút Tải lại [test: e2e/contracts-web/tenant-routing.cw.ts » 409: báo 'đã có người sửa', giữ bản nháp, Tải lại lấy bản mới]
- Kịch bản: thành viên không thấy mục [test: e2e/contracts-web/tenant-routing.cw.ts » thành viên không thấy mục 'Ứng dụng & quy trình']
- Kịch bản: thêm/xoá/đổi thứ tự luật, chọn phòng ban, một mặc định, trần 50, kiểm trước khi lưu [test: packages/web-kit/src/routing-rules.test.ts » thêm xoá đổi thứ tự sửa luật và trần 50 luật]
- Kịch bản: lỗi 409/422 của hợp đồng ánh xạ về loại lỗi để hiện tiếng Việt [test: packages/web-kit/src/routing-rules.test.ts » mã 409/422 của hợp đồng]
- Kịch bản: contracts-web proxy `/hub-admin` và `/tenants` sang hub [test: apps/workspace-web/rsbuild.config.test.ts » proxy /hub-admin và /tenants chuyển sang hub-api]

#### Yêu cầu: Token chỉ hiện cho quản trị
Mức dùng và ô trần "token" ở Cài đặt › Dò giá chỉ hiện cho quản trị công ty/nền tảng; người bán hàng và giám đốc không thấy.
- Kịch bản: khi người không phải quản trị mở mục Dò giá thì không thấy "token" [test: thủ công — hiển thị theo vai ở ScoutQuota, không có logic tách riêng để kiểm đơn vị]

## CR-125 · Delta gộp 2026-11-08 (đợt cr125-docs-sync)

#### Yêu cầu: Cài đặt › Quy trình duyệt liệt kê MỌI quy trình đang bật (thay «một quy trình đang chạy») (nguồn: cr125-ux-s2-current-flow, cr146a-flow-list)
Cài đặt liệt kê mọi quy trình Bật cho hợp đồng theo thứ tự xét (`company_flows.position`), mỗi dòng có «Bắt đầu khi» bằng chữ nghiệp vụ (không điều kiện ⇒ «Mọi hợp đồng còn lại») và số bước; hợp đồng đi theo quy trình ĐẦU TIÊN khớp (luật `match.rules.ts`). Bấm một dòng ⇒ sơ đồ (công tắc Sơ đồ | Danh sách) + khối chỉ xem «Ký và đối tác của quy trình này». Mọi nhân viên xem được; «Mở trang Quy trình» chỉ quản trị. Chưa có quy trình Bật ⇒ `GET` trả `{items: []}` (200, không còn 404); đường một-flow `other_flows` đã gỡ.
Giữ nguyên (CR-125): Cài đặt chỉ có MỘT mục «Quy trình duyệt», không còn «Ứng dụng & quy trình» hay quy trình mặc định của khe; chưa có quy trình Bật ⇒ câu nói quản trị nền tảng soạn và gán (mục «Chưa có quy trình thì Cài đặt nói…» bên dưới).
⚠ Đã đổi tiếp (cr184-flow, đã gộp): danh sách thẻ nay là ô chọn «Quy trình»; sơ đồ dùng chung `@ai/flow-canvas` — xem mục «Danh sách quy trình là ô chọn «Quy trình»» và «Cài đặt › Quy trình duyệt vẽ cùng sơ đồ…» bên dưới.
- Kịch bản: khi công ty chưa có quy trình Bật thì Cài đặt nói liên hệ quản trị nền tảng và chỉ có một mục quy trình [test: e2e/journey-approval/cr125-s2-settings-flow.spec.ts » 1 · chưa có quy trình Bật: Cài đặt nói rõ ai làm gì (quản trị nền tảng soạn và gán), chỉ MỘT mục quy trình]
- Kịch bản: khi stage flow có bước duyệt/ký số/thông báo thì hiện đúng thứ tự, bỏ bước kỹ thuật [test: apps/hub-api/src/modules/packs/contracts/domain/event-flow-steps.rules.test.ts » Duyệt 2 cấp: hai bước duyệt + ký số + thông báo, bỏ Chờ ký xong / Kết thúc, theo thứ tự step]
- Kịch bản: khi mở khoá cũ ?sec=apps thì vào mục Quy trình duyệt [test: apps/workspace-web/src/features/settings/lib/section-key.test.ts » CR-125 · khoá cũ apps ⇒ mục Quy trình duyệt (đã gộp một cửa)]
- Kịch bản: khi có 3 flow Bật và 1 Tắt thì trả đúng 3 theo `position` kèm đúng «Bắt đầu khi», tenant khác không thấy [test: apps/hub-api/src/modules/packs/contracts/adapters/approval-flow-current.int.test.ts » CR-146 · 3 flow Bật + 1 Tắt ⇒ đúng 3, đúng thứ tự `position`, đúng «Bắt đầu khi», tenant khác không thấy, số câu SQL cố định]
- Kịch bản: khi chỉ có flow Tắt thì trả danh sách rỗng [test: apps/hub-api/src/modules/packs/contracts/adapters/approval-flow-current.int.test.ts » công ty chỉ có flow Tắt ⇒ 200 `items: []`, PUT không còn route]
- Kịch bản: khi đọc args stage Ký / Gửi đối tác thì dựng khối ký, đối tác của chính flow [test: apps/hub-api/src/modules/packs/contracts/domain/event-flow-steps.rules.test.ts » CR-146 · signPartnerOf (khối ký / đối tác chỉ xem)]
- Kịch bản: khi hiển thị «Bắt đầu khi» thì dùng chữ nghiệp vụ, phòng theo tên [test: apps/workspace-web/src/features/settings/lib/start-when.test.ts » start-when · chữ nghiệp vụ]
- Kịch bản: khi quản trị dựng quy trình thì Cài đặt hiện danh sách + «Mọi hợp đồng còn lại» + khối ký [test: e2e/journey-approval/cr125-s2-settings-flow.spec.ts » 2 · platform admin dựng quy trình từ sơ đồ trống + áp dụng ⇒ Cài đặt hiện CÙNG tên với tab Quy trình, không còn 'Quy trình HĐ mặc định']


## CR-108/110/113/118/121 · Delta gộp 2026-11-09 (đợt cr125-wave)
Mục dưới thắng nội dung cũ cùng chủ đề ở trên (kể cả §3b). Kịch bản và test: `docs/specs/<lát>/tasks.md`.

### Mở thẳng một mục Cài đặt bằng đường dẫn (cr110-sht-sec)
`/settings?sec=<co|rep|biz|scout|flow>` mở hộp thoại Cài đặt ở mục đó rồi về Tổng quan; khoá lạ mở mục mặc định (Công ty); không có `sec` giữ nguyên chuyển sang Thành viên. Quyền xem/sửa theo hộp thoại hiện có. Community dùng đường này cho nhóm Sổ Hợp Tác trong Cài đặt của nó.

### Cài đặt › Quy trình duyệt (pl-tenant-canvas, flow-ui-clarity, cr113-approve-ui)
- Quy trình đang dùng hiện là canvas chỉ đọc (Bắt đầu → các bước → "Ghi Đã duyệt" khoá hệ thống; mỗi bước có tên, phòng ban, huy hiệu Có điều kiện / Ký số / Dify, tóm tắt điều kiện); công tắc "Sơ đồ | Danh sách" mặc định Sơ đồ. "Xem trước đường đi" làm mờ bước bị bỏ qua.
- `GET /approval-flow` trả thêm (nếu có) `due_h`, `remind_every_h`, `escalate_group_name`, `approver_count` (số thành viên còn dùng được của nhóm duyệt, một câu SQL cho cả quy trình); node và danh sách hiện "Hạn 24 giờ · nhắc mỗi 8 giờ", "3 người duyệt", "Quá hạn ⇒ chuyển <nhóm>" (kèm "(mặc định)" khi là nhóm mặc định); thiếu ⇒ ẩn.
- Bước có điều kiện (không phải bước đầu): cạnh vào ghi điều kiện ("Giá trị ≥ 500.000.000"), thêm cạnh nét đứt từ node trước sang node sau nhãn "Không thoả ⇒ bỏ qua", sáng lên khi xem trước bỏ qua bước đó; chú giải dưới canvas.
- Xem trước: ô "Giá trị mẫu" định dạng vi-VN khi gõ, nút nhanh "100 triệu", "500 triệu", "1 tỷ", "Để trống"; dòng "Hợp đồng này đi qua N/M bước: …".
- Hộp "Luật duyệt" dưới sơ đồ: Toàn quyền duyệt thay được mọi bước (lượt duyệt thay được ghi rõ); bước có hạn quá hạn tự chuyển cho nhóm chuyển cấp (mặc định Toàn quyền).
- Công ty chưa gán: huy hiệu "Đang dùng mặc định" + "Công ty bạn chưa được gán quy trình riêng, đang dùng quy trình mặc định của hệ thống."; lời dẫn "Mục này chỉ để xem. Muốn đổi quy trình, liên hệ quản trị nền tảng." Ở mục này, khi không có nháp chưa lưu, đầu hộp thoại thay "Khôi phục tất cả / Bỏ thay đổi / Lưu cài đặt" bằng ghi chú; sang mục khác thanh hiện lại.

### Cài đặt › Ứng dụng & quy trình (cr118-def-path-fix, cr118-routing-diagram)
Luật chọn quy trình trỏ tới quy trình đã xoá / chưa xuất bản (server trả `unavailable`) hiện nhãn "Quy trình đã bị xoá / chưa xuất bản"; lưu bị chặn tới khi sửa hoặc xoá luật (422 `ROUTING_PROCESS_UNAVAILABLE` ⇒ câu tiếng Việt). Hợp đồng đã đúng đường `/tenants/:tid/process-routing/...` (không `/hub-admin`). HĐ ngừng khởi tạo vì không có luật khớp / quy trình bị xoá ⇒ thẻ duyệt hiện câu rõ cho chủ/quản trị (`FLOW_ROUTE_NONE` / `FLOW_ROUTE_UNAVAILABLE`). Sơ đồ chỉ đọc xem được cho MỌI quy trình đã gán của khe, chỉ nạp khi mở; 404 hoặc thân không đọc được ⇒ "không xem được".

### Feature `contracts-approval-engine` không còn là công tắc (cr121-d4-assign-engine)
Admin không còn công tắc "Duyệt theo quy trình" và không liệt kê/cấp/thu hồi feature `contracts-approval-engine`; seed/onboard không cấp feature đó; khe "Duyệt hợp đồng" không còn đòi add-on ở xem trước (đủ mức Sửa là hiện).

### Người duyệt của bước thấy HĐ ở chế độ `org` (reviewer-visible)
Ở chế độ thấy `org`, ngoài cây quản lý của chủ HĐ, người quyết được một bước duyệt engine đang mở (thuộc Group của bước, được giao đích danh/chuyển tiếp, cửa trưởng phòng/người duyệt cụ thể, Group chuyển cấp, Group "cũng quyết") và người đã quyết một bước của HĐ ĐỌC được HĐ (chi tiết, thẻ duyệt, hàng con) và thấy nó trong "Việc của tôi". Chỉ đọc: không sửa trường/gán người; chỉ lệnh duyệt (Đạt/Chưa đạt/Từ chối/ghi Đã duyệt) ghi được hàng HĐ. Thành viên Group khác của bước đã đóng mà không quyết thì không thấy nữa. Chủ gói và chế độ `tenant` như cũ (cần migration 0070 trên prod).
## CR-120 · Delta gộp 2026-11-09 (đợt cr125-wave)

#### Yêu cầu: Menu tài khoản và đăng nhập quay về (nguồn: cr120-handson-fixes)
Menu tài khoản đặt tên theo nơi mở (Cài đặt Sổ Hợp Tác / Cài đặt Community / Thành viên & điểm đối tác ⚠ Đã đổi tiếp (cr196-visibility): mục «Thành viên & điểm đối tác» đã bỏ khỏi menu tài khoản), mỗi mục một icon; đăng nhập từ trang quay về SSO về `/contracts`; route gốc của app nằm dưới `/contracts` không bị coi là id HĐ cũ; mã hợp đồng sai (400/422) hiện câu dịch "Không tìm thấy hợp đồng".

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d1) — lát: settings-split, cr143-ux-fixes

#### Yêu cầu: Tab «Ký & đối tác» tách khỏi «Quy trình duyệt» (nguồn: settings-split)
«Quy trình duyệt» chỉ còn quy trình đang áp dụng (chỉ xem) và «Uỷ quyền khi vắng». Ký số, Người ký HĐ + thời gian tự trả việc, Đối tác xác nhận nằm ở tab «Ký & đối tác» (`?sec=sign`, chỉ chủ sở hữu thấy); mỗi khối có một câu nói nó dùng cho bước nào của quy trình. Link cũ trỏ tới các khối này trỏ tab mới.
⚠ Đã đổi tiếp (cr185-settings, đã gộp): tab «Ký & đối tác» / «Kết nối» đã bỏ; `?sec=sign` mở «Quy trình duyệt»; ký số nằm ở Cài đặt › Chữ ký; Cài đặt chỉ còn 5 mục (`section-key.ts:4`, `:10`). Xem «Bỏ mục Cài đặt › Kết nối…» ở đợt d5 cuối file.
- Kịch bản: khi mở khoá sec=sign thì vào tab Ký & đối tác và tab nằm trong 6 mục của chủ sở hữu [test: apps/workspace-web/src/features/settings/lib/section-key.test.ts » chủ sở hữu thấy đủ 6 mục] ⚠ Test: tiêu đề đổi thành «đủ 5 mục» (CR-185) — đã đổi ở cr185-settings (đã gộp)
- Kịch bản: khi người không phải chủ sở hữu mở Cài đặt thì chỉ thấy Quy trình duyệt, không thấy Ký & đối tác [test: apps/workspace-web/src/features/settings/components/SettingsNav.test.ts » CR-138 Q6]
- Kịch bản: khi câu hướng dẫn nhắc ký số thì đường dẫn là Cài đặt › Ký & đối tác [test: packages/i18n/src/settings-paths.test.ts » CR-138b · tab Ký & đối tác] ⚠ Test: tiêu đề không còn (CR-185 bỏ tab) — đã đổi ở cr185-settings (đã gộp)
- Kịch bản: khi bật công tắc ký số ở tab Ký & đối tác thì lưu và tải lại vẫn bật [test: e2e/journey-approval/cr125-s2-settings-flow.spec.ts » 3 · công tắc ký số]

#### Yêu cầu: Mô tả Cài đặt «Ký & đối tác» nói đúng tác động (nguồn: cr143-ux-fixes)
- Kịch bản: khi quản trị đọc Ký số, Nhóm Người ký HĐ, ngưỡng Quan trọng, Người phụ trách thì mỗi mục có đúng một câu mô tả đã chốt [test: packages/i18n/src/cr143-copy.test.ts » Mô tả cài đặt Ký & đối tác đúng lời đã chốt] ⚠ Test: tiêu đề nay «Mô tả cài đặt tab Kết nối…» — đã đổi ở cr185-settings (đã gộp)

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d2) — lát: cr146a-flow-list, cr146b-sign-per-flow, cr151-list-paging, fix-flow-author-copy, cr159-onboard-users

#### Yêu cầu: Tab «Ký & đối tác» đổi thành «Kết nối» (chỉ kết nối cấp công ty) (nguồn: cr146a-flow-list)
Tab chỉ còn kết nối/công tắc ký số và trạng thái «Đối tác xác nhận». Khối «Người ký HĐ» và ngưỡng/người phụ trách hợp đồng nhận gỡ khỏi UI (backend gỡ ở cr146b).
⚠ Đã đổi tiếp (cr185-settings, đã gộp): mục «Kết nối» đã bỏ, điều kiện đối tác thành cảnh báo ở «Quy trình duyệt».
⚠ Đã đổi tiếp (cr184-connect, đã gộp): ký số qua nhà cung cấp nay nằm ở Cài đặt › Chữ ký; xem mục «Cài đặt › Kết nối chỉ còn việc gửi và nhận hợp đồng với đối tác» bên dưới.
- Kịch bản: khi mở tab thì nhãn là «Kết nối» [test: packages/i18n/src/settings-paths.test.ts » CR-138b · tab Kết nối] ⚠ Test: tiêu đề không còn trong file
- Kịch bản: khi bật công tắc ký số trong tab Kết nối thì lưu được [test: e2e/journey-approval/cr125-s2-settings-flow.spec.ts » 3 · công tắc ký số trong Cài đặt bật được thật (lưu, tải lại vẫn bật)]

#### Yêu cầu: Cài đặt công ty không còn ngưỡng, người phụ trách hợp đồng nhận và nhóm Người ký HĐ (nguồn: cr146b-sign-per-flow)
Ba mục này đặt trong panel quy trình Nhận HĐ (ô «Quan trọng từ», «Rất quan trọng từ» theo triệu đồng, «Người phụ trách hợp đồng nhận»); Cài đặt chỉ còn «Thời gian tự trả việc đã nhận» và trạng thái kết nối.
- Kịch bản: khi lưu quy trình Nhận HĐ với ngưỡng Rất quan trọng không lớn hơn Quan trọng thì báo lỗi khoảng giá trị [test: apps/hub-api/src/modules/processes/triggers/schedule.rules.test.ts » CR-146b · triggerParamIssue của quy trình Nhận HĐ]

#### Yêu cầu: Danh sách thành viên theo cơ cấu phân trang ở máy chủ (nguồn: cr151-list-paging)
- Kịch bản: khi xem trang 2 thì ra đúng người kế tiếp, tìm theo tên lọc ở máy chủ, không lộ người tenant khác [test: apps/admin-api/src/modules/org/org.service.int.test.ts » trang 2 đúng, tổng đúng, tìm theo tên, chéo tenant không lộ, kèm tên quản lý]
- Kịch bản: khi xin quá trần limit thì bị từ chối [test: apps/admin-api/src/modules/org/org.service.int.test.ts » limit quá trần bị chặn ở schema (200)]

#### Yêu cầu: Hộp chọn người tìm ở máy chủ và tải dần (nguồn: cr151-list-paging)
- Kịch bản: khi lấy trang 1 rồi trang 2 thì không trùng nhau và hết trang thì next_offset rỗng [test: apps/hub-api/src/modules/packs/kit/adapters/external-deny.int.test.ts » trang 1 + trang 2 không trùng, next_offset đúng, hết trang thì null, không limit thì không có next_offset]
- Kịch bản: khi tìm theo tên thì chỉ ra người khớp, không có người tenant khác, limit trên 50 bị từ chối [test: apps/hub-api/src/modules/packs/kit/adapters/external-deny.int.test.ts » tìm theo tên + chéo tenant (user tenant beta không bao giờ có) + trần limit 50]

#### Yêu cầu: Danh sách Sản phẩm và Đối tác cộng đồng phân trang ở máy chủ (nguồn: cr151-list-paging)
- Kịch bản: khi xem trang 2 sản phẩm thì không trùng trang 1, tổng theo nhóm đúng, quá trần 100 bị từ chối [test: tests/acceptance/V2-J1/business.int.test.ts » CR-151 · GET /business/products?limit= trả trang: trang 2 đúng, total theo nhóm, đếm nhóm giữ nguyên, quá trần 100 bị từ chối]
- Kịch bản: khi xem trang 2 đối tác cộng đồng thì không trùng trang 1, đối tác chỉ thấy công ty mình, quá trần 50 bị từ chối [test: apps/hub-api/src/modules/packs/community/adapters/community.routes.int.test.ts » CR-151 · GET /partners?limit= trả trang: trang 2 không trùng trang 1, tìm theo tên, trần 50, đối tác chỉ thấy công ty mình]

#### Yêu cầu: Chưa có quy trình thì Cài đặt nói quản trị nền tảng soạn và gán (nguồn: fix-flow-author-copy)
Công ty chưa có quy trình duyệt bật ⇒ Cài đặt › Quy trình duyệt nói «Quản trị nền tảng soạn và gán quy trình cho công ty — liên hệ quản trị nền tảng»; thiếu quy trình Nhận HĐ ⇒ «Quản trị nền tảng tạo và gán quy trình Nhận HĐ cho công ty».
- Kịch bản: khi công ty chưa có quy trình bật thì câu nói quản trị nền tảng soạn và gán [test: thủ công — chưa viết]

#### Yêu cầu: yaml onboarding khai người dùng, chức vụ, vai quản trị và add-on Bảng tin (nguồn: cr159-onboard-users)
Mục `users:` (email, tên, chức vụ, vai `admin` hoặc `member`) tạo người dùng đúng đường của quản trị (bắt đổi mật khẩu lần đầu); mục `addons:` bật tính năng thêm như Bảng tin. Mật khẩu tạm chỉ ghi vào file do `--pw-out` chỉ định (quyền 600), không in ra.
- Kịch bản: khi yaml có `users:` và `addons:` thì tạo đủ người dùng kèm chức vụ, vai, bật Bảng tin, trưởng phòng và thành viên gán ngay không còn chờ [test: apps/admin-api/src/modules/tenant-onboard/tenant-onboard.int.test.ts » tạo mới: user qua users.service (must_change_password), chức vụ, vai, add-on, trưởng và thành viên gán ngay (không pending), mật khẩu chỉ trong file]
- Kịch bản: khi chạy lại lần hai thì không đổi gì và không sinh mật khẩu mới [test: apps/admin-api/src/modules/tenant-onboard/tenant-onboard.int.test.ts » chạy lại lần 2: không đổi gì (version, audit, config_version, mật khẩu), không sinh mật khẩu mới]
- Kịch bản: khi người đã có đổi tên, chức vụ hoặc vai thì chỉ cập nhật các trường đó và giữ mật khẩu [test: apps/admin-api/src/modules/tenant-onboard/tenant-onboard.int.test.ts » đổi tên và chức vụ (boss) và vai (head.kd lên quản trị) ⇒ chỉ cập nhật các trường đó, giữ mật khẩu, không thêm dòng mật khẩu]
- Kịch bản: khi dùng một mật khẩu chung thì mọi người mới đăng nhập được bằng nó, vẫn bị ép đổi, chạy lại không đổi mật khẩu và mật khẩu không có trong báo cáo hay file [test: apps/admin-api/src/modules/tenant-onboard/tenant-onboard.int.test.ts » mật khẩu chung: user mới đăng nhập được bằng nó, mặc định vẫn ép đổi, chạy lại không đổi mật khẩu, không ghi mật khẩu ra báo cáo hay file]
- Kịch bản: khi chạy CLI với `--password-env` và `--no-force-change` thì đầu ra không chứa mật khẩu, người mới không bị ép đổi và biến rỗng thì báo lỗi [test: apps/admin-api/src/modules/tenant-onboard/tenant-onboard.int.test.ts » CLI --password-env --no-force-change: stdout và stderr không chứa mật khẩu, user mới must_change_password=false, đăng nhập được và biến rỗng báo lỗi]
- Kịch bản: khi mật khẩu chung sai độ dài thì báo lỗi trước khi ghi DB [test: apps/admin-api/src/modules/tenant-onboard/tenant-onboard.int.test.ts » mật khẩu chung sai độ dài ⇒ lỗi trước khi ghi DB, thông báo không chứa mật khẩu]
- Kịch bản: khi có người mới mà thiếu `--pw-out` thì báo lỗi và không ghi gì vào DB [test: apps/admin-api/src/modules/tenant-onboard/tenant-onboard.int.test.ts » có user mới mà không có nơi ghi mật khẩu ⇒ lỗi PW_OUT_REQUIRED, không ghi gì vào DB]
- Kịch bản: khi add-on chưa đăng ký thì báo lỗi rõ [test: apps/admin-api/src/modules/tenant-onboard/tenant-onboard.int.test.ts » add-on chưa đăng ký ⇒ lỗi rõ, không im lặng]
- Kịch bản: khi đọc yaml thì email trùng, tên đăng nhập trùng, thiếu chức vụ hay vai lạ đều bị từ chối [test: apps/admin-api/src/modules/tenant-onboard/domain/onboard.rules.test.ts » CR-159 · users: parse + validate]
- Kịch bản: ba file evolu, nitigroup, preschool hợp lệ và mọi trưởng phòng, thành viên đều có trong người dùng [test: apps/admin-api/src/modules/tenant-onboard/domain/onboard.rules.test.ts » ba file CR-159 evolu nitigroup preschool hợp lệ và mọi người trong phòng ban đều có trong users]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d3) — lát: cr167-drop-requests

#### Yêu cầu: Menu Sổ Hợp Tác không có mục «Yêu cầu» (CR-167) (nguồn: cr167-drop-requests)
Mục «Yêu cầu» không hiện ở menu trái và thanh «Thêm» trên mobile; trang `/contracts/requests` vẫn mở được bằng địa chỉ. Bộ quy trình của công ty chỉ gồm «Duyệt hợp đồng gửi đi» và «Nhận hợp đồng từ đối tác».
- Kịch bản: thành viên có gói Sổ Hợp Tác thấy 7 mục, không có «Yêu cầu» [test: apps/workspace-web/src/shell/nav.test.ts » thành viên/chủ sở hữu có cả hai gói: Sổ Hợp Tác trước, Community sau, đủ 7 + 2 mục (CR-142 Sơ đồ tổ chức, CR-167 gỡ Yêu cầu)] ⚠ Test: tiêu đề không còn trong file ⚠ Đã đổi tiếp (cr196-a13-company-shell): menu có nhóm CÔNG TY đứng trước Sổ Hợp Tác, Sổ Hợp Tác không còn mục Sơ đồ tổ chức (`web/cong-ty-khung.md`)
- Kịch bản: menu desktop đúng thứ tự nhãn và đường dẫn, không «Yêu cầu» [test: e2e/N1/shell.n1.ts » PK-FR-10 · nav-v2 · menu chính 7 mục (CR-132 thêm Tin nhắn, CR-142 Sơ đồ tổ chức, CR-167 gỡ Yêu cầu) đúng nhãn, thứ tự và đường dẫn: Tổng quan /contracts · Hợp đồng /contracts/list · Đối tác /contracts/partners · Sản phẩm & Giá /contracts/products] ⚠ Test: tiêu đề không còn trong file ⚠ Đã đổi tiếp (cr196-a13-company-shell): nhóm CÔNG TY đứng đầu thanh bên (`web/cong-ty-khung.md`)
- Kịch bản: script không tạo quy trình phiếu cho công ty nào [test: tools/scripts/src/tenant-flows.int.test.ts » lần 1: đủ số quy trình, đang Bật + đã áp dụng, không có phiếu «Đề nghị mua hàng / thanh toán» (CR-167)]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d4) — lát: s5-sig-settings, cr184-connect, cr184-flow

#### Yêu cầu: Nhóm «Chung» trong hộp thoại Cài đặt (nguồn: s5-sig-settings)
Hộp thoại Cài đặt có thêm nhóm «Chung» với mục «Chữ ký» (khoá `signature`), mọi thành viên thấy kể cả không phải chủ sở hữu hợp đồng; các mục Sổ Hợp Tác giữ nguyên quyền.
- Kịch bản: khi mở Cài đặt thì nhóm «Chung» có mục «Chữ ký» với mọi vai [test: apps/workspace-web/src/features/settings/signature-settings.test.tsx » có mục «Chữ ký», mọi thành viên thấy (kể cả không phải chủ sở hữu)]
- Kịch bản: khoá signature mở thẳng mục và không phụ thuộc quyền [test: apps/workspace-web/src/features/settings/signature-settings.test.tsx » khoá signature mở thẳng mục, không phụ thuộc quyền]

#### Yêu cầu: Cài đặt › Kết nối chỉ còn việc gửi và nhận hợp đồng với đối tác (nguồn: cr184-connect)
Ký số qua nhà cung cấp (công tắc, nhà cung cấp mặc định, ảnh thư mời) nằm ở Cài đặt › Chữ ký, dưới thẻ «Chữ ký số»; quyền sửa giữ như cũ. «Vị trí ô ký trong văn bản hợp đồng» chỉ hiện khi có nhà cung cấp kiểu DocuSign đang bật.
⚠ Đã đổi tiếp (cr185-settings, đã gộp): mục «Kết nối» không còn; phần gửi/nhận hợp đồng với đối tác chỉ còn là cảnh báo điều kiện ở «Quy trình duyệt» (mục «Bỏ mục Cài đặt › Kết nối…» cuối file).
- Kịch bản: khi chỉ có nhà cung cấp Ký thử hoặc ký số tắt thì ẩn «Vị trí ô ký» [test: apps/workspace-web/src/features/contract-esign/lib/esign-view.test.ts » chỉ Ký thử/CA ⇒ ẩn]
- Kịch bản: khi có DocuSign đang bật thì hiện «Vị trí ô ký» [test: apps/workspace-web/src/features/contract-esign/lib/esign-view.test.ts » có DocuSign (envelope) đang bật ⇒ hiện]
- Kịch bản: công tắc ký số hiện ở Cài đặt › Chữ ký, không còn ở Kết nối [test: e2e/contracts-web/cr184-settings.cw.ts » CR-184 · Kết nối chỉ còn «Gửi và nhận hợp đồng với đối tác», Ký số nằm ở Chữ ký] ⚠ Test: tiêu đề không còn trong file

#### Yêu cầu: Cài đặt › Quy trình duyệt vẽ cùng sơ đồ với trang quản trị (CR-184) (nguồn: cr184-flow)
Sơ đồ chỉ xem của quy trình đang chọn gồm Bắt đầu → các bước → nút Nếu (nhánh Đúng / Sai) → Gửi đối tác → Kết thúc, theo đúng cạnh của định nghĩa; dùng chung code dựng đồ thị `@ai/flow-canvas` với trang quản trị. `GET /approval-flow` trả thêm `graph` (mọi stage) và `sign.provider`, các trường cũ giữ nguyên. Câu «các bước dưới đây là những bước có thể chạy» bỏ. Công tắc «Sơ đồ | Danh sách» giữ; Danh sách đi theo thứ tự sơ đồ và ghi rõ nhánh.
⚠ Đã đổi tiếp (cr185-settings, đã gộp): sơ đồ vẽ đúng nút và cạnh của trang quản trị (ô Ký số gộp một ô, Kết thúc theo kết quả thật); xem «Cài đặt › Quy trình duyệt vẽ cùng nút và cạnh…» cuối file.
- Kịch bản: khi nút Nếu có hai nhánh thì sơ đồ vẽ đúng hai cạnh Đúng và Sai tới bước đích [test: packages/flow-canvas/src/layout/def-graph.test.ts » node Nếu có đúng hai cạnh có nhãn Đúng / Sai tới bước đích]
- Kịch bản: khi quy trình có Gửi đối tác và Kết thúc thì Gửi đối tác đi tiếp tới bước sau và Kết thúc là điểm cuối [test: packages/flow-canvas/src/layout/def-graph.test.ts » Gửi đối tác đi tiếp tới Ký, Ký tới Kết thúc, Kết thúc không đi tiếp]
- Kịch bản: khi dựng sơ đồ thì có node Bắt đầu, bước, Nếu hình thoi và Kết thúc [test: packages/flow-canvas/src/layout/def-graph.test.ts » loại node: Bắt đầu / bước / Nếu / Kết thúc, bước thường đánh số]
- Kịch bản: khi chế độ Danh sách thì các dòng theo thứ tự sơ đồ và nút Nếu ghi Đúng ⇒ / Sai ⇒ [test: apps/workspace-web/src/features/settings/lib/flow-view.test.ts » cùng thứ tự theo bước, node Nếu ghi rõ Đúng ⇒ / Sai ⇒, chỉ bước thường được đánh số]
- Kịch bản: khi gọi `GET /approval-flow` thì nhận thêm `graph` đủ mọi stage với phòng theo tên [test: apps/hub-api/src/modules/packs/contracts/adapters/approval-flow-current.int.test.ts » CR-184 · GET trả thêm `graph` = MỌI stage (cả Chờ ký xong, Kết thúc), phòng theo TÊN, `steps` cũ giữ nguyên]
- Kịch bản: khi đọc định nghĩa lưu thì mọi stage (Nếu, Gửi đối tác, Kết thúc, chờ) có loại và trường dựng cạnh [test: apps/hub-api/src/modules/packs/contracts/domain/event-flow-graph.rules.test.ts » giữ MỌI stage theo thứ tự mảng, đúng loại và trường dựng cạnh]

#### Yêu cầu: Nhãn bước Ký theo «Ký qua» (CR-184) (nguồn: cr184-flow)
Bước Ký hiện «Ký trên tài liệu» khi `ondoc`, «Tải lên bản đã ký» khi `upload`, «Ký số (<tên>)» khi là nhà cung cấp, «Ký số» khi chưa đặt; áp cho cả sơ đồ lẫn danh sách (VI/EN).
- Kịch bản: khi bước Ký đặt ondoc thì nhãn là Ký trên tài liệu, không còn Ký số [test: apps/workspace-web/src/features/settings/lib/flow-view.test.ts » ondoc ⇒ Ký trên tài liệu, upload ⇒ Tải lên bản đã ký, nhà cung cấp ⇒ Ký số (tên), chưa đặt ⇒ Ký số]
- Kịch bản: khi dựng chữ sơ đồ thì bước Ký mang huy hiệu theo Ký qua [test: apps/workspace-web/src/features/settings/lib/flow-view.test.ts » bước Ký mang huy hiệu theo «Ký qua», Gửi đối tác có huy hiệu, Kết thúc là điểm cuối]

#### Yêu cầu: Danh sách quy trình là ô chọn «Quy trình» (CR-184) (nguồn: cr184-flow)
Đầu mục là ô chọn của kit «Quy trình: [Tên ▾]»; mỗi dòng trong ô chọn: tên · số bước · «Bắt đầu khi …», đúng thứ tự xét; sơ đồ / danh sách bên dưới đổi theo quy trình đang chọn; điện thoại 390px: nhãn trên ô chọn, vùng bấm ≥ 44px.
- Kịch bản: khi mở mục thì có ô chọn Quy trình hiện tên quy trình đang chọn và không còn danh sách thẻ [test: apps/workspace-web/src/features/settings/components/FlowPicker.test.tsx » là Select của kit: vùng bấm ≥ 44px trên điện thoại, không còn danh sách thẻ]
- Kịch bản: khi có nhiều quy trình thì nhãn Quy trình gắn với ô chọn [test: apps/workspace-web/src/features/settings/components/FlowPicker.test.tsx » có nhãn «Quy trình» gắn với ô chọn, hiện tên quy trình đang chọn]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d5) — lát: cr182-assign, cr182-polish, fix-cr182-ui, cr185-settings

#### Yêu cầu: Giao việc theo vai ở Cài đặt › Quy trình duyệt (nguồn: cr182-assign)
Bước có vai hiện «Vai · <nhãn>» và người được giao (nhóm kèm số người, hoặc người); chưa giao thì viền vàng «⚠ Chưa giao người». Quản trị công ty bấm bước để giao nhóm hoặc một người cho vai (một vai nhiều bước giao một lần), lưu có xác nhận: bước chưa tới lượt dùng người mới, việc đang chờ giữ người cũ. Dưới sơ đồ nói còn bao nhiêu vai chưa giao. Thành viên thường chỉ xem.
- Kịch bản: khi quản trị giao nhóm cho vai rồi lưu thì node hết viền vàng và dòng dưới sơ đồ báo mọi bước đã có người [test: e2e/contracts-web/cr182-assign.cw.ts » CR-182 · quản trị giao nhóm cho vai ⇒ Lưu giao việc ⇒ node hết viền vàng]
- Kịch bản: khi thành viên thường bấm bước thì không mở khung giao việc và có câu «Chỉ quản trị công ty đổi được» [test: e2e/contracts-web/cr182-assign.cw.ts » CR-182 · thành viên thường chỉ xem: bấm bước không mở khung, có câu «Chỉ quản trị công ty đổi được»]
- Kịch bản: khi xem trên điện thoại 390px thì khung giao việc là sheet và nút lưu cao ít nhất 44px [test: e2e/contracts-web/cr182-assign.cw.ts » CR-182 · điện thoại 390px: khung giao việc là sheet, nút ≥ 44px]
- Kịch bản: khi bước có vai thì node mang vai, người được giao và dấu chọn [test: packages/flow-canvas/src/layout/def-graph.test.ts » node mang vai + người, bước đang chọn đánh dấu selected]
- Kịch bản: khi đếm vai chưa giao thì tính theo khoá vai, một vai nhiều bước chỉ đếm một lần [test: apps/workspace-web/src/features/settings/lib/flow-roles.test.ts » một vai nhiều bước và đếm vai chưa giao theo khoá khác nhau]
- Kịch bản: khi nháp giống bản đã lưu thì nút «Lưu giao việc» không bật [test: apps/workspace-web/src/features/settings/lib/flow-roles.test.ts » isDirty chỉ bật khi nháp khác bản đã lưu]

#### Yêu cầu: Chuông «Chưa giao người» cũng tới quản trị gói Sổ Hợp Tác (nguồn: cr182-polish)
Chuông gửi cho tenant admin VÀ người có quyền `admin` gói Sổ Hợp Tác (trực tiếp hoặc qua nhóm); người thường không nhận.
- Kịch bản: khi vai chưa giao mà HĐ không mở được lượt thì tenant admin và quản trị gói đều có chuông, người thường không [test: apps/hub-api/src/modules/processes/roles/roles-migrate.int.test.ts » quản trị gói Sổ Hợp Tác (quyền admin gói, không phải tenant admin) CŨNG nhận chuông, người thường không]

#### Yêu cầu: Quyền sửa giao việc do máy chủ quyết (can_edit) (nguồn: cr182-polish)
`GET /pack/contracts/approval-flow` trả thêm `can_edit`: true cho quản trị công ty (tenant admin hoặc quản trị gói Sổ Hợp Tác), false cho người thường. Cài đặt › Quy trình duyệt chỉ mở khung giao việc khi `can_edit` true.
- Kịch bản: khi người thường, quản trị gói Sổ Hợp Tác (không phải tenant admin) và tenant admin gọi GET thì `can_edit` lần lượt false, true, true [test: apps/hub-api/src/modules/packs/contracts/adapters/approval-flow-roles.int.test.ts » GET /approval-flow: can_edit false cho người thường, true cho quản trị gói Sổ Hợp Tác (không phải tenant admin) và tenant admin]
- Kịch bản: khi quản trị gói Sổ Hợp Tác bấm bước có vai thì khung giao việc mở ra [test: e2e/cr181/journey-dot2.spec.ts » quản trị giao vai trên sơ đồ: «Trưởng phòng duyệt» và «Người ký hợp đồng» → nhóm, hết viền vàng]

#### Yêu cầu: Thành viên nhóm hiện ngay khi chọn nhóm (nguồn: cr182-polish)
`GET /pack/contracts/groups/:id/members?offset&limit` trả thành viên dùng được của nhóm trong công ty (chỉ nhóm của công ty mình, tải dần theo `next`). Khung giao việc hiện danh sách (avatar, tên, chức vụ) ngay khi chọn nhóm, trước khi lưu, kèm «Xem thêm» khi nhóm lớn.
- Kịch bản: khi gọi API với limit nhỏ thì trả đúng trang, `next` còn khi còn người, nhóm lạ trả 404, tham số sai trả 400 [test: apps/hub-api/src/modules/packs/contracts/adapters/approval-flow-roles.int.test.ts » GET /groups/:id/members: người thường đọc được, tải dần theo trang (next), nhóm lạ ⇒ 404, tham số sai ⇒ 400]
- Kịch bản: khi chọn một nhóm chưa lưu thì thấy ngay danh sách thành viên [test: thủ công — UI, e2e cr182-qc chạy cuối đợt]

#### Yêu cầu: Vai của nhánh «cùng duyệt» chỉ giao cho nhóm (nguồn: cr182-polish)
Vai dùng ở nhánh «cùng duyệt» có `group_only`; khung giao việc khoá lựa chọn «Một người» và nói lý do.
- Kịch bản: khi một khoá vai được dùng ở nhóm «cùng duyệt» của bất kỳ bước nào thì node có `groupOnly` [test: apps/hub-api/src/modules/packs/contracts/domain/event-flow-graph.rules.test.ts » CR-182 · vai dùng ở nhánh «cùng duyệt» của bất kỳ bước nào ⇒ groupOnly (chỉ nhận nhóm)]
- Kịch bản: khi mở khung giao việc của vai chỉ-nhóm thì nút «Một người» bị khoá kèm câu lý do [test: thủ công — UI, e2e cr182-qc chạy cuối đợt]

#### Yêu cầu: Màn xem quy trình hiện bước Ký theo vai (nguồn: cr182-polish)
Bước Ký có vai người ký hiện «Người ký: <vai> · <người được giao>» và loại «Ký trên tài liệu» (hoặc «Cần chữ ký số» khi bật công tắc); không còn «Ký qua» cũ. Quy trình cũ chưa có vai giữ cách hiện cũ.
- Kịch bản: khi bước Ký có vai thì huy hiệu là «Ký trên tài liệu», bật công tắc thì «Cần chữ ký số» [test: apps/workspace-web/src/features/settings/lib/flow-view.test.ts » có vai ⇒ «Ký trên tài liệu» (không còn «Ký qua» cũ), «Cần chữ ký số» khi bật công tắc]
- Kịch bản: khi xem dạng danh sách thì có dòng «Người ký: <vai> · <người được giao>» [test: apps/workspace-web/src/features/settings/lib/flow-view.test.ts » danh sách có dòng người ký kèm người được giao, node có dòng người ký]
- Kịch bản: khi quy trình cũ chưa có vai thì giữ cách hiện theo «Ký qua» [test: apps/workspace-web/src/features/settings/lib/flow-view.test.ts » def cũ chưa có vai ⇒ giữ cách hiện cũ theo «Ký qua»]

#### Yêu cầu: Bước Ký nhập được vai mới (signer_role_label) (nguồn: cr182-polish)
Ở trình soạn quy trình, bước Ký chọn vai có sẵn hoặc nhập vai mới; nhãn lưu ở `signer_role_label` (tuỳ chọn) và là nhãn của vai trên màn giao việc và báo «chưa giao».
- Kịch bản: khi mã hoá/giải mã cấu hình Ký thì giữ `signer_role_label`, nhãn quá 80 ký tự bị từ chối [test: packages/contracts/src/pack-contracts/esign-node.test.ts » encode và decode giữ nhãn vai mới, nhãn quá 80 ký tự bị từ chối]
- Kịch bản: khi vai Ký chưa giao thì báo bằng nhãn `signer_role_label` thay vì tên bước [test: packages/contracts/src/flow/with-roles.test.ts » Ký: có signer_role_label ⇒ vai chưa giao báo bằng nhãn này (không phải tên bước)]

#### Yêu cầu: Cài đặt › Quy trình duyệt vẽ cùng nút và cạnh với trang quản trị (CR-185) (nguồn: cr185-settings)
Sơ đồ chỉ xem của Sổ Hợp Tác vẽ ĐÚNG các nút trang quản trị vẽ: node module nhiều bước (Ký số = Gửi ký + Chờ ký) là MỘT ô; nút Kết thúc chỉ là bước có kết quả thật, ghi «Kết thúc» + kết quả (Đã duyệt / Từ chối / Trả lại), không tự sinh nút; Từ chối / Hết hạn của ô Ký số là một cạnh nét đứt có nhãn tới Kết thúc · Từ chối. `GET /approval-flow` `graph[]` thêm `node`, `exec`, `wait_branches`, `outcome` (tuỳ chọn).
- Kịch bản: khi cùng một định nghĩa thì sơ đồ Sổ Hợp Tác và trang quản trị ra cùng tập nút và cùng tập cạnh [test: apps/admin-web/src/features/processes/components/canvas/def-parity.test.ts » Duyệt 2 cấp: cùng một định nghĩa ra cùng tập nút và cùng tập cạnh ở hai bên]
- Kịch bản: khi bước Gửi ký và Chờ ký liền nhau thì sơ đồ chỉ có một ô Ký số, nút Kết thúc chỉ là bước có kết quả [test: packages/flow-canvas/src/layout/def-graph.test.ts » Gửi ký + Chờ ký là MỘT ô, nút Kết thúc chỉ là stage có kết quả (không tự thêm)]
- Kịch bản: khi Ký số bị từ chối hoặc hết hạn thì có một cạnh nét đứt có nhãn tới Kết thúc · Từ chối [test: packages/flow-canvas/src/layout/def-graph.test.ts » Từ chối · Hết hạn là MỘT cạnh nét đứt có nhãn tới Kết thúc · Từ chối, Trả lại không bị tự nối]
- Kịch bản: khi dựng chữ sơ đồ thì nút Kết thúc ghi «Kết thúc» và kết quả thật [test: apps/workspace-web/src/features/settings/lib/flow-view.test.ts » nút Kết thúc: «Kết thúc» + kết quả thật (Đã duyệt / Từ chối / Trả lại), không tự thêm nút]
- Kịch bản: khi đọc định nghĩa lưu thì graph có node, loại executor, nhánh chờ, mã kết quả [test: apps/hub-api/src/modules/packs/contracts/domain/event-flow-graph.rules.test.ts » CR-185 · node module + loại executor + nhánh chờ + mã kết quả của Kết thúc được trả để Sổ Hợp Tác vẽ như trang quản trị]
- Kịch bản: khi gọi `GET /approval-flow` thì Kết thúc có `outcome` [test: apps/hub-api/src/modules/packs/contracts/adapters/approval-flow-current.int.test.ts » CR-185 · `graph` kèm mã kết quả của Kết thúc (outcome) + loại executor, để Sổ Hợp Tác vẽ nhãn Kết thúc như trang quản trị]

#### Yêu cầu: Bỏ mục Cài đặt › Kết nối; điều kiện đối tác là cảnh báo ở Quy trình duyệt (CR-185) (nguồn: cr185-settings)
Cài đặt chỉ còn các mục Công ty, Điểm uy tín, Điểm kinh doanh, Dò giá, Quy trình duyệt (+ Chữ ký, Bảng tin). Link cũ `?sec=sign` mở «Quy trình duyệt». Quy trình có bước «Gửi đối tác xác nhận» mà thiếu điều kiện (MST / hồ sơ, kênh, tính năng…) hiện dòng cảnh báo vàng «còn thiếu: … · ai sửa» trong ô chọn Quy trình và trên quy trình đang xem. Công ty đã bật tính năng đối tác mà chưa có quy trình «Nhận HĐ» thì có một dòng cảnh báo đầu mục. Chỉ quản trị công ty thấy cảnh báo.
- Kịch bản: khi mở `?sec=sign` thì vào Quy trình duyệt [test: apps/workspace-web/src/features/settings/lib/section-key.test.ts » CR-185 · khoá cũ sign (mục «Kết nối» đã bỏ) ⇒ mục Quy trình duyệt]
- Kịch bản: khi chủ sở hữu mở Cài đặt thì không còn mục Kết nối [test: apps/workspace-web/src/features/settings/components/SettingsNav.test.ts » cả hai gói ⇒ hai nhóm có tiêu đề]
- Kịch bản: khi thiếu MST thì quy trình có bước Gửi đối tác có cảnh báo, quy trình khác không [test: apps/workspace-web/src/features/settings/lib/partner-warn.test.ts » thiếu MST ⇒ cảnh báo trên quy trình có bước Gửi đối tác, ghi điều thiếu + ai sửa]
- Kịch bản: khi tính năng bật mà chưa có quy trình Nhận HĐ thì cảnh báo đầu mục [test: apps/workspace-web/src/features/settings/lib/partner-warn.test.ts » tính năng bật mà chưa có quy trình Nhận HĐ ⇒ cảnh báo đầu mục]
- Kịch bản: khi người xem không phải quản trị thì không cảnh báo [test: apps/workspace-web/src/features/settings/lib/partner-warn.test.ts » không có dữ liệu (thành viên không phải quản trị) ⇒ không cảnh báo]
- Kịch bản: khi quản trị mở Quy trình duyệt thì thấy cảnh báo trong ô chọn [test: thủ công — qc thêm e2e vì cần dữ liệu đối tác thật trên evotest, unit đã phủ luật chọn cảnh báo]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d8) — lát: cr196-visibility

#### Yêu cầu: Phạm vi xem hợp đồng nằm trong Cài đặt › Công ty (nguồn: cr196-visibility)
Ô «Phạm vi xem hợp đồng» (Mọi người thấy toàn bộ | Theo cơ cấu) nằm ở Cài đặt Sổ Hợp Tác › Công ty, tự lưu; chỉ người có Hợp đồng: Quản trị sửa được. Menu tài khoản không còn mục «Thành viên & điểm đối tác»; link cũ `/contracts/settings*` vẫn chuyển sang CÔNG TY › Nhân viên & sơ đồ.
- Kịch bản: khi server trả mức `org` thì ô hiện «Theo cơ cấu» [test: apps/workspace-web/src/features/settings/visibility.test.tsx » hiện mức hiện tại từ server]
- Kịch bản: khi người dùng không phải admin gói thì ô bị khoá (phòng thủ: người này vốn không thấy mục Công ty) [test: apps/workspace-web/src/features/settings/visibility.test.tsx » không phải admin gói: khoá]
- Kịch bản: khi chưa đọc xong hoặc lỗi đọc thì không hiện mức nào và không lưu được [test: apps/workspace-web/src/features/settings/visibility.test.tsx » lỗi đọc: không có giá trị, không sửa được]
- Kịch bản: khi đổi mức thì gọi PUT đúng giá trị [test: apps/workspace-web/src/features/settings/visibility.test.tsx » gọi PUT đúng giá trị và trả mức server]
- Kịch bản: khi lưu lỗi thì báo và không coi là đã lưu [test: apps/workspace-web/src/features/settings/visibility.test.tsx » lưu lỗi: báo lỗi, không coi là đã lưu]
- Kịch bản: khi đọc lại (refetch) lỗi dù còn dữ liệu cũ thì ô khoá và không hiện mức [test: apps/workspace-web/src/features/settings/visibility.test.tsx » refetch lỗi khi còn data cũ: khoá, không hiện mức]
- Kịch bản: khi đang đọc lại sau lưu lỗi thì không hiện mức cũ [test: apps/workspace-web/src/features/settings/visibility.test.tsx » đang đọc lại sau lưu lỗi: không hiện mức cũ, khoá]
- Kịch bản: khi lưu lỗi thì đọc lại mức từ máy chủ [test: apps/workspace-web/src/features/settings/visibility.test.tsx » lưu lỗi: báo lỗi, không coi là đã lưu, có đọc lại]
- Kịch bản: khi mở menu tài khoản thì không có «Thành viên & điểm đối tác» [test: apps/workspace-web/src/features/shell/components/user-menu-items.test.ts » UserMenu không còn liên kết /contracts/settings]
- Kịch bản: khi chủ gói đổi mức rồi tải lại thì còn mức mới [test: e2e/cr196/visibility.spec.ts » N6 · chủ gói thấy đúng mức máy chủ trả, đổi mức, chờ lưu, tải lại vẫn còn mức mới]
- Kịch bản: khi không phải chủ gói thì không có mục «Công ty» và không thấy ô, kể cả ?sec=co [test: e2e/cr196/visibility.spec.ts » N6 · người không phải chủ gói không có mục «Công ty» và không thấy ô (kể cả ?sec=co)]
- Kịch bản: khi lưu lỗi thì báo, đọc lại mức thật [test: e2e/cr196/visibility.spec.ts » N6 · lưu lỗi (PUT bị chặn): báo lỗi, có đọc lại GET, mức hiện là mức thật của máy chủ]
- Kịch bản: khi lưu lỗi rồi đọc lại cũng lỗi thì ô khoá, không hiện mức [test: e2e/cr196/visibility.spec.ts » N6 · lưu lỗi rồi đọc lại cũng lỗi: ô khoá, không hiện mức nào]
- Kịch bản: khi 390px thì ô cao ≥ 44px, không tràn ngang [test: e2e/cr196/visibility.spec.ts » N6 · 390px: vùng bấm của ô ≥ 44px, không tràn ngang]
- Kịch bản: khi quyền chưa nạp (/auth/me chưa về) thì Nhóm quyền không báo «Chỉ xem» [test: e2e/cr196/visibility.spec.ts » N1 · Nhóm quyền: trong lúc /auth/me chưa về không báo «Chỉ xem», về xong có nút Tạo nhóm quyền]
- Kịch bản: khi mở menu tài khoản trên điện thoại thì không có «Thành viên & điểm đối tác» [test: e2e/cr196/ui-fixes.spec.ts » điện thoại: menu tài khoản có «Nhân viên & sơ đồ» và «Nhóm quyền», không còn «Thành viên & điểm đối tác» trùng nhãn]
