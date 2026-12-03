---
id: uat-cr196b
lát: uat-cr196b
cr:
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Bài UAT nhiều vai «CR-196B» trên bản test: B1–B8, A10, đối tác, hồi quy CR-200.

## Làm
- e2e/smoke-journey/cr196b-uat.smoke.ts; smoke-a.yaml thêm Khoa (Phòng Kế toán) và Tùng (đổi «Chỉ xem» trong bài).

## Không làm / Chạm

## Test tối thiểu
smoke-journey.ps1 -Env test -Grep CR-196B: lượt 1 chạy được (B1,B2,B6,B7,CR200-2 đạt; 4 bước lỗi bài test đã sửa); lượt 2 exit 2: purge lượt 1 lỗi FK nên không dựng lại được.

## Quyết định trong lúc làm
Dừng sau lượt 2 (exit 2 = môi trường), không tìm đường vòng theo brief.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-03 (đợt cr196b)

Không thay đổi hành vi (lý do: chỉ thêm bài UAT)

## Việc còn lại
