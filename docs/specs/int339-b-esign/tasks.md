---
id: int339-b-esign
lát: int339-b-esign
cr: TD-339
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
Sửa test/fixture 18 ca nhóm B (ký số) cho đúng hành vi hiện hành. Không sửa code sản phẩm.

## Làm
- CR-182 R3: DocuSign ẩn khỏi danh sách chọn ⇒ không thể là mặc định / "đã cấu hình". `startEsign(extra, { dsExplicit })` (cf-esign/_support/esign.ts) thêm ký thử làm nhà cung cấp hiển thị, mọi lần gửi ký test gắn `provider: "docusign"`; esign-multi gửi DocuSign tường minh, kỳ vọng default = selfsign, cách ly tenant kiểm trên giá trị lưu.
- CR-182: bước Ký chờ cả ô Bên B ⇒ sign-step-group không dựng ô Bên B.
- CR-196 A7: bật gói tự xếp «Nhân viên» vào editor ⇒ `enable` của fixture esign bỏ thành viên tự xếp (như nhóm A).

## Không làm / Chạm
Không đụng code sản phẩm, nhóm A/C.

## Test tối thiểu
evotest int 7 file nhóm B: 29 pass / 0 fail.

## Quyết định trong lúc làm
- `dsExplicit` opt-in để không đổi các file esign-flow/signer-visible đang xanh.
- Cách ly default tenant: đọc cột `esign_default_provider` (hiệu lực luôn selfsign vì DocuSign ẩn).

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-03 (đợt TD-339)

Không thay đổi hành vi (lý do: chỉ sửa test)
