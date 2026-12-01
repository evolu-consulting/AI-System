---
id: cr196-a15-titles-tab
lát: cr196-a15-titles-tab
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: A8, A13
---
## Plan (ngắn)
Tab «Chức danh» (bảng/thẻ, thêm·sửa·xoá có thay thế) + `TitleCell`/`ExtrasDialog` dùng lại cho bảng nhân viên (A14a).

## Làm
- [x] `features/company/titles/`: api.ts, titles-logic.ts (+test), use-titles.ts, TitlesTab, TitleRows, TitleDialog, DeleteTitleDialog, TitleCell, ExtrasDialog, index.ts
- [x] Khoá `company.titles.toast.*` (vi/en); bỏ `company.titles.` khỏi i18n-pending
- [x] e2e `e2e/cr196/titles.spec.ts` (viết, chưa chạy)

## Không làm / Chạm
Không làm bảng nhân viên (A14a), màn Nhóm quyền, backend. Chạm: i18n company vi/en, i18n-pending.

## Test tối thiểu
`bun test apps/workspace-web/src/features/company/titles`

## Quyết định trong lúc làm
- Ô «Nhóm quyền gợi ý» chỉ hiện khi `GET /admin/company/roles` trả được (404/403 ⇒ ẩn; TODO A7).
- Đường PUT thật là `/admin/company/members/:user_id/titles` (không phải `/titles/members/...`).
- Điện thoại: danh sách thẻ `sm:hidden`; máy tính: bảng. Nút Sửa/Xoá mang nhãn «Sửa <tên>» / «Xoá <tên>».

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d8)

### ADDED web/cong-ty-chuc-danh.md
#### Yêu cầu: Quản lý chức danh trong tab «Chức danh»
Người có Nhân viên: Quản trị thêm, đổi tên, xoá chức danh; xoá chức danh đang có người giữ phải chọn chức danh thay thế. Người chỉ xem thấy bảng, không có nút sửa.
- Kịch bản: khi thêm chức danh thì hiện trong bảng [test: e2e/cr196/titles.spec.ts » thêm chức danh: nhập tên]
- Kịch bản: khi đổi tên thì người đang giữ đổi theo [test: e2e/cr196/titles.spec.ts » đổi tên chức danh: người đang giữ đổi theo]
- Kịch bản: khi xoá chức danh đang dùng thì phải chọn chức danh thay thế [test: e2e/cr196/titles.spec.ts » xoá chức danh đang dùng]
- Kịch bản: khi người chỉ xem mở tab thì không có nút thêm sửa xoá [test: e2e/cr196/titles.spec.ts » người chỉ có quyền xem]
- Kịch bản: tên rỗng hoặc quá 80 ký tự bị chặn, tối đa 5 chức danh kiêm nhiệm [test: apps/workspace-web/src/features/company/titles/titles-logic.test.ts » checkTitleName]

## Việc còn lại
- Chạy e2e cuối đợt; A14a gắn `TitleCell` vào bảng nhân viên.
