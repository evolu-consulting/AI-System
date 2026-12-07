---
id: stitch-stg-seed
lát: stitch-stg-seed
cr: CR-202
làn: nhanh
migration: không
phụ thuộc: stitch-sso
---
## Plan (ngắn)
Staging (`stg-test`) sau `up.sh` phải cho `demo-owner` thấy và mở Stitch. Chi tiết + quyết định: `docs/specs/stitch-sso/tasks.md` (dòng «Seed STAGING»).

## Làm
- [x] `tools/scripts/src/stg-seed-stitch.ts` + gọi từ `deploy/stg-test/stg-seed.ts` (feature, entitlement, nhóm, grant, thành viên, hàng catalog).
- [x] `deploy/stg-test/gen-env.sh`: suy `S2_PUBLIC_STITCH_URL` từ `S2_STITCH_UPSTREAM`; README.

## Không làm / Chạm
- Không prod, không `DEFAULT_APPS`, không migration, không deploy/push.

## Test tối thiểu
- unit `tools/scripts/src/stg-seed-stitch.test.ts`; int `tools/scripts/src/stg-seed-stitch.int.test.ts` (evotest).

## Quyết định trong lúc làm
Xem `docs/specs/stitch-sso/tasks.md`.

## Delta (so với docs/current)
Trạng thái gộp: chưa gộp

Không thay đổi hành vi (lý do: chỉ seed môi trường staging, không đổi sản phẩm).

## Việc còn lại
