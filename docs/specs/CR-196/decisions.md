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

## Chốt thêm 2026-11-30 (người dùng chọn «Thêm cả hai»)
Nguồn: e2e `m4-2fa` ca 11 và 14 đỏ vì màn Thành viên ở Admin đã ẩn với quản trị công ty (A12); menu nhân viên ở CÔNG TY chỉ cấp lại mật khẩu được cho người chưa từng đăng nhập và không có «Tắt 2FA».

| # | Câu hỏi | Chốt |
|---|---|---|
| Q5 | Nhân viên quên mật khẩu sau lần đăng nhập đầu? (người được cấp lại mật khẩu: thay bằng Q11) | Nhân viên: Quản trị cấp lại mật khẩu tạm cho cả người đã từng đăng nhập (thay giới hạn «chỉ khi chưa đăng nhập» ở BR-NV-3). Có hỏi xác nhận. Người đó bị đăng xuất mọi nơi và phải đổi mật khẩu ở lần đăng nhập kế |
| Q6 | Nhân viên mất thiết bị 2FA? | **Bỏ (người dùng, 2026-11-30: «2FA hiện chưa cần»).** Không làm «Tắt 2FA» ở CÔNG TY. Lý do: chỉ quản trị công ty và đội Evolu bật được 2FA (`totp.routes.ts`), nhân viên thường bị từ chối, nên thao tác này hầu như không dùng tới. 2FA đang có của quản trị (tự bật/tắt, Evolu tắt hộ ở Admin) giữ nguyên |
| Q7 | Áp dụng cho ai? | Không cho tài khoản của chính mình, quản trị công ty (Phân quyền: Quản trị / tenant_admin), người đã nghỉ, đối tác, công ty khác. Những người này nhờ đội Evolu |
| Q8 (tự quyết, an toàn) | Người có mức cao hơn người thao tác? (thay bằng Q11) | Từ chối nếu ở bất kỳ khu vực nào (Hợp đồng, Nhân viên, Phân quyền, Việc) mức của người kia cao hơn mức của người thao tác: cấp lại mật khẩu là chiếm được tài khoản, tức là nâng quyền. Máy chủ kiểm trong cùng giao dịch, theo quyền thật đang có hiệu lực (kể cả quyền Hợp đồng cấp qua group ngoài nhóm quyền). Giao diện chỉ hiện thao tác máy chủ cho phép |
| Q9 | Nhật ký | Cấp lại mật khẩu ghi nhật ký (ai làm, cho ai); không ghi mật khẩu tạm |
| Q10 (người dùng chốt 2026-11-30, mở rộng Q8) | So những quyền nào? (thay bằng Q11, không gộp code) | So **mọi quyền được cấp**, không chỉ 4 khu vực: ngoài luật Q8, nếu người kia có bất kỳ quyền tính năng nào (kho kiến thức, cộng đồng, lệnh, agent, vai ứng dụng…, qua nhóm hay cấp riêng) mà người thao tác không thật sự có thì từ chối, nhờ đội Evolu. Người thao tác chỉ tính quyền đang có hiệu lực; người kia tính thận trọng; không xác định được thì từ chối. Tự quyết: phạm vi dữ liệu theo vị trí (trưởng phòng, cấp quản lý thấy hợp đồng cấp dưới) không phải quyền được cấp nên không so |
| Q11 (người dùng chốt 2026-11-30, hướng A; thay Q8, Q10 và phần «ai làm» của Q5) | Ai được cấp lại mật khẩu? | Chỉ **quản trị công ty** (Phân quyền: Quản trị), không cần so từng quyền. Áp dụng cho nhân viên nội bộ đang làm, kể cả người chưa từng đăng nhập. Không áp dụng cho chính mình, quản trị công ty khác, người đã nghỉ, đối tác, công ty khác (Q7 giữ nguyên; quản trị công ty nhờ đội Evolu). Người chỉ có Nhân viên: Quản trị không cấp lại được. Máy chủ kiểm trong cùng giao dịch, ở cả CÔNG TY và API cũ `/admin/users/:id/reset-password` (API cũ: tài khoản đối tác giữ luật cũ). Rủi ro chấp nhận: quản trị công ty đăng nhập thay được nhân viên, kể cả để duyệt/ký; mỗi lần cấp lại có nhật ký. «Mở lại tài khoản»: xem Q12 |
| Q12 (người dùng chốt 2026-11-30; sửa BR-NV-2, BR-NG-6) | Ai được mở lại tài khoản? | (1) Chỉ **quản trị công ty** (Phân quyền: Quản trị) mở lại được; người chỉ có Nhân viên: Quản trị thì không. Lý do: mở lại trả mật khẩu tạm, nên khoá hoặc cho nghỉ rồi mở lại là chiếm được tài khoản. (2) Người **từng là quản trị công ty** thì chỉ đội Evolu mở lại được, kể cả khi đã bị hạ quyền trước lúc bị khoá hoặc nghỉ. Tự quyết: lưu bằng cờ «từng là quản trị» trên tài khoản nội bộ, do trigger đặt, không tự tắt; dữ liệu cũ điền từ vai trò hiện tại và nhật ký (thận trọng: thà nhờ Evolu nhầm còn hơn bỏ sót). API cũ `/admin/users/:id/unlock` cũng bật lại được tài khoản nội bộ đang `active=false`, nên theo cùng luật; gỡ khoá tạm do nhập sai mật khẩu, đối tác và Evolu qua API cũ giữ nguyên. Thêm nhân viên, khoá và cho nghỉ giữ nguyên |
| Q13 (người dùng chốt 2026-11-30; bổ sung Q7, Q11) | Cấp lại mật khẩu cho người từng là quản trị công ty? | Chỉ đội Evolu cấp lại được, kể cả khi người đó nay ở nhóm thường. Lý do: nếu không, quản trị A có thể hạ quyền quản trị B rồi cấp lại mật khẩu cho B. Dùng cờ «từng là quản trị» của Q12, áp dụng ở API công ty, API cũ `/admin/users/:id/reset-password` và cờ `can_reset_password`. Chấp nhận: người đã chuyển hẳn sang làm nhân viên mà quên mật khẩu cũng phải nhờ Evolu |
| Q14 (người dùng chốt 2026-12-01, CR-199 B1–B4; thay phần «Evolu qua API cũ giữ nguyên» của Q12 và Q13) | Đội Evolu mở lại / cấp lại mật khẩu cho nhân viên nội bộ của công ty khách? | Mở lại người `active=false` (đã nghỉ hoặc bị khoá, dữ liệu không phân biệt): chỉ qua «Mở lại tài khoản», bắt lý do, mật khẩu tạm mới, về nhóm Nhân viên (BR-NG-6); API cũ `/unlock` bị chặn cả với Evolu. Cấp lại mật khẩu: bắt lý do ở cả Admin và API cũ. Lý do vào nhật ký, mật khẩu thì không. Giữ nguyên: gỡ khoá tạm do sai mật khẩu, đối tác, nhân viên của Evolu. Không migration |
