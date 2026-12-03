---
id: docs-gop-cr196b
lát: docs-gop-cr196b
cr: CR-196
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Gộp Delta đợt B (lát 9-12, fix-int-red-1203) vào docs/current; archive cả uat-cr196b.

## Làm
- [x] Thêm company/viec-du-lieu.md, company/viec-api.md, sht/viec-giao-ui.md; sửa community/nghiep-vu.md; INDEX + current/README.
- [x] openspec:archive 6 lát.

## Không làm / Chạm
Không sửa code, test, STATE, CHANGE-REQUESTS.

## Test tối thiểu
`bun run openspec:check`, `bun run openspec:pending`.

## Quyết định trong lúc làm
- Tách lại các dòng Kịch bản/Yêu cầu bị dính một dòng trong delta b9 (mục «Danh sách…», «Việc không bị xoá»).

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-03 (đợt cr196b)

Không thay đổi hành vi (lý do: chỉ gộp tài liệu)
