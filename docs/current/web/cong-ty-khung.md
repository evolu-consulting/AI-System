# Web · Khung mục CÔNG TY (CR-196)

Cập nhật: 2026-12-01 · Nguồn: cr196-a13-company-shell (đợt gop-2026-12-01-d8).

#### Yêu cầu: Mục CÔNG TY đứng đầu thanh bên (nguồn: cr196-a13-company-shell)
Thanh bên có nhóm «CÔNG TY» đứng trước Sổ Hợp Tác, gồm «Nhân viên & sơ đồ» và «Nhóm quyền». Nhân viên nội bộ thấy; người dùng ngoài (đối tác) không thấy.
- Kịch bản: khi nhân viên nội bộ mở thanh bên thì nhóm CÔNG TY đứng đầu [test: apps/workspace-web/src/shell/company-nav.test.ts » nhóm CÔNG TY đứng đầu thanh bên]
- Kịch bản: khi đối tác mở thanh bên thì không có nhóm CÔNG TY [test: apps/workspace-web/src/shell/company-nav.test.ts » ẩn với người dùng ngoài]
- Kịch bản: Sổ Hợp Tác không còn mục Sơ đồ tổ chức [test: apps/workspace-web/src/shell/company-nav.test.ts » Sổ Hợp Tác không còn mục Sơ đồ tổ chức]

#### Yêu cầu: Trang Nhân viên & sơ đồ có ba tab (nguồn: cr196-a13-company-shell)
`/company/staff?tab=chart|members|titles` (mặc định Sơ đồ tổ chức); `/contracts/org` và `/contracts/settings/members` chuyển tới tab tương ứng.
- Kịch bản: khi tab thiếu hoặc lạ thì mở Sơ đồ tổ chức [test: apps/workspace-web/src/features/company/lib/tabs.test.ts » giá trị lạ hoặc vắng]

#### Yêu cầu: Giao diện đọc mức quyền từ phiên (nguồn: cr196-a13-company-shell)
`useCompanyLevels()` suy canStaffAdmin, canPermAdmin, taskLevel từ khối `company` của `/auth/me`; vắng khối ⇒ không có quyền quản trị.
- Kịch bản: khi có Nhân viên và Phân quyền Quản trị thì hai cờ bật [test: apps/workspace-web/src/features/company/lib/company-levels.test.ts » quản trị Nhân viên và Phân quyền]
- Kịch bản: khi vắng khối company thì không quyền quản trị [test: apps/workspace-web/src/features/company/lib/company-levels.test.ts » vắng khối company]
