---
id: fix-contracts-schema-grant
lát: fix-contracts-schema-grant
cr: FIX-GRANT
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Chẩn đoán (prod, chỉ đọc): `ERROR: permission denied for schema contracts|community` KHÔNG do câu nghiệp vụ. Nguồn là phát câu chuẩn bị
(`prepare-spread`, `apps/hub-api/src/lib/db.ts` `spread: true`): mỗi lần hub-api khởi động, câu có tham số lần đầu thấy được `describe()`
(Parse+Describe, không chạy câu) trên từng kết nối mượn của pool — chạy bằng role đăng nhập `hub_api`, vốn KHÔNG có USAGE trên schema gói
(đúng thiết kế tách gói: `has_schema_privilege` = f cho hub_api/admin_*/hub_*/knowledge_*/dlc_rw/agent_runtime; chỉ `contracts_rw/_job/_sc` và
`community_rw` có). Câu nghiệp vụ thật chạy dưới `set_config('role','<k>_rw')` nên chưa từng lỗi. Bằng chứng: lỗi dồn trong ≤ 70 giây sau mỗi
lần hub-api khởi động (14:24, 14:50, 15:36, 15:46, 16:52, 18:58 ngày 20/11…) + lúc 00:20 mỗi ngày; log hub-api cùng lúc ghi
`db-prepare-spread-skipped-pack-schemas`; 298 dòng/72 giờ, chỉ hai schema `contracts` và `community`; câu đứng đầu là các câu đọc
brand (`contracts.tenant_name()`) và tổng chưa đọc (`contracts.msg_members`) vì chúng là câu có tham số đầu tiên của /pack/me và /messages/unread.
Người dùng không thấy gì sai (describe hỏng chỉ bị bỏ qua; câu thật chạy bình thường) — chỉ nhiễu log Postgres.
Cách sửa: KHÔNG cấp quyền (cấp USAGE/SELECT cho `hub_api` phá tách gói); `createSpread.see` không xếp lô câu đụng schema gói (danh sách
`PACK_SCHEMAS`, có test chống lệch với `PACK_DIRS`). Gói lạ ngoài danh sách vẫn qua đường 42501 cũ (bỏ câu, báo một lần).

## Làm
- `packages/db/src/prepare-spread.ts`: `PACK_SCHEMAS`, `touchesPackSchema`, `see` bỏ qua câu đụng schema gói.
- `packages/db/src/prepare-spread.test.ts`: test đỏ→xanh; test cũ về 42501 đổi sang schema lạ `extpack`.

## Không làm / Chạm
Không migration, không đổi quyền/RLS. Không đụng `slot-contract-gap`. Hệ quả hiệu năng: câu gói vốn đã luôn bị bỏ (42501) nên không đổi hành vi warm-up.

## Test tối thiểu
- unit `packages/db/src/prepare-spread.test.ts`; int `packages/db/src/prepare-spread.int.test.ts` (chạy lại không vỡ).

## Quyết định trong lúc làm
- Chọn danh sách hằng + test chống lệch thay vì regex tổng quát (`x.y` trùng bí danh bảng) hay cấp quyền cho `hub_api` (phá tách gói).

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d7)

### MODIFIED platform/giao-dich-db.md
#### Yêu cầu: Phát câu chuẩn bị không chạm schema gói
Phát câu chuẩn bị sang mọi kết nối của pool chỉ gồm câu của schema hub/admin; câu đụng schema gói (contracts, community, knowledge, dlc) không được gửi bằng role đăng nhập nên log Postgres không còn `permission denied for schema …` lúc khởi động.
- Kịch bản: khi câu có tham số đụng schema gói thì không được describe, câu hub vẫn phát [test: packages/db/src/prepare-spread.test.ts » câu đụng schema gói (contracts, community…) KHÔNG được describe bằng role gốc, câu hub vẫn phát]
- Kịch bản: khi thêm gói mới vào PACK_DIRS thì danh sách PACK_SCHEMAS phải khớp [test: packages/db/src/prepare-spread.test.ts » PACK_SCHEMAS khớp PACK_DIRS (không lệch khi thêm gói)]

## Việc còn lại
- Theo dõi log Postgres prod sau deploy kế: không còn `permission denied for schema contracts|community` trong 70 giây sau khởi động.
