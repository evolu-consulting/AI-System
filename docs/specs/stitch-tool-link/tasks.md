---
id: stitch-tool-link
lát: stitch-tool-link
cr: CR-204
làn: nhanh
migration: không
phụ thuộc: stitch-sso
---
## Plan (ngắn)
Thanh trái thêm nhóm «Công cụ hỗ trợ» (dưới «Cộng đồng») cho app ngoài Stitch; các chỗ liệt kê app coi Stitch như app khác.

## Làm
- [x] `ToolLinks` (đọc `/me/apps`) gắn ở `Sidebar` và khung «Thêm» (`BottomNav`); `SideItem` + `GroupHeading` dùng chung với mục module.
- [x] Biểu tượng `calculator` + mô tả Stitch trong nút «Ứng dụng»; bộ lọc app ở Quản trị › Góp ý.
- [x] i18n `contracts.nav.group.tools`; unit.

## Không làm / Chạm
- Không đổi contract, API, migration; không thêm Stitch vào danh sách dự phòng `fallbackApps` (quyền do máy chủ lọc).
- Không đổi `admin-web/features/apps/lib/app-config.ts`: chỗ đó nối app với nhóm tính năng (`APP_IDS`), không phải danh sách app.

## Test tối thiểu
- unit: `apps/workspace-web/src/features/shell/components/ToolLinks.test.tsx`, `packages/web-kit/src/app-catalog/apps.test.ts`; `check:ui-kit`, `check:fn` không đỏ thêm.

## Quyết định trong lúc làm
- Catalog không có thuộc tính «app ngoài» ⇒ `ToolLinks` liệt kê khoá `stitch` (app do Admin tự thêm không tự xuất hiện ở nhóm này).
- Chưa viết e2e: kịch bản cần hàng catalog `stitch` + quyền `stitch-app` trên stack đầy đủ; chưa kiểm bằng trình duyệt.

## Delta (so với docs/current)
Trạng thái gộp: chưa gộp

### ADDED sht/cong-cu-ho-tro.md
#### Yêu cầu: Nhóm «Công cụ hỗ trợ» ở thanh trái mở app ngoài
Thanh trái Sổ Hợp Tác, dưới nhóm «Cộng đồng», và khung «Thêm» trên điện thoại có nhóm «Công cụ hỗ trợ» với một dòng cho mỗi app ngoài người dùng được mở (hiện chỉ Stitch), tên lấy từ danh mục ứng dụng. Bấm mở ở tab mới bằng mã đăng nhập một lần như nút «Ứng dụng». Không phụ thuộc gói Sổ Hợp Tác.
- Kịch bản: khi người dùng mở được Stitch thì thấy tiêu đề «Công cụ hỗ trợ» và dòng Stitch [test: apps/workspace-web/src/features/shell/components/ToolLinks.test.tsx » có Stitch ⇒ tiêu đề «Công cụ hỗ trợ» + một dòng Stitch, app trong nền tảng không lặp lại ở đây]
- Kịch bản: khi không được cấp Stitch thì không có cả tiêu đề [test: apps/workspace-web/src/features/shell/components/ToolLinks.test.tsx » không có Stitch hoặc chưa tải xong ⇒ không vẽ gì]
- Kịch bản: khi đọc danh sách app lỗi thì không vẽ gì [test: apps/workspace-web/src/features/shell/components/ToolLinks.test.tsx » /me/apps lỗi ⇒ không vẽ gì]
- Kịch bản: khi thanh thu gọn thì dòng vẫn có tên đọc được [test: apps/workspace-web/src/features/shell/components/ToolLinks.test.tsx » thanh thu gọn: tên vẫn đọc được (sr-only + title), không còn tiêu đề chữ]
- Kịch bản: khi bấm thì xin mã đăng nhập cho Stitch và mở tab mới [test: apps/workspace-web/src/features/shell/components/ToolLinks.test.tsx » bấm thường ⇒ xin mã SSO cho stitch và mở trang đích ở tab mới]
- Kịch bản: khi Ctrl+bấm thì trình duyệt mở liên kết thường [test: apps/workspace-web/src/features/shell/components/ToolLinks.test.tsx » Ctrl+bấm ⇒ để trình duyệt mở liên kết, không xin mã]
- Kịch bản: khi mở nút «Ứng dụng» thì Stitch có mô tả như app khác và không có trong danh sách dự phòng [test: packages/web-kit/src/app-catalog/apps.test.ts » có mô tả vi/en như app khác, không nằm trong danh sách dự phòng (quyền do máy chủ lọc)]

## Việc còn lại
- Soát giao diện bằng trình duyệt (desktop, thanh thu gọn, điện thoại) và e2e sau khi lên bản test.
