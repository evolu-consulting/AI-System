# CR-196 đợt B · UAT thật bản test (03128f650) — CHƯA XONG

Bài: e2e/smoke-journey/cr196b-uat.smoke.ts. Lượt 1 (ảnh .data/smoke/20261203-221109, không commit): đạt B1, B2, B6, B7, CR200-2 (1280x600).
Mở «Việc» 2806 ms (B1, Quân).
Lượt 1 không đạt B3, B8, CR200-1, A10 — cả 4 là lỗi bài test (mặc định tab là «Chờ tôi duyệt / ký» nên phải bấm «Việc được giao»; menu là «Việc của tôi»; hộp bên của B7 còn mở che thanh trái ở A10): đã sửa, CHƯA chạy lại. B4, B5, DT bị bỏ qua vì phụ thuộc B3.
Chưa kiểm: B3–B5, B8, A10, đối tác, CR200-1.

## Lỗi môi trường / sản phẩm (Cao)
Sau mỗi lượt, `tenant-purge` smoke-a/b lỗi: `update or delete on table "app_roles" violates foreign key constraint "company_roles_contracts_role_fk" on table "company_roles"` (bước [purge], tool-run). smoke-a/b còn sót trên bản test; lượt 2 setup lỗi `đăng nhập smoke-a-gd → 401` (exit 2). Nghi tenant-purge xoá app_roles trước company_roles (bảng mới của CR-196): apps/admin-api/src/modules/tenant-purge. Chặn mọi bài smoke tiếp theo cho tới khi sửa/dọn.
Quan sát nhỏ: lượt 1 ở Khoa, danh sách mặc định rỗng dù chuông có 1 thông báo (việc ở tab «Việc được giao», không phải mặc định).

## Lượt 2 (sau khi sửa purge ở `4d9ce509d`; staging `005133cc8` đã lên bản test)
Lượt 2a (.data/smoke/20261203-223311) và 2b (.data/smoke/20261203-223651), smoke-a/b dựng và dọn sạch bình thường (hết lỗi FK).
Mở «Việc» 2800–3307 ms (Quân, gồm đăng nhập trang).

| Bước | Kết quả | Ghi chú |
|---|---|---|
| B1, B2 | Đạt | |
| B3 | Đạt | lịch sử 3 dòng (giao + 2 đổi trạng thái), Quân nhận chuông «đã xong» |
| B4, B5 | Đạt | |
| B6, B7 | Đạt | nhắc lần 2 bỏ qua cả 3; một chuông gộp «Bạn được nhắc 3 việc» |
| Đối tác (smoke-b) | Đạt | không thấy việc smoke-a, mở link `?task=` của A không ra gì |
| CR-200 (Bảng tin, tab «Chờ tôi duyệt / ký», 1280x600) | Đạt | |
| A10 | Đạt phần sản phẩm | Quân bị đăng xuất; 3 việc dở sang Bình, lịch sử ghi; Bình nhận ĐÚNG MỘT chuông gộp «Bạn nhận lại 3 việc từ Nhân viên Smoke A» (ảnh uat-b/A10.png). Bước báo Không đạt vì bài test kiểm sai chữ chuông (đã sửa regex, chưa chạy lại) |
| B8 (390px) | Chưa trọn | Đạt: không tràn ngang, «+ Giao việc» và «Bắt đầu làm» cao ≥ 44px, giao việc và mở chi tiết trên điện thoại. Chưa kiểm «Báo xong» (xem dưới) |

### Lỗi
1. (Nhỏ, sản phẩm) A10 lịch sử việc ghi «Chuyển việc do người làm nghỉ (Giám đốc Smoke A)», khác BR-NG-2 «Chuyển từ A sang B (nghỉ việc)». Người nhận đọc được, chỉ lệch chữ so spec. Ảnh .data/smoke/20261203-223311/A10.png.
2. (Nghi, chưa kết luận) B8 lượt 2b: ở 390px bấm «Bắt đầu làm» rồi bấm «Báo xong» ngay (không chờ lịch sử cập nhật) ⇒ báo «Việc vừa được người khác sửa. Đã tải lại, hãy làm lại», việc ở lại «Đang làm» (uat-b/B8.png). Trên máy tính B3 chờ lịch sử rồi mới bấm nên đạt. Có thể là bài test bấm nhanh hơn lúc giao diện nạp lại phiên bản (409), nhưng người dùng thật bấm nhanh cũng gặp: giao diện nên khoá nút trong lúc đang gửi hoặc tự dùng phiên bản mới. Nghi WorkActions.tsx (apps/workspace-web/src/features/work-items/components). Đã thêm chờ trong bài, chưa chạy lại (hết 2 lượt).

Chưa kiểm: «Báo xong» ở 390px; chuông của A10 sau sửa regex; hợp đồng và bước duyệt của Quân (không dựng trong bài).

## Lượt 3 (2026-12-03 23:04, bản test `256e7f821`) — ĐẠT 13/13
Sau 2 bản sửa ở `e0d254df3`: (1) nút việc chờ tải lại xong — bấm «Bắt đầu làm» rồi «Báo xong» ngay không còn báo «người khác sửa» (B8 390px đạt; e2e mock `cr196-work-detail.cw.ts` ca «mạng chậm» đỏ trên code cũ); (2) lịch sử nghỉ việc «Chuyển từ A sang B (nghỉ việc)» theo BR-NG-2 (A10 đạt). Purge smoke-a/b sạch (`4d9ce509d`).
Đạt: S0, B1–B8, A10, đối tác (DT), CR200-1, CR200-2. Mở «Việc» ~2,8 s (chỉ ghi, chưa tối ưu). Ảnh: `.data/smoke/20261203-230400/` (không commit).
Chưa kiểm trong bài: A10 phần hợp đồng và bước duyệt của người nghỉ (bài chưa dựng hợp đồng cho Quân).
