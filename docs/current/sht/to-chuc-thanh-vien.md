# Sổ Hợp Tác · Thành viên & phòng ban: hai tab, cấp quản lý (CR-189)

Cập nhật: 2026-12-01 · Nguồn: cr189-org-members-tab (đợt gop-2026-12-01-d6).

#### Yêu cầu: Thành viên & phòng ban có hai tab, Sơ đồ tổ chức đứng đầu (nguồn: cr189-org-members-tab)
«Thành viên & phòng ban» mở ở tab «Sơ đồ tổ chức»; tab «Thành viên» đứng thứ hai; link cũ tới Thành viên vẫn đúng.
- Kịch bản: khi mở /settings thì tới tab Sơ đồ tổ chức, tab thứ hai là Thành viên, link cũ /settings/members vẫn tới Thành viên [test: e2e/contracts-web/legacy-routes.cw.ts » URL cũ chuyển hướng; apps/workspace-web/src/features/company/lib/tabs.test.ts » giá trị lạ hoặc vắng] ⚠ Đã đổi tiếp (cr196-a13-company-shell): tuyến nay là /company/staff?tab=chart|members|titles (web/cong-ty-khung.md:12) ⚠ Thiếu test: thứ tự tab (Sơ đồ tổ chức đứng đầu, Thành viên thứ hai); `tabs.test.ts` chỉ kiểm tab mặc định

#### Yêu cầu: Cấp quản lý chỉ là trưởng phòng (nguồn: cr189-org-members-tab)
Ô cấp quản lý chỉ liệt kê trưởng phòng (avatar + tên), gợi ý trưởng phòng của phòng người đó, được để trống; máy chủ từ chối gán MỚI người không phải trưởng phòng (400 `manager_not_head`).
- Kịch bản: khi người khác người tạo dữ liệu gán người không phải trưởng phòng thì 400 manager_not_head và không ghi [test: apps/admin-api/src/modules/org/org.service.int.test.ts » gán người không phải trưởng phòng ⇒ 400 manager_not_head, không ghi]
- Kịch bản: khi gán trưởng phòng hoặc để trống thì thành công [test: apps/admin-api/src/modules/org/org.service.int.test.ts » gán trưởng phòng hoặc để trống ⇒ ok]
- Kịch bản: khi người đang có quản lý không phải trưởng phòng thì giữ nguyên, gán lại ok, đổi sang người không phải trưởng phòng bị từ chối [test: apps/admin-api/src/modules/org/org.service.int.test.ts » dữ liệu cũ giữ: quản lý không phải trưởng phòng không bị xoá, gán lại ok, đổi sang người không phải trưởng phòng ⇒ 400 giữ bản cũ]
- Kịch bản: khi chọn quản lý thì chỉ thấy trưởng phòng và gợi ý đứng đầu [test: apps/workspace-web/src/features/company/staff/heads.test.ts » chỉ trưởng phòng, mỗi người một lần; e2e/cr196/staff-form.spec.ts » CR-197 BR-189-5 · Cấp quản lý trong hộp Thêm chỉ có trưởng phòng; apps/workspace-web/src/features/company/staff/heads.cr199.test.ts » trưởng phòng được gợi ý đứng đầu]
- Kịch bản: khi quản lý cũ không phải trưởng phòng thì cảnh báo vàng [test: apps/workspace-web/src/features/company/staff/heads.cr199.test.ts » quản lý không phải trưởng phòng thì cảnh báo; e2e/cr196/cr199-staff-head.spec.ts » quản lý cũ không phải trưởng phòng: cảnh báo ở bảng và hộp]
- Kịch bản: khi chọn trưởng phòng ở tab Thành viên thì lưu, quản lý cũ không phải trưởng phòng giữ nguyên kèm cảnh báo, bấm gợi ý thì gán [test: e2e/cr196/cr199-staff-head.spec.ts » ô trống: gợi ý trưởng phòng, bấm mới gán, lưu rồi kiểm bằng API; e2e/cr196/cr199-staff-head.spec.ts » quản lý cũ không phải trưởng phòng: cảnh báo ở bảng và hộp]
