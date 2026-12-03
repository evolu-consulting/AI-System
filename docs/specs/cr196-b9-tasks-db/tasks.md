---
id: cr196-b9-tasks-db
lát: cr196-b9-tasks-db
cr: CR-196
làn: nhanh
migration: contracts 0130
phụ thuộc: A1 (task_level), A6
---
## Plan (ngắn)
Đợt B, lát (9): **dữ liệu + RLS + luật thuần + kiểu dùng chung** của «Việc». Không API, không giao diện (lát 10, 11, 12 làm song song theo cùng hợp đồng).
Nguồn nghiệp vụ: `docs/specs/CR-196/nghiep-vu.md` (Màn 3, BR-GV-1…9, BR-QV-1…6, BR-NG-2, Bảng quyền, Thông báo, B1–B8), `decisions.md` (D3, D4, D8, D10, D15, Q1).

**Mức Việc hub-api đọc từ đâu.** Hàm sẵn có `admin.user_area_levels(p_tenant, p_user)` (cột `task` = `own | assign | all`; `packages/db/migrations/0041_cr196_company_roles.sql:97`, `hub_ro` được EXECUTE), ĐỌC MỖI REQUEST, không cache (BR-NQ-7); KHÔNG viết join mới. `workLevelOfDb` đổi `all` → `manage` (không có hàng hoặc giá trị lạ → `own`). Trưởng phòng của người làm: repo lát 10 tính `isHeadOfAssignee` bằng một câu (`admin.departments.head_user_id` ↔ phòng của người làm).

## Làm
| # | Việc | File |
|---|---|---|
| 1 | Migration gói contracts 0130: `tasks`, `task_files` (ô 1..5), `task_events` (chỉ thêm), RLS tenant + chỉ nội bộ, chỉ mục các tab | `packages/db/migrations-pack-contracts/0130_cr196_tasks.sql` + `meta/_journal.json` |
| 2 | Kiểu dùng chung (zod): việc, chi tiết + lịch sử, yêu cầu tạo/sửa/đổi trạng thái/nhắc/huỷ, danh sách + ô số + con trỏ, mã lỗi | `packages/contracts/src/pack-contracts/work-items.ts` (+ export `index.ts`) |
| 3 | Luật thuần: giờ VN, quyền + nút + tab + con trỏ, tạo, trạng thái, sửa, nhắc, huỷ, lịch sử nghỉ việc | `apps/hub-api/src/modules/packs/contracts/domain/work*.ts` |
| 4 | Test: unit mọi luật; int RLS + ràng buộc + chỉ mục + chạy lại migration; khai 3 bảng mới cho bộ RLS chung | `*.test.ts`, `work-items-rls.int.test.ts`, `packages/test-kit/src/rls-packs-tasks.ts` |

## Không làm / Chạm
- Không API, không repo, không giao diện, không chuông (lát 10…12). Không sửa bảng/migration cũ.
- Chạm ngoài phạm vi chính: `packages/test-kit/src/rls-packs.int.test.ts` (chỉ thêm `...taskTables` — bộ RLS tự báo «bảng quên khai» nếu thiếu).
- Tên trong contracts dùng tiền tố `Work*` / `WORK_*` (không `Task*`): `TaskDetail`, `TASK_STATUSES`, `TaskStatus` đã dùng cho việc của engine duyệt (`chat/processes*.ts`).

## Test tối thiểu
- unit: `work-time.rules.test.ts`, `work-access.rules.test.ts`, `work-plan.rules.test.ts`, `work-remind-cancel.rules.test.ts`, `work-mirror.test.ts`, `work-items.test.ts` (contracts).
- int (evotest): `work-items-rls.int.test.ts`, `packages/test-kit/src/rls-packs.int.test.ts`.
- Perf (ước tính, chưa đo): mỗi tab = MỘT câu theo chỉ mục (con trỏ `(due_date, id)`, 20 dòng, không Sort); ô số = một câu `count(*) filter` theo khoảng status/hạn; «Xong tuần này» = chỉ mục riêng `tasks_assigner_done_idx`; nhắc 50 việc = một `SELECT … WHERE id = ANY` + một `UPDATE` + một `INSERT` lịch sử theo tập. Không N+1.

## Quyết định trong lúc làm
1. **Tên bảng/kiểu.** `contracts.tasks`, `task_files`, `task_events`; contracts dùng `Work*` (tránh đụng `TaskDetail`… của engine).
2. **Tệp tối đa 5 bằng cột `slot` 1..5 + UNIQUE(task_id, slot)**, không trigger: đúng cả khi hai request đua; luật gán ô trống nhỏ nhất.
3. **Lịch sử bất biến bằng `REVOKE UPDATE, DELETE, TRUNCATE`** cho `contracts_rw` (khuôn `partner_events`, 0008), không thêm trigger (tránh chặn nhầm công cụ dọn của owner).
4. **Đối tác không thấy**: policy RESTRICTIVE `viewer_ext_org() IS NULL` (khuôn 0126) trên cả 3 bảng. Việc nền (không có user) vẫn qua. Quyền SỬA không nằm ở RLS (RLS chỉ cách ly tenant/đối tác + giữ lịch sử).
5. **Mức Việc DB `all` ↔ `manage`** trong luật (nghiệp vụ gọi «Quản lý mọi việc»); người chưa có nhóm hoặc giá trị lạ ⇒ `own` (thu hẹp, không nới).
6. **Việc đã huỷ không đổi gì nữa** (trạng thái, sửa, nhắc, huỷ lại): nghiệp vụ nói «không xoá, ẩn khỏi danh sách mặc định» nhưng không nói sửa/mở lại; chọn bất biến cho gọn và để giữ lịch sử đúng.
7. **Huỷ chỉ với việc Cần làm / Đang làm.** Việc Xong: phải «Mở lại» trước (BR-QV-5 không nói huỷ việc Xong; tránh phải giữ mốc xong cùng mốc huỷ). `Xong → Đã huỷ` trả `WORK_CANCEL_INVALID`.
8. **Mở lại (Xong → Đang làm) xoá `done_at`** (CHECK: Xong ⇔ có mốc xong); lịch sử vẫn giữ dòng «Xong» cũ. «Xong tuần này» đếm theo `done_at` hiện tại.
9. **Đổi người làm khi việc Xong ⇒ về Cần làm + xoá `done_at`** (BR-QV-2 nói «về Cần làm»; áp dụng cả việc Xong).
10. **Mức Việc của mình chỉ chuyển việc cho CHÍNH MÌNH khi sửa** (nhất quán BR-GV-2): người làm hay trưởng phòng ở mức này không đẩy việc cho người khác; mức Giao việc trở lên thì được.
11. **Trưởng phòng KHÔNG đổi trạng thái** (BR-GV-5 chỉ nêu người làm, người giao, Quản lý mọi việc); trưởng phòng được Sửa, Nhắc, Huỷ (BR-QV-1/3/5).
12. **Người làm không tự nhắc, không tự huỷ** (BR-QV-3/5 không có người làm). Việc mình giao cho chính mình: người giao = người làm nên nhắc được, tính đã nhắc nhưng không có chuông (chuông không gửi cho người tự làm thao tác).
13. **Hạn chỉ kiểm khi ĐỔI hạn** (BR-GV-4 «khi tạo hoặc khi đổi hạn»): sửa tiêu đề của việc đã trễ hạn không bị chặn.
14. **Đúng 4 giờ kể từ lần nhắc trước thì nhắc được** (`< 4h` mới là «vừa nhắc»). Nhắc nhiều việc: id trùng chỉ tính một lần; quá 50 ⇒ từ chối cả lô (`WORK_REMIND_LIMIT`).
15. **Việt Nam không có giờ mùa hè ⇒ UTC+7 cố định** cho «hôm nay», trễ hạn, đầu tuần (thứ Hai 00:00 VN). Không dùng tz của tenant (BR-GV-7 nói giờ Việt Nam).
16. **Tab «Tôi đã giao» chỉ gồm việc `assigner = tôi AND assignee <> tôi`** (`isGivenByMe`): việc tự giao cho mình đã ở «Việc được giao», nên người mức «Việc của mình» (B2) không có tab trùng (G2; bản mẫu loại việc tự giao). Lát 10: `hasEverAssigned` = `EXISTS` (kể cả việc đã huỷ) theo `tasks_assigner_idx`; danh sách, ô số, lọc theo người làm của tab đều thêm `assignee_id <> assigner_id` (khớp điều kiện chỉ mục từng phần).
17. **Lịch sử «giao» ghi 3 thay đổi** (tiêu đề, người làm, hạn từ rỗng → giá trị); lịch sử sửa tệp ghi mỗi tệp một dòng (`files`, tên tệp). Nghỉ việc: loại `offboard`, chỉ dòng người làm.
18. **Thứ tự danh sách = `ORDER BY (status = 'done'), due_date, id`** (việc Xong xuống CUỐI như bản mẫu; `compareWorkList`). Ba chỉ mục từng phần `tasks_assignee_list_idx`, `tasks_assigner_list_idx` (kèm `assignee_id <> assigner_id`), `tasks_list_idx` đều có khoá `(status = 'done')` trước `due_date`, `WHERE status <> 'cancelled'` (BR-QV-5). Con trỏ = `(done, hạn, id)`; keyset `(status = 'done', due_date, id) > ($done, $due, $id)`. Chỉ mục dẫn đầu bằng status còn lại phục vụ lọc trạng thái, chip «Trễ hạn» và ô số.
19. **`actor_id` NOT NULL, không FK sang `admin.users`** (khác schema, role gói không có quyền). Người thực hiện cho nghỉ việc ghi là người quản trị bấm.
20. **Việc không bị xoá**: `REVOKE DELETE ON contracts.tasks` với `contracts_rw` (BR-QV-5: huỷ, không xoá). Chủ bảng xoá việc còn lịch sử ⇒ `23503` (FK RESTRICT từ `task_events`); tenant-purge chạy bằng chủ bảng, con trước cha (lịch sử, tệp rồi việc) nên vẫn xoá được (có ca int).
21. **Kiểu danh sách bổ sung**: `include_cancelled` và `overdue` nhận chuỗi query (`z.stringbool`); `overdue` = chưa Xong và hạn trước `today`; `q` (1–100 ký tự) tìm theo tiêu đề; danh sách trả `today` (ngày VN của máy chủ); chi tiết có `cancelled_by` (người, không email). Chỉ mục cho `q`: chưa cần — lát 10 lọc `contracts.fold(title) LIKE` trong phạm vi tab (chỉ mục người làm/người giao đã thu hẹp); riêng tab «Việc cả công ty» nếu chậm thì mới thêm chỉ mục trigram `contracts.fold(title)` (không thêm lát này).

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-03 (đợt cr196b)

### ADDED company/viec-du-lieu.md
#### Yêu cầu: Dữ liệu việc cách ly theo công ty, đối tác không bao giờ thấy (BR-GV-8, Q1)
Việc, tệp của việc và lịch sử nằm trong gói Hợp đồng (`contracts.tasks`, `task_files`, `task_events`). Mọi nhân viên đang làm trong công ty đọc được mọi việc của công ty mình; công ty khác và đối tác (user ngoài) không thấy gì và không ghi được. Quyền sửa kiểm ở luật và API, không ở RLS.
- Kịch bản: người làm (không phải người giao) và nhân viên không dính tới việc đều thấy mọi việc, tệp, lịch sử của công ty mình [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » người làm (không phải người tạo) và nhân viên không dính tới việc đều thấy mọi việc của công ty mình]
- Kịch bản: công ty khác chỉ thấy việc của mình, không ghi được vào việc của công ty này [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » công ty khác không ghi được vào việc của công ty này]
- Kịch bản: đối tác của chính công ty này không thấy gì ở cả 3 bảng và không ghi được [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » đối tác (user kind=external) của chính công ty này KHÔNG thấy gì ở cả 3 bảng]
- Kịch bản: mọi bảng việc mới được bộ RLS chung kiểm cách ly tenant [test: packages/test-kit/src/rls-suite.ts » ghi chéo]

#### Yêu cầu: Lịch sử thay đổi chỉ thêm, không ai sửa hay xoá (BR-GV-9, D10)
Lịch sử ghi ai, lúc nào, loại thao tác, từng trường cũ → mới. Role ứng dụng không UPDATE, DELETE, TRUNCATE được.
- Kịch bản: nhân viên thêm được dòng lịch sử, còn UPDATE, DELETE, TRUNCATE đều bị từ chối [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » nhân viên thêm được dòng lịch sử]
- Kịch bản: loại lịch sử lạ hoặc thay đổi không phải mảng bị chặn [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » lịch sử: loại lạ hoặc `changes` không phải mảng bị chặn]

#### Yêu cầu: Giới hạn dữ liệu của việc (BR-GV-1)
Tiêu đề 1–200 ký tự, mô tả ≤ 2.000, tối đa 5 tệp, trạng thái Cần làm / Đang làm / Xong / Đã huỷ; Xong có mốc xong, Đã huỷ có người và mốc huỷ.
- Kịch bản: tiêu đề rỗng hoặc quá 200, mô tả quá 2.000, trạng thái lạ bị CHECK chặn [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » tiêu đề rỗng/khoảng trắng hoặc > 200 ký tự]
- Kịch bản: đúng 200 và 2.000 ký tự thì lưu được [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » đúng 200 ký tự tiêu đề và 2.000 ký tự mô tả thì lưu được]
- Kịch bản: Xong thiếu mốc xong hoặc Đã huỷ thiếu người huỷ bị chặn [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » Xong phải có mốc xong]
- Kịch bản: tối đa 5 tệp mỗi việc, ô trùng, tệp trùng, tệp công ty khác đều bị chặn [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » tối đa 5 tệp mỗi việc]
- Kịch bản: tiêu đề, mô tả, tệp ở luật tạo việc cùng giới hạn [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » tiêu đề rỗng hoặc > 200, mô tả > 2.000 ký tự thì từ chối]
- Kịch bản: yêu cầu tạo việc quá 5 tệp hoặc tiêu đề quá 200 bị từ chối ngay ở kiểu dùng chung [test: packages/contracts/src/pack-contracts/work-items.test.ts » tạo việc: cắt khoảng trắng tiêu đề]

#### Yêu cầu: Danh sách và ô số đọc bằng một câu theo chỉ mục (BR-QV-6, CR-151)
Danh sách tải dần 20 việc theo con trỏ (hạn, id); ô số Đang chờ, Trễ hạn, Xong tuần này đếm trên toàn bộ việc của tab.
- Kịch bản: danh sách mặc định theo con trỏ, ô số và Xong tuần này dùng chỉ mục, không sắp xếp lại [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » danh sách mặc định theo con trỏ]
- Kịch bản: con trỏ mã hoá rồi giải mã đúng; con trỏ hỏng hoặc ngày không có thật thì bị từ chối [test: apps/hub-api/src/modules/packs/contracts/domain/work-access.rules.test.ts » mã hoá rồi giải mã ra đúng]
- Kịch bản: «Xong tuần này» tính từ thứ Hai 00:00 giờ Việt Nam [test: apps/hub-api/src/modules/packs/contracts/domain/work-time.rules.test.ts » «Xong tuần này»]
- Kịch bản: việc Xong xếp cuối danh sách, rồi hạn tăng dần, rồi id [test: apps/hub-api/src/modules/packs/contracts/domain/work-access.rules.test.ts » việc Xong xếp CUỐI danh sách]- Kịch bản: tab Tôi đã giao không gồm việc tự giao cho mình [test: apps/hub-api/src/modules/packs/contracts/domain/work-access.rules.test.ts » việc tính là «đã giao» khi người giao là mình]- Kịch bản: query nhận chuỗi, có chip Trễ hạn và ô tìm theo tiêu đề [test: packages/contracts/src/pack-contracts/work-items.test.ts » query là chuỗi]- Kịch bản: danh sách trả ngày hôm nay của máy chủ theo giờ Việt Nam [test: packages/contracts/src/pack-contracts/work-items.test.ts » danh sách trả ngày hôm nay]#### Yêu cầu: Việc không bị xoá (BR-QV-5)Việc bị huỷ thì giữ lại. Role ứng dụng không xoá được; xoá việc còn lịch sử bị FK chặn; tenant-purge chạy bằng chủ bảng vẫn dọn được.- Kịch bản: role ứng dụng xoá việc bị từ chối, chủ bảng xoá việc còn lịch sử bị chặn [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » role ứng dụng xoá việc bị từ chối]- Kịch bản: tenant-purge xoá lịch sử và tệp trước rồi mới xoá việc [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » tenant-purge (chạy bằng chủ bảng, con trước cha) vẫn xoá được]

#### Yêu cầu: Migration chỉ thêm, chạy lại được trên DB đã có dữ liệu
- Kịch bản: không ALTER bảng cũ; chạy lại giữ nguyên số hàng và policy, RLS và lịch sử bất biến vẫn đúng [test: apps/hub-api/src/modules/packs/contracts/work-items-rls.int.test.ts » chỉ thêm: không ALTER/DROP bảng cũ]

#### Yêu cầu: Mức Việc của người dùng lấy từ nhóm quyền, có hiệu lực ngay (BR-NQ-7)
hub-api đọc `admin.company_roles.task_level` mỗi request; `all` là Quản lý mọi việc.
- Kịch bản: DB all → Quản lý mọi việc, assign → Giao việc, own → Việc của mình; giá trị lạ hoặc chưa có nhóm → Việc của mình [test: apps/hub-api/src/modules/packs/contracts/domain/work-access.rules.test.ts » DB all → manage]
- Kịch bản: mức Việc của mình không giao cho người khác; Giao việc trở lên thì được [test: apps/hub-api/src/modules/packs/contracts/domain/work-access.rules.test.ts » mức Việc của mình không giao cho người khác]

#### Yêu cầu: Tạo việc (BR-GV-1…4, B1, B2)
- Kịch bản: mức Giao việc giao cho người khác thì lưu tiêu đề đã cắt khoảng trắng và ghi lịch sử «giao» [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » mức Giao việc giao cho người khác]
- Kịch bản: mức Việc của mình chỉ tạo cho chính mình, người khác bị từ chối [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » mức Việc của mình chỉ tạo cho chính mình]
- Kịch bản: không giao cho người đã nghỉ hoặc không thuộc công ty [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » không giao cho người đã nghỉ]
- Kịch bản: hạn không trước hôm nay, đúng ngày theo giờ Việt Nam quanh nửa đêm [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » hạn không trước hôm nay: hôm nay được]
- Kịch bản: hạn mặc định hôm nay cộng 3 ngày theo giờ Việt Nam [test: apps/hub-api/src/modules/packs/contracts/domain/work-time.rules.test.ts » hạn mặc định]
- Kịch bản: trễ hạn tính theo giờ Việt Nam, hạn hôm nay chưa trễ, Xong và đã huỷ không trễ [test: apps/hub-api/src/modules/packs/contracts/domain/work-time.rules.test.ts » hạn hôm nay chưa trễ]

#### Yêu cầu: Đổi trạng thái (BR-GV-5, BR-GV-6, B3)
Cần làm → Đang làm → Xong; Xong → Đang làm; «Báo xong» thẳng từ Cần làm. Người đổi: người làm, người giao, mức Quản lý mọi việc. Việc đã huỷ không đổi nữa.
- Kịch bản: người làm (không phải người giao) đổi từng bước và lịch sử ghi từng dòng [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » người làm (không phải người giao): Cần làm → Đang làm → Xong]
- Kịch bản: Báo xong thẳng từ Cần làm; Mở lại xoá mốc xong [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » «Báo xong» thẳng từ Cần làm]
- Kịch bản: bước không hợp lệ và việc đã huỷ bị chặn [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » bước không hợp lệ bị chặn]
- Kịch bản: người giao và mức Quản lý mọi việc đổi được; trưởng phòng và người chỉ xem thì không [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » người giao và mức Quản lý mọi việc đổi được]
- Kịch bản: bảng ai đổi được trạng thái, sửa, nhắc, huỷ theo người giao, người làm, trưởng phòng, mức [test: apps/hub-api/src/modules/packs/contracts/domain/work-access.rules.test.ts » ai làm được gì (người làm khác người giao)]

#### Yêu cầu: Sửa việc kiểu Jira có lịch sử cũ → mới (BR-QV-1, BR-QV-2, B4, B7)
- Kịch bản: người giao sửa hạn việc đã Xong, lưu được, lịch sử ghi hạn cũ → mới, việc vẫn Xong [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » người giao sửa hạn việc đã Xong]
- Kịch bản: người giao, người làm, trưởng phòng của người làm, mức Quản lý mọi việc sửa được; người chỉ xem thì không [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » người giao, người làm, trưởng phòng của người làm, mức Quản lý mọi việc sửa được]
- Kịch bản: đổi người làm đưa việc về Cần làm, người làm cũ và mới đều được báo [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » đổi người làm đưa việc về Cần làm]
- Kịch bản: mức Việc của mình chỉ chuyển việc cho chính mình; người nhận phải đang làm [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » mức Việc của mình chỉ chuyển việc cho chính mình]
- Kịch bản: đổi hạn về trước hôm nay bị chặn; giữ hạn đã trễ khi sửa trường khác thì không [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » đổi hạn về trước hôm nay bị chặn]
- Kịch bản: sửa không đổi gì thì báo không đổi; việc đã huỷ không sửa được [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » sửa không đổi gì]
- Kịch bản: tệp thêm lấy ô trống nhỏ nhất, bớt ghi tên, tối đa 5, tệp lạ bị từ chối [test: apps/hub-api/src/modules/packs/contracts/domain/work-plan.rules.test.ts » tệp: thêm lấy ô trống nhỏ nhất]

#### Yêu cầu: Nhắc một hoặc nhiều việc (BR-QV-3, BR-QV-4, B6)
- Kịch bản: trưởng phòng nhắc 3 việc của 3 người, mỗi người một chuông; nhắc lại ngay thì bỏ qua cả 3 [test: apps/hub-api/src/modules/packs/contracts/domain/work-remind-cancel.rules.test.ts » trưởng phòng nhắc 3 việc của 3 người]
- Kịch bản: nhiều việc của cùng một người gộp một chuông, đếm việc trễ hạn [test: apps/hub-api/src/modules/packs/contracts/domain/work-remind-cancel.rules.test.ts » nhiều việc của cùng một người gộp một chuông]
- Kịch bản: đúng 4 giờ thì nhắc được, 3 giờ 59 phút thì chưa [test: apps/hub-api/src/modules/packs/contracts/domain/work-remind-cancel.rules.test.ts » đúng 4 giờ kể từ lần nhắc trước]
- Kịch bản: bỏ qua việc Xong, đã huỷ, không đủ quyền, không tồn tại; id trùng tính một lần [test: apps/hub-api/src/modules/packs/contracts/domain/work-remind-cancel.rules.test.ts » bỏ qua việc Xong, đã huỷ, không đủ quyền]
- Kịch bản: người làm không tự nhắc; việc tự giao cho mình không có chuông [test: apps/hub-api/src/modules/packs/contracts/domain/work-remind-cancel.rules.test.ts » người làm (không phải người giao) không tự nhắc]
- Kịch bản: quá 50 việc một lần bị từ chối [test: apps/hub-api/src/modules/packs/contracts/domain/work-remind-cancel.rules.test.ts » tối đa 50 việc một lần]
- Kịch bản: nhắc một việc bị bỏ qua thì trả đúng mã lỗi [test: apps/hub-api/src/modules/packs/contracts/domain/work-remind-cancel.rules.test.ts » nhắc một việc bị bỏ qua]
- Kịch bản: yêu cầu nhắc 1–50 việc không trùng [test: packages/contracts/src/pack-contracts/work-items.test.ts » nhắc: 1–50 việc]

#### Yêu cầu: Huỷ việc và chuyển việc khi nghỉ việc (BR-QV-5, BR-NG-2)
- Kịch bản: người giao huỷ việc Cần làm hoặc Đang làm, ghi ai và lúc nào, có dòng lịch sử [test: apps/hub-api/src/modules/packs/contracts/domain/work-remind-cancel.rules.test.ts » người giao huỷ việc Cần làm/Đang làm]
- Kịch bản: trưởng phòng và mức Quản lý mọi việc huỷ được; người làm và người chỉ xem thì không [test: apps/hub-api/src/modules/packs/contracts/domain/work-remind-cancel.rules.test.ts » trưởng phòng của người làm và mức Quản lý mọi việc huỷ được]
- Kịch bản: không huỷ việc đã Xong và không huỷ lại việc đã huỷ [test: apps/hub-api/src/modules/packs/contracts/domain/work-remind-cancel.rules.test.ts » không huỷ việc đã Xong]
- Kịch bản: cho nghỉ việc thì lịch sử ghi chuyển người làm, không đổi trạng thái hay hạn [test: apps/hub-api/src/modules/packs/contracts/domain/work-remind-cancel.rules.test.ts » cho nghỉ việc: lịch sử ghi chuyển người làm]

#### Yêu cầu: Nút trên chi tiết việc và tab nào hiện cho ai (Màn 3, BR-GV-8, B5)
- Kịch bản: Cần làm — người làm thấy Bắt đầu làm, Báo xong, Sửa; người giao thêm Nhắc, Huỷ [test: apps/hub-api/src/modules/packs/contracts/domain/work-access.rules.test.ts » Cần làm: người làm thấy Bắt đầu làm]
- Kịch bản: Xong có Mở lại và Sửa, không Nhắc hay Huỷ [test: apps/hub-api/src/modules/packs/contracts/domain/work-access.rules.test.ts » Xong: có Mở lại và Sửa]
- Kịch bản: việc đã huỷ không nút nào; người chỉ xem luôn không nút [test: apps/hub-api/src/modules/packs/contracts/domain/work-access.rules.test.ts » Đã huỷ: không nút nào cho ai]
- Kịch bản: tab Việc được giao mọi người; Tôi đã giao ai từng giao; Việc của phòng trưởng phòng; Việc cả công ty mức Quản lý mọi việc [test: apps/hub-api/src/modules/packs/contracts/domain/work-access.rules.test.ts » Việc được giao: mọi người]
- Kịch bản: mở tab không được phép bị từ chối ở máy chủ [test: apps/hub-api/src/modules/packs/contracts/domain/work-access.rules.test.ts » mở tab không được phép bị từ chối ở máy chủ]

#### Yêu cầu: Kiểu dùng chung cho API và giao diện, không lộ email
- Kịch bản: người trong việc chỉ có id, tên, cờ đã nghỉ; email bị từ chối [test: packages/contracts/src/pack-contracts/work-items.test.ts » người trong việc chỉ có id, tên, cờ đã nghỉ]
- Kịch bản: bản sao domain khớp contracts từng giá trị và mã lỗi [test: apps/hub-api/src/modules/packs/contracts/domain/work-mirror.test.ts » trạng thái, mức, tab, nút, loại lịch sử, trường đổi khớp từng giá trị]

## Việc còn lại
- Lát (10): API (đọc mức Việc bằng `admin.user_area_levels` mỗi request, `isHeadOfAssignee`, `hasEverAssigned`, kiểm tệp, ghi việc + lịch sử + chuông theo `plan*` của lát này, `WORK_STALE` bằng `version`), phân trang theo con trỏ `(done, hạn, id)`, ô số, `today`, `q`, `overdue`, `cancelled_by`.
- Lát (10), BR-NG-1: chuyển việc khi cho nghỉ phải ĐỦ HOẶC KHÔNG GÌ CẢ dù ghi cả `admin` lẫn `contracts` (một giao dịch hoặc bù trừ rõ ràng; có ca int lỗi giữa chừng). `offboardTransferEvent` đã có; nối vào `staff-offboard`; chuông «Bạn nhận lại N việc…» (BR-NG-2).
- Perf, chưa làm (ghi cho lát sau): tab «Việc của phòng» `assignee_id = ANY(thành viên)` chưa có chỉ mục thứ tự riêng (có thể Sort trên tập phòng; đo khi có dữ liệu); ô «Xong tuần này» của tab khác «Tôi đã giao» (phòng, công ty) thiếu chỉ mục `(tenant_id, done_at) WHERE status = 'done'`; chạy lại `packs.secure_table('contracts', 'task_events')` hoặc `'tasks'` sẽ CẤP LẠI UPDATE/DELETE ⇒ mọi migration sau phải `REVOKE` lại ngay sau khi gọi.
- Giữ nguyên: việc đã huỷ không mở lại được (giao diện có hộp xác nhận khi huỷ) — điều phối sẽ báo người dùng.
