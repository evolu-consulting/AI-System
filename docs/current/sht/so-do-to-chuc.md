# Sổ Hợp Tác · Sơ đồ tổ chức (CR-139/142)

Cập nhật: 2026-12-01 · Nguồn: cr139b-ui, org-tree, cr142-org-chart (đợt gop-2026-12-01-d1).

#### Yêu cầu: Sơ đồ tổ chức chỉ xem cho nhân viên công ty (nguồn: cr139b-ui)
Mọi nhân viên có quyền đọc Sổ Hợp Tác xem được cây phòng ban (cha–con), trưởng phòng và thành viên đang dùng được của CHÍNH công ty mình, tìm theo tên phòng hoặc người (không phân biệt dấu); người dùng ngoài công ty (đối tác) bị từ chối; công ty trống ⇒ trang nói vì sao và ai tạo phòng ban.
- Kịch bản: `GET /pack/contracts/org` trả cây + trưởng phòng + thành viên đúng công ty [test: apps/hub-api/src/modules/packs/kit/adapters/org.route.int.test.ts » đường chính]
- Kịch bản: user ngoài ⇒ 403, công ty khác không lộ sang [test: apps/hub-api/src/modules/packs/kit/adapters/org.route.int.test.ts » user ngoài (đối tác) ⇒ 403]
- Kịch bản: dựng cây từ danh sách phẳng, chặn vòng, tìm không dấu [test: apps/workspace-web/src/features/org-chart/lib/org-tree.test.ts » filterOrg]
- Kịch bản: `/contracts/org` không bị đổi thành `/contracts/c/org` [test: apps/workspace-web/src/shared/kernel/legacy-routes.test.ts » /contracts/org]

#### Yêu cầu: Sơ đồ tổ chức dạng cây (nguồn: org-tree, cr142-org-chart)
Sổ Hợp Tác vẽ sơ đồ cây (organization chart) Công ty → phòng → phòng con nối bằng cạnh; thẻ phòng có tên, trưởng phòng («Chưa có trưởng phòng» nếu trống), số người; chỉ xem, có zoom/kéo khung nhìn.
⚠ Đã đổi tiếp (cr189-org-chart-cards, đã gộp): thẻ phòng có avatar trưởng phòng, «N người · tổng M», hàng avatar nhân viên; xem «Thẻ phòng trên Sơ đồ tổ chức» cuối file.
- Kịch bản: khi quản trị công ty bấm «Chỉnh sơ đồ» thì sang màn Cơ cấu ở admin [test: apps/workspace-web/src/features/org-chart/lib/org-editor-link.test.ts]
- Kịch bản: khi nhân viên mở Sơ đồ tổ chức thì thấy cây phòng ban, bấm thẻ phòng mở được danh sách thành viên và không có nút «Chỉnh sơ đồ» [test: e2e/journey-approval/cr139d-org-tree.spec.ts » nhân viên xem cây]
- Kịch bản: khi phòng có phòng cha không tồn tại hoặc nằm trong vòng cha–con thì thẻ phòng treo dưới Công ty và vẫn hiện đúng một lần [test: packages/flow-canvas/src/org-chart/org-graph.test.ts » phòng mồ côi]
- Kịch bản: khi gõ tên phòng, trưởng phòng hoặc thành viên (không dấu) thì khung nhìn nhảy tới phòng khớp và thẻ được làm nổi [test: packages/flow-canvas/src/org-chart/org-graph.test.ts » searchDepts]

#### Yêu cầu: Chỉnh cơ cấu ở admin (nguồn: org-tree)
Quản trị công ty thêm/đổi tên/xoá phòng, chọn «Thuộc phòng», đặt trưởng phòng, thêm/bớt thành viên; có audit.
- Kịch bản: khi đặt phòng cha thì cây đổi, bỏ qua phòng cha thì giữ nguyên, gỡ phòng giữa thì phòng con lên cha của nó [test: apps/admin-api/src/modules/org/org.service.int.test.ts » đặt cha, giữ nguyên khi bỏ qua]
- Kịch bản: khi chọn phòng cha là chính nó hoặc phòng con của nó thì bị chặn (dept_cycle) và danh sách «Thuộc phòng» không hiện các phòng đó [test: apps/admin-api/src/modules/org/org.service.int.test.ts » vòng cha–con]; [test: apps/admin-web/src/features/org/lib/org-edit.test.ts » chọn «Thuộc phòng»]
- Kịch bản: khi phòng cha thuộc công ty khác hoặc chưa là phòng ban thì không tìm thấy [test: apps/admin-api/src/modules/org/org.service.int.test.ts » cha ở công ty khác]

#### Yêu cầu: Xem trước sơ đồ ở admin (nguồn: cr142-org-chart)
Màn «Cơ cấu» ở admin hiện cùng sơ đồ phía trên form; bấm thẻ phòng thì chọn phòng đó ở form (đổi phòng cha, trưởng phòng, thành viên vẫn bằng form).
- Kịch bản: khi quản trị bấm thẻ phòng trên sơ đồ xem trước thì phòng đó được chọn ở form [test: e2e/journey-approval/cr139d-org-tree.spec.ts » quản trị chỉnh sơ đồ]
- Kịch bản: khi dữ liệu admin có người không nằm trong danh sách thành viên thì sơ đồ bỏ qua người đó [test: apps/admin-web/src/features/org/lib/org-chart-data.test.ts » trưởng phòng]

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d6) — lát: cr189-org-chart-cards

#### Yêu cầu: Thẻ phòng trên Sơ đồ tổ chức (nguồn: cr189-org-chart-cards)
Mỗi phòng là một thẻ: tên phòng, avatar và họ tên trưởng phòng, «N người» (trực tiếp, gồm trưởng phòng), thêm «· tổng M» khi có phòng con, và hàng avatar nhân viên (không gồm trưởng phòng; tối đa 5 và «+n», bấm mở danh sách họ tên, chức vụ). Người ngoài công ty không hiện.
- Kịch bản: khi phòng có phòng con thì thẻ hiện «N người · tổng M», phòng lá chỉ hiện «N người» [test: packages/flow-canvas/src/org-chart/org-graph.test.ts » số người trực tiếp (gồm trưởng phòng) + tổng cả nhánh, công ty có tên truyền vào]
- Kịch bản: khi trưởng phòng không nằm trong danh sách thành viên thì vẫn được đếm, và không có trong hàng avatar nhân viên [test: packages/flow-canvas/src/org-chart/org-graph.test.ts » hàng avatar nhân viên không gồm trưởng phòng, trưởng phòng ngoài members vẫn được đếm]
- Kịch bản: khi đếm trực tiếp thì không tính phòng con [test: apps/workspace-web/src/features/org-chart/lib/org-tree.test.ts » directCount = trực tiếp gồm trưởng phòng, không đếm phòng con, tổng ≥ trực tiếp]
- Kịch bản: khi xem sơ đồ thì có chức vụ và không lộ người ngoài [test: apps/hub-api/src/modules/packs/kit/adapters/org.route.int.test.ts » CR-189 · thẻ phòng: đủ dữ liệu đếm (trưởng phòng ∪ thành viên), chức vụ, người ngoài không lộ]
- Kịch bản: khi bấm nhóm avatar thì mở danh sách họ tên + chức vụ, Esc đóng [test: e2e/contracts-web/cr189-avatar-list.cw.ts » thẻ phòng hiện trưởng phòng và số người, bấm nhóm avatar mở danh sách họ tên chức vụ]
