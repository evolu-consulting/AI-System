---
id: int339-c-schema
lát: int339-c-schema
cr: TD-339
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Sửa test/fixture nhóm C (schema, RLS, còn lại) của TD-339 cho đúng schema/hành vi hiện hành; phân loại ca thất thường.

## Làm
- [x] ops.app-roles R6/R7: tên Nhóm quyền trùng bản gieo mặc định (unique tenant+tên) ⇒ đổi tên; R6 tạo người thiếu nhóm bằng UPDATE company_role_id = null (insert tự gán nhóm, 0044).
- [x] hub-h2c/h3a/h3b: replay hub 0155 trên DB đã có 0161 ⇒ `rollbackJournalFrom` gỡ 3 hàm chữ ký trước; `resetTestDb` gỡ thêm schema `contracts` (hàng cũ làm admin 0026 vi phạm FK, phụ thuộc thứ tự file).
- [x] partner-profiles: role suy ra từ Nhóm quyền ⇒ gán nhóm «Quản lý» thay vì ghi role.
- [x] rls-packs contracts: 8 bảng mới (CR-181/182/190/191) vào danh sách chỉ-kiểm-cấu-hình + test ENABLE/FORCE/policy.
- [x] M2/M3 db-rls, M3 db-schema: thêm admin.company_roles (24 bảng RLS, 30 bảng admin.*).
- [x] M4 overview O1: «nhân viên»/«chưa đăng nhập» theo định nghĩa CR-196 #8. M4 quota-alerts AL4: đổi vai chi bằng Nhóm quyền «Nhân viên».
- [x] Flaky 20 ca: chạy 2 lượt cùng nhóm file, xanh cả hai khi máy rảnh ⇒ không khai known-red.

## Không làm / Chạm
Không sửa code sản phẩm/migration; không đụng nhóm A/B. Chạm: test, `packages/db/src/test-db.ts`, `packages/test-kit/src/rls-packs-v2.ts`, `tests/.lock` (5 hash).

## Test tối thiểu
`run-tests.ps1 -Step int -Filter <22 file> -Dirty` ⇒ 603 pass, 0 fail.

## Quyết định trong lúc làm
- Ca thất thường (run-limit, storage, boot, concurrency, limit, prepare-spread, community): không tái hiện khi máy rảnh; đỏ lúc máy tải (load 17–27/12) hoặc sau file trước làm hỏng DB dùng chung (hook h2c/h3a/h3b lỗi ⇒ DB mất schema ⇒ run-limit không lên). Nguyên nhân sau đã sửa; phần tải chưa chứng minh.
- `resetTestDb` gỡ thêm `contracts` thay vì sửa từng file (một chỗ, đúng với việc journal drizzle cũng bị gỡ).

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-03 (đợt TD-339)

Không thay đổi hành vi (lý do: chỉ sửa test)
