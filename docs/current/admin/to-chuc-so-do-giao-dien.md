# Admin · Sơ đồ tổ chức sửa tại chỗ (CR-189)

Cập nhật: 2026-12-01 · Nguồn: cr189-admin-org-ui (đợt gop-2026-12-01-d6).

#### Yêu cầu: Thêm phòng con tại chỗ bằng «+» (nguồn: cr189-admin-org-ui)
Dưới mỗi thẻ phòng (và thẻ Công ty) có «+» ⇒ ô gõ tên phòng con ngay dưới thẻ; tên trùng cùng cấp báo lỗi tại ô; không còn form «Thêm phòng».
- Kịch bản: khi bấm «+» và gõ tên thì thẻ mới hiện, tên trùng báo lỗi tại ô và Hoàn tác xoá phòng vừa thêm [test: e2e/cr189-admin-org-ui.spec.ts » «+» dưới thẻ ⇒ gõ tên phòng con tại chỗ ⇒ thẻ mới hiện, tên trùng cùng cấp báo lỗi ngay ô, Hoàn tác xoá phòng vừa thêm] ⚠ Test: file không tồn tại
- Kịch bản: khi quản trị thêm phòng con từ sơ đồ thì Sổ Hợp Tác hiện phòng mới [test: e2e/journey-approval/cr139d-org-tree.spec.ts » quản trị chỉnh sơ đồ ở admin ⇒ cây ở Sổ Hợp Tác đổi theo, vòng cha–con bị chặn]

#### Yêu cầu: Đổi tên tại chỗ (nguồn: cr189-admin-org-ui)
Bấm tên phòng ⇒ ô nhập tại chỗ; Enter lưu, Esc bỏ; Hoàn tác trả tên cũ.
- Kịch bản: khi bấm tên và gõ tên mới thì đổi tên, Hoàn tác trả tên cũ [test: e2e/cr189-admin-org-ui.spec.ts » bấm tên ⇒ đổi tên tại chỗ (Enter lưu, Esc bỏ), Hoàn tác trả tên cũ] ⚠ Test: file không tồn tại

#### Yêu cầu: Menu «⋯» thao tác phòng (nguồn: cr189-admin-org-ui)
«⋯» trên thẻ phòng: Đổi trưởng phòng (ô chọn avatar), Thêm/bớt thành viên (hộp chọn, người ở phòng khác được chuyển sang, báo quyền đổi), Chuyển sang phòng cha khác, Xoá phòng.
- Kịch bản: khi mở «⋯» thì đủ 4 thao tác và đổi trưởng phòng, chuyển thành viên chạy đúng, Hoàn tác trả lại [test: e2e/cr189-admin-org-ui.spec.ts » «⋯» có đủ 4 thao tác, Đổi trưởng phòng (ô chọn avatar) và Thêm/bớt thành viên (hộp chọn, chuyển người từ phòng khác)] ⚠ Test: file không tồn tại
- Kịch bản: khi chuyển phòng cha bằng menu thì không liệt kê con của chính nó và Hoàn tác trả phòng cha cũ [test: e2e/cr189-admin-org-ui.spec.ts » Chuyển phòng cha bằng menu (không chọn được con của chính nó), Hoàn tác trả phòng cha cũ] ⚠ Test: file không tồn tại
- Kịch bản: khi chọn chuyển phòng cha thì không vào chính nó, con cháu hay phòng cha hiện tại [test: apps/admin-web/src/features/org/lib/org-edit.test.ts » không vào chính nó, không vào con cháu, không vào phòng cha hiện tại]

#### Yêu cầu: Kéo thả chuyển phòng cha (máy tính) (nguồn: cr189-admin-org-ui)
Kéo thẻ phòng thả lên phòng cha mới để chuyển; thả vào con của chính nó bị chặn; điện thoại không kéo thả, chỉ «⋯».
- Kịch bản: khi kéo thẻ thả lên phòng cha mới thì chuyển, thả vào con của chính nó bị chặn và Hoàn tác trả lại [test: e2e/cr189-admin-org-ui.spec.ts » máy tính: kéo thẻ thả lên phòng cha mới ⇒ chuyển, thả vào con của chính nó bị chặn (viền đỏ, không đổi), Hoàn tác] ⚠ Test: file không tồn tại
- Kịch bản: khi dùng điện thoại thì không có gợi ý kéo thả, thẻ không kéo được, vẫn có «⋯» [test: e2e/cr189-admin-org-ui.spec.ts » điện thoại: không có gợi ý kéo thả, thẻ không kéo được, vẫn có «⋯» đủ thao tác] ⚠ Test: file không tồn tại

#### Yêu cầu: Xoá phòng báo rõ khi còn người, phòng con hoặc việc duyệt (nguồn: cr189-admin-org-ui)
Phòng còn người hoặc phòng con ⇒ hộp «Chưa xoá được» nêu số và việc cần làm; việc duyệt đang mở giao cho nhóm ⇒ câu riêng; phòng trống ⇒ xác nhận rồi xoá, Hoàn tác tạo lại.
- Kịch bản: khi xoá phòng còn phòng con thì báo, phòng trống thì xoá và Hoàn tác tạo lại [test: e2e/cr189-admin-org-ui.spec.ts » Xoá: phòng còn người/phòng con ⇒ câu nghiệp vụ, không xoá, phòng trống ⇒ xác nhận rồi xoá, Hoàn tác tạo lại] ⚠ Test: file không tồn tại
- Kịch bản: khi API trả lỗi nghiệp vụ thì câu hiển thị đúng theo mã [test: apps/admin-web/src/features/org/lib/org-edit.test.ts » DEPT_NOT_EMPTY chọn câu theo người/phòng con, các mã khác có key riêng, mã lạ ⇒ null]
- Kịch bản: khi đếm trước khi xoá thì người = thành viên và trưởng phòng không trùng cộng phòng con [test: apps/admin-web/src/features/org/lib/org-edit.test.ts » người = thành viên ∪ trưởng phòng (không đếm trùng), cộng số phòng con]

#### Yêu cầu: Báo quyền theo phòng đổi khi chuyển người (nguồn: cr189-admin-org-ui)
Thêm/bớt thành viên có đổi quyền theo nhóm (tính năng, agent, quy trình) thì toast nói được/mất bao nhiêu.
- Kịch bản: khi access có đổi thì trả số được/mất, không đổi thì không báo [test: apps/admin-web/src/features/org/lib/org-edit.test.ts » 0/0 hoặc vắng ⇒ không báo, có đổi ⇒ trả số được/mất]

#### Yêu cầu: Dựng cây và chặn vòng ở màn Cơ cấu (nguồn: cr189-admin-org-ui)
- Kịch bản: khi dựng cây thì cha trước con, cha vắng ⇒ gốc [test: apps/admin-web/src/features/org/lib/org-edit.test.ts » cha trước con, thụt theo độ sâu, cha vắng mặt ⇒ gốc]
- Kịch bản: khi chọn phòng cha thì loại chính nó và con cháu [test: apps/admin-web/src/features/org/lib/org-edit.test.ts » loại chính nó và mọi con cháu, còn lại giữ thứ tự cây]
