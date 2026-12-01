# Web hợp nhất `workspace-web` (UW-FR)

Cập nhật: 2026-11-04 · Nguồn: CR-118 (cr118-spec). Mục "Việc còn lại" nằm ở `docs/specs/<lát>/tasks.md`.

#### Yêu cầu: UW-FR-01..03 Một web, một phiên, module lazy theo manifest (nguồn: cr118-spec)
Web nghiệp vụ `apps/workspace-web` có một shell/router/phiên; mỗi module khai `manifest.ts` (nav, requires, settings, i18n, slots); module tắt = không DOM, không route con, không tải chunk; đối tác cách ly ở mức route + chunk.
- Kịch bản: khi công ty tắt Community thì nhóm Community biến khỏi sidebar và `/community` về home kèm toast [test: thủ công — e2e toggle feature ở lát cr118-e2e]

#### Yêu cầu: UW-FR-04..06 GET /pack/me, FeatureGate OpenFeature, cập nhật tức thời (nguồn: cr118-spec)
`GET /pack/me` trả `{packs, addons, brand, home, versions}` từ ConfigCache (0 SQL nóng, ETag `"<config>.<hub_config>"`, 304); web đọc qua provider OpenFeature mỏng; event SSE `config.changed` trên `/me/stream` kích refetch; dự phòng focus/403/60 s; server fail-closed.
- Kịch bản: khi đổi cấu hình app ở ai-admin thì web nhận `config.changed` và refetch `/pack/me` (304 nếu không đổi) [test: thủ công — int `/pack/me` + e2e ở lát cr118-feature-gate]
- Kịch bản: khi gọi `/pack/me` của công ty khác thì không thấy dữ liệu (chặn chéo tenant) [test: thủ công — int ở lát cr118-feature-gate]

#### Yêu cầu: UW-FR-07..09 Đổi hướng cũ, một i18n/CSS, luật depcruise (nguồn: cr118-spec)
`community.<d>` 301 + ánh xạ hash cũ; một instance i18next (khoá `shell.*`, `contracts.*`, `community.*`, ngôn ngữ chung `ai.locale`); CSS Community scope `[data-mod=community]` với `--cm-*`; 6 luật depcruise mức error.
- Kịch bản: khi module `modules/X` import `modules/Y` thì `depcruise` báo lỗi [test: thủ công — chạy `bun run depcruise` ở lát cr118-move]

#### Yêu cầu: UW-FR-10..15 Flow runtime, node form, trang cấu hình app, năng lực (đợt 2, kế hoạch) (nguồn: cr118-spec)
Thẻ duyệt HĐ chạy qua `FlowRuntime` + registry renderer; node engine `form` (subset field, validator từ snapshot, quyết + payload cùng transaction); `/apps/$appKey` 5 tab dùng chung `AppCard` với `/tenants/$id`; tenant xem chỉ đọc ở Cài đặt › "Ứng dụng & quy trình"; read-model `TenantCapabilityView` (không migration).
- Kịch bản: khi gửi hành động form hai lần thì chỉ một lần có hiệu lực (idempotent) [test: thủ công — int ở lát cr118-node-form]


## Delta gộp 2026-11-09 (đợt cr125-wave)
Mục dưới thắng nội dung cũ cùng chủ đề ở trên (lát: cr119-contracts-prefix, cr120-one-shell, cr120-settings-layout, cr120-slot-contract).

#### Yêu cầu: UW-DEP-07..09 SHT dưới tiền tố /contracts, URL cũ còn chạy, basePath theo khoá app (nguồn: cr119-contracts-prefix)
Sổ Hợp Tác ở `app.<d>/contracts/…` (Tổng quan `/contracts`, danh sách `/contracts/list`, chi tiết `/contracts/c/:id`, đối tác `/contracts/partners`, sản phẩm `/contracts/products`, cài đặt `/contracts/settings/*`, thông báo `/contracts/notifications`); Community giữ `/community`. URL cũ ở gốc chuyển hướng client giữ query/hash (cả `?next=`). Home, nav, quyền mở path suy từ `basePath = /${khoá app}` của manifest.
- Kịch bản: URL SHT cũ (`/overview`, `/contracts/<id>`, `/partners?party=`, `/notifications#prefs`, `/transactions/new`) chuyển đúng sang URL mới, URL mới/Community không bị đổi, áp hai lần không đổi thêm [test: apps/workspace-web/src/shared/kernel/legacy-routes.test.ts » legacyTarget · tuyến SHT cũ ở gốc → /contracts/…]
- Kịch bản: đăng nhập với `next` cũ đáp đúng URL mới; home SHT là `/contracts`, Community `/community`; đường lạ không mở được [test: apps/workspace-web/src/platform/auth/domain/login-machine.test.ts » CR-118 · password → change → TOTP → home theo vai]
- Kịch bản: manifest contracts khai `basePath=/contracts` và mọi mục menu nằm dưới đó; Tổng quan chỉ sáng ở gốc, chi tiết thuộc mục Hợp đồng [test: apps/workspace-web/src/modules/contracts/manifest.test.ts » home và mọi mục menu nằm dưới basePath]
- Kịch bản: `/contracts/*` không trùng proxy dev / location nginx API [test: apps/workspace-web/scripts/deploy-proxy.test.ts » kit prod · nginx web 8081 không đụng /contracts/*]
- Kịch bản: duyệt/đăng nhập/danh sách/chi tiết trên URL mới và URL cũ chuyển hướng chạy thật [test: e2e/contracts-web/legacy-routes.cw.ts » URL cũ chuyển hướng sang /contracts/… (giữ query)]

#### Yêu cầu: MỘT AppShell dùng chung cho mọi module, menu sinh từ manifest (CR-120 §one-shell) (nguồn: cr120-one-shell)
Mọi module (Sổ Hợp Tác `/contracts/*`, Community `/community/*`) chạy trong cùng một khung: thanh trên (nhận diện công ty chủ quản, khe tìm kiếm của
module, chuông, trợ lý, công tắc sáng/tối, menu tài khoản) và thanh trái. Thanh trái do manifest các module sinh ra (mỗi module bật theo gói đóng góp một
nhóm, basePath = `/${key}`); mọi mục là `<Link>` của router, không có thẻ `<a>` tự bắt onClick, không biểu tượng liên kết ngoài.
- Kịch bản: khi người dùng có cả hai gói thì menu có nhóm Sổ Hợp Tác (4 mục) rồi nhóm Community (2 mục), đối tác chỉ có nhóm Community [test: apps/workspace-web/src/shell/nav.test.ts » buildShellNav]
- Kịch bản: khi bấm Community → Hợp đồng và ngược lại thì không tải lại trang, URL đổi, sidebar/topbar giữ nguyên [test: e2e/workspace-web/auth.ss.ts » MỘT khung (CR-120)]
- Kịch bản: khi điều hướng menu Sổ Hợp Tác bằng menu hoặc Back/Forward thì không có sự kiện load [test: e2e/contracts-web/legacy-routes.cw.ts » CR-120 · điều hướng menu trong app không tải lại trang]
- Kịch bản: khi mở /community thì không còn header/sidebar riêng của Community, ô tìm và chuông nằm trong thanh trên chung [test: e2e/community-web/shell.cm.ts » MỘT khung: không còn header/sidebar riêng của Community]
- Kịch bản: khi đối tác (không gói contracts) vào Community thì DOM không có nhóm/đường dẫn Sổ Hợp Tác và không có lời gọi /pack/contracts/ [test: e2e/workspace-web/auth.ss.ts » đối tác lần đầu: buộc đổi mật khẩu]

#### Yêu cầu: Menu tài khoản tối giản, giao diện sáng/tối chỉ biểu tượng (CR-120) (nguồn: cr120-one-shell)
Menu tài khoản (admin-web và workspace-web dùng chung PrefsPanel): tên + vai gọn; một hàng "Giao diện" gồm 3 nút chỉ biểu tượng Sáng / Tối / Theo máy (tooltip + aria-label)
và nhóm "Ngôn ngữ" VI | EN; mục Đổi mật khẩu / Xác thực hai bước có biểu tượng; Đăng xuất ở cuối, tách riêng. Lưu như cũ (prefs-sync); không có nút sáng/tối riêng ở thanh trên.
- Kịch bản: khi bấm radio "Tối" trong menu thì html[data-theme] = dark, radio là biểu tượng không chữ có tooltip [test: e2e/N1/shell.n1.ts » giao diện: menu 'Tài khoản' có nhóm 'Giao diện' CHỈ biểu tượng]
- Kịch bản: khi ở Community thì giao diện nằm trong cùng menu, thanh trên không có nút sáng/tối [test: e2e/community-web/shell.cm.ts » giao diện nằm TRONG menu tài khoản]
#### Yêu cầu: Màu 3 loại bài Community khác nhau, token ngữ nghĩa (CR-120) (nguồn: cr120-one-shell)
Cần bán / Cần mua / Thông báo có token `--type-sell|buy|note` (+ soft/ink, bản tối, chữ trên nền soft đạt AA) dùng nhất quán ở nhãn bài, viền trái thẻ,
nút soạn nhanh (biểu tượng) và số đếm tab; màu cam thương hiệu chỉ cho nút chính.
- Kịch bản: khi xem Bảng tin thì nhãn bài, biểu tượng nút soạn nhanh và số đếm tab của 3 loại có màu tính toán khác nhau [test: e2e/community-web/shell.cm.ts » 3 loại bài có màu KHÁC nhau]

#### Yêu cầu: MỘT bố cục Cài đặt cho mọi module (CR-120 §settings-layout) (nguồn: cr120-settings-layout)
Cài đặt Sổ Hợp Tác và Cài đặt chung của Community dùng cùng một khung: menu trái (tab ngang trên mobile), mỗi mục có tiêu đề và mô tả một dòng,
mỗi hàng có nhãn/mô tả bên trái và ô điều khiển bên phải; màu theo token của shell. Nhãn theo ngôn ngữ nghiệp vụ.
- Kịch bản: khi đối tác mở Cài đặt chung thì chỉ có nhóm Cá nhân trong menu trái [test: e2e/community-web/settings.cm.ts » đối tác: chỉ nhóm Cá nhân, không có Sổ Hợp Tác / Công ty trong DOM]
- Kịch bản: khi Admin chọn từng mục Sổ Hợp Tác thì mục hiện trong cùng hộp thoại, URL không đổi [test: e2e/community-web/settings.cm.ts » Admin: mục Sổ Hợp Tác nằm trong dialog Cài đặt, không đổi URL ngoài ?settings=]
- Kịch bản: khi chọn English ở mục Ngôn ngữ thì ngôn ngữ đổi và được lưu [test: e2e/community-web/settings.cm.ts » ngôn ngữ: chọn English đổi nhãn và lưu ai.locale]
- Kịch bản: khi mở Cài đặt Sổ Hợp Tác và chọn Quy trình duyệt thì chỉ xem, không có nút Lưu [test: e2e/contracts-web/approval-current.cw.ts » Cài đặt hiện quy trình đang dùng, không có form sửa]

#### Yêu cầu: Cài đặt › Ứng dụng & quy trình hiện mọi khe khai báo (nguồn: cr120-slot-contract)
Mục Ứng dụng & quy trình liệt kê mọi khe của app theo manifest kèm tên và mục đích; khe công ty chưa có quy trình hiện cảnh báo thay vì bị ẩn.
- Kịch bản: khi công ty bật Community mà chưa có khe nào thì vẫn thấy 3 khe với cảnh báo thiếu [test: thủ công — test đã đổi tên/gộp sau lát, xem lịch sử git]
- Kịch bản: khe năng lực ngoài manifest vẫn hiện sau khe manifest [test: thủ công — test đã đổi tên/gộp sau lát, xem lịch sử git]
#### Yêu cầu: UW-FR-07..09 Một i18n, CSS không rò, luật depcruise (nguồn: cr118-shell)
Hai bộ khoá `community.*` và `contracts.*` dùng chung một instance i18next, mỗi bộ có gốc riêng và không khoá nào trùng (vi và en). CSS Community nằm dưới `[data-mod="community"]` với biến `--cm-*` (hoặc `--lg`); test chặn selector ngoài phạm vi.

## Gộp 2026-11-12 (đợt cr132)
Xem thêm: [trang-thai-trong.md](trang-thai-trong.md), [luong-thoi-gian-thuc.md](luong-thoi-gian-thuc.md), [sua-loi-giao-dien.md](sua-loi-giao-dien.md), [../pack-contracts/tin-nhan.md](../pack-contracts/tin-nhan.md).

#### Yêu cầu: Một chuông thông báo dùng chung (nguồn: cr130-bell)
Workspace-web dùng đúng component chuông của web-kit như chat/admin/studio; thông báo Community và Sổ Hợp Tác chung một chuông, bấm hàng mở đúng trang (kể cả `/community?post=<id>`); chân «Xem tất cả/Cài đặt thông báo» chỉ khi có gói Sổ Hợp Tác; tin nhắn không vào chuông. Props thêm vào chuông web-kit (không slot render).
- Kịch bản: hàng có link là `<a href>`, chưa đọc có chấm + đậm, có giờ [test: apps/workspace-web/src/features/notifications/notification-row.test.tsx » linkRows: <a href> thật, chưa đọc có chấm + đậm, có giờ]
- Kịch bản: mặc định hàng là nút, đã đọc không chấm [test: apps/workspace-web/src/features/notifications/notification-row.test.tsx » mặc định: nút, đã đọc không chấm, không link vẫn là nút]

## Gộp 2026-11-16 (đợt cr177-180)
Luật điện thoại (vùng bấm 44px, chữ ≥ 12px, nút trợ lý không che, không tràn ngang) và khung chung: [mobile.md](mobile.md). Bộ giao diện chung + luật UI: [giao-dien-chung.md](giao-dien-chung.md).

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d1) — lát: cr134-ui, cr135a-head, cr138-settings

#### Yêu cầu: Chuẩn UI chung của workspace-web (CR-134) (nguồn: cr134-ui)
Một component nút (`Btn`) cho mọi thanh hành động: các nút đứng cùng hàng cùng cỡ (md 40 px, sm 36 px); thao tác người xem không có quyền hiện nút khoá kèm lý do khi rê chuột; số liệu tính lại (xem trước tác động ở Cài đặt) giữ giá trị cũ kèm chỉ báo mảnh, lần đầu hiện khung xương; chữ dài (tên tệp, đối tác) cắt «…» kèm tooltip đủ nội dung; toast thành công và lỗi tự tắt sau 3 giây (lỗi có nút hành động ở lại).
- Kịch bản: nút khoá có lý do: bọc tooltip và `aria-describedby` tới lý do [test: apps/workspace-web/src/components/ui/Btn.test.tsx » disabled + reason ⇒ nút khoá, bọc span title, aria-describedby trỏ tới lý do]
- Kịch bản: cùng hàng cùng cỡ — md là `.btn`, sm thêm `.btn-sm` [test: apps/workspace-web/src/components/ui/Btn.test.tsx » cỡ: md = .btn (40px), sm thêm .btn-sm (36px), icon không có btn-sm]
- Kịch bản: tải lại có dữ liệu cũ ⇒ giữ dữ liệu + chỉ báo [test: apps/workspace-web/src/lib/load-phase.test.ts » có dữ liệu + đang tải lại ⇒ refreshing, xong ⇒ idle]
- Kịch bản: chỉ báo tải lại và khung xương lần đầu [test: apps/workspace-web/src/components/shared/Refreshing.test.tsx » fetching ⇒ thanh chỉ báo + aria-busy, giữ nội dung cũ]
- Kịch bản: chữ dài cắt «…» kèm tooltip [test: apps/workspace-web/src/components/shared/TruncText.test.tsx » chuỗi ⇒ có truncate, hiện đủ chữ; packages/web-kit/src/ui/kit/trunc-text.test.tsx » isOverflowing; e2e/contracts-web/cr179-trunc-tooltip.cw.ts » CR179 · danh sách HĐ: tên HĐ dài bị cắt, rê chuột hiện to] ⚠ Đã đổi tiếp (CR-179): tooltip chỉ hiện khi chữ bị cắt (web/chu-cat-tooltip.md:8)
- Kịch bản: toast lỗi tự tắt 3 giây, lỗi có nút hành động ở lại [test: packages/web-kit/src/ui/toast.test.ts » lỗi có nút hành động ở lại tới khi bấm (không mất nút sau 3s)]

#### Yêu cầu: Đầu trang HĐ nháp gọn (CR-135 Q2) (nguồn: cr135a-head)
Thanh nháp có một nút chính nổi («Gửi duyệt») và «Thao tác ▾» chứa «Lưu nháp», «Huỷ», «Xoá hợp đồng» (đỏ, cuối).
Điều kiện khi không còn nút chính nào (nháp lần đầu, `head-rule.ts` `headActs`): có `pageConfirmWhy` (chưa có quy trình, không phải người tạo/phụ trách, còn bước duyệt mở) ⇒ «Gửi duyệt» là nút chính nhưng khoá kèm lý do và «Lưu nháp» xuống menu — xem [hop-dong-review.md](hop-dong-review.md) «Nháp lần đầu luôn có «Gửi duyệt» hoặc lý do vì sao không»; không có `pageConfirmWhy` ⇒ «Lưu nháp» là nút chính, menu còn «Huỷ». Hai trường hợp khác nhau, không mâu thuẫn (code: `head-rule.ts:236-247`, test `head-rule.test.ts:194` và `:242`).
- Kịch bản: nháp lần đầu ⇒ chính = Gửi duyệt, menu = Lưu nháp, Huỷ, Xoá [test: apps/workspace-web/src/features/contract-review/lib/head-rule.test.ts » CR-135 Q2: nháp lần đầu — chính = Xác nhận/Gửi duyệt, Lưu nháp + Huỷ + Xoá trong menu]
- Kịch bản: không gửi duyệt được và không có lý do khoá để nêu (`pageConfirmWhy` trống) ⇒ Lưu nháp là nút chính [test: apps/workspace-web/src/features/contract-review/lib/head-rule.test.ts » CR-135 Q2: nháp chưa gửi duyệt được ⇒ Lưu nháp là nút chính, menu còn Huỷ]

#### Yêu cầu: Đổi tên HĐ nháp tại chỗ (CR-135 Q12) (nguồn: cr135a-head)
Bấm tên HĐ nháp để sửa tại chỗ; chỉ nháp và chỉ người sửa được nháp; rỗng ⇒ báo lỗi, giữ tên cũ. Icon loại HĐ có màu cạnh tên, có nhãn đọc màn hình.
- Kịch bản: chỉ DRAFT + người ghi đổi tên được [test: apps/workspace-web/src/features/contract-review/lib/head-rule.test.ts » CR-135 Q12: chỉ DRAFT + người ghi mới đổi tên được]

#### Yêu cầu: Cài đặt công ty theo quyền, màu chủ đạo mở rộng và ảnh bìa (CR-138) (nguồn: cr138-settings)
Người không phải chủ sở hữu chỉ thấy mục «Quy trình duyệt» (chỉ xem) và Thông báo trong Cài đặt; link cũ tới mục đã ẩn mở mục đầu tiên được phép. Màu chủ đạo: 12 màu đặt sẵn + màu tự chọn `#RRGGBB` (tương phản với chữ trắng ≥ 4.5:1, không đạt thì báo, gợi ý màu gần nhất và không cho lưu). Chủ sở hữu tải ảnh bìa công ty (PNG/JPG/WebP ≤ 3 MB) cạnh logo; ảnh hiện ở đầu hồ sơ công ty chủ quản trên Bảng tin cho mọi người xem được hồ sơ (kể cả đối tác), chưa có thì nền màu chủ đạo.
⚠ Đã đổi tiếp (cr185-settings, đã gộp): Cài đặt còn 5 mục (Công ty, Điểm uy tín, Điểm kinh doanh, Dò giá, Quy trình duyệt) cùng Chữ ký và Bảng tin; mục «Kết nối» đã bỏ.
- Kịch bản: không phải chủ sở hữu chỉ còn mục Quy trình duyệt [test: apps/workspace-web/src/features/settings/components/SettingsNav.test.ts » CR-138 Q6 · không phải chủ sở hữu ⇒ nhóm Sổ Hợp Tác chỉ còn «Quy trình duyệt» (chỉ xem)]
- Kịch bản: link cũ tới mục bị ẩn mở mục đầu tiên được phép [test: apps/workspace-web/src/features/settings/lib/section-key.test.ts » link cũ tới mục bị ẩn ⇒ mục đầu tiên được phép, không lỗi]
- Kịch bản: có đủ 12 màu đặt sẵn [test: apps/workspace-web/src/features/settings/lib/accent-input.test.ts » đủ 12 màu, mỗi màu có bảng sáng + tối 5 phần tử và mã hex hợp lệ]
- Kịch bản: màu tự chọn nhạt không cho lưu [test: apps/workspace-web/src/features/settings/lib/cover-data.test.ts » màu tự chọn nhạt/sai ⇒ co.accentBad, preset và hex đạt ⇒ không lỗi, không đổi công ty ⇒ bỏ qua]
- Kịch bản: kiểm tương phản có gợi ý màu đạt chuẩn [test: packages/contracts/src/pack-contracts/company-accent.test.ts » màu đậm đạt AA với chữ trắng, màu nhạt không đạt và có gợi ý đạt chuẩn]
- Kịch bản: ảnh bìa — nháp giữ/thay/xoá [test: apps/workspace-web/src/features/settings/lib/cover-data.test.ts » chưa có ảnh ⇒ null, có ảnh đã lưu ⇒ ảnh lưu, nháp thay ⇒ ảnh nháp, nháp xoá (null) ⇒ null]
- Kịch bản: ảnh bìa chỉ nhận PNG/JPG/WebP ≤ 3 MB [test: packages/contracts/src/pack-contracts/company-accent.test.ts » ảnh bìa: PNG/JPG/WebP nhận, SVG và > 3 MB từ chối, vắng/null nhận]
- Kịch bản: hồ sơ chỉ nhận data URL ảnh hợp lệ [test: apps/workspace-web/src/modules/community/domain/brand.test.ts » safeCover: chỉ nhận data URL PNG/JPG/WebP, SVG/URL lạ/rỗng ⇒ null]
- Kịch bản: ảnh bìa lưu bởi chủ sở hữu, đối tác đọc được, không phải chủ ⇒ 403, chéo tenant không thấy [test: apps/hub-api/src/modules/packs/contracts/company-cover.int.test.ts » chéo tenant: B không thấy ảnh bìa của A, user A mang tenant B ⇒ 403]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d3) — lát: cr172-ui-align, cr175-dialog-scroll

#### Yêu cầu: Thanh trên hiện avatar + tên người đăng nhập (CR-172) (nguồn: cr172-ui-align)
Workspace-web và Chat AI hiện ở thanh trên một chip chung (`UserChip`, web-kit): ảnh đại diện (CR-147/156) nếu có, không thì chữ cái đầu, kèm tên hiển thị.
- Kịch bản: thanh trên có avatar + tên người đăng nhập [test: e2e/cr169/tin-nhan-cong-ty.spec.ts » CR172-J2 · thanh trên hiện avatar + tên người đăng nhập ở Sổ Hợp Tác]

#### Yêu cầu: Hộp thoại có thanh cuộn riêng (CR-175) (nguồn: cr175-dialog-scroll)
Mọi hộp thoại modal dùng MỘT dialog chung (shadcn/Radix). Hộp cao tối đa khoảng 90% khung nhìn (màn nhỏ gần như đầy màn); tiêu đề và hàng nút luôn nằm trong khung nhìn, chỉ phần thân có thanh cuộn riêng; trang nền bị khoá cuộn khi hộp mở. Popover (chuông) và sheet bên không thuộc quy tắc này.
- Kịch bản: khi hộp thoại dài hơn khung nhìn thì thân có thanh cuộn riêng, tiêu đề và nút Lưu vẫn trong khung nhìn, nền khoá cuộn [test: e2e/contracts-web/cr175-dialog-scroll.cw.ts » CR175 · hộp dài: thân cuộn riêng, tiêu đề + nút Lưu vẫn trong khung nhìn, nền khoá cuộn]
- Kịch bản: khi dùng DialogHeader, DialogBody, DialogFooter thì header và footer không co lại, chỉ body cuộn [test: apps/workspace-web/src/components/ui/dialog.test.tsx » Header + Footer không co lại, Body là phần duy nhất overflow-y-auto]
- Kịch bản: khi bốn app có bản chép dialog thì cùng khung cao tối đa và có DialogBody [test: apps/workspace-web/src/components/ui/dialog.test.tsx » bản chép dialog còn lại cùng khung: cao tối đa 90vh, cột flex, có DialogBody]
