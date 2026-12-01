# Công ty · Bảng nhân viên cuộn riêng, chip, nút chức danh (CR-197)

Cập nhật: 2026-12-01 · Nguồn: cr197-staff-table (đợt gop-2026-12-01-d9); cr199-staff-head, cr199-qc-fix (đợt gop-cr199).

#### Yêu cầu: Bảng nhân viên cuộn riêng (nguồn: cr197-staff-table)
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

#### Yêu cầu: Dòng nhân viên căn giữa, không còn dòng mức quyền (nguồn: cr197-staff-table)
Mọi ô căn giữa theo chiều dọc, chữ căn trái. Dưới Nhóm quyền không còn dòng «Hợp đồng … · Nhân viên …» (bảng và thẻ).
- Kịch bản: khi xem bảng thì không có dòng mức quyền [test: e2e/cr196/staff-table.spec.ts » không còn dòng mức quyền dưới Nhóm quyền (người có nhóm thật)]
- Kịch bản: khi kiểm mã nguồn và locale thì khoá levelsLine đã gỡ, màn Nhóm quyền vẫn có khoá levels [test: apps/workspace-web/src/features/company/staff/staff-table.test.tsx » không còn dòng mức quyền (mã nguồn và khoá i18n)]

#### Yêu cầu: Chip cùng hàng nút Thêm nhân viên (nguồn: cr197-staff-table)
Chip trạng thái bên trái, nút «Thêm nhân viên» bên phải cùng hàng; hẹp thì xuống dòng, không tràn ngang. Người chỉ xem vẫn thấy chip và câu «chỉ xem».
- Kịch bản: khi xem ở 1280px thì chip và nút Thêm cùng một hàng [test: e2e/cr196/staff-table.spec.ts » chip và nút Thêm nhân viên cùng một hàng, chip bên trái]
- Kịch bản: khi dựng chip thì giữ fieldset và aria-pressed [test: apps/workspace-web/src/features/company/staff/staff-table.test.tsx » chip giữ fieldset và aria-pressed]

#### Yêu cầu: Nút Sửa/Xoá chức danh chỉ icon (nguồn: cr197-staff-table)
Nút chỉ icon, có tooltip và `aria-label` «Sửa/Xoá <tên>», Xoá màu cảnh báo, ≥ 44px ở điện thoại. Hộp Thêm/Sửa chức danh giữ khoảng cách đầu/thân/chân của kit.
- Kịch bản: khi dựng nút thì aria-label gồm hành động và tên, không chữ hiển thị [test: apps/workspace-web/src/features/company/staff/staff-table.test.tsx » aria-label gồm hành động và tên chức danh, không có chữ hiển thị]
- Kịch bản: khi xem trên điện thoại thì nút ≥ 44px và hộp Sửa có khoảng cách đúng [test: e2e/cr196/staff-table.spec.ts » nút Sửa/Xoá chức danh: icon có tên đọc được, ≥ 44px, hộp Sửa tách đầu/thân/chân]
- Kịch bản: khi form bọc hộp thì giữ flex gap của hộp [test: apps/workspace-web/src/features/company/staff/staff-table.test.tsx » form bọc Header/Body/Footer vẫn giữ flex gap của hộp]
- Sửa sau soát: ca «không còn dòng mức quyền» dùng nhóm quyền thật (GET roles, dòng giả chỉ GET), chờ API nhóm quyền và tên nhóm hiện; ca chức danh dùng tên riêng mỗi lượt, đòi 201, xoá trong `finally` và kiểm status.

#### Yêu cầu: Cảnh báo cấp quản lý không phải trưởng phòng ở bảng và thẻ nhân viên
Cột Cấp quản lý (bảng) và dòng Cấp quản lý (thẻ 390px) có thêm dòng cảnh báo vàng (icon + chữ «Không phải trưởng phòng» + tooltip) khi cấp quản lý không phải trưởng phòng. Dựa vào một truy vấn sơ đồ chung, tập trưởng phòng tính một lần; sơ đồ đang tải hoặc lỗi thì không cảnh báo. Không làm rộng bảng, không tràn ngang.
- Kịch bản: khi quản lý không phải trưởng phòng thì bảng có cảnh báo [test: e2e/cr196/cr199-staff-head.spec.ts » quản lý cũ không phải trưởng phòng: cảnh báo ở bảng và hộp, đổi phòng vẫn giữ quản lý]
- Kịch bản: khi màn 390px thì cảnh báo đọc được và không tràn ngang [test: e2e/cr196/cr199-staff-head.spec.ts » 390px: cảnh báo đọc được trên thẻ, nút gợi ý cao ≥ 44px, không tràn ngang]
- Kịch bản: khi dòng có cảnh báo ở 1280 thì cao ≤ 72px và không cuộn ngang [test: e2e/cr196/cr199-staff-head.spec.ts » dòng có cảnh báo cao ≤ 72px và bảng không cuộn ngang ở 1280px]
- Kịch bản: khi dòng có cảnh báo ở 1399 thì cao ≤ 72px và không cuộn ngang [test: e2e/cr196/cr199-staff-head.spec.ts » dòng có cảnh báo cao ≤ 72px và bảng không cuộn ngang ở 1399px]
- Kịch bản: khi dòng có cảnh báo ở 1440 thì cao ≤ 72px và không cuộn ngang [test: e2e/cr196/cr199-staff-head.spec.ts » dòng có cảnh báo cao ≤ 72px và bảng không cuộn ngang ở 1440px]
- Kịch bản: khi sơ đồ đang tải hoặc lỗi thì không cảnh báo [test: apps/workspace-web/src/features/company/staff/heads.cr199.test.ts » org đang tải hoặc lỗi thì không cảnh báo sai]
- Kịch bản: khi dữ liệu dồn (tên và email dài, Chưa đăng nhập, cảnh báo quản lý dài) ở 1280px thì không cuộn ngang, ⋯ không che trạng thái, dòng ≤ 72px [test: e2e/cr196/staff-table.spec.ts » gộp: tên, email, «Chưa đăng nhập» và cảnh báo quản lý dài ở 1280px: không cuộn ngang, ⋯ không che trạng thái, dòng ≤ 72px]
- Kịch bản: khi dữ liệu dồn (tên và email dài, Chưa đăng nhập, cảnh báo quản lý dài) ở 1399px thì không cuộn ngang, ⋯ không che trạng thái, dòng ≤ 72px [test: e2e/cr196/staff-table.spec.ts » gộp: tên, email, «Chưa đăng nhập» và cảnh báo quản lý dài ở 1399px: không cuộn ngang, ⋯ không che trạng thái, dòng ≤ 72px]
- Kịch bản: khi dữ liệu dồn (tên và email dài, Chưa đăng nhập, cảnh báo quản lý dài) ở 1400px thì không cuộn ngang, ⋯ không che trạng thái, dòng ≤ 72px [test: e2e/cr196/staff-table.spec.ts » gộp: tên, email, «Chưa đăng nhập» và cảnh báo quản lý dài ở 1400px: không cuộn ngang, ⋯ không che trạng thái, dòng ≤ 72px]
- Kịch bản: khi dữ liệu dồn (tên và email dài, Chưa đăng nhập, cảnh báo quản lý dài) ở 1440px thì không cuộn ngang, ⋯ không che trạng thái, dòng ≤ 72px [test: e2e/cr196/staff-table.spec.ts » gộp: tên, email, «Chưa đăng nhập» và cảnh báo quản lý dài ở 1440px: không cuộn ngang, ⋯ không che trạng thái, dòng ≤ 72px]
