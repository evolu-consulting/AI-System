---
id: cr201-mm-e2e
lát: cr201-mm-e2e
cr: CR-201
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Chuyển e2e «Thêm» điện thoại sang bộ cr196 (đúng stack workspace-web).

## Làm
- [x] `e2e/cr196/mobile-more.spec.ts` (390px, 3 ca); xoá `e2e/cr201-mobile-more.spec.ts`
- [x] `goCompany` ở `_cr196-kit.ts` nhánh điện thoại đi qua «Thêm» (lối menu tài khoản đã bỏ)

## Không làm / Chạm
Không đổi code sản phẩm. Không chạy e2e.

## Test tối thiểu
Viết, chưa chạy (điều phối chạy cuối đợt).

## Quyết định trong lúc làm
- Shell không lọc mục Công ty theo quyền (như thanh trái; server chặn màn) ⇒ ca nhân viên thường kiểm cùng danh sách với thanh trái, không kiểm «không thấy Nhân viên».

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-05 (đợt cr201)
Không thay đổi hành vi (lý do: chỉ chuyển e2e)

## Việc còn lại
- Chạy `e2e/cr196/mobile-more.spec.ts` cuối đợt.
