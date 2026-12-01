# Sổ Hợp Tác · Đối tác và điểm uy tín

Cập nhật: 2026-10-27 · Gộp từ: HD8/U1/U2/U3 (CR-097, 097a), V2-E/V2-I/V2-L, REP-v3, REP-v3-ui, MS-impact (CR-101b).

## 1. Hai engine điểm, chọn bằng cờ `REPUTATION_ENGINE`
Env đọc **mỗi yêu cầu** (đổi không cần dựng lại module). `v2e` ⇒ engine V2-E (BA v2.0 §5.1); vắng/lạ ⇒ `hd8` (fail-closed). Cờ quyết định **toàn bộ** hành vi bên dưới. Mặc định khi merge: `hd8`. Trạng thái prod: xem "Chưa rõ".
Code chung: `H/rep-current.mount.ts` (`supplierScores`, `scoreOf` cho gợi ý V2-C, `switchPreview`), `H/domain/rep-current.rules.ts`. `GET /reputation/config` trả `engine`. Điểm hiện hành đọc cùng một nguồn cho: bảng đối tác, `supplierScores`, gợi ý đối tác, Tổng quan TQ-04.

### 1a. HD8 (cờ tắt, mặc định)
- 2 vai (Khách hàng, Nhà cung cấp); bên trả hoa hồng tính như Khách hàng. Ngưỡng mặc định TỐT ≥ 80 / KHÁ ≥ 60, `min_events` = 3, tăng trọng số gần đây (`recency_boost`, 3 tháng; "recency ×2"). Cấu hình: `PUT /scoring/:role`, xem trước `POST /scoring/:role/preview`, lịch sử `GET /scoring/:role/history`.
- Chỉnh tay ±10 (`POST /partner-events` `manual_adjust`, lý do bắt buộc) **còn**. `PUT /partners/ratings` ⇒ 410 (HD8 không còn chấm tay). V2-E ghi (`/reputation` ratings, jobs, config) ⇒ 410. Vòng chốt tháng không chốt.
- Dưới `min_events` có việc: điểm tạm "MỚI · tạm tính"; 0 việc: "– · Chưa đủ dữ liệu".
- Code: `H/domain/scoring*.rules.ts`, `H/adapters/partners.routes.ts`, `partners-data.repo.ts`, `W/features/partners/**` (U3), `W/features/settings/components/ScoringPane.tsx`.

### 1b. V2-E (cờ `v2e`)
- Điểm theo **vai × nhóm SP** (service, goods, referral; vai gồm Khách, NCC, **Bên trả hoa hồng riêng**). Mức TỐT ≥ 85 / KHÁ ≥ 70. Độ cũ bậc thang 100/50/20% (24/12/12 tháng). Sao 20% (≤ 50%; lệch > 25 bắt lý do; trung bình lượt mới nhất mỗi người). Tự thêm ≤ 8 tiêu chí/ô. Loại việc. **Chốt hằng tháng** (`score_locks`, vòng nền `rep-lock-sweep`). Lịch sử điểm theo tháng từ `score_locks`.
- `PUT /scoring/:role` ⇒ 410 `SCORING_READ_ONLY`; `POST /partner-events` `manual_adjust` ⇒ 410 `ADJUST_REMOVED` (bỏ ±10; sổ HD7 `ledger` chỉ đọc). `PUT /partners/ratings` ⇒ 410 ở cả hai engine.
- API `/reputation/*` (`H/adapters/reputation.routes.ts`): `partners`, `partner`, `mine`, `history`, `ratings` (GET/POST), `jobs`, `config` (+ `config/preview`, `config/cells/:group/:role`, `config/settings`, `config/job-types`), `attention`, `switch-preview`. Ghi cần `write`.
- Mức `new` (chưa đủ việc) ⇒ band null ở gợi ý. Nhãn MỚI · tạm tính (< 3 việc) giữ.
- UI theo cờ (`useEngine` đọc `config.engine`; lỗi tải ⇒ `hd8`): Đối tác đọc `/reputation/partners`; chi tiết: bảng Góp + các bước ra điểm + biểu đồ 3/6/12 tháng có đường TỐT 85 / KHÁ 70 + tab sao. Cài đặt › Điểm uy tín = **5 ô nhóm × vai × 3 tab** (Tiêu chí · Thời gian · Loại việc) + Mức & đánh giá + thử tính (`ScoringV2EPane`, lưu riêng từng phần; chấm cam mục đã đổi). Ẩn cấu hình HD8 và ±10.
- Code: `H/domain/rep-*.rules.ts`, `H/adapters/rep.sql.ts`, `rep.repo.ts`, `H/application/reputation*.usecase.ts`, `W/features/partners/**` (`*V2E`, `rep-*`), `W/features/settings/components/{ScoringV2EPane,RepPane,CritTab,TimeTab,TypesTab,ScoringHistory}.tsx`; locale `rep3.*.json`.

## 2. Cờ đỏ (U2, giữ ở cả hai engine)
- Hai loại sự kiện nghiêm trọng `no_delivery`, `fraud` (migration 0052). **Tách khỏi điểm**: không tính vào `counted`/điểm/mức. Cờ cấp đối tác = còn dòng nghiêm trọng chưa huỷ trong 12 tháng (≡ `window_months` mặc định), cộng mọi vai; hiện bất kể `min_events`.
- Ghi: `POST /partner-events` `type=no_delivery|fraud`, quyền `write`, `note` bắt buộc (422 `SEVERE_REASON`). Gỡ: `POST /partner-events/:id/void` chỉ `admin` (403 `PACK_FORBIDDEN`), `reason` bắt buộc; vết `partner_event_voids` + nhật ký `event_voided`.
- V2-E: `GET /reputation/partners` thêm `red_flag`/`red_flags[{type,n}]` (câu riêng chạy song song, chỉ mục `partner_events_severe_idx`). Chi tiết `/partner` chưa gắn cờ (UI lấy từ dòng bảng).
- Code: `H/domain/scoring-agg.rules.ts`, `H/domain/scoring.rules.ts` (`SEVERE_TYPES`), `W/features/partners/**` (FlagPanel).

## 3. Tổng quan TQ-04 và nguồn "Đánh giá đối tác"
- `GET /reputation/attention` (V2-E): CHÚ Ý ∨ cờ đỏ ∨ giảm ≥ 3 điểm so với điểm vai đã chốt (tháng hiện tại − 3) trong `score_locks`; cờ đỏ lên đầu. HD8: khối "Cần chú ý" cũ.
- Nguồn Cần xử lý "Đánh giá đối tác" (`rating` sau HĐ, `rating_quarter` sau quý; `ratingSources` trong `H/adapters/todo.repo.ts`) chỉ bật khi `v2e`; `hd8` tắt.

## 4. Xem trước chuyển engine
`GET /reputation/switch-preview` (chỉ quản lý `admin`; chạy được ở cả hai trạng thái cờ; **không ghi**): so HD8 hiện hành với V2-E ⇒ `{engine,total,changed,partners,moves,items}` ("N đối tác đổi mức"). Bên trả hoa hồng V2-E so với Khách HD8; HD8 chưa đủ việc ⇒ `new`. UI: chỉ `owner` thấy ở đầu Điểm uy tín (`SwitchPreview.tsx`); ghi chú bật `REPUTATION_ENGINE` là việc quản trị hệ thống. Quy trình: gọi preview trên prod, báo người dùng `changed`/`partners` **trước** khi đặt cờ.

## 5. Điểm trong luồng mốc
Xem trước/lưu delta điểm khi xác nhận mốc: `mot-moc-kho-cong-no.md` §5.

## Chưa rõ
1. Giá trị `REPUTATION_ENGINE` đang đặt trên prod, và đã có ai chạy `switch-preview` trên prod chưa: REP-v3 ghi việc điều phối còn mở.
2. Ngưỡng perf `GET /reputation/partners` 100 ms (1.000 đối tác × 3 vai) **chưa đạt** ngay cả trước REP-v3: đo 106,3 → 100,7/103,5 ms; nợ có sẵn (câu "gom việc" p95 72–74 ms).
3. E2E cũ HD8 (`v2i-partners`, `v2l-settings`, `overview`) chưa chạy lại sau thay đổi cờ (chờ e2e cuối đợt).
4. Chi tiết `/partner` (V2-E) chưa kèm cờ đỏ.

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d2) — lát: cr146b-sign-per-flow, cr152c-kinds-score, cr151d-list-paging, cr151e-partners-paging

#### Yêu cầu: Cấu hình bên nhận nằm trong quy trình «Nhận HĐ từ đối tác» (nguồn: cr146b-sign-per-flow)
Ngưỡng «Quan trọng»/«Rất quan trọng» (triệu đồng) và người phụ trách hợp đồng nhận lưu ở `trigger.params` của quy trình Nhận HĐ đang bật đầu tiên; người ký bên nhận («Ký cùng lúc») là «Người ký phía công ty» của bước Ký trong quy trình đó, chưa có bước Ký ⇒ 422 `NO_SIGN_NODE` «Quy trình Nhận HĐ chưa có bước Ký». Gỡ `contracts.partner_settings` (pack-contracts 0111), thêm hàm hub 0143.
- Kịch bản: khi công ty có quy trình Nhận HĐ thì ngưỡng, người phụ trách, người ký đọc từ quy trình đó; công ty khác không đọc được [test: apps/hub-api/src/modules/packs/contracts/adapters/receive-flow.int.test.ts » CR-146b · receiveFlowOf]

#### Yêu cầu: Điểm uy tín V2-E có thêm nhóm Nhượng quyền và Hợp tác (nguồn: cr152c-kinds-score)
Ngoài service/goods/referral, V2-E có nhóm `franchise` «Nhượng quyền» (vai Bên nhận quyền, Bên nhượng quyền) và `cooperation` «Hợp tác» (vai Đối tác hợp tác, CHỈ HĐ có chia tiền; không chia ⇒ không tính như HĐ nguyên tắc). Cài đặt › Điểm uy tín có thêm 3 ô (Tiêu chí · Thời gian · Loại việc, tự thêm ≤ 8 tiêu chí). Tiêu chí mặc định «Báo cáo doanh thu / đối soát đúng hạn», «Trả phí / phần chia đúng hạn». Điểm hiện hành đọc cùng một nguồn cho bảng đối tác, gợi ý và Tổng quan.
- Kịch bản: khi có 8 ô thì mặc định hợp lệ với hai tiêu chí tổng 100 [test: apps/hub-api/src/modules/packs/contracts/domain/rep-kinds.rules.test.ts » 8 ô: 6–7 Nhượng quyền, 8 Hợp tác, mặc định hợp lệ, hai tiêu chí tổng 100]
- Kịch bản: khi HĐ Nhượng quyền hoặc Hợp tác có chia vào DONE thì ô và vai đối tác đúng chiều tiền, không chia thì không ô không vai, tenant khác không thấy [test: apps/hub-api/src/modules/packs/contracts/kinds-score.int.test.ts » Hợp tác có chia: đối soát đúng hạn + trễ lỗi đối tác ⇒ điểm, «không chia» không vai, không ô, tenant khác không thấy]

#### Yêu cầu: Xác nhận mốc kỳ tính điểm đúng hạn hay trễ (nguồn: cr152c-kinds-score)
Mốc kỳ đã xác nhận là nguồn điểm: báo cáo doanh thu / đối soát ⇒ `m:report`, thu-trả phí ⇒ `m:payment`. Đúng hạn ⇒ 100; trễ lỗi đối tác trừ 2 điểm mỗi ngày; trễ lỗi mình không trừ. Bên nhận quyền: mốc của đối tác; Hợp tác: «Đối soát» do mình ghi vẫn tính cho đối tác; mình báo cáo / mình trả phí (đối tác là bên nhượng quyền) chỉ đếm giao dịch. Hộp xác nhận mốc hiện tiêu chí và điểm trước → sau theo cùng luật.
- Kịch bản: khi báo cáo đúng hạn thì 100, trễ lỗi đối tác thì trừ theo ngày, lỗi mình thì không trừ [test: apps/hub-api/src/modules/packs/contracts/domain/rep-kinds.rules.test.ts » đúng hạn ⇒ điểm việc 100, trễ lỗi đối tác ⇒ trừ 2 điểm/ngày, trễ lỗi mình ⇒ không trừ]
- Kịch bản: khi mốc do đối tác hoặc do mình ghi thì nguồn điểm đúng vai [test: apps/hub-api/src/modules/packs/contracts/domain/rep-kinds.rules.test.ts » Hợp tác: Đối soát do mình ghi vẫn tính cho đối tác (ô 8), mốc không phải mốc kỳ thì không]
- Kịch bản: khi người được giao (khác người tạo) xác nhận báo cáo đúng hạn và phí trễ lỗi đối tác thì Bên nhận quyền được 96, mình nhận quyền thì chưa có điểm [test: apps/hub-api/src/modules/packs/contracts/kinds-score.int.test.ts » Nhượng quyền (mình nhượng quyền): đối tác = Bên nhận quyền, báo cáo đúng hạn + phí trễ lỗi đối tác ⇒ 96, mình nhận quyền ⇒ chưa có điểm]

#### Yêu cầu: HD8 tính hai vai cho hai loại mới (nguồn: cr152c-kinds-score)
Khi cờ `hd8` (mặc định): bên trả tiền cho mình (bên nhận quyền, đối tác hợp tác chuyển phần chia) tính như Khách hàng; mình trả tiền cho đối tác (bên nhượng quyền) tính như Nhà cung cấp.
- Kịch bản: khi đối tác trả mình thì Khách hàng, mình trả thì Nhà cung cấp [test: apps/hub-api/src/modules/packs/contracts/domain/rep-kinds.rules.test.ts » bên nhận quyền, đối tác hợp tác, bên trả hoa hồng ⇒ Khách hàng, bên nhượng quyền ⇒ Nhà cung cấp]

#### Yêu cầu: Tab «Hợp đồng» của đối tác tải dần ở máy chủ (nguồn: cr151d-list-paging)
- Kịch bản: khi xem trang 2 hợp đồng của đối tác thì mới cập nhật trước, không trùng, hết trang thì ít hơn limit, công ty khác không thấy [test: apps/hub-api/src/modules/packs/contracts/partner-contracts-paging.int.test.ts » trang 2 đúng thứ tự (mới cập nhật trước), không trùng trang 1, hết trang < limit]
- Kịch bản: khi xin quá 200 dòng hoặc offset âm thì bị từ chối [test: packages/contracts/src/pack-contracts/partner-roles.test.ts » trần 200: limit 201 lỗi, limit 200 đạt, offset âm lỗi]

#### Yêu cầu: Danh sách Đối tác phân trang ở máy chủ cho cả hai engine (nguồn: cr151e-partners-paging)
- Kịch bản: khi xem trang 2 thì ra đúng các đối tác kế tiếp không trùng trang 1, có total và next_offset, người đọc khác người tạo HĐ vẫn thấy [test: apps/hub-api/src/modules/packs/contracts/partners-page.int.test.ts » trang 2 đúng: total, next_offset, không trùng, quá cuối rỗng, người đọc khác người tạo (N2)]
- Kịch bản: khi xem một trang thì điểm từng vai bằng điểm engine tính toàn bộ, ở cả HD8 và V2-E [test: apps/hub-api/src/modules/packs/contracts/partners-page.int.test.ts » điểm trên trang = điểm engine tính toàn bộ (cùng dữ liệu, cùng nguồn)]
- Kịch bản: khi sắp theo điểm thì tăng dần theo điểm thấp nhất các vai và đối tác chưa có điểm ở cuối, lọc vai và cờ đỏ và tìm tên chạy ở máy chủ [test: apps/hub-api/src/modules/packs/contracts/partners-page.int.test.ts » sắp theo điểm tăng dần, chưa có điểm ở cuối, lọc vai và cờ đỏ, tìm tên kèm số HĐ]
- Kịch bản: khi xin limit 201 thì bị từ chối, limit 200 ra đủ 200 dòng [test: apps/hub-api/src/modules/packs/contracts/partners-page.int.test.ts » trần limit=200 ra 200 dòng, limit=201 bị 400 không cắt im lặng, sort và filter lạ bị 400]
- Kịch bản: khi không có quyền đọc gói thì bị từ chối, khi là tenant khác thì không thấy đối tác [test: apps/hub-api/src/modules/packs/contracts/partners-page.int.test.ts » quyền và chéo tenant: không có quyền đọc bị 403, tenant khác không thấy đối tác của tenant A]
- Kịch bản: khi gộp hai vai thì một đối tác là một dòng và cờ đỏ lên đầu [test: packages/contracts/src/pack-contracts/partner-party.test.ts » hai vai gộp một dòng, cờ đỏ trước rồi tên]
- Kịch bản: khi tìm theo tên thì khớp không dấu, không phân biệt hoa thường, mọi từ phải có [test: packages/contracts/src/pack-contracts/partner-party.test.ts » tìm không dấu, không phân biệt hoa thường, mọi từ phải khớp]
- Kịch bản: khi cắt trang thì next_offset rỗng ở trang cuối và quá cuối ra danh sách rỗng [test: packages/contracts/src/pack-contracts/partner-party.test.ts » trang 2, total, next_offset, trang cuối null, quá cuối rỗng]
