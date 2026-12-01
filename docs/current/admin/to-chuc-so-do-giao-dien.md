# Admin · Sơ đồ tổ chức sửa tại chỗ (CR-189)

Cập nhật: 2026-12-01 · Nguồn: cr189-admin-org-ui (đợt gop-2026-12-01-d6).

#### Yêu cầu: Thêm phòng con tại chỗ bằng «+» (nguồn: cr189-admin-org-ui)
Dưới mỗi thẻ phòng (và thẻ Công ty) có «+» ⇒ ô gõ tên phòng con ngay dưới thẻ; tên trùng cùng cấp báo lỗi tại ô; không còn form «Thêm phòng».
- Kịch bản: khi bấm «+» và gõ tên thì thẻ mới hiện, tên trùng báo lỗi tại ô và Hoàn tác xoá phòng vừa thêm [test: apps/admin-web/src/features/org/lib/org-edit.test.ts » các mã khác có key riêng] ⚠ Thiếu test: thẻ mới hiện sau khi gõ tên, lỗi tên trùng hiện tại ô, Hoàn tác xoá phòng vừa thêm (chỉ có ánh xạ mã NAME_TAKEN; giao diện `apps/admin-web/src/features/org/pages/OrgEditorPage.tsx` còn ở HEAD, e2e gốc gỡ ở cfc62111a)
- Kịch bản: khi quản trị thêm phòng con từ sơ đồ thì Sổ Hợp Tác hiện phòng mới [test: e2e/journey-approval/cr139d-org-tree.spec.ts » quản trị chỉnh sơ đồ ở admin ⇒ cây ở Sổ Hợp Tác đổi theo, vòng cha–con bị chặn]

#### Yêu cầu: Đổi tên tại chỗ (nguồn: cr189-admin-org-ui)
Bấm tên phòng ⇒ ô nhập tại chỗ; Enter lưu, Esc bỏ; Hoàn tác trả tên cũ.
- Kịch bản: khi bấm tên và gõ tên mới thì đổi tên, Hoàn tác trả tên cũ [test: thủ công — test gốc e2e/cr189-admin-org-ui.spec.ts đã bị gỡ ở cfc62111a, chưa có test tự động] ⚠ Thiếu test: đổi tên tại chỗ và Hoàn tác trả tên cũ

#### Yêu cầu: Menu «⋯» thao tác phòng (nguồn: cr189-admin-org-ui)
«⋯» trên thẻ phòng: Đổi trưởng phòng (ô chọn avatar), Thêm/bớt thành viên (hộp chọn, người ở phòng khác được chuyển sang, báo quyền đổi), Chuyển sang phòng cha khác, Xoá phòng.
- Kịch bản: khi mở «⋯» thì đủ 4 thao tác và đổi trưởng phòng, chuyển thành viên chạy đúng, Hoàn tác trả lại [test: thủ công — test gốc e2e/cr189-admin-org-ui.spec.ts đã bị gỡ ở cfc62111a, chưa có test tự động] ⚠ Thiếu test: menu «⋯» 4 thao tác, đổi trưởng phòng, chuyển thành viên, Hoàn tác
- Kịch bản: khi chuyển phòng cha bằng menu thì không liệt kê con của chính nó và Hoàn tác trả phòng cha cũ [test: apps/admin-web/src/features/org/lib/org-edit.test.ts » loại chính nó và mọi con cháu, còn lại giữ thứ tự cây] ⚠ Thiếu test: chuyển phòng cha bằng menu và Hoàn tác trả phòng cha cũ (chỉ có luật loại chính nó và con cháu khỏi danh sách chọn)
- Kịch bản: khi chọn chuyển phòng cha thì không vào chính nó, con cháu hay phòng cha hiện tại [test: apps/admin-web/src/features/org/lib/org-edit.test.ts » không vào chính nó, không vào con cháu, không vào phòng cha hiện tại]

#### Yêu cầu: Kéo thả chuyển phòng cha (máy tính) (nguồn: cr189-admin-org-ui)
Kéo thẻ phòng thả lên phòng cha mới để chuyển; thả vào con của chính nó bị chặn; điện thoại không kéo thả, chỉ «⋯».
- Kịch bản: khi kéo thẻ thả lên phòng cha mới thì chuyển, thả vào con của chính nó bị chặn và Hoàn tác trả lại [test: apps/admin-web/src/features/org/lib/org-edit.test.ts » không vào chính nó, không vào con cháu, không vào phòng cha hiện tại] ⚠ Thiếu test: thao tác kéo thả thật và Hoàn tác (chỉ có luật canMoveDept)
- Kịch bản: khi dùng điện thoại thì không có gợi ý kéo thả, thẻ không kéo được, vẫn có «⋯» [test: thủ công — test gốc e2e/cr189-admin-org-ui.spec.ts đã bị gỡ ở cfc62111a, chưa có test tự động] ⚠ Thiếu test: giao diện điện thoại: không gợi ý kéo thả, thẻ không kéo được, vẫn có «⋯»

#### Yêu cầu: Xoá phòng báo rõ khi còn người, phòng con hoặc việc duyệt (nguồn: cr189-admin-org-ui)
Phòng còn người hoặc phòng con ⇒ hộp «Chưa xoá được» nêu số và việc cần làm; việc duyệt đang mở giao cho nhóm ⇒ câu riêng; phòng trống ⇒ xác nhận rồi xoá, Hoàn tác tạo lại.
- Kịch bản: khi xoá phòng còn phòng con thì báo, phòng trống thì xoá và Hoàn tác tạo lại [test: apps/admin-web/src/features/org/lib/org-edit.test.ts » người = thành viên ∪ trưởng phòng (không đếm trùng), cộng số phòng con; apps/admin-web/src/features/org/lib/org-edit.test.ts » DEPT_NOT_EMPTY chọn câu theo người/phòng con] ⚠ Thiếu test: xoá phòng trống thật và Hoàn tác tạo lại (chỉ có đếm trước khi xoá và câu lỗi DEPT_NOT_EMPTY)
- Kịch bản: khi API trả lỗi nghiệp vụ thì câu hiển thị đúng theo mã [test: apps/admin-web/src/features/org/lib/org-edit.test.ts » DEPT_NOT_EMPTY chọn câu theo người/phòng con, các mã khác có key riêng, mã lạ ⇒ null]
- Kịch bản: khi đếm trước khi xoá thì người = thành viên và trưởng phòng không trùng cộng phòng con [test: apps/admin-web/src/features/org/lib/org-edit.test.ts » người = thành viên ∪ trưởng phòng (không đếm trùng), cộng số phòng con]

#### Yêu cầu: Báo quyền theo phòng đổi khi chuyển người (nguồn: cr189-admin-org-ui)
Thêm/bớt thành viên có đổi quyền theo nhóm (tính năng, agent, quy trình) thì toast nói được/mất bao nhiêu.
- Kịch bản: khi access có đổi thì trả số được/mất, không đổi thì không báo [test: apps/admin-web/src/features/org/lib/org-edit.test.ts » 0/0 hoặc vắng ⇒ không báo, có đổi ⇒ trả số được/mất]

#### Yêu cầu: Dựng cây và chặn vòng ở màn Cơ cấu (nguồn: cr189-admin-org-ui)
- Kịch bản: khi dựng cây thì cha trước con, cha vắng ⇒ gốc [test: apps/admin-web/src/features/org/lib/org-edit.test.ts » cha trước con, thụt theo độ sâu, cha vắng mặt ⇒ gốc]
- Kịch bản: khi chọn phòng cha thì loại chính nó và con cháu [test: apps/admin-web/src/features/org/lib/org-edit.test.ts » loại chính nó và mọi con cháu, còn lại giữ thứ tự cây]
