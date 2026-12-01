# Nền tảng · Chức danh do công ty quản lý (CR-196)

Cập nhật: 2026-12-01 · Nguồn: cr196-a2-titles (đợt gop-2026-12-01-d8).

#### Yêu cầu: Chức danh do công ty quản lý (nguồn: cr196-a2-titles)
Danh sách chức danh theo công ty (tên 1..80, đã trim, không trùng hoa/thường); mỗi người tối đa một chức danh chính và 5 kiêm nhiệm; đổi tên chức danh thì bản sao `job_title` của người giữ chức danh chính đổi theo; bỏ chức danh chính thì bản sao rỗng.
- Kịch bản: công ty khác không thấy chức danh của công ty này [test: packages/db/src/hub-cr196-titles.int.test.ts » hub_rw / admin_rw chỉ thấy công ty của mình]
- Kịch bản: tên trùng hoa/thường bị chặn [test: packages/db/src/hub-cr196-titles.int.test.ts » tên: trim, 1..80, không trùng hoa/thường]
- Kịch bản: chỉ một chính, kiêm nhiệm ≤ 5, không xoá chức danh đang giữ [test: packages/db/src/hub-cr196-titles.int.test.ts » một chính mỗi người]
- Kịch bản: đổi tên thì người giữ chính đổi theo [test: packages/db/src/hub-cr196-titles.int.test.ts » đổi tên ⇒ bản sao]
- Kịch bản: xoá dòng chính thì bản sao NULL [test: packages/db/src/hub-cr196-titles.int.test.ts » xoá/đổi dòng chính]
- Kịch bản: backfill gộp «Kế toán»/«kế toán », chạy lại an toàn, V5 = 0 [test: packages/db/src/hub-cr196-titles.int.test.ts » backfill + V5]
