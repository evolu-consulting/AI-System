---
id: docs-gop-cr201
lát: docs-gop-cr201
cr: CR-201
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Gộp Delta 4 lát (cr200-post-manage, cr201-mobile-more, cr201-staff-delete, cr201-status-icon) vào docs/current; archive 12 lát pending (`--dot cr201`); STATE + CODEMAP.

## Làm
- [x] Áp Delta vào `community/nghiep-vu.md`, `sht/thanh-duoi-dien-thoai.md`, `company/cho-nghi-viec.md`, `sht/cong-ty-nhan-vien.md`.
- [x] Archive 12 lát; STATE, CODEMAP.

## Không làm / Chạm
Không sửa code, test.

## Test tối thiểu
`bun run openspec:pending` rỗng.

## Quyết định trong lúc làm
- Đường dẫn e2e của cr201-mobile-more đổi sang `e2e/cr196/mobile-more.spec.ts` (file đã chuyển).

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-05 (đợt cr201)
Không thay đổi hành vi (lý do: chỉ gộp tài liệu)

## Việc còn lại
