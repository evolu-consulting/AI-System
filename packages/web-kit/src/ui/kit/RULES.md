# Luật dùng bộ component chung (CR-177, mở rộng CR-202)

Bản có hình Đúng/Sai: `docs/ui/rules.html`. Áp cho code viết hoặc sửa **từ nay**; màn cũ chỉ đổi phần lát đang sửa (không sửa ngoài phạm vi), đồng bộ dần theo đợt CR-202 A/B/C. Thành phần chung chưa có (`DataTable`, khuôn màn rỗng) ⇒ dùng cái đang có, **không tự dựng riêng**.

Máy chặn: `bun run check:ui-kit` (số `<button>`/`<select>`/`<input>` trần, `title=`, `components/ui` riêng, `text-[13px]`/`rounded-[9px]` chỉ được giảm). Đợt A thêm (mốc vi phạm cũ, chỉ được giảm): `text-[Npx]` mọi giá trị · tên màu bị cấm (mục Token) · `lucide-react` gọi thẳng · import bản trùng ở cột phải bảng «Một cửa» · `confirm(` · `toLocale…`/tự ghép tiền ngày ngoài `format.ts`.

## Xác nhận — 4 mức
- Đổi lại được ⇒ làm ngay + `toastUndo` 6 s. Đúng: xoá ghi chú rồi «Hoàn tác». Sai: hỏi «Bạn chắc chứ?».
- Cần nhập thêm ⇒ `InlineConfirm` ngay tại chỗ. Đúng: từ chối + ô «Lý do». Sai: mở dialog chỉ để có một ô nhập.
- Người khác thấy / khó rút lại ⇒ `Dialog` ngắn, nút ghi đúng hành động. Đúng: «Gửi duyệt». Sai: «OK»/«Có».
- Mất dữ liệu ⇒ `AlertDialog` danger, focus mặc định ở «Giữ lại». Đúng: «Xoá hợp đồng» / «Giữ lại». Sai: focus ở nút xoá.

## Nút
- Ba dạng: chỉ icon · icon + chữ · chỉ chữ. Không dạng khác.
- Icon một mình bắt buộc `aria-label` + `Tooltip`. Đúng: `<Button size="icon" aria-label="Đóng"><X/></Button>` trong Tooltip. Sai: `<button title="Đóng">✕</button>`.
- Icon lấy từ `icons.ts` theo khái niệm. Đúng: `ICONS.remove`. Sai: import `Trash`/`Trash2`/`X` tuỳ chỗ, hoặc emoji 🗑.
- Một nút chính (`primary`) mỗi màn. Đúng: «Gửi duyệt» primary, còn lại outline/quiet. Sai: hai nút primary cạnh nhau.
- Hàng nút cùng cỡ, cùng có hoặc cùng không icon. Sai: «Lưu» có icon, «Huỷ» không.
- Không có quyền ⇒ khoá + lý do: `<Button disabledReason="Chỉ Giám đốc duyệt được">`. Vai không bao giờ có ⇒ ẩn hẳn.
- Dùng `Button`/`Select`/`Input` của kit. Sai: `<button className="…">` trần.
- Tooltip bằng `Tooltip` của kit. Sai: `title="…"` trên thẻ HTML.
- Chọn kiểu (CR-202), hỏi theo thứ tự, gặp câu đúng thì dừng:
  1. Đi tới trang khác, nằm trong câu chữ ⇒ `link`.
  2. Lặp trên mỗi dòng/thẻ, hoặc chỉ biểu tượng (⋯, đóng, sửa) ⇒ `ghost` (không viền, không nền). Sai: `quiet` rồi tự gỡ viền bằng `border-0 bg-transparent`.
  3. Việc chính của màn/hộp thoại/sheet ⇒ `primary` (một cái).
  4. Xoá, mất dữ liệu ⇒ `danger`, chỉ trong hộp xác nhận. Sai: nút đỏ nằm sẵn trên trang.
  5. Việc chính của một khối con khi màn đã có `primary` ⇒ `outline`. Không bao giờ đứng cạnh `primary`.
  6. Còn lại ⇒ `quiet`. Hai nút cạnh nhau luôn là `primary` + `quiet`.
- Hiện ra hay vào ⋯: việc kế tiếp của người đang xem luôn hiện («Ký», «Duyệt»); mỗi dòng tối đa 2 nút (điện thoại 1) + ⋯; việc hiếm/quản trị/xoá vào ⋯; chỉ 1 việc thì không dùng ⋯; bấm cả dòng = mở chi tiết, nên ⋯ không có «Xem». Đầu trang: 1 `primary` + tối đa 2 `quiet` + ⋯.

## Avatar
- Người ⇒ tròn; công ty ⇒ vuông bo (`Avatar kind="company"`). Cỡ chỉ 24/32/40/72 — 72 chỉ cho đầu trang hồ sơ; 44 ⇒ 40. Cỡ 24 hiện 1 chữ cái, chữ 12px.
- Không tự vẽ chữ viết tắt trong `div` tròn; Tin nhắn và Cộng đồng cũng theo kit. `ui/PersonAvatar` cũ bị gộp vào `kit/person-avatar`; người đang đăng nhập dùng `UserAvatar`.
- Mọi avatar NGƯỜI dùng `PersonAvatar` (CR-185); tooltip (rê/focus/chạm) CHỈ là họ tên. Đúng: `<PersonAvatar name={n} src={a} ring="ring-act" badge={dấuĐãKý} />`; trạng thái («Bên A», «Đã ký») = viền / dấu / chữ cạnh avatar. Sai: tooltip «Phụ trách: An», tự ghép `Avatar` + `Tooltip`. Avatar nằm trong nút/mục menu đã có tên bên cạnh ⇒ `interactive={false}`. Tooltip chạm cho phần tử khác: `TouchTip`.
- Nhóm tối đa 5 + «+N»; bấm nhóm ⇒ danh sách thả xuống (avatar, họ tên, chức vụ; cuộn khi > 8). Đúng: `<PersonAvatarGroup people={[{ name, id, src, jobTitle }]} />` (người), `<AvatarGroup>` (công ty). Sai: tự xếp avatar chồng nhau, tự làm danh sách.

## Badge
- 1–2 badge mỗi dòng; luôn có icon + chữ (không chỉ màu). Ngoại lệ (CR-201): cột trạng thái của bảng dày chỉ biểu tượng/chấm màu, có `role="img"` + `aria-label` + tooltip chữ. Đúng: `<Badge status="ok" icon={<Check/>}>Đã duyệt</Badge>`.
- Bảng màu cố định `ok|warn|bad|info|idle`. Sai: tự đặt `bg-green-100`.
- `Badge` là nhãn duy nhất: nhận thêm các tông của `Tag` (`act|ok|soon|late|grey`), rồi gỡ `components/shared/tag.tsx`. Không dùng `Tag` mới.
- Tên + màu + biểu tượng của mỗi trạng thái khai báo **một file** cho cả app; màn hình chỉ tra từ đó. Sai: bảng màu riêng ở `status-view.ts`, `staff.lib.ts`, `StaffCells.tsx` như hiện nay.

## Token — CR-202 (nguồn: `packages/web-kit/src/styles/tokens.css`)
1. Cỡ chữ chỉ dùng tên theo nghĩa: `text-micro` 11 · `caption` 12 · `label` 13 · `body` 14 · `card-title` 16 · `dialog-title` 18 · `page-title` 24 · `kpi` 28 · `display` 40. Code cũ `text-xs … text-2xl` còn chạy, đổi dần. Sai: `text-[13px]`, `text-[13.5px]` (giá trị lẻ làm tròn về token gần nhất).
2. Màu: một hệ tên — `ink`, `dim`, `sunk`, `panel`, `rule`, `late`, `ok`, `soon`, `act`. Cấm ngoài kit: `text-muted-foreground`, `bg-muted`, `bg-card`, `text-danger`, `text-destructive`, `text-success`, `text-warning`, `text-primary`, `border-border` (tên kiểu shadcn chỉ nằm trong component kit).
3. Không viết màu cứng (`#…`, `bg-orange-500`, `bg-white`, `bg-black`). Ngoại lệ có ghi chú một dòng tại chỗ: bảng màu chọn giao diện `brand.ts`, khung vẽ chữ ký, nền màn đăng nhập (`.auth-show`).
4. Bo góc chỉ `rounded-sm` 6 · `md` 10 · `lg` 16 · `full` (avatar, nhãn tròn). Sai: `rounded-[9px]`, `rounded-xl/2xl/3xl` (đổi về `lg`).
5. Bóng chỉ `shadow-toast | dialog | drawer`. Lớp chồng (z-index) dùng token (thêm ở đợt A), không số lẻ `z-[60]`.
6. CSS riêng (Cộng đồng): màu và cỡ chữ đi qua biến `var(--text-…)`, không `font-size: 13px`.

## Một cửa — mỗi khái niệm một component (CR-202)
Viết mới chỉ dùng cột giữa. Cột phải là bản trùng: không dùng thêm chỗ mới, gỡ dần khi sửa tới. Áp cả Tin nhắn (`messages-web`).

| Khái niệm | Dùng | Không dùng mới |
|---|---|---|
| Nút | `kit/button` | `Btn`, lớp `btn btn-…`, `<button>` trần |
| Menu thả | `DropdownMenu` | `PopMenu`, `Pop`, menu tự dựng |
| Popover | `kit/popover` | `shell/Popover`, `Pop` |
| Hỏi xác nhận | `toastUndo` / `InlineConfirm` / `Dialog` / `AlertDialog` (xem «Xác nhận») | `components/ui/dialog`, `dialog-bus`, `confirm()` |
| Nhãn, trạng thái | `Badge` | `Tag` |
| Tabs, chọn chế độ | `Tabs` (đổi view) · `ToggleGroup` (chọn chế độ) | `SegButton`, `PillRadio`, `Chips`, `DockTabs` |
| Ô nhập | `kit/input`, `textarea`, `select`, `field` | `components/ui/input`, `label` |
| Chọn người | `PersonSelect` | `PeoplePicker`, `ChatPick` |
| Đầu trang | `PageHeader` | `PageHead`, `<h1>` tự dựng |
| Thanh lọc | `FilterBar` | `ListFilter`, `FindBar` |
| Màn rỗng, lỗi, không tìm thấy | `EmptyState`, `NotFoundPage` | `Empty`, `ErrorLine`, câu «Không tìm thấy» riêng |
| Đang tải | `Skeleton`; `Spinner` (thêm vào kit ở đợt A) | skeleton chép, `Loader2` gọi thẳng, `Refreshing` |
| Thẻ, dòng thông tin | `Card`, `MetaList` | `Panel`, `MetaLine` |
| Bảng | `DataTable` (thêm ở đợt A; trước đó `kit/table`) | `<table>` tự dựng |
| Biểu tượng | `ICONS` (`icons.ts`) | `lucide-react` gọi thẳng, `components/icons.tsx`, `<svg>` trần (trừ logo) |
| Tiền, ngày, số | hàm trong `format.ts` (đợt A chuyển lên web-kit) | hàm `vnd`/`fmt` riêng, `toLocale…` gọi thẳng, tự ghép `+ "đ"` |
| Avatar | `PersonAvatar`, `UserAvatar`, `Avatar kind="company"` | `ui/PersonAvatar`, `Avatar` trần cho người, chữ viết tắt tự vẽ |
| Cắt chữ, đính kèm | `TruncText` của kit, thành phần đính kèm của kit | `shared/TruncText`, `AttachField`, `FileUploadField` |

Ngoài phạm vi hiện tại: `chat-web`, `studio-web` có bộ `components/ui` chép riêng — theo bảng này khi có việc chạm vào.

## Mobile (≤ 640px) — CR-180
Tám luật; mỗi luật một dòng + cái dùng. Máy kiểm: e2e `cr180-mobile-audit`.
1. Vùng bấm ≥ 44px, mọi cỡ. `Button` (md/sm/icon), `Tabs`, `ToggleGroup`, `Select`, `Input`, mục menu đã tự có (`max-sm:min-h-11`, token `--control-*` = 44). Link chữ đứng riêng: thêm lớp `tap-target`. Sai: `<a className="text-xs">` trần.
2. Chữ ≥ 12px (`text-xs`). Ngoại lệ: (a) số trong badge tròn nhỏ (`text-micro` 11px, ví dụ `UnreadBadge`, số «Chờ tôi»); (b) chữ trong sơ đồ phóng to/thu nhỏ/kéo được (vd Sơ đồ tổ chức — người dùng chốt 2026-11-16 giữ sơ đồ trên điện thoại) — e2e ngoại lệ `zoomCanvas`; (c) tên nhóm thanh trái IN HOA `text-micro` (giữ như hiện tại, người dùng chốt 2026-12-05). Không thêm cỡ `text-[10px]`/`text-[11px]`. Thanh dưới: nhãn `text-xs`, 5 mục ở 360px = 72px/mục, nhãn dài bị cắt «…» (dùng `shortLabelKey`).
3. Đầu trang: `PageHeader` — tiêu đề 1 hàng, nút chính rộng hết ngay dưới, nút phụ vào «⋯» (riêng thao tác chính của trang đánh dấu `pinMobile` hiện thành nút, không giấu). Sai: 3 nút xếp hàng cạnh tiêu đề.
4. Bộ lọc: `FilterBar` — chip 1 hàng cuộn ngang (mờ mép), nâng cao vào nút «Lọc» → Sheet dưới. Sai: chip xuống 3 hàng, ô lọc chiếm nửa màn.
5. Dòng thông tin: `MetaList` — «A · B · C» ở desktop, «nhãn: giá trị» mỗi dòng ở điện thoại; không dấu «·» đầu/cuối dòng. Sai: nối chuỗi bằng `join(" · ")`.
6. Nút nổi (trợ lý): mọi vùng cuộn chính chừa đáy `pb-[var(--fab-safe)]` — `main` của Shell đã có. Vùng cuộn tự tạo (overflow-y-auto riêng) PHẢI tự thêm `pb-[var(--fab-safe)]`.
7. Lề trang 16px (`px-4`) do Shell `main` cấp; trang con KHÔNG thêm lề ngang riêng và không lồng `<main>` thứ hai (trang dùng chung có prop `embedded`, ví dụ `NotificationsPage`).
8. Một kiểu tiêu đề trang: `PageHeader` (h1 `text-2xl`). Sai: mỗi trang tự cỡ/đậm khác nhau.

## Luật cuộn — CR-187 (BR-187-8)
1. Mỗi chiều một vùng cuộn, không lồng dọc. Đúng: cả trang cuộn, hoặc chỉ khung danh sách cuộn. Sai: trang cuộn và khung bên trong cũng `overflow-y-auto`.
2. Trang thường: trang cuộn (`main` của Shell). Sai: tự đặt `h-[calc(100dvh-…)]` rồi cuộn bên trong.
3. Trang toàn màn (Tin nhắn, sơ đồ, màn ký): trang đứng yên, khung con cuộn. Đúng: khai báo đường dẫn trong `FULLSCREEN_PATHS` (`features/shell/lib/nav.ts`), khung con `min-h-0 flex-1 overflow-y-auto`. Sai: `calc(100dvh-8rem)` viết cứng.
4. Khung con chỉ cuộn khi tải dần hoặc có > 8 mục. Sai: khung cao cố định cuộn cho 3 mục.
5. Mọi vùng cuộn dọc có `scrollbar-gutter: stable`, để thanh cuộn hiện/ẩn không làm chữ nhảy ngang.

## Luật chống nháy — CR-187 (BR-187-9)
1. Đổi tab/bộ lọc: giữ dữ liệu cũ, làm mờ tới khi có dữ liệu mới. Đúng: `setData` chỉ khi có kết quả, kèm cờ `stale` để mờ. Sai: `setData(null)` khi đổi tab ⇒ trắng rồi hiện lại.
2. Số đếm không về 0 khi đang tải: giữ số cũ hoặc «–». Sai: «Chờ tôi 0» rồi nhảy thành 5.
3. Trạng thái chọn chỉ đổi màu nền/chữ, không đổi độ đậm, padding, viền. Sai: tab đang chọn `font-bold` hoặc thêm `border` ⇒ bề rộng nhảy.
4. Khung chờ đúng kích thước nội dung thật (`Skeleton` cùng cao/rộng); ảnh có `aspect-ratio` hoặc width/height. Sai: ảnh không cỡ làm trang giật khi tải xong.
5. e2e đo bounding box trước và sau khi bấm (tab, lọc, chọn): lệch ⇒ đỏ.

## Thẻ — CR-193 (L1–L4)
1. Mọi thẻ nền `--card` (sáng: trắng `#fff`) trên nền trang `--background` (`#f4f4f9`). Sai: thẻ nền xám/`muted` trên nền trang.
2. Không thẻ trong thẻ: tách phần bằng tiêu đề nhỏ hoặc đường kẻ mảnh `--row-divider`. Ngoại lệ: ô nhập liệu; khối `--muted` không viền (bong bóng bình luận, ghi chú). Sai: khung viền + bo góc lồng trong khung.
3. Mỗi trang một thanh cuộn (của trang); danh sách/bảng không cuộn riêng. Ngoại lệ: hộp thoại, danh sách thả xuống, khung Tin nhắn toàn màn.
4. Cỡ thẻ: đệm 16px (điện thoại 12px), cách nhau 12px, bo 10px.

## Hộp thoại và chuyển trang — CR-193
- BR-193-6: tiêu đề (`leading-6`) và nút «x» (ô 24×24, `flex items-center`) cùng một hàng 24px ⇒ canh giữa dọc; áp cho `DialogContent`/`SheetContent`, có hay không mô tả, điện thoại toàn màn. Sai: nút «x» `top-4` lệch so với tiêu đề.
- BR-193-7: đổi đường dẫn ⇒ vùng cuộn chính về đầu, Back/Forward ⇒ khôi phục vị trí; chỉ đổi query (lọc, tab) ⇒ không nhảy. Dùng `routerScrollOptions()` (`scroll-policy.ts`) khi tạo router; vùng cuộn chính của Shell gắn `data-scroll-restoration-id="main-scroll"`.

## Hộp thoại — CR-195 (BR-195-1)
1. Nền hộp `--card` (sáng trắng, tối theo token). Sai: `bg-background`/`bg-muted`.
2. Lề ngang 24px (điện thoại 16px), đầu cách trên 20px, đầu–nội dung 16px (`gap-4`), nội dung–chân 24px. Đã nằm sẵn trong `DialogContent`; không tự thêm `p-*` cho hộp.
3. Không thẻ trong hộp: nội dung đứng thẳng trên nền hộp, ngăn bằng khoảng trống 16px hoặc đường kẻ mảnh. Sai: bọc cả form trong khung nền xám + viền + bóng; «Ai thấy bài» lồng thêm khung. Ngoại lệ: ô nhập liệu.
4. Điện thoại: hộp toàn màn, ô nhập chính giãn hết chỗ trống, nút hành động dính đáy, chừa `env(safe-area-inset-bottom)`.

## Khung ứng dụng — giữ như hiện tại (CR-202, người dùng chốt 2026-12-05)
1. Thanh trái: mục cao 44px (`h-11`), cách nhau 4px, chữ `text-body`, biểu tượng 20px + chữ; tên nhóm IN HOA nhỏ. Không thu nhỏ cho vừa màn — màn thấp thì danh sách cuộn.
2. Thanh dưới điện thoại: ≤ 5 ô, biểu tượng + chữ; «Việc của tôi» có số đỏ; ô cuối «Thêm» mở đủ mục thanh trái (CR-201).
3. Nút trợ lý: tròn, góc phải dưới; ẩn khi khung trợ lý đang mở. Không chuyển lên thanh đầu.

## Bảng — CR-202
1. Tối đa 7 cột hiện. Thứ tự: cái gì → với ai → bao nhiêu → khi nào → tình trạng → thao tác. Cột đầu giãn, cột khác co theo nội dung.
2. Khung hẹp ⇒ ẩn cột theo ưu tiên khai báo, cột bị ẩn xuống dòng phụ dưới tên. Ẩn theo **bề rộng khung**, không theo bề rộng màn hình. Sai: `minWidth` cứng ép cuộn ngang.
3. Chữ canh trái; số/tiền canh phải, `tabular-nums`, không xuống dòng; ô trống «—». Một ô một dòng («…» + tooltip); chỉ cột đầu có dòng phụ.
4. Dòng 52px, có dòng phụ 60px; ngăn bằng kẻ mảnh, không tô xen kẽ.
5. Tiêu đề cột dính khi cuộn, IN HOA `text-xs` đậm 600 giãn chữ nhẹ, màu `dim`.
6. Sắp xếp mặc định có lý do; chỉ cho sắp cột hay sắp; thứ tự, lọc, ô tìm lưu trên URL.
7. Cột thao tác ghim phải, theo luật «Hiện ra hay vào ⋯».
8. Ô chọn chỉ khi có việc hàng loạt; đã chọn ⇒ thanh «Đã chọn N · [việc] · Bỏ chọn» thay chỗ bộ lọc.
9. Phân trang 20 dòng; chân bảng luôn ghi tổng («18 hợp đồng»). Dòng tổng chỉ khi cộng lại có nghĩa, tính trên toàn kết quả lọc.
10. Sửa trong bảng chỉ cho trường đơn, hay đổi; lỗi thì trả giá trị cũ kèm lý do.
11. Điện thoại: thẻ 3 dòng (tên + tình trạng · hai thông tin chính · việc kế tiếp). Ngoại lệ: bảng số ≤ 4 cột ngắn giữ bảng, cuộn ngang.
12. Cả trang cuộn; bảng không có thanh cuộn riêng (xem Thẻ L3).

## Màn rỗng, không tìm thấy, lỗi — CR-202
Khuôn: biểu tượng nét 22px trong vòng tròn nhạt + một câu ≤ 6 từ + một nút. Không tranh minh hoạ lớn.
- Chưa có gì ⇒ thêm một dòng ≤ 10 từ vì sao nên tạo + nút tạo cái đầu tiên (người không có quyền tạo: không có nút).
- Lọc/tìm không ra ⇒ «Không có kết quả cho «…»» + «Xoá lọc».
- Hết việc ⇒ câu tích cực, không nút.
- Không tìm thấy (link hỏng, đã xoá, không có quyền) ⇒ một câu chung «Không tìm thấy <thứ>» + «Về danh sách». Không nói là đã xoá hay không có quyền.
- Không tải được ⇒ «Không tải được …» + «Thử lại», giữ bộ lọc.
- Một phần trong trang chi tiết rỗng ⇒ một dòng chữ xám + link, không khung lớn.

## Độ rộng nội dung — CR-202
Chọn theo loại trang, không theo danh sách đường dẫn: danh sách/bảng 1600px · chi tiết 1280px (có khung PDF cạnh: rộng hết) · cài đặt 960px · văn bản đọc 760px · form 720px. Chống cuộn ngang theo thứ tự: khung rộng → ẩn cột → dòng phụ → (chỉ bảng số) cuộn ngang, cột đầu dính.

## Cuộn — bổ sung CR-202
Khung con chỉ cuộn riêng khi: màn làm việc liên tục (tin nhắn, sơ đồ, ký) · hai vùng cạnh nhau phải cùng thấy (danh sách + chi tiết, kanban) · hộp thoại/sheet/menu. Thẻ trong trang không cuộn riêng: tối đa 5 mục + «Xem tất cả (N)». Form dài hơn một màn ⇒ hàng nút lưu dính đáy.

## Form — CR-202
Nhãn luôn trên ô (placeholder chỉ là ví dụ) · ghi «không bắt buộc» cạnh trường tuỳ chọn, không dấu sao · ô rộng theo nội dung (ngày, tiền hẹp) · một cột, hai cột chỉ cho cặp đi đôi · mặc định hợp lý (người phụ trách = mình, ngày = hôm nay) · lỗi dưới ô, mọi ô cùng lúc, nhảy tới ô sai đầu · rời trang khi chưa lưu ⇒ hỏi · trường hiếm vào «Thêm chi tiết». Sửa: 1 trường tại chỗ, 2–6 trường hộp thoại/sheet, > 6 trang riêng.

## Định dạng — CR-202
Qua hàm chung, không tự ghép chuỗi. Tiền «12.500.000 ₫» (chỗ chật «12,5 tr ₫» + tooltip) · ngày «Hôm nay 14:30», «05/12», «05/12/2025» (năm khác) · hạn cần hành động «Hết hạn sau 9 ngày», «Quá hạn 2 ngày» · người: họ tên đầy đủ, trong câu dùng tên gọi · số lượng có đơn vị · phần trăm «12,5%» · trống «—».

## Câu chữ — CR-202
Nút = động từ + đối tượng («Gửi duyệt»), không «OK»/«Có»/«Xác nhận» trơn · lỗi = chuyện gì + làm gì tiếp · viết hoa chữ đầu câu; IN HOA chỉ cho tiêu đề cột và tên nhóm thanh trái · không từ kỹ thuật · tiêu đề màn ≤ 5 từ, nút ≤ 3 từ, toast 1 câu · một khái niệm một tên (G2).

## Trạng thái và quy trình — CR-202
Mỗi trạng thái một tên, một màu, khai báo một chỗ: xanh xong/tốt · vàng chờ người · đỏ quá hạn/lỗi · màu chính chờ người khác trong quy trình · xám nháp/đóng. Ghi «ai làm tiếp» («Chờ Quỳnh Anh duyệt»; chờ chính mình ⇒ «Chờ bạn …»). Từ 3 bước ⇒ chi tiết có dải bước (xong: ai, khi nào · đang chờ · chưa tới).

## Tìm và lọc — CR-202
Lọc/tìm/sắp lưu trên URL · ô tìm nói tìm theo gì · có lọc ⇒ «Lọc · N» + «Xoá lọc» · chip đếm trên toàn dữ liệu · gõ là tìm (chờ ngừng gõ), không cần Enter.

## Báo kết quả — CR-202
Việc nhỏ đổi lại được ⇒ toast + «Hoàn tác» · lỗi lưu một ô ⇒ báo tại ô · lỗi cả trang ⇒ dải trên nội dung kèm cách sửa · việc chạy lâu ⇒ tiến độ thật, rời trang được, xong thì báo. Không toast cho việc người dùng đã thấy kết quả ngay trên màn.

## Trợ lý AI, vai, lịch sử — CR-202
- Gợi ý của trợ lý ghi rõ là gợi ý (viền đứt/nhãn), nói dựa vào đâu, không tự áp dụng: «Dùng gợi ý» / «Bỏ qua»; dùng rồi hoàn tác được.
- Luôn thấy đang ở công ty nào; người đối tác thấy «với tư cách đối tác của …»; Evolu hỗ trợ khách ⇒ dải cảnh báo dính đầu trang suốt phiên.
- Chi tiết có «Sửa lần cuối bởi An · 14:30»; lịch sử viết câu nghiệp vụ («An đổi hạn từ 31/12 sang 31/05/2027»); việc của hệ thống/trợ lý ghi rõ.
