# duyet cung luc

Cập nhật: 2026-11-08 · Nguồn: CR-125.

## CR-125 · Delta gộp 2026-11-08 (đợt cr125-docs-sync)

#### Yêu cầu: Duyệt cùng lúc nhiều nhóm («A + B cùng duyệt») (nguồn: cr125-parallel-approval-engine)
Bước Duyệt có `after.parallel` mở thẻ duyệt cho mọi nhóm cùng lúc; bước Đạt khi đủ luật (`all` / `any` / `{min:n}`); Từ chối hoặc Trả lại của bất kỳ nhóm nào thắng ngay và đóng thẻ còn lại kèm lý do; hai người quyết cùng lúc chỉ chuyển bước một lần.
- Kịch bản: khi lượt tới bước cùng duyệt thì mỗi nhóm thấy đúng thẻ của mình ở thẻ HĐ và «Chờ tôi duyệt» [test: apps/hub-api/src/modules/processes/gates/parallel-approve.int.test.ts » mở thẻ cho mọi nhóm cùng lúc — mỗi nhóm thấy và quyết được thẻ CỦA MÌNH (thẻ HĐ + Chờ tôi duyệt)]
- Kịch bản: khi luật `all` và A Đạt thì bước còn chờ B; B Đạt thì bước Đạt [test: apps/hub-api/src/modules/processes/gates/parallel-approve.int.test.ts » all: A Đạt ⇒ bước còn chờ B (A không còn quyết) — B Đạt ⇒ bước Đạt, lượt xong]
- Kịch bản: khi A Đạt rồi B Từ chối thì bước Từ chối [test: apps/hub-api/src/modules/processes/gates/parallel-approve.int.test.ts » all: A Đạt, B Từ chối ⇒ bước Từ chối (lượt huỷ), không chạy Kết thúc · Đã duyệt]
- Kịch bản: khi luật `any` và một nhóm Đạt thì bước Đạt, thẻ nhóm kia đóng [test: apps/hub-api/src/modules/processes/gates/parallel-approve.int.test.ts » any: một nhóm Đạt ⇒ bước Đạt ngay — thẻ nhóm kia đóng với lý do]
- Kịch bản: khi luật `{min:2}` của 3 nhóm thì cần 2 phiếu Đạt [test: apps/hub-api/src/modules/processes/gates/parallel-approve.int.test.ts » min 2/3: A Đạt ⇒ chờ — B Đạt ⇒ Đạt — thẻ C đóng]
- Kịch bản: khi một nhóm Từ chối thì thẻ còn mở đóng «Đã có người từ chối/trả lại» [test: apps/hub-api/src/modules/processes/gates/parallel-approve.int.test.ts » min 2/3: A Đạt, B Từ chối ⇒ Từ chối ngay — thẻ C đóng «Đã có người từ chối/trả lại»]
- Kịch bản: khi một nhóm Trả lại thì lượt tới bước Trả lại [test: apps/hub-api/src/modules/processes/gates/parallel-approve.int.test.ts » Trả lại (một nhóm) ⇒ tới bước Trả lại — thẻ nhóm kia đóng với lý do]
- Kịch bản: khi hai người quyết cùng lúc thì bước chuyển một lần [test: apps/hub-api/src/modules/processes/gates/parallel-approve.int.test.ts » hai người quyết CÙNG LÚC (any) ⇒ một người thắng, bước chuyển MỘT lần]
- Kịch bản: khi lưu quy trình có cùng duyệt sai (< 2 nhóm, `min` vượt số nhóm, trùng nhóm) thì báo mã lỗi có đường dẫn [test: apps/hub-api/src/modules/processes/gates/parallel-approve.test.ts » parallelStageIssues: < 2 nhóm ⇒ MIN2 — min > số nhóm / trùng nhóm / không phải Duyệt ⇒ RULE_INVALID]
- Kịch bản: khi mẫu Thư viện có cùng duyệt thì mỗi mã nhóm là nhóm cần có và được gắn id khi gán/sao chép [test: apps/hub-api/src/modules/processes/gates/parallel-approve.test.ts » mã nhóm của `parallel`: cần có (mẫu) và gắn id khi mở lượt / sao chép]


## CR-125 · Delta gộp 2026-11-09 (đợt cr125-wave)

#### Yêu cầu: Lưu bước cùng duyệt không cần Group của bước (nguồn: cr125-fix-parent-timer)
Bước Duyệt có `after.parallel.groups` (mỗi nhóm có `group_id` hoặc `group_key`) được coi là đã có Group duyệt; `after.group_id` của bước để `null` không còn bị 422 `PROCESS_DEF_INCOMPLETE`. Một nhóm thiếu cả id lẫn mã vẫn `INCOMPLETE`. Flow Thư viện có bước cùng duyệt theo mã nhóm tạo/bật được (201). Code: `processes/defs/def-group-keys.rules.ts`.

## Delta gộp 2026-12-01 (đợt gop-2026-12-01-d1) — lát: cr140-purchase, cr140-parallel-head2

#### Yêu cầu: Nhánh «cùng duyệt» chỉ trưởng phòng (nguồn: cr140-parallel-head, cr140-purchase, cr140-parallel-head2)
Mỗi nhóm của bước «Duyệt cùng lúc nhiều nhóm» có tuỳ chọn «Chỉ trưởng phòng duyệt» (`parallel.groups[].head_only`, cùng cờ `head_only` của bước Duyệt một nhóm). Bật ⇒ thẻ của nhóm đó chỉ trưởng phòng nhóm quyết (việc «Cần: Trưởng phòng», không Nhận việc); nhóm không có trưởng ⇒ cả nhóm (luật cũ của `head_only`). Không bật ⇒ như cũ. Bước song song dùng cờ theo từng nhánh, bỏ qua `head_only` cấp bước. Seed mua hàng bật cho nhánh Mua hàng, Kế toán, Giám đốc (Pháp chế, Tài chính giữ cả nhóm).
Bước «Duyệt cùng lúc nhiều nhóm» không có nhóm riêng của bước (`group_id` phải `null`, nhóm nằm trong `parallel.groups`), lưu sai ⇒ `PARALLEL_RULE_INVALID`. Thẻ của nhánh bật «Chỉ trưởng phòng duyệt» hiện tên trưởng phòng nhóm đó. Xem trước luồng cảnh báo (không chặn) khi nhánh bật cờ mà nhóm chưa có trưởng phòng.
- Kịch bản: luật cửa theo nhánh [test: apps/hub-api/src/modules/processes/domain/tasks/head-only.rules.test.ts » CR-140 · headGate nhánh «cùng duyệt» (`parallel.groups[].head_only`)]
- Kịch bản: trưởng phòng duyệt được; thành viên thường và người tenant khác bị chặn ở máy chủ [test: apps/hub-api/src/modules/processes/gates/parallel-approve.int.test.ts » head_only: trưởng phòng quyết được; apps/hub-api/src/modules/processes/gates/parallel-approve.int.test.ts » thành viên thường bị chặn ở máy chủ; apps/hub-api/src/modules/processes/gates/parallel-approve.int.test.ts » tenant khác bị chặn]
- Kịch bản: mặc định không cờ giữ hành vi cũ [test: apps/hub-api/src/modules/processes/gates/parallel-approve.int.test.ts » mặc định (không cờ): thành viên thường của nhóm vẫn quyết được thẻ nhóm]
- Kịch bản: editor giữ cờ khi lưu [test: apps/admin-web/src/features/processes/lib/parallel-form.test.ts » CR-140 · «Chỉ trưởng phòng duyệt» từng nhóm đi về `head_only`; apps/admin-web/src/features/processes/lib/parallel-form.test.ts » không tick ⇒ không ghi cờ]
- Kịch bản: seed bật cờ đúng nhánh [test: tools/scripts/src/seed-purchase-flow.data.test.ts » CR-140 · nhánh song song Mua hàng / Kế toán / Giám đốc chỉ trưởng phòng duyệt (`head_only`)]
- Kịch bản: bước cùng duyệt còn nhóm riêng bị từ chối khi lưu [test: apps/hub-api/src/modules/processes/gates/parallel-approve.test.ts » CR-140 · bước «cùng duyệt» còn `group_id` riêng ⇒ RULE_INVALID]
- Kịch bản: thẻ nhánh hiện tên trưởng phòng [test: apps/hub-api/src/modules/processes/domain/runs/pack-steps.rules.test.ts » CR-140 · approverFieldsOf thẻ «cùng duyệt»]
- Kịch bản: cảnh báo nhóm chưa có trưởng [test: apps/hub-api/src/modules/processes/domain/preview/flow-preview.test.ts » CR-140 · nhánh «cùng duyệt» head_only, nhóm chưa có trưởng ⇒ cảnh báo, không báo «chưa chọn phòng»]
Quyết định trong lúc làm (lát cr140-parallel-head):
- Không giao đích danh trưởng phòng ở `openParallel` (giữ grant nhóm) — cửa đi qua `headGate`/`headGateSql` như bước một nhóm (một chỗ luật); `headGateSql` nhận thêm nhóm của thẻ, vẫn một subquery/thẻ, không thêm câu SQL.
- Nhóm không có trưởng ⇒ cả nhóm (luật dự phòng của `head_only`), không dùng dự phòng quản trị của `starter_head`.
- Chưa đổi: xem trước luồng (`flow-preview.rules`), `pack-steps.rules` (tên người duyệt trên thẻ), `reviewGroupMember` (việc `decision` của bước song song) — vẫn đọc cờ cấp bước.
Có chủ ý (không đổi): Group «cũng quyết» (`also_group_ids`) và nhóm «Quá hạn chuyển cho» (chuyển cấp) vẫn bỏ qua cửa trưởng phòng — thành viên các nhóm này quyết được kể cả khi bước/nhánh bật `head_only`.
Quyết định trong lúc làm:
- Cảnh báo dùng khuôn sẵn của xem trước luồng (mã `no_head`, `PreviewWarning`); không thêm cảnh báo riêng ở API lưu/kích hoạt.
- Xem trước luồng chưa mô phỏng từng nhánh song song (người nhận việc theo nhánh) — chỉ thêm cảnh báo; ghi Việc còn lại.
