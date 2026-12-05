---
id: docs-gop-d10
lát: docs-gop-d10
cr: CR-196
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Archive các lát «không đổi hành vi» còn «chưa gộp». Không sửa `docs/current`.

## Làm
Điều kiện chọn: Delta ghi «không đổi hành vi» kèm lý do, không có khối ADDED/MODIFIED/REMOVED thật, không còn việc chưa tick. 109 lát (`--dot gop-2026-12-01-d10`):
cr126-partner-pick-e2e, cr130-flaky-fix, cr150-uat-two-companies, cr150b-evolu-org, cr152e-seed-samples, cr159-flows-chain, cr159-tenant-flows, cr161-chat-api, cr161-chat-db, cr161-contract, cr161-e2e, cr161-link-api, cr161-link-db, cr161-posts-db, cr161-web-chat, cr161-web-link, cr162b-e2e, cr169-api-list, cr169-api-partner, cr169-chat-web, cr169-contract, cr169-db-core, cr169-db-files, cr169-e2e, cr169-purge, cr169-web-partner, cr169-web-partner-page, cr169-web-pkg-lib, cr169-web-pkg-ui, cr184-qc, cr187-font-inter, cr193-crop-fix, cr193-cw-e2e, cr193-feed, cr193-feed-fix, cr193-feed-uat, cr193-partners-e2e, cr193-shell-e2e, cr193-shell-fix, cr193-shell-fix2, cr193-sht-fix, cr194-preview-fix, cr195-dialog-e2e, cr195-qc-relock, docs-gop-d1, docs-gop-d2, docs-gop-d3, docs-gop-d4, docs-gop-d5, docs-gop-d6, docs-gop-d7, docs-gop-d8, docs-gop-d9, e2e-tenant-flows, fix-approve-click, fix-base-reds, fix-checkfn-wave, fix-cr181-e2e, fix-cr181-e2e2, fix-cr181-lock, fix-cr181-pdf-open, fix-cr181-seed2, fix-cr181-seed3, fix-cr188-tsc, fix-cr191-grant, fix-cr191-partners-search-mobile, fix-cr191-partners-ui, fix-cr192-crop-c1, fix-cr192-crop-layout, fix-depcruise-wave, fix-e2e-batch, fix-e2e-final, fix-e2e-r3, fix-int-final, fix-int-r3, fix-j2-linker, fix-kind-samples-seed, fix-org-chart-data-test, fix-qc-lock-hubtables, fix-seed-evolu-flow, fix-uat2-quick, fix-wait-until-warning, pl-deploy-guard, pl-e2e-roles, pl-prototype, pl-prototype2, pl-spec-find, prod-journey, qc-157-e2e, qc-4b-e2e, qc-batch-146-152, qc-cr187-e2e-fix, qc-cr187-e2e-fix2, qc-cr187-e2e-prep, qc-dark-baseline, qc-e2e-community-journey, qc-e2e-contracts, qc-e2e-cr127, qc-listing-seed, qc-mock-can-submit, qc-niti-onboard, s15-e2e, s16-sign-seed, smoke-fix, smoke-fix2, smoke-fix3, smoke-journey, uat-2026-11-12, user-guide

Giữ «chưa gộp» vì còn việc mở: `cr195-postcard-e2e` (2 việc về test và ảnh chuẩn), `fix-cr181-signstep` (lỗi K07 chưa tìm ra nguyên nhân). `qc-listing-seed` chỉ còn khối mẫu chưa xoá nên vẫn archive.

## Test tối thiểu
`git diff --numstat`: mỗi `tasks.md` đúng 1 dòng thêm, 1 dòng xoá, đều là dòng trạng thái.

## Quyết định trong lúc làm
- Tin lý do «không đổi hành vi» ghi trong Delta, không đọc lại code của từng lát.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-05 (đợt cr201)

Không thay đổi hành vi (lý do: chỉ đổi dòng trạng thái của các lát không đổi hành vi)
