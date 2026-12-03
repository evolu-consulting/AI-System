# fix-int-red-1203 — 13 ca int đỏ có sẵn (đỏ cả ở 37a65cdf3 và 822fb0e13)

## Plan
Chẩn đoán từng nhóm: lỗi code hay test cũ so với luật đã đổi có chủ ý. Kết quả: 3 nhóm test cũ, 0 lỗi code, 0 lỗi quyền thật. Log đỏ: `.data/evotest/20261203-161946-9036-int/int/int-s1.log`.

## Làm
| # | Nhóm | Nguyên nhân | Commit gây | Quyết định | Trạng thái |
|---|---|---|---|---|---|
| 1 | `partner-inbox-decision.int.test.ts` (7 ca, CR-127 K8), `partner-mailbox.int.test.ts` (FR-07/08, FR-17), `partner-receive-arm.int.test.ts` (S1, S2): người phụ trách/người gây sự kiện = null, `INBOX_DECISION_FORBIDDEN`, thẻ `RECEIVE_NO_OWNER`, HĐ nhận đôi | Test dựng quản trị bằng `update admin.users set role='tenant_admin'`. Trigger `admin.users_derive_role` (BEFORE INSERT/UPDATE OF role) đặt lại `role` theo `perm_level` của nhóm quyền người đó (người dựng bằng builder mặc định nhóm «Nhân viên» ⇒ `member`). `flowReceiveState` tìm quản trị theo `role='tenant_admin'` ⇒ không thấy ai ⇒ actor null. | `8d3594034` (migration `0044_cr196_derive_role_default.sql`, CR-196 A9); gốc `0041_cr196_company_roles.sql` | **Sửa test** (luật mới): đặt `company_role_id = null` cùng lệnh để giữ `role` ghi tay (đúng khuôn `post-audience-edit.int.test.ts:390-412`). Code đúng: `flow-receive-state.ts` vẫn đọc `role` đã tính từ nhóm. | xanh |
| 2 | `community.surface-access.int.test.ts:147` (hA = quản trị Sổ Hợp Tác ẩn bình luận ⇒ 200, test mong 404) | Luật đã đổi: người đăng bài **và quản trị** ẩn được bình luận trên bài mình. Code `comment.repo.ts:hideComment` (tham số `admin`) đúng spec mới. Test + `docs/current` còn luật CR-130 cũ «chỉ chủ bài». | `eff82fa4e` (CR-191, 2026-11-20) | **Sửa test** theo BR-191-12: `docs/specs/CR-187/nghiep-vu.md:59` «chủ bài + quản trị công ty đăng bài được ẩn/xoá bình luận trên bài mình»; `docs/specs/cr191-cross-comment/tasks.md:10`. Giữ ca chặn: đối tác (s1a, s1b) ⇒ 404; công ty khác (hB) ⇒ 403 (cổng gói). Thêm ca hA ⇒ 200. | xanh |
| 3 | `community.rls-tenant.int.test.ts` comments: chuyển hàng sang tenant khác mong `42501`, nhận `23514` | Trigger `community.comments_fixed` (0032) cấm đổi `tenant_id` và chạy BEFORE UPDATE, **trước** kiểm WITH CHECK của RLS ⇒ `23514`. Câu lệnh bị huỷ, hàng không đổi (suite đếm lại: A còn 1, B còn 0; thao tác chạy trong tx hoàn tác). Vẫn là chặn, không nới. | `eff82fa4e` (`migrations-pack-community/0032_cr191_cross_comment.sql`, hàm `comments_fixed`) | **Sửa test, không nới**: thêm `RlsTable.moveBlockedBy` (mặc định `42501`) trong `packages/test-kit/src/rls-suite.ts`; chỉ bảng `comments` khai đúng một mã `23514`. Mọi bảng khác vẫn đòi `42501`. | xanh |

## Không làm / Chạm
Không refactor, không migration, không đụng DLC. Chạm: 5 file test + `packages/test-kit/src/rls-suite.ts` (thêm trường tuỳ chọn).

## Test
int evotest (`-Step int -Dirty`): 5 file ⇒ 71 pass, 1 fail (surface-access, do tôi đoán sai mã công ty khác: 403 chứ không 404) ⇒ sửa ⇒ file đó 4 pass. 2 lượt trên 3.

## Quyết định trong lúc làm
- `hB` (người công ty khác) ẩn bình luận nhận 403 chứ không 404: cổng gói chặn trước khi tới tầng bình luận; vẫn là chặn, ghi đúng mã thực.
- Không sửa `flow-receive-state.ts` sang đọc nhóm quyền: `role` đã được trigger tính từ nhóm (một nguồn), đổi code là ngoài phạm vi.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-03 (đợt cr196b)

### MODIFIED community/nghiep-vu.md
#### Yêu cầu: Quyền theo gói Sổ Hợp Tác, không quyền riêng
Sửa câu «chỉ người đăng bài ẩn được bình luận trên bài đó» (dòng 232) thành «người đăng bài và quản trị Sổ Hợp Tác ẩn được bình luận trên bài đó (CR-191, BR-191-12)».
- Kịch bản: ẩn bình luận là chủ bài hoặc quản trị Sổ Hợp Tác; đối tác ⇒ 404, công ty khác ⇒ 403 [test: apps/hub-api/src/modules/packs/community/adapters/community.surface-access.int.test.ts » ẩn bình luận = chủ bài hoặc quản trị Sổ Hợp Tác]
(thay kịch bản dòng 235 «ẩn bình luận chỉ chủ bài (… kể cả quản trị công ty ⇒ 404)»)
