# Admin · Sửa cơ cấu tổ chức (API, CR-189)

Cập nhật: 2026-12-01 · Nguồn: cr189-admin-org-api (đợt gop-2026-12-01-d6).

#### Yêu cầu: Tạo phòng con trong một lời gọi, tên không trùng cùng cấp (nguồn: cr189-admin-org-api)
Quản trị tạo phòng (kèm phòng cha, trưởng phòng tuỳ chọn) trong một thao tác; tên không trùng (không phân hoa/thường) trong cùng phòng cha; đổi tên theo cùng luật.
- Kịch bản: khi quản trị tạo phòng con thì Group + phòng ban + trưởng phòng ghi cùng lúc, tên trùng cùng cấp bị 409 và lỗi không để lại gì [test: apps/admin-api/src/modules/org/org-dept.service.int.test.ts » một lời gọi tạo Group + phòng ban + trưởng phòng, phòng con, key không dấu, không trùng]
- Kịch bản: khi tên trùng cùng cấp thì 409 NAME_TAKEN, khác cấp thì được [test: apps/admin-api/src/modules/org/org-dept.service.int.test.ts » tên trùng cùng cấp (không phân hoa/thường) ⇒ 409 NAME_TAKEN, khác cấp thì được]
- Kịch bản: khi cha, trưởng phòng sai thì lỗi và không ghi gì [test: apps/admin-api/src/modules/org/org-dept.service.int.test.ts » cha không phải phòng ban / công ty khác ⇒ NOT_FOUND, trưởng phòng ngoài công ty ⇒ NOT_FOUND, đối tác ⇒ 422, không ghi gì (nguyên tử)]
- Kịch bản: khi quản trị khác người tạo đổi tên thì trả tên cũ, trùng cùng cấp bị chặn [test: apps/admin-api/src/modules/org/org-dept.service.int.test.ts » đổi tên: trả tên cũ, giữ name.en, version +1, trùng cùng cấp ⇒ NAME_TAKEN, cùng tên ⇒ không đổi]

#### Yêu cầu: Đổi trưởng phòng và chuyển phòng cha (nguồn: cr189-admin-org-api)
Đổi trưởng phòng; chuyển phòng sang phòng cha khác: không vào con của chính nó (dept_cycle), không trùng tên ở cha mới.
- Kịch bản: khi đổi cha thì kiểm tên trùng và vòng [test: apps/admin-api/src/modules/org/org-dept.service.int.test.ts » đổi trưởng phòng, chuyển phòng cha (trùng tên ở cha mới ⇒ NAME_TAKEN, vào con của chính nó ⇒ dept_cycle)]

#### Yêu cầu: Mỗi người một phòng khi thêm/bớt thành viên (nguồn: cr189-admin-org-api)
Thêm người vào phòng X ⇒ người đang ở phòng khác được chuyển sang X; bỏ khỏi X ⇒ về phòng cha (cấp trên cùng ⇒ về công ty). Trưởng phòng của phòng khác không chuyển được (409), trưởng phòng của chính phòng không bỏ được. Cả lô hoặc không gì cả.
- Kịch bản: khi thêm người phòng khác thì chuyển và trả phòng cũ để hoàn tác [test: apps/admin-api/src/modules/org/org-dept.service.int.test.ts » thêm người chưa có phòng, thêm lại ⇒ already, người phòng khác ⇒ CHUYỂN (rời hẳn phòng cũ)]
- Kịch bản: khi người đang ở nhiều phòng thì rời mọi phòng ban cũ, Group không phải phòng ban giữ nguyên [test: apps/admin-api/src/modules/org/org-dept.service.int.test.ts » người đang ở nhiều phòng (dữ liệu cũ) ⇒ khi thêm vào phòng khác rời mọi phòng ban cũ, Group không phải phòng ban giữ nguyên]
- Kịch bản: khi người là trưởng phòng khác thì 409 MEMBER_IS_HEAD và cả lô lùi [test: apps/admin-api/src/modules/org/org-dept.service.int.test.ts » trưởng phòng của phòng khác ⇒ 409 MEMBER_IS_HEAD, cả lô lùi (người khác trong lô không bị chuyển)]
- Kịch bản: khi người công ty khác, đối tác hoặc phòng công ty khác thì lỗi và không ghi [test: apps/admin-api/src/modules/org/org-dept.service.int.test.ts » người công ty khác / không tồn tại ⇒ NOT_FOUND, đối tác ⇒ 422, phòng công ty khác ⇒ NOT_FOUND, không ghi]
- Kịch bản: khi bỏ khỏi phòng thì về phòng cha, cấp trên cùng về công ty [test: apps/admin-api/src/modules/org/org-dept.service.int.test.ts » bỏ khỏi phòng ⇒ về phòng cha, phòng cấp trên cùng ⇒ về công ty, không phải thành viên ⇒ không đổi]
- Kịch bản: khi bỏ trưởng phòng của chính phòng thì 409, người còn ở phòng khác không bị kéo về cha [test: apps/admin-api/src/modules/org/org-dept.service.int.test.ts » bỏ trưởng phòng của chính phòng ⇒ 409 MEMBER_IS_HEAD, người còn ở phòng ban khác ⇒ không kéo thêm về cha]

#### Yêu cầu: Chuyển người báo trước quyền theo nhóm đổi (nguồn: cr189-admin-org-api)
Mỗi lời gọi chuyển/bỏ trả số quyền do nhóm cấp được thêm/mất (`access {gained, lost}`); quyền còn từ nhóm khác hoặc cấp trực tiếp cho người thì không mất.
- Kịch bản: khi chuyển người giữa phòng có quyền khác nhau thì báo đúng gained/lost [test: apps/admin-api/src/modules/org/org-dept.service.int.test.ts » rời phòng có quyền F, đến phòng có quyền G ⇒ lost 1, gained 1, quyền F còn từ nhóm khác ⇒ không mất, cấp trực tiếp không tính]
- Kịch bản: khi bỏ khỏi phòng về phòng cha có quyền thì báo đúng [test: apps/admin-api/src/modules/org/org-dept.service.int.test.ts » phòng đến = phòng cha có quyền khi bỏ ⇒ báo được/mất đúng]

#### Yêu cầu: Xoá phòng chỉ khi rỗng (nguồn: cr189-admin-org-api)
Xoá phòng bị chặn khi còn người (thành viên hoặc trưởng phòng) hoặc phòng con: 409 `DEPT_NOT_EMPTY` kèm `{members, children}`. Phòng rỗng: xoá cả Group, trừ khi Group còn quyền theo nhóm/vai (khi đó chỉ bỏ đánh dấu phòng ban).
- Kịch bản: khi phòng còn người hoặc con thì 409 kèm số [test: apps/admin-api/src/modules/org/org-dept.service.int.test.ts » còn người (kể cả chỉ có trưởng phòng) hoặc còn phòng con ⇒ 409 DEPT_NOT_EMPTY kèm số, không xoá gì]
- Kịch bản: khi phòng rỗng thì xoá cả Group [test: apps/admin-api/src/modules/org/org-dept.service.int.test.ts » phòng rỗng ⇒ xoá cả Group, con rỗng xoá trước rồi cha xoá được, công ty khác ⇒ NOT_FOUND]
- Kịch bản: khi Group còn quyền theo nhóm thì giữ Group và quyền [test: apps/admin-api/src/modules/org/org-dept.service.int.test.ts » Group còn quyền theo nhóm (feature_grants) ⇒ chỉ bỏ đánh dấu phòng ban, Group + quyền giữ nguyên]

#### Yêu cầu: Xoá phòng không làm mất cấu hình Hub (nguồn: cr189-admin-org-api)
Group còn được dùng ở agent, quy trình hoặc từng được giao việc duyệt thì chỉ bỏ đánh dấu phòng ban, Group giữ nguyên; việc duyệt đang mở giao cho nhóm chặn xoá (409 `DEPT_IN_USE`). Tham chiếu của công ty khác không tính.
- Kịch bản: khi Group có agent theo nhóm thì giữ Group [test: apps/admin-api/src/modules/org/org-dept.hub.int.test.ts » agent_grants theo nhóm ⇒ chỉ bỏ đánh dấu phòng ban, Group + quyền agent giữ]
- Kịch bản: khi quy trình chạy được bởi nhóm thì giữ Group [test: apps/admin-api/src/modules/org/org-dept.hub.int.test.ts » quy trình có run_group_ids chứa nhóm ⇒ giữ Group]
- Kịch bản: khi nhóm từng được giao việc duyệt đã đóng thì giữ Group [test: apps/admin-api/src/modules/org/org-dept.hub.int.test.ts » việc duyệt đã đóng từng giao cho nhóm (cả hai dạng) ⇒ giữ Group]
- Kịch bản: khi việc duyệt đang mở giao cho nhóm thì 409 DEPT_IN_USE kèm số [test: apps/admin-api/src/modules/org/org-dept.hub.int.test.ts » việc duyệt ĐANG MỞ giao cho nhóm (assignee_group_id hoặc review_task_assignees) ⇒ 409 DEPT_IN_USE kèm số, không xoá gì]
- Kịch bản: khi tham chiếu thuộc công ty khác thì vẫn xoá hẳn [test: apps/admin-api/src/modules/org/org-dept.hub.int.test.ts » tham chiếu của công ty khác không làm giữ Group, Group không dùng ở đâu ⇒ xoá hẳn]
- Kịch bản: khi quản trị công ty khác gọi hàm tham chiếu thì 42501 [test: apps/admin-api/src/modules/org/org-dept.hub.int.test.ts » quản trị công ty khác gọi với id công ty này ⇒ 42501, đúng công ty ⇒ ok]

#### Yêu cầu: Xoá phòng báo lỗi khi không đọc được tham chiếu Hub (nguồn: cr189-admin-org-api)
Có bảng Hub mà hàm tham chiếu không gọi được thì xoá phòng báo lỗi (INTERNAL_ERROR, hub_refs_unavailable), không xoá Group; chuyển người vẫn chạy.
- Kịch bản: khi hàm hub.org_group_refs không cấp cho admin_rw thì xoá phòng báo lỗi và Group còn nguyên [test: apps/admin-api/src/modules/org/org-dept.hub.int.test.ts » có bảng Hub nhưng hàm hub.org_group_refs không cấp cho admin_rw ⇒ xoá phòng báo lỗi, KHÔNG xoá Group, phòng còn nguyên]

#### Yêu cầu: access tính cả agent và quy trình (nguồn: cr189-admin-org-api)
Số quyền được thêm/mất khi chuyển người tính cả agent theo nhóm và quy trình chạy được theo nhóm.
- Kịch bản: khi rời nhóm có agent và quy trình, đến nhóm có cùng agent thì chỉ mất quy trình [test: apps/admin-api/src/modules/org/org-dept.hub.int.test.ts » rời nhóm có agent X + quy trình P, đến nhóm có agent X ⇒ chỉ mất P, không còn nhóm nào ⇒ mất cả hai]
- Kịch bản: khi vào nhóm có agent và quy trình thì được thêm cả hai [test: apps/admin-api/src/modules/org/org-dept.hub.int.test.ts » vào nhóm có agent + quy trình (2 người × 2 mục) ⇒ gained 4]

#### Yêu cầu: Người được giao thêm, chuyển, bỏ người (nguồn: cr189-admin-org-api)
Quản trị khác người tạo dữ liệu thêm/chuyển/bỏ người; hàng và audit ghi đúng người thực hiện.
- Kịch bản: khi quản trị khác người tạo chuyển và bỏ người thì hàng ghi đúng người thực hiện [test: apps/admin-api/src/modules/org/org-dept.hub.int.test.ts » binh thêm U1,U2 vào A, chi chuyển U1 sang B và bỏ U2 khỏi A (về cha), binh chuyển U2 lại, hàng ghi đúng người]

#### Yêu cầu: Key Group sinh từ tên có trần (nguồn: cr189-admin-org-api)
Key sinh từ tên (bỏ dấu); trùng thì thêm hậu tố, quá 1000 lần thử thì KEY_TAKEN.
- Kịch bản: khi tên trùng nhiều lần thì thêm hậu tố, quá 1000 lần thì KEY_TAKEN [test: apps/admin-api/src/modules/org/org.shared.test.ts » trùng ⇒ hậu tố -2, -3…, quá 1000 lần thử ⇒ KEY_TAKEN thay vì lặp mãi]

#### Yêu cầu: Hai thao tác cơ cấu đồng thời không vỡ (nguồn: cr189-admin-org-api)
Mọi thao tác sửa cơ cấu khoá theo công ty trước, nên hai thao tác cùng lúc nối tiếp nhau, không deadlock, không vòng, không người ở hai phòng, không phòng mất mà còn thành viên.
- Kịch bản: khi cùng một người thêm vào hai phòng cùng lúc thì cuối cùng đúng một phòng [test: apps/admin-api/src/modules/org/org-dept.service.int.test.ts » cùng một người thêm vào hai phòng cùng lúc ⇒ không lỗi, cuối cùng đúng một phòng]
- Kịch bản: khi hai lần tạo cùng tên cùng cấp thì một thành công một NAME_TAKEN [test: apps/admin-api/src/modules/org/org-dept.service.int.test.ts » hai lần tạo cùng tên cùng cấp ⇒ đúng một thành công, một NAME_TAKEN]
- Kịch bản: khi hai lần đổi cha chéo nhau thì không tạo vòng [test: apps/admin-api/src/modules/org/org-dept.service.int.test.ts » hai lần đổi cha chéo nhau (A→con B, B→con A) ⇒ không tạo vòng]
- Kịch bản: khi xoá phòng và thêm người vào đó cùng lúc thì không có phòng mất mà còn thành viên [test: apps/admin-api/src/modules/org/org-dept.service.int.test.ts » xoá phòng và thêm người vào chính phòng đó cùng lúc ⇒ hoặc xoá thành công (người không vào), hoặc bị chặn, không bao giờ phòng mất mà còn thành viên]

#### Yêu cầu: Chỉ quản trị sửa cơ cấu (nguồn: cr189-admin-org-api)
Chỉ platform_admin (nêu công ty) và tenant_admin của công ty mình; nhân viên thường 403 trước khi tra thực thể; chưa đăng nhập 401; quản trị công ty khác 404.
- Kịch bản: khi nhân viên thường gọi thì 403, chưa đăng nhập 401 và không ghi gì [test: apps/admin-api/src/modules/org/org-dept.routes.int.test.ts » member (an) ⇒ 403 ở mọi thao tác sửa cơ cấu, kể cả khi id không tồn tại, không đăng nhập ⇒ 401, không ghi gì]
- Kịch bản: khi platform_admin gọi thiếu tenant_id thì 400 TENANT_REQUIRED [test: apps/admin-api/src/modules/org/org-dept.routes.int.test.ts » platform_admin phải nêu ?tenant_id khi ghi (thiếu ⇒ 400 TENANT_REQUIRED), có ⇒ ghi đúng công ty]
- Kịch bản: khi quản trị khác người tạo sửa thì chạy đủ hành trình tạo, đổi tên, chuyển, bỏ, xoá [test: apps/admin-api/src/modules/org/org-dept.routes.int.test.ts » binh tạo phòng, chi (quản trị khác) đổi tên, chuyển người, bỏ người, bị chặn xoá khi còn người, rồi xoá khi rỗng]
- Kịch bản: khi lỗi nghiệp vụ thì mã và details đúng [test: apps/admin-api/src/modules/org/org-dept.routes.int.test.ts » trưởng phòng phòng khác ⇒ 409 MEMBER_IS_HEAD kèm id, tên trùng cùng cấp ⇒ 409 NAME_TAKEN, thêm quá 50 người ⇒ 400]
- Kịch bản: khi quản trị công ty khác gọi thì 404 [test: apps/admin-api/src/modules/org/org-dept.routes.int.test.ts » quản trị công ty khác (hoa, globex) ⇒ 404 ở mọi thao tác trên phòng của acme, không ghi]
- Kịch bản: khi quản trị công ty khác thao tác ở tầng service thì NOT_FOUND [test: apps/admin-api/src/modules/org/org-dept.service.int.test.ts » quản trị công ty khác (kể cả khi biết id) ⇒ NOT_FOUND ở mọi thao tác, không ghi]
