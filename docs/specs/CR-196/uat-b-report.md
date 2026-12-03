# CR-196 đợt B · UAT thật bản test (03128f650) — CHƯA XONG

Bài: e2e/smoke-journey/cr196b-uat.smoke.ts. Lượt 1 (ảnh .data/smoke/20261203-221109, không commit): đạt B1, B2, B6, B7, CR200-2 (1280x600).
Mở «Việc» 2806 ms (B1, Quân).
Lượt 1 không đạt B3, B8, CR200-1, A10 — cả 4 là lỗi bài test (mặc định tab là «Chờ tôi duyệt / ký» nên phải bấm «Việc được giao»; menu là «Việc của tôi»; hộp bên của B7 còn mở che thanh trái ở A10): đã sửa, CHƯA chạy lại. B4, B5, DT bị bỏ qua vì phụ thuộc B3.
Chưa kiểm: B3–B5, B8, A10, đối tác, CR200-1.

## Lỗi môi trường / sản phẩm (Cao)
Sau mỗi lượt, `tenant-purge` smoke-a/b lỗi: `update or delete on table "app_roles" violates foreign key constraint "company_roles_contracts_role_fk" on table "company_roles"` (bước [purge], tool-run). smoke-a/b còn sót trên bản test; lượt 2 setup lỗi `đăng nhập smoke-a-gd → 401` (exit 2). Nghi tenant-purge xoá app_roles trước company_roles (bảng mới của CR-196): apps/admin-api/src/modules/tenant-purge. Chặn mọi bài smoke tiếp theo cho tới khi sửa/dọn.
Quan sát nhỏ: lượt 1 ở Khoa, danh sách mặc định rỗng dù chuông có 1 thông báo (việc ở tab «Việc được giao», không phải mặc định).
