# app events

Cập nhật: 2026-11-08 · Nguồn: cr122-f0-flowdef-contract. Mục "Việc còn lại" nằm ở `docs/specs/<lát>/tasks.md`.

#### Yêu cầu: App khai sự kiện trong manifest, kiểm bằng check:app-events (FLOW2-FR-17/18) (nguồn: cr160-starter-top-fact)
Mỗi app khai `events[] {key,label,facts[],outcomes[],decides,required}`; contracts: `contract.submitted` (decides + required), `contract.uploaded`, `contract.approved`; community: `post.created`, `partner.join_requested`, `report.created`. `bun run check:app-events` đỏ khi app không có sự kiện hoặc khai sai; sự kiện required thiếu flow mặc định trong seed hiện chỉ cảnh báo.
Thêm: `contract.submitted` khai dữ kiện `starter_is_top` (boolean, nhãn vi «Người gửi là cấp cao nhất», en «Sender is the top level»); `contract.received` không khai (bên gửi là đối tác ngoài).
- Kịch bản: khi manifest thật được kiểm thì không lỗi và đúng danh mục [test: packages/contracts/src/app-manifest/events.rules.test.ts » manifest thật (contracts, community) không lỗi, đúng danh mục mục C]
- Kịch bản: khi app không có sự kiện thì đỏ [test: packages/contracts/src/app-manifest/events.rules.test.ts » app không có sự kiện ⇒ no_events]
- Kịch bản: khi sự kiện required thiếu flow mặc định thì cảnh báo, chế độ strict thì đỏ [test: packages/contracts/src/app-manifest/events.rules.test.ts » required thiếu flow mặc định / không có trong seed ⇒ cảnh báo (mặc định), lỗi khi strict]
- Kịch bản: khoá dữ kiện của sự kiện hợp đồng khớp manifest, có `starter_is_top` [test: apps/hub-api/src/modules/packs/contracts/application/contract-flow.usecase.test.ts » 3 sự kiện + khoá dữ kiện khớp manifest events]
