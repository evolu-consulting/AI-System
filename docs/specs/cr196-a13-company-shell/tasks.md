---
id: cr196-a13-company-shell
lát: cr196-a13-company-shell
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: A6
---
## Plan (ngắn)
Khung workspace-web cho mục CÔNG TY: manifest, route, chuyển hướng, `useCompanyLevels`, toàn bộ chữ vi/en đợt A.

## Làm
- [x] `modules/company/manifest.ts` (nhóm đầu thanh bên, 2 mục, ẩn với người ngoài) + đăng ký `shell/modules.ts`
- [x] `requires` của manifest thành tuỳ chọn + `internalOnly`; `buildShellNav(..., external)`
- [x] Route `/company/staff?tab=chart|members|titles`, `/company/roles`; `/contracts/org`, `/contracts/settings/members`, `/contracts/settings` chuyển hướng
- [x] Bỏ `ORG_NAV` khỏi nav/manifest contracts
- [x] `useCompanyLevels()` + helper thuần `companyLevelsOf`
- [x] `packages/i18n/src/company-locales.ts` + `locales/company/{vi,en}.json`, nạp trong `app/i18n.ts`, `i18n:check`

## Không làm / Chạm
Không làm bảng/hộp (A14a/A14b/A15/A16/A17). Chạm: Sidebar (nhóm CÔNG TY không làm đổi đích logo), BottomNav (`bottom:false`).

## Test tối thiểu
`bun test apps/workspace-web/src/modules/company apps/workspace-web/src/features/company apps/workspace-web/src/shell`

## Quyết định trong lúc làm
- Module CÔNG TY không có gói: `requires` tuỳ chọn + cờ `internalOnly` (không thêm gói giả vào FeatureGate).
- Nhãn menu `company.*` nạp cùng gói contracts trong `app/i18n.ts` vì thanh bên cần ngay từ đầu.
- OrgChartPage nhận `embedded` để không vẽ thanh tab cũ trong tab «Sơ đồ tổ chức».
- `features/org` (OrgPage cũ) còn nguyên làm nguồn cho A14a, không còn route.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d8)

### ADDED web/cong-ty-khung.md
#### Yêu cầu: Mục CÔNG TY đứng đầu thanh bên
Thanh bên có nhóm «CÔNG TY» đứng trước Sổ Hợp Tác, gồm «Nhân viên & sơ đồ» và «Nhóm quyền». Nhân viên nội bộ thấy; người dùng ngoài (đối tác) không thấy.
- Kịch bản: khi nhân viên nội bộ mở thanh bên thì nhóm CÔNG TY đứng đầu [test: apps/workspace-web/src/shell/company-nav.test.ts » nhóm CÔNG TY đứng đầu thanh bên]
- Kịch bản: khi đối tác mở thanh bên thì không có nhóm CÔNG TY [test: apps/workspace-web/src/shell/company-nav.test.ts » ẩn với người dùng ngoài]
- Kịch bản: Sổ Hợp Tác không còn mục Sơ đồ tổ chức [test: apps/workspace-web/src/shell/company-nav.test.ts » Sổ Hợp Tác không còn mục Sơ đồ tổ chức]

#### Yêu cầu: Trang Nhân viên & sơ đồ có ba tab
`/company/staff?tab=chart|members|titles` (mặc định Sơ đồ tổ chức); `/contracts/org` và `/contracts/settings/members` chuyển tới tab tương ứng.
- Kịch bản: khi tab thiếu hoặc lạ thì mở Sơ đồ tổ chức [test: apps/workspace-web/src/features/company/lib/tabs.test.ts » giá trị lạ hoặc vắng]

#### Yêu cầu: Giao diện đọc mức quyền từ phiên
`useCompanyLevels()` suy canStaffAdmin, canPermAdmin, taskLevel từ khối `company` của `/auth/me`; vắng khối ⇒ không có quyền quản trị.
- Kịch bản: khi có Nhân viên và Phân quyền Quản trị thì hai cờ bật [test: apps/workspace-web/src/features/company/lib/company-levels.test.ts » quản trị Nhân viên và Phân quyền]
- Kịch bản: khi vắng khối company thì không quyền quản trị [test: apps/workspace-web/src/features/company/lib/company-levels.test.ts » vắng khối company]
