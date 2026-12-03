---
id: cr196-b10-tasks-api
lát: cr196-b10-tasks-api
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: cr196-b9-tasks-db (bảng + luật + kiểu), A1 (task_level), A10 (cho nghỉ việc)
---
## Plan (ngắn)
Đợt B, lát (10): **API máy chủ «Việc»** trên bảng, luật thuần và kiểu của lát 9. Không giao diện (lát 11, 12), không migration, không đổi luật/kiểu đã chốt.
Nguồn nghiệp vụ: `docs/specs/CR-196/nghiep-vu.md` (Màn 3, BR-GV-1…9, BR-QV-1…6, BR-NG-1/2, Bảng quyền, Thông báo, B1–B8). Đầu ra lát 9: `docs/specs/cr196-b9-tasks-db/tasks.md`.

**Quyền đọc MỖI REQUEST từ DB (BR-NQ-7), không từ token.** Gói contracts không đọc `admin.*` (D-06) nên kit thêm `workDirectoryOf(db)` (`packs/kit/adapters/work-directory.ts`): MỘT câu gộp mức Việc (`admin.user_area_levels`), người xem có là trưởng phòng không, tên + cờ «đã nghỉ» của các người cần hiện, thành viên các phòng mình làm trưởng, thành viên một phòng (lọc). Không cache.

## Làm
| # | Việc | File |
|---|---|---|
| 1 | Đọc hộ quyền/người một câu (kit) | `packs/kit/adapters/work-directory.ts`, `kit/public.ts` |
| 2 | Cổng repo + SQL: danh sách một câu theo chỉ mục (keyset `(done, hạn, id)`), ô số một câu, chi tiết một câu (việc + tệp + lịch sử), ghi theo tập | `contracts/application/work.ports.ts`, `contracts/adapters/work.repo.ts` |
| 3 | Use case: viewer/tabs, list, detail, create, update, status, cancel, remind (1 và nhiều); khoá hàng `FOR UPDATE`, luật thuần `plan*`, việc + tệp + lịch sử + chuông CÙNG một tx | `contracts/application/work.usecase.ts` |
| 4 | Dựng phản hồi (đúng kiểu `WorkSchema`/`WorkDetailSchema`) + câu chuông (loại `work.*`, bấm mở `/contracts/approvals?task=<id>`) | `contracts/application/work.present.ts`, `work.bells.ts` |
| 5 | Route `/pack/contracts/work-items…` + nối vào `packs.mount.ts` | `contracts/adapters/work.routes.ts`, `contracts/work.mount.ts` |
| 6 | Cho nghỉ việc: cổng `workContributor` (kind `task`) vào `OFFBOARD_CONTRIBUTORS` | `staff-offboard/offboard.contributors.ts` |
| 7 | Test int (DB thật qua evotest) + dây nối dùng chung | `contracts/work-api.int.test.ts`, `work-api-list.int.test.ts`, `contracts/testing/work-world.ts`, `staff-offboard/offboard-work.int.test.ts` |

Route: `GET /work-items/viewer` · `GET /work-items?tab=…` · `GET /work-items/:id` · `POST /work-items` (201) · `PATCH /work-items/:id` · `POST /work-items/:id/status` · `POST /work-items/:id/cancel` · `POST /work-items/:id/remind` · `POST /work-items/remind` (≤ 50).

## Không làm / Chạm
- Không giao diện, không migration, không đổi kiểu/luật lát 9.
- Chạm ngoài chính: `staff-offboard/offboard.int.test.ts`, `offboard-links.int.test.ts` (chỉ thêm dòng `task: 0` vào mảng `moved` / `items` kỳ vọng — hệ quả trực tiếp của cổng mới; điều phối đã soát).
- Tải tệp lên FileBox cho việc (endpoint nhận byte): chưa làm (xem «Việc còn lại»). API chỉ gắn/gỡ tệp ĐÃ CÓ trong `contracts.files` của công ty qua `file_ids`.

## Test tối thiểu
- int (evotest): `work-api.int.test.ts`, `work-api-list.int.test.ts`, `offboard-work.int.test.ts` + int có sẵn `offboard.int.test.ts`, `offboard-links.int.test.ts`.
- Perf (đo bằng đếm câu SQL nghiệp vụ trong test, không tính `set_config` của tx): danh sách trang đầu 4 (quyền, danh sách, ô số, tên), trang sau 3; nhắc nhiều việc 5 câu KHÔNG đổi khi nhắc 3 hay 30 việc.

## Quyết định trong lúc làm
1. **Mount `/pack/contracts/work-items`**, không dùng `packGuard(read)`: mức Việc là khu vực riêng (BR-NQ-7), người có mức Hợp đồng «Không» vẫn dùng Việc. Cổng: không phải đối tác (403 `PACK_FORBIDDEN`) + gói đang bật cho công ty (403 `PACK_DISABLED`). Đối tác còn bị chặn ở tường lửa `externalFirewall` (mặt `/pack/contracts` không mở) và RLS (lát 9).
2. **404 = `WORK_NOT_FOUND`** (mã có sẵn trong `WORK_ERRORS`, trạng thái 404 như `NOT_FOUND` của gói) cho việc không có / công ty khác / sai id.
3. **Người đã nghỉ (hoặc không thuộc công ty) mở API ⇒ 403 `WORK_FORBIDDEN`** ở mọi endpoint (BR-GV-8 «nhân viên đang làm»).
4. **Thứ tự lỗi khi sửa/đổi trạng thái/huỷ:** luật thuần trước (quyền → đã huỷ → hợp lệ), RỒI mới `WORK_STALE`. Người không đủ quyền luôn nhận 403, không lộ việc đã đổi.
5. **«Trưởng phòng của người làm» = trưởng phòng mà người làm là thành viên trực tiếp** (`admin.group_members`); không đệ quy lên phòng cha. Trưởng nhiều phòng ⇒ gộp. Một câu kit trả mọi thành viên các phòng mình trưởng; so `assigneeId`.
6. **Ô số = toàn tab (kèm bộ lọc người làm/phòng) nhưng KHÔNG theo `status`/`overdue`/`q`**, không tính việc đã huỷ; chỉ có ở trang đầu (không `cursor`).
7. **Tab «Việc của phòng»** = `assignee_id = ANY(thành viên các phòng mình trưởng)`; «Việc cả công ty» + `department_id` = thành viên phòng đó. Phòng rỗng ⇒ danh sách rỗng.
8. **Mở tab «Tôi đã giao»** kiểm `hasEverAssigned` trong tx (một câu, chỉ khi tab = given); các tab khác không cần câu này.
9. **Sau khi ghi trả `WorkDetail`** (đọc lại trong tx mới + tra tên một câu). Mỗi ghi = 1 câu quyền + tx (khoá, ghi, lịch sử, chuông) + 1 tx đọc lại + 1 câu tên. Giữ 2 lần đọc quyền (trước ghi để quyết, sau ghi để dựng nút) thay vì giữ khoá qua câu hub.
10. **Chuông** (nguồn `contracts`, kind `work.assigned|edited|reassigned|reminded|done|cancelled`): câu tiếng Việt cố định như các chuông hiện có; dữ liệu cấu trúc `data.task_id(s)` để giao diện/email dịch sau. Người tự thao tác không nhận chuông của chính mình. `dedup_key` theo `(việc, version)` nên gửi lại không nhân đôi. Đổi người làm: người mới nhận «… giao bạn: …», người cũ nhận «Việc … đã chuyển cho B» (nghiệp vụ ghi một câu cho cả hai; tách để câu đúng với từng người). Sửa chỉ tệp ⇒ không chuông.
11. **Nhắc:** một việc bị bỏ qua ⇒ lỗi (`WORK_REMIND_REJECTED`/`WORK_FORBIDDEN`/`WORK_NOT_FOUND`); nhiều việc ⇒ trả `skipped`. Một chuông gộp mỗi người làm «Bạn được nhắc N việc[, M việc đã trễ hạn]», nội dung liệt kê ≤ 5 tiêu đề. Khoá hàng theo thứ tự `id` (tránh khoá chéo), kiểm 4 giờ trong khoá.
12. **Cho nghỉ việc:** `workContributor` chạy trong giao dịch chung của dịch vụ (cùng tx hub, đổi role gói trong tx) ⇒ lỗi ở cổng khác sau đó rollback cả việc đã chuyển. Một câu quét + một câu chuyển (đổi người làm + `version + 1` + dòng lịch sử `offboard` cùng câu). Chỉ Cần làm/Đang làm; việc Xong/đã huỷ ở lại tên người nghỉ. Không chặn nào. Chuông gộp «Bạn nhận lại N việc và M hợp đồng…» vẫn do dịch vụ bắn MỘT lần (đã cộng `review_step` + `task`).
13. **`dedup_key` chuông nhắc** gồm id việc đầu tiên để hai lần nhắc cùng mili-giây (test đồng hồ cố định) không nuốt nhau.
14. **Hạn mặc định/«hôm nay»** lấy `now` tiêm vào use case (`vnToday` của lát 9); route dùng `new Date()`.
15. **Tệp đính kèm: chỉ gắn được tệp do CHÍNH người gắn tải lên** (`contracts.files.created_by = người gắn`), sau soát Opus. Lý do: `knownFiles` chỉ kiểm cùng công ty cho phép người mức Hợp đồng «Không» gắn tệp của hợp đồng mật rồi mọi nhân viên thấy tên/loại/cỡ. Chọn cách đơn giản hơn kiểm quyền đọc hợp đồng chứa tệp (đòi join nhiều bảng + luật thấy M1). Tệp ĐÃ gắn giữ nguyên khi người khác sửa việc (chỉ kiểm tệp MỚI thêm). Endpoint tải tệp cho việc (lát 11) phải ghi `created_by` = người tải. Int: «tệp hợp đồng mình không xem được ⇒ bị từ chối» (đỏ trước, rồi sửa).
16. **Chi tiết việc kiểm người xem TRƯỚC khi đọc việc** (một câu quyền, rồi đọc việc, rồi một câu tên): người đã nghỉ luôn 403 kể cả id không tồn tại (không lộ id). Chi tiết = 3 câu.
17. **Chuông nhận lại việc khi cho nghỉ việc: CÓ, do dịch vụ `staff-offboard` bắn MỘT chuông gộp** (`#bell` cộng `review_step` + `task` rồi «Bạn nhận lại N việc và M hợp đồng…»); `workContributor` chủ ý KHÔNG tự bắn chuông (tránh 2 chuông). Đã có khẳng định trong `offboard-work.int.test.ts` (một chuông, «3 việc»).

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-03 (đợt cr196b)

### ADDED company/viec-api.md
#### Yêu cầu: Quyền đọc mỗi request từ DB, có hiệu lực ngay (BR-NQ-7, BR-GV-3, BR-GV-8)
Mức Việc, trưởng phòng, người đang làm lấy từ DB mỗi request qua một câu của kit (`workDirectoryOf`), không từ token. Đổi nhóm có hiệu lực từ thao tác kế tiếp. Người đã nghỉ bị từ chối; việc công ty khác ⇒ 404; đối tác bị chặn.
- Kịch bản: đổi nhóm có hiệu lực ngay, token cũ vẫn dùng [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » đổi nhóm có hiệu lực ngay]
- Kịch bản: người đã nghỉ không xem, không ghi được, việc công ty khác ⇒ 404 [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » người đã nghỉ không xem, không ghi được (403)]
- Kịch bản: đối tác bị chặn ở route và tường lửa, nhân viên đi qua [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » đối tác (user ngoài) bị chặn ở route]

#### Yêu cầu: Tạo việc (Giao việc / Việc của mình)
Mức Giao việc giao cho bất kỳ nhân viên đang làm; mức Việc của mình chỉ cho chính mình. Lưu việc + lịch sử «giao» + chuông cho người làm (người tự giao không có chuông). Từ chối thì không ghi gì.
- Kịch bản: giao việc ghi lịch sử và gửi chuông đúng người [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » mức Giao việc giao người khác: lưu, lịch sử created]
- Kịch bản: tự giao cho mình không có chuông [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » tự giao cho mình: không có chuông của chính mình]
- Kịch bản: mức Việc của mình chỉ giao cho chính mình [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » mức Việc của mình chỉ giao cho chính mình]
- Kịch bản: người nghỉ, công ty khác, hạn quá khứ, tệp công ty khác bị từ chối, không ghi gì [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » người đã nghỉ, người công ty khác, hạn quá khứ]
- Kịch bản: tạo qua route trả 201 đúng kiểu, khoá lạ 400, không có 404, mức Việc của mình giao người khác 403 [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » tạo qua route: 201 đúng kiểu]

#### Yêu cầu: Đổi trạng thái việc (BR-GV-5, GV-6)
Người làm, người giao, mức Quản lý mọi việc đổi được; trưởng phòng và người chỉ xem thì không. Mỗi bước có một dòng lịch sử; Báo xong gửi chuông cho người giao; `version` cũ ⇒ `WORK_STALE`.
- Kịch bản: người làm không phải người giao đổi từng bước, chuông xong tới người giao [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » người làm (không phải người giao) Bắt đầu làm rồi Báo xong]
- Kịch bản: người không dính tới việc và trưởng phòng bị từ chối, Quản lý mọi việc đổi được, Mở lại xoá mốc xong [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » người không dính tới việc và trưởng phòng không đổi trạng thái]
- Kịch bản: version cũ bị từ chối, không ghi lịch sử [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » version cũ ⇒ WORK_STALE, không ghi lịch sử]

#### Yêu cầu: Sửa việc kiểu Jira có lịch sử cũ → mới (BR-QV-1, QV-2)
Người giao, người làm, trưởng phòng của người làm, mức Quản lý mọi việc sửa được (kể cả việc Xong). Lịch sử ghi từng trường cũ → mới; đổi người làm đưa việc về Cần làm, người mới và người cũ đều có chuông, người sửa không nhận; tệp gắn/gỡ tối đa 5, tệp công ty khác bị từ chối.
- Kịch bản: người giao sửa hạn việc đã Xong, lịch sử cũ → mới [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » người giao sửa hạn việc đã Xong]
- Kịch bản: đổi người làm về Cần làm, chuông người mới và cũ [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » đổi người làm ⇒ về Cần làm]
- Kịch bản: trưởng phòng sửa được, người ngoài không, mức Việc của mình chỉ chuyển cho mình [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » trưởng phòng của người làm sửa được]
- Kịch bản: không đổi gì, version cũ, hạn quá khứ bị từ chối và không ghi gì [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » không đổi gì ⇒ WORK_NO_CHANGE]
- Kịch bản: tệp hợp đồng mình không xem được (tệp của người khác tải) bị từ chối [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » tệp hợp đồng mình không xem được ⇒ bị từ chối]
- Kịch bản: tệp lấy ô trống nhỏ nhất, gỡ ghi tên, tệp công ty khác bị từ chối [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » tệp: gắn lấy ô trống nhỏ nhất]

#### Yêu cầu: Huỷ việc (BR-QV-5)
Người giao, trưởng phòng của người làm, mức Quản lý mọi việc huỷ Cần làm / Đang làm; người làm thì không. Ghi ai, lúc nào, lịch sử, chuông cho người làm; việc đã huỷ không đổi nữa.
- Kịch bản: người giao huỷ, người làm nhận chuông, việc đã huỷ không đổi nữa [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » người giao huỷ: ghi ai, lúc nào, lịch sử, chuông tới người làm]
- Kịch bản: trưởng phòng và Quản lý mọi việc huỷ được, việc Xong không huỷ [test: apps/hub-api/src/modules/packs/contracts/work-api.int.test.ts » trưởng phòng và Quản lý mọi việc huỷ được]
- Kịch bản: việc đã huỷ ẩn mặc định, hiện khi chọn, chi tiết có người huỷ [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » việc đã huỷ ẩn mặc định]

#### Yêu cầu: Tab nào hiện cho ai, mở tab bị kiểm ở máy chủ (Màn 3)
- Kịch bản: Việc được giao cho mọi người, Tôi đã giao cho ai từng giao cho người khác, Việc của phòng cho trưởng phòng, Việc cả công ty cho Quản lý mọi việc [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » Việc được giao: mọi người]
- Kịch bản: mở tab không được phép và người đã nghỉ bị từ chối ở máy chủ [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » mở tab không được phép bị từ chối ở máy chủ]

#### Yêu cầu: Danh sách theo con trỏ, ô số khớp, lọc (BR-QV-6, CR-151)
Danh sách 20 dòng theo `(done, hạn, id)`, không trùng không sót; ô số toàn tab ở trang đầu; một câu danh sách + một câu ô số.
- Kịch bản: 45 việc chia 3 trang 20/20/5, không trùng, không sót, đúng thứ tự [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » 45 việc: 3 trang 20/20/5]
- Kịch bản: ô số trang đầu khớp SQL độc lập, trang sau không có ô số [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » ô số trang đầu khớp SQL độc lập]
- Kịch bản: số câu SQL cố định [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » số câu SQL cố định: trang đầu 4]
- Kịch bản: con trỏ hỏng bị từ chối [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » con trỏ hỏng ⇒ VALIDATION]
- Kịch bản: Tôi đã giao không gồm việc tự giao, ô số khớp, lọc người làm [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » Tôi đã giao KHÔNG gồm việc tự giao cho mình]
- Kịch bản: Việc của phòng chỉ có việc của thành viên các phòng mình làm trưởng [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » Việc của phòng: việc của thành viên]
- Kịch bản: Việc cả công ty, lọc phòng, trạng thái, Trễ hạn, tìm theo tiêu đề không dấu [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » Việc cả công ty (Quản lý mọi việc): mọi việc]

#### Yêu cầu: Nhắc một hoặc nhiều việc (BR-QV-3, QV-4)
Mỗi việc tối đa một lần mỗi 4 giờ (đúng 4 giờ thì được), tối đa 50 việc, bỏ Xong / đã huỷ / vừa nhắc / không đủ quyền; mỗi người làm một chuông gộp; số câu SQL cố định.
- Kịch bản: một việc, 4 giờ, người làm không tự nhắc, không có việc [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » một việc: người giao nhắc được]
- Kịch bản: trưởng phòng nhắc việc của hai người, mỗi người một chuông gộp, nhắc lại ngay bỏ qua hết [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » nhiều việc: trưởng phòng nhắc việc của K và L]
- Kịch bản: bỏ qua việc Xong, việc tự giao không có chuông [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » bỏ qua việc Xong và đã huỷ]
- Kịch bản: quá 50 việc bị từ chối, số câu SQL không đổi theo số việc [test: apps/hub-api/src/modules/packs/contracts/work-api-list.int.test.ts » quá 50 việc một lần bị từ chối]

#### Yêu cầu: Cho nghỉ việc chuyển việc dở, đủ hoặc không gì cả (BR-NG-1, BR-NG-2)
Việc Cần làm / Đang làm của người nghỉ sang người nhận trong cùng giao dịch với hợp đồng và bước duyệt; giữ trạng thái và hạn; lịch sử «Chuyển từ A sang B (nghỉ việc)»; việc Xong / đã huỷ ở lại; việc người nghỉ đã giao vẫn chạy, hiện «A (đã nghỉ)»; một chuông gộp. Lỗi giữa chừng thì không chuyển gì.
- Kịch bản: xem trước đếm đúng việc dở [test: apps/hub-api/src/modules/staff-offboard/offboard-work.int.test.ts » xem trước đếm đúng việc dở]
- Kịch bản: lỗi ở phần khác sau khi đã chuyển việc thì không chuyển gì [test: apps/hub-api/src/modules/staff-offboard/offboard-work.int.test.ts » lỗi ở phần khác sau khi đã chuyển việc]
- Kịch bản: chuyển đủ, giữ trạng thái và hạn, lịch sử, một chuông gộp [test: apps/hub-api/src/modules/staff-offboard/offboard-work.int.test.ts » chuyển đủ: giữ trạng thái và hạn]
- Kịch bản: người nghỉ hiện cờ đã nghỉ với người trong công ty [test: apps/hub-api/src/modules/staff-offboard/offboard-work.int.test.ts » người nghỉ hiện cờ «đã nghỉ»]
- Kịch bản: cổng việc không phá các phần cũ của cho nghỉ việc [test: apps/hub-api/src/modules/staff-offboard/offboard.int.test.ts » xem trước: đếm HĐ + bước duyệt]

## Việc còn lại
- **Tải tệp lên cho việc**: chưa có endpoint nhận byte (FileBox) tạo hàng `contracts.files` (với `created_by` = người tải) cho việc; hiện API chỉ gắn/gỡ tệp do chính người gắn đã tải qua `file_ids` (quyết định 15). Lát giao diện (11/12) cần endpoint này (khuôn `contract-files.routes.ts`/`sign-upload`) hoặc dùng lại luồng tải tệp hiện có — điều phối chốt.
- **Link chuông** `/contracts/approvals?task=<id>`: giao diện (lát 11/12) phải mở khung chi tiết theo tham số `task`; nếu chọn đường dẫn khác, đổi `WORK_BELL_LINK` ở `work.present.ts`.
- **Chuông «Nhóm quyền của mình đổi»** (bảng Thông báo) không thuộc API việc: thuộc phần nhóm quyền (A).
- Perf chưa đo trên dữ liệu lớn: tab «Việc của phòng» (`assignee_id = ANY(thành viên)` chưa có chỉ mục thứ tự riêng), ô «Xong tuần này» của tab phòng/công ty (thiếu chỉ mục `(tenant_id, done_at) WHERE status = 'done'`); `q` dùng `contracts.fold(title) LIKE` trong phạm vi tab (chỉ mục trigram chỉ thêm nếu tab «cả công ty» chậm). Ghi cho lát sau (cần migration, điều phối giao số).
