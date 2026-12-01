---
id: cr197-staff-table
lát: cr197-staff-table
cr: CR-197
làn: nhanh
migration: không
phụ thuộc: cr197-staff-form, cr197-person-pick
---
## Plan (ngắn)
Mục 3, 4, 5, 8 của `docs/specs/CR-197/plan.md` (R8, R14): bảng nhân viên cuộn riêng với tiêu đề dính, dòng căn giữa dọc và bỏ dòng mức quyền, chip cùng hàng nút Thêm, nút Sửa/Xoá chức danh chỉ icon, khoảng cách hộp chức danh đúng khuôn kit.

## Làm
- [x] `StaffPanel` (mới): một vùng cuộn dọc + ngang (`role="region"`, `tabIndex=0`, nhãn), phân trang ngoài vùng; điện thoại giữ thẻ và cuộn cả trang; `key` theo trang/lọc/từ khoá ⇒ về đầu, tải lại một dòng thì giữ vị trí.
- [x] `StaffList`: tiêu đề `sticky` nền đục + viền dưới (`border-separate`), ô `align-middle`.
- [x] `StaffCells.RoleCol`: bỏ dòng mức quyền; xoá khoá `company.staff.levelsLine` (vi, en); thêm `company.staff.tableRegion`.
- [x] `StaffFilters`: tách `StaffChips`; `StaffTab` đặt chip cùng hàng nút Thêm, câu «chỉ xem» chỉ hiện khi có.
- [x] `TitleRows`: `TitleActions` dùng `Button size="icon"` + `Tooltip`, `aria-label` «Sửa/Xoá <tên>», cột thao tác căn phải.
- [x] `TitleDialog`: `<form className="flex min-h-0 flex-1 flex-col gap-4">` (cùng khuôn `RoleDialog`).
- [x] e2e `e2e/cr196/staff-table.spec.ts` (viết, KHÔNG chạy).

## Không làm / Chạm
Không: máy chủ, API, contract, migration, form thêm nhân viên, menu ⋯, `RoleSelect`, ô chọn người, `web-kit`, shell (`layoutOf`).
Chạm: `features/company/{staff,titles}`, locale `company`, `e2e/cr196/staff-table.spec.ts`.

## Test tối thiểu
- unit `bun test src/features/company` (workspace-web): xem báo cáo.
- e2e viết sẵn, điều phối chạy cuối đợt.

## Quyết định trong lúc làm
- Shell chưa có bố cục cho trang này (`layoutOf` chỉ `board` cho hợp đồng) và nằm ngoài phạm vi ⇒ dùng `max-h-[max(15rem,calc(100dvh-27rem))]` trên vùng cuộn, KHÔNG có `min-h` (ít dòng, trống, lỗi thì khung vừa nội dung). 27rem là phần ước tính cho thanh trên, tab, chip, bộ lọc, phân trang và lề đáy; điều phối chỉnh nếu e2e 1280×720 báo trang còn cuộn dọc.
- Cuộn về đầu bằng `key` của vùng cuộn thay cho effect (không cần ngoại lệ lint).
- Vùng cuộn luôn có `tabIndex=0` trên máy tính (không đo tràn từng lần).
- Hộp xoá chức danh (`AlertDialog`) và kiêm nhiệm (`Dialog`) không bọc `<form>` ⇒ không có lỗi mất `gap`; chỉ `TitleDialog` sửa.
- Không có test đã khoá phải sửa: các e2e cũ tìm `/^Sửa/`, `/^Xoá/` vẫn khớp `aria-label`.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d9)

### ADDED docs/current/platform/company-staff-table.md
#### Yêu cầu: Bảng nhân viên cuộn riêng
Máy tính: bảng nhân viên cao tối đa theo màn hình, cuộn riêng một vùng (dọc và ngang), tiêu đề cột dính, phân trang ngoài vùng cuộn, vùng cuộn vào được bằng bàn phím. Đổi trang, bộ lọc, từ khoá ⇒ về đầu bảng. Điện thoại: thẻ, cuộn cả trang.
- Kịch bản: khi bảng dài ở 1280×720 thì chỉ bảng cuộn, tiêu đề vẫn thấy, phân trang nằm dưới vùng cuộn, trang không cuộn dọc [test: e2e/cr196/staff-table.spec.ts » bảng cuộn riêng, tiêu đề dính, trang không cuộn dọc, phân trang ngoài vùng cuộn]
- Kịch bản: khi chỉ có 1–2 dòng thì vùng cuộn cao vừa nội dung, không thừa khoảng trắng [test: e2e/cr196/staff-table.spec.ts » ít dòng thì vùng cuộn cao vừa nội dung, không thừa khoảng trắng]
- Kịch bản: khi dựng khung bảng thì không có min-h [test: apps/workspace-web/src/features/company/staff/staff-table.test.tsx » một vùng cuộn có tiêu đề dính, nhãn và tabIndex]
- Kịch bản: khi đổi trang thì cuộn về đầu bảng [test: e2e/cr196/staff-table.spec.ts » đổi trang thì cuộn về đầu bảng]
- Kịch bản: khi từ khoá hoặc bộ lọc vừa đổi thì bảng không dựng lại, hộp xác nhận đổi nhóm quyền vẫn mở [test: e2e/cr196/staff-form.spec.ts » CR-197 mục 2 · đổi nhóm trong bảng sang nhóm quản trị: Huỷ ⇒ 0 PUT và ô về nhóm cũ, Xác nhận ⇒ đúng 1 PUT]
- Kịch bản: khi xem bảng thì nhóm quyền và tiêu đề nằm trên một dòng, nút thao tác ghim trong khung bảng [test: e2e/cr196/staff-table.spec.ts » nhóm quyền và tiêu đề nằm trên một dòng, nút thao tác luôn trong khung bảng]
- Kịch bản: khi tên phòng và email dài ở 1440px, 1400px, 1399px và 1280px thì email hiện đúng một chỗ, bảng không cuộn ngang, nhãn trạng thái không bị cột thao tác che [test: e2e/cr196/staff-table.spec.ts » tên phòng và email dài ở ${width}px: bảng vừa khung, không cuộn ngang, nhãn trạng thái không bị che]
- Kịch bản: khi xem trên điện thoại thì không có vùng cuộn riêng và không tràn ngang [test: e2e/cr196/staff-table.spec.ts » thẻ cuộn cả trang: không vùng cuộn riêng, chip không tràn ngang]
- Kịch bản: khi dựng khung bảng thì có vùng cuộn, tiêu đề dính, nhãn và tabIndex [test: apps/workspace-web/src/features/company/staff/staff-table.test.tsx » một vùng cuộn có tiêu đề dính, nhãn và tabIndex]

#### Yêu cầu: Dòng nhân viên căn giữa, không còn dòng mức quyền
Mọi ô căn giữa theo chiều dọc, chữ căn trái. Dưới Nhóm quyền không còn dòng «Hợp đồng … · Nhân viên …» (bảng và thẻ).
- Kịch bản: khi xem bảng thì không có dòng mức quyền [test: e2e/cr196/staff-table.spec.ts » không còn dòng mức quyền dưới Nhóm quyền (người có nhóm thật)]
- Kịch bản: khi kiểm mã nguồn và locale thì khoá levelsLine đã gỡ, màn Nhóm quyền vẫn có khoá levels [test: apps/workspace-web/src/features/company/staff/staff-table.test.tsx » không còn dòng mức quyền (mã nguồn và khoá i18n)]

#### Yêu cầu: Chip cùng hàng nút Thêm nhân viên
Chip trạng thái bên trái, nút «Thêm nhân viên» bên phải cùng hàng; hẹp thì xuống dòng, không tràn ngang. Người chỉ xem vẫn thấy chip và câu «chỉ xem».
- Kịch bản: khi xem ở 1280px thì chip và nút Thêm cùng một hàng [test: e2e/cr196/staff-table.spec.ts » chip và nút Thêm nhân viên cùng một hàng, chip bên trái]
- Kịch bản: khi dựng chip thì giữ fieldset và aria-pressed [test: apps/workspace-web/src/features/company/staff/staff-table.test.tsx » chip giữ fieldset và aria-pressed]

#### Yêu cầu: Nút Sửa/Xoá chức danh chỉ icon
Nút chỉ icon, có tooltip và `aria-label` «Sửa/Xoá <tên>», Xoá màu cảnh báo, ≥ 44px ở điện thoại. Hộp Thêm/Sửa chức danh giữ khoảng cách đầu/thân/chân của kit.
- Kịch bản: khi dựng nút thì aria-label gồm hành động và tên, không chữ hiển thị [test: apps/workspace-web/src/features/company/staff/staff-table.test.tsx » aria-label gồm hành động và tên chức danh, không có chữ hiển thị]
- Kịch bản: khi xem trên điện thoại thì nút ≥ 44px và hộp Sửa có khoảng cách đúng [test: e2e/cr196/staff-table.spec.ts » nút Sửa/Xoá chức danh: icon có tên đọc được, ≥ 44px, hộp Sửa tách đầu/thân/chân]
- Kịch bản: khi form bọc hộp thì giữ flex gap của hộp [test: apps/workspace-web/src/features/company/staff/staff-table.test.tsx » form bọc Header/Body/Footer vẫn giữ flex gap của hộp]

- Sửa sau soát: ca «không còn dòng mức quyền» dùng nhóm quyền thật (GET roles, dòng giả chỉ GET), chờ API nhóm quyền và tên nhóm hiện; ca chức danh dùng tên riêng mỗi lượt, đòi 201, xoá trong `finally` và kiểm status.

## Việc còn lại
- Chạy e2e `staff-table.spec.ts` trên evotest; chỉnh `27rem` nếu 1280×720 còn hai thanh cuộn.
- Ngoài phạm vi: `RoleDialog` đã đúng khuôn; chưa rà hộp ngoài `features/company/titles/`.
