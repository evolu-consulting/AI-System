---
id: cr196-a11b-support-audit
lát: cr196-a11b-support-audit
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: A4
---
## Plan (ngắn)
Gắn nhãn hỗ trợ ở đúng một chỗ: `insertAuditRows` (mọi đường `configWrite`/`recordAudit`); lý do qua header `X-Support-Reason`.

## Làm
- [x] `@ai/db` `insertAuditRows`: actor platform + hàng tenant khác ⇒ `summary.support=true` (+ `support_reason`).
- [x] `ConfigCall.supportReason`, `AuditEntry.supportReason`; helper `requireSupportReason(c)` (`lib/support-reason.ts`).
- [x] Contract `AuditSummary` thêm `support`, `support_reason`; tenant_admin cũng thấy (BR-QT-3).
- [x] Route ghi chức danh (A8) gọi `requireSupportReason` và truyền `supportReason` vào `configWrite`.

## Không làm / Chạm
Không UI (A12), không migration (summary là jsonb). Chạm: packages/db audit-log.ts, config-meta.ts; admin-api lib/audit, lib/config, lib/support-reason.ts, modules/audit.

## Test tối thiểu
unit audit.write.test.ts, support-reason.test.ts; int config-write.int.test.ts.

## Quyết định trong lúc làm
- Quyết định nhãn nằm trong SQL (`insertAuditRows`) thay vì từng nơi gọi: 64 chỗ `configWrite` + 10 `recordAudit` chỉ truyền `userId`. `isSupportWrite` là luật thuần tương ứng, test cố định luật.
- «Người Evolu» = `users.role='platform_admin'` và tenant có `key='platform'` (cùng `scopeOf`).
- Hàng `tenant_id` NULL (toàn hệ thống) không gắn nhãn.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d8)

### MODIFIED admin/catalog-quota-audit.md
#### Yêu cầu: Thao tác hỗ trợ của Evolu có dấu vết
Khi người Evolu sửa công ty khác, hàng nhật ký có `summary.support=true` và `support_reason` (≤ 500 ký tự, từ header `X-Support-Reason`, mã hoá URL); công ty xem được. Endpoint công ty thiếu lý do từ người Evolu ⇒ 422 REASON_REQUIRED.
- Kịch bản: khi người Evolu sửa công ty khác thì nhật ký gắn nhãn hỗ trợ và lý do [test: apps/admin-api/src/lib/config/config-write.int.test.ts » người Evolu sửa công ty khác]
- Kịch bản: khi admin công ty sửa công ty mình thì không có nhãn [test: apps/admin-api/src/lib/config/config-write.int.test.ts » admin công ty sửa công ty mình]
- Kịch bản: khi người Evolu sửa tenant nền tảng thì không có nhãn [test: apps/admin-api/src/lib/config/config-write.int.test.ts » người Evolu sửa tenant nền tảng]
- Kịch bản: khi ghi audit không bump thì vẫn gắn nhãn [test: apps/admin-api/src/lib/config/config-write.int.test.ts » recordAudit (không bump) của người Evolu]
- Kịch bản: khi người Evolu thiếu lý do thì 422 REASON_REQUIRED [test: apps/admin-api/src/lib/support-reason.test.ts » thiếu lý do / rỗng / quá 500 ký tự]
- Kịch bản: khi người Evolu ghi chức danh thiếu lý do thì 422, có lý do thì nhãn + lý do, admin công ty không nhãn [test: apps/admin-api/src/modules/company/titles.service.int.test.ts » A11b · người Evolu ghi chức danh]
- Kịch bản: khi quyết định nhãn thì chỉ người Evolu + tenant khác [test: apps/admin-api/src/lib/audit/audit.write.test.ts » isSupportWrite]

## Việc còn lại
Không.
