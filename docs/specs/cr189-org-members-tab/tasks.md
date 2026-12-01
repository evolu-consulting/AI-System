---
id: cr189-org-members-tab
lát: cr189-org-members-tab
cr: CR-189
làn: đầy đủ
migration: không
phụ thuộc: cr189-org-chart-cards, cr187-members-internal
---
## Plan (ngắn)
«Thành viên & phòng ban» có hai tab (Sơ đồ tổ chức đứng đầu, mở mặc định; Thành viên thứ hai). Tab Thành viên: cột tên = avatar + họ tên + chức vụ. Cấp quản lý chỉ chọn trưởng phòng (ô thả xuống avatar + tên, gợi ý trưởng phòng của phòng người đó, được để trống); máy chủ từ chối gán MỚI người không phải trưởng phòng; dữ liệu cũ giữ + cảnh báo vàng.

## Làm
- [x] `org.service.ts` `setManager`: gán mới ≠ quản lý hiện tại và không phải trưởng phòng ⇒ 400 `VALIDATION_ERROR` `details.reason = manager_not_head` (kiểm sau ràng buộc FK/ngoài/vòng; tx lùi).
- [x] `OrgTabs` + gắn vào `OrgChartPage` / `OrgPage`; `/contracts/settings` (và `/settings`) mở tab Sơ đồ; `/settings/members` cũ vẫn tới Thành viên.
- [x] `OrgPage`: ô tên avatar + chức vụ; ô cấp quản lý = `PersonPick` chỉ trưởng phòng + nút «Gợi ý» + cảnh báo vàng.
- [x] `lib/org.ts`: `headCandidates`, `suggestedHeadOf`, `managerNotHead`.
- [x] i18n vi/en; test int, unit, e2e.

## Không làm / Chạm
Không sửa cơ cấu (lát #4–5), không migration, không backfill/xoá cấp quản lý cũ.
Chạm: `apps/admin-api/src/modules/org/*`, `apps/workspace-web/src/features/org/*`, `features/org-chart/pages/OrgChartPage.tsx`, `routes/_authed/contracts/settings/index.tsx`, i18n `contracts/org.*.json`.

## Test tối thiểu
- int: `org.service.int.test.ts`, `external-deny.int.test.ts` (evotest, 27 pass).
- unit: `features/org/lib/org.test.ts`.
- e2e (chạy cuối đợt): `e2e/contracts-web/org-visibility.cw.ts`.

## Quyết định trong lúc làm
- Trưởng phòng = là `head_user_id` của MỘT phòng bất kỳ trong công ty (không bắt buộc là trưởng phòng của chính người được gán).
- Gán lại đúng người đang là quản lý (dù không phải trưởng phòng) = không đổi ⇒ cho qua; chỉ gán MỚI mới kiểm.
- Kiểm trưởng phòng đặt SAU insert (FK/đối tác/vòng giữ mã lỗi cũ trước); throw ⇒ cả tx lùi.
- Ứng viên + gợi ý lấy từ `/admin/org` (đã có, một lần) — không thêm API.
- Test cũ gán người không phải trưởng phòng đổi nghĩa theo spec: sửa `org.service.int.test.ts`, `external-deny.int.test.ts`, `org-visibility.cw.ts` (dựng trưởng phòng trước khi gán).
- `/contracts/settings` chuyển tới `/contracts/org` (tab Sơ đồ mặc định).

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-link)

### ADDED docs/current/sht/to-chuc-thanh-vien.md
#### Yêu cầu: Thành viên & phòng ban có hai tab, Sơ đồ tổ chức đứng đầu
«Thành viên & phòng ban» mở ở tab «Sơ đồ tổ chức»; tab «Thành viên» đứng thứ hai; link cũ tới Thành viên vẫn đúng.
- Kịch bản: khi mở /settings thì tới tab Sơ đồ tổ chức, tab thứ hai là Thành viên, link cũ /settings/members vẫn tới Thành viên [test: e2e/contracts-web/legacy-routes.cw.ts » URL cũ chuyển hướng; apps/workspace-web/src/features/company/lib/tabs.test.ts » giá trị lạ hoặc vắng] ⚠ Đã đổi tiếp (cr196-a13-company-shell): tuyến nay là /company/staff?tab=chart|members|titles (web/cong-ty-khung.md:12)

#### Yêu cầu: Cấp quản lý chỉ là trưởng phòng
Ô cấp quản lý chỉ liệt kê trưởng phòng (avatar + tên), gợi ý trưởng phòng của phòng người đó, được để trống; máy chủ từ chối gán MỚI người không phải trưởng phòng (400 `manager_not_head`).
- Kịch bản: khi người khác người tạo dữ liệu gán người không phải trưởng phòng thì 400 manager_not_head và không ghi [test: apps/admin-api/src/modules/org/org.service.int.test.ts » gán người không phải trưởng phòng ⇒ 400 manager_not_head, không ghi]
- Kịch bản: khi gán trưởng phòng hoặc để trống thì thành công [test: apps/admin-api/src/modules/org/org.service.int.test.ts » gán trưởng phòng hoặc để trống ⇒ ok]
- Kịch bản: khi người đang có quản lý không phải trưởng phòng thì giữ nguyên, gán lại ok, đổi sang người không phải trưởng phòng bị từ chối [test: apps/admin-api/src/modules/org/org.service.int.test.ts » dữ liệu cũ giữ: quản lý không phải trưởng phòng không bị xoá, gán lại ok, đổi sang người không phải trưởng phòng ⇒ 400 giữ bản cũ]
- Kịch bản: khi chọn quản lý thì chỉ thấy trưởng phòng và gợi ý đứng đầu [test: apps/workspace-web/src/features/company/staff/heads.test.ts » chỉ trưởng phòng, mỗi người một lần; e2e/cr196/staff-form.spec.ts » CR-197 BR-189-5 · Cấp quản lý trong hộp Thêm chỉ có trưởng phòng; apps/workspace-web/src/features/company/staff/heads.test.ts » loại chính người đang được chuyển phòng] ⚠ Lệch code: gợi ý trưởng phòng của phòng người đó đứng đầu không còn trong apps/workspace-web/src/features/company/staff/heads.ts:13-30 (headCandidates chỉ lọc, không xếp gợi ý), không Delta nào bỏ
- Kịch bản: khi quản lý cũ không phải trưởng phòng thì cảnh báo vàng [test: thủ công — giao diện cảnh báo quản lý cũ không phải trưởng phòng không còn trong code, xem ⚠ Lệch code] ⚠ Lệch code: cảnh báo vàng khi quản lý cũ không phải trưởng phòng không còn trong apps/workspace-web/src/features/company/staff/MoveDialog.tsx:38 và AddStaffFields.tsx:121 (chỉ giữ giá trị cũ), không Delta nào bỏ
- Kịch bản: khi chọn trưởng phòng ở tab Thành viên thì lưu, quản lý cũ không phải trưởng phòng giữ nguyên kèm cảnh báo, bấm gợi ý thì gán [test: thủ công — phần lưu quản lý ở hộp Chuyển phòng chưa có test tự động, phần cảnh báo và gợi ý xem ⚠ Lệch code] ⚠ Lệch code: cảnh báo và nút gợi ý trưởng phòng không còn trong apps/workspace-web/src/features/company/staff/MoveDialog.tsx:38-90, không Delta nào bỏ

## Việc còn lại
Chạy e2e `org-visibility.cw.ts` cuối đợt (chưa chạy). Soát Opus luật cấp quản lý ⇒ ai thấy HĐ. Seed demo `seed-demo-partner.org.io.ts` gán quản lý qua API: thứ tự `set_dept` trước `set_manager` chưa kiểm (ngoài phạm vi).
