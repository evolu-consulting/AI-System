---
id: cr196-a12-admin-cleanup
lát: cr196-a12-admin-cleanup
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: A11b
---
## Plan (ngắn)
admin-web: tenant_admin chỉ còn việc cấp công ty (hồ sơ, ứng dụng chỉ xem, quy trình, cài đặt, nhật ký); nhân viên/nhóm/đối tác/phân quyền/agents chuyển sang workspace. Nhật ký hiện huy hiệu hỗ trợ. Thu hẹp luật gắn nhãn.

## Làm
- [x] `workspace-tabs.ts`: `visibleTabs(false)` bỏ tab Thành viên; URL cũ (`tab=members|users|groups|…`) của tenant_admin ⇒ tab Hồ sơ (`activeTab`). `memberViewsFor`.
- [x] Banner cho tenant_admin trên trang công ty (chữ thường, không có URL workspace trong admin-web).
- [x] RolesPanel: ẩn vai gói Hợp đồng với tenant_admin (knowledge giữ).
- [x] Nhật ký: huy hiệu «Thao tác hỗ trợ của Evolu» + lý do.
- [x] Luật nhãn: không gắn cho entity tenant/quota/entitlement/feature (SQL `insertAuditRows` + `isSupportWrite`); `%` hỏng ⇒ 422; titles.routes kiểm lý do một lần.
- [x] i18n: «Toàn quyền» → «Quản lý» (vai mặc định owner).

## Không làm / Chạm
Không workspace-web, không endpoint mới. admin-web không có client ghi dữ liệu công ty thay mặt tenant ⇒ không gửi X-Support-Reason. Tab Ứng dụng đã chỉ-xem cho tenant_admin (`readOnly`).

## Test tối thiểu
unit workspace-tabs.test.ts, audit.write.test.ts, support-reason.test.ts; int config-write.int.test.ts; e2e e2e/cr196-admin-cleanup.spec.ts (viết, chưa chạy).

## Quyết định trong lúc làm
- Onboarding không ghi audit riêng (chỉ entity tenant) ⇒ loại theo entity là đủ, không cần cờ.
- Tab ẩn hoàn toàn thay vì ẩn từng mục con (tab Thành viên chỉ chứa các mục đó).

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d8)

### MODIFIED admin/catalog-quota-audit.md
#### Yêu cầu: Dọn admin-web cho admin công ty và nhãn hỗ trợ
Admin công ty không còn thấy Thành viên/Hợp đồng ở admin-web; nhật ký hiện nhãn «Thao tác hỗ trợ của Evolu» + lý do; việc vận hành nền tảng (tenant, quota, entitlement, feature) không gắn nhãn; lý do mã hoá hỏng ⇒ 422.
- Kịch bản: khi tenant_admin không thấy tab Thành viên; URL cũ mở Hồ sơ [test: apps/admin-web/src/features/tenants/lib/workspace-tabs.test.ts » tenant_admin không thấy Thành viên]
- Kịch bản: khi platform_admin thấy đủ mục con Thành viên [test: apps/admin-web/src/features/tenants/lib/workspace-tabs.test.ts » mục con Thành viên]
- Kịch bản: khi Việc vận hành nền tảng không gắn nhãn hỗ trợ [test: apps/admin-api/src/lib/audit/audit.write.test.ts » việc vận hành nền tảng]
- Kịch bản: khi Lý do hỏng % ⇒ 422 [test: apps/admin-api/src/lib/support-reason.test.ts » lý do có % hỏng]
- Kịch bản: khi Sửa user ở công ty khác có nhãn, quota/tenant không [test: apps/admin-api/src/lib/config/config-write.int.test.ts » việc vận hành nền tảng]
- Kịch bản: khi Giao diện: tenant_admin thấy banner, không thấy Thành viên [test: e2e/cr196-admin-cleanup.spec.ts » tenant_admin]

