---
id: int339-a-perms
lát: int339-a-perms
cr: TD-339
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Sửa 50 ca int đỏ nhóm A (quyền): viewer/không-Group ⇒ 403 nhận 200/201. Danh sách: `docs/specs/int-red-339/red-cases.tsv` (nhom = A).

## Làm
| # | Việc | Trạng thái |
|---|---|---|
| 1 | Chẩn đoán: giả thuyết ban đầu (trigger `users_derive_role` gán nhóm «Nhân viên») đúng một nửa. Nguyên nhân gốc: `PUT /admin/tenants/:id/packs/:key` (`packs.service.ts` → `linkContractsRoles` + `addUsersToContractsGroups`, `company-seed.repo.ts:70`, CR-196 A7) tự xếp MỌI người nội bộ vào Group vai gói theo Nhóm quyền công ty; người dựng bằng fixture mặc định là «Nhân viên» (Hợp đồng: Sửa) ⇒ vào `contracts-editor`. Test dựng «viewer»/«không Group» bằng `addToRole` rồi nhận thêm quyền ghi | xong |
| 2 | `packages/test-kit/src/builders.ts`: thêm `dropAutoPackMembers(sql, tenant, packKey)` (1 câu, theo tập) | xong |
| 3 | Gọi hàm đó ngay sau `PUT packs` ở `enable` của `HD1/_support/hd1.ts`, `HD2/_support/hd2.ts`, `V2-J2/_support/v2j2.ts` và ở `HD3/_hd3.ts` (kèm `bumpConfig`); mọi file nhóm A đi qua một trong các đường này | xong |

## Không làm / Chạm
Không sửa code sản phẩm, migration, test nhóm B/C. Không sửa file `*.int.test.ts` nào. Chạm: test-kit builders + 4 file `_support`.

## Test tối thiểu
evotest int `-Dirty`: 30 file nhóm A ⇒ 272 pass, 0 fail (đỏ trước: 50 ca). Hồi quy `packages/test-kit tests/acceptance/HD2 HD3 V2-J2 HD1/columns` ⇒ 400 pass, 2 fail cũ nhóm C (`partner-profiles`, `rls-packs`; không do lát này). Ca `HD2/manual` nằm ở lượt hồi quy (pass).

## Quyết định trong lúc làm
- Xoá thành viên Group vai gói sau `enable` (thay vì gán Nhóm quyền «Chỉ xem»/nhóm mức Không cho tam/cuc): một chỗ, không đụng `users.role` (M1/tenant_admin) nên không phá ca xanh. Luật sản phẩm đúng: «Nhân viên» có Hợp đồng: Sửa (`docs/specs/CR-196/nghiep-vu.md` Khung quyền).
- Không phát hiện lỗi quyền thật: mọi ca xanh sau khi vai gói dựng tường minh.

## Delta (so với docs/current)
Không thay đổi hành vi (lý do: chỉ sửa test)
Trạng thái gộp: đã gộp 2026-12-03 (đợt TD-339)
