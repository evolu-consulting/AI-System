# CR-196 — Nhân viên, Chức danh, Nhóm quyền & Giao việc

Trạng thái: **đã duyệt nghiệp vụ 2026-11-26** — nguồn chi tiết `nghiep-vu.md`. Nguồn: người dùng, phiên 2026-11-26.

- Tài liệu nghiệp vụ đầy đủ (bản đang duyệt): https://claude.ai/artifact/3f9wq6uWukAU4dUNj6yK8c
- Bản mẫu bấm được: `docs/specs/CR-196/prototype.html` · https://claude.ai/artifact/ADYwjZJufW2F9dcSkqyTXy

## Đã chốt (2026-11-26)

| # | Quyết định |
|---|---|
| D1 | Nhân viên, phòng ban, chức danh, nhóm quyền nằm ở mục menu mới **CÔNG TY** trong trang làm việc, dùng chung mọi app. Trang Admin chỉ cho đội Evolu (platform_admin): công ty, app, trần quyền, hạn mức, quy trình mẫu, cứu hộ có nhật ký. |
| D2 | Hai loại quản trị: **Quản trị nền tảng** (Evolu) và **Quản trị công ty** (người có Phân quyền: Quản trị — sửa theo Q4). tenant_admin tính ra từ nhóm quyền, không gán tay. |
| D3 | Quyền theo khung **3 lớp**: (1) nhóm quyền, (2) phạm vi nằm sẵn trong mức, (3) tự động theo dữ liệu (phụ trách, người duyệt ở bước, uỷ quyền, người giao/nhận việc, trưởng phòng). Trên cùng là trần Evolu. |
| D4 | **4 khu vực**: Hợp đồng (Không/Xem/Sửa/Quản trị) · Nhân viên (Xem/Quản trị) · Phân quyền (Không/Quản trị) · Việc (Việc của mình/Giao việc/Quản lý mọi việc). Phân quyền tách khỏi Nhân viên để không tự nâng quyền. |
| D5 | 3 nhóm mặc định «Quản lý», «Nhân viên», «Chỉ xem» (không đổi tên, không xoá, chỉnh mức được); công ty tự tạo thêm nhóm. Bỏ nhãn «Toàn quyền». |
| D6 | **Chức danh** là danh sách do công ty quản lý (tab «Chức danh»), chọn bằng dropdown. Mỗi người 1 chức danh chính + nhiều kiêm nhiệm. Chức danh **không mang quyền**. Có «Nhóm quyền gợi ý» chỉ để điền sẵn khi thêm người. Dùng chữ «Chức danh», không dùng «Chức vụ». |
| D7 | Bảng tin chưa có khu vực quyền riêng (để sau). |
| D8 | Ai có mức Giao việc trở lên giao được cho bất kỳ nhân viên đang làm. |
| D9 | «Báo xong» là xong luôn, không chờ người giao xác nhận. |
| D10 | Sửa việc như Jira: sửa được mọi trường, kể cả việc đã Xong; mọi thay đổi ghi lịch sử (cũ → mới), không ai xoá được lịch sử. |
| D11 | Cho nghỉ việc: khoá + chuyển hết việc dở, hợp đồng, bước duyệt cho một người, ngay lúc khoá, đủ hoặc không gì cả. |
| D12 | Thêm nhân viên bằng mật khẩu tạm (hiện một lần). Chưa gửi lời mời qua email. |
| D13 | Đăng nhập nhận cả tên đăng nhập và email. |
| D14 | Bật cho mọi công ty khi lên prod (chỉ thêm, không đổi quyền ai). |
| D15 | Không dùng flow engine cho việc (3 trạng thái, một người làm, không rẽ nhánh). |
| D16 | Phát hành 2 đợt: **A** Nhân viên + Chức danh + Nhóm quyền + đăng nhập email + dọn Admin; **B** Giao việc. Mỗi đợt lên staging → UAT công ty demo → prod khi người dùng đồng ý. |

## Chốt thêm 2026-11-26 (người dùng: «theo mặc định»)

| # | Câu hỏi | Chốt |
|---|---|---|
| Q1 | Ai xem được việc? | Mọi nhân viên mở xem được mọi việc (kiểu Jira); tab «Việc cả công ty» chỉ cho mức Quản lý mọi việc |
| Q2 | Một người mấy nhóm quyền? | Một nhóm |
| Q3 | Người có quyền Hợp đồng cao nhất nhưng chưa là quản trị công ty, backfill vào đâu? | Nhóm riêng «Quản lý hợp đồng», không thêm quyền nhân sự |
| Q4 | Ai là quản trị công ty (tenant_admin: quy trình, AI, bí mật, nguồn dữ liệu)? | Chỉ người có Phân quyền: Quản trị. Nhân viên: Quản trị chỉ quản lý nhân sự (gác bằng `requireArea`), không thành tenant_admin |
