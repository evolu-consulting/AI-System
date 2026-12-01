# CR-199 — Sửa các lỗi nghiệp vụ còn lại trước khi lên prod

Nguồn: người dùng 2026-12-01 «Ok làm đi, không cần đo menu khác (tạm thời không cần) ưu tiên đúng business trước», trả lời thứ tự đề xuất: #321 và #322 → phân loại 16 unit đỏ → khôi phục cảnh báo quản lý cũ. Không đo menu khác (#323).

## Phần A — đã duyệt, làm ngay
1. **Cấp quản lý (BR-189-5, `docs/specs/CR-187/nghiep-vu.md:33`).** Màn cũ (`OrgPage`) bị xoá ở `5fc6c2e43` làm mất ba phần. Khôi phục ở màn Nhân viên:
   - cảnh báo vàng khi cấp quản lý hiện tại không phải trưởng phòng; giữ nguyên dữ liệu, không tự xoá;
   - gợi ý trưởng phòng của phòng người đó, bấm mới gán;
   - hộp «Chuyển phòng ban» không liệt kê chính người đó và cấp dưới mọi tầng (máy chủ vẫn chặn `manager_cycle`).
2. **#322:** mật khẩu tạm không còn trong `data` của mutation sau khi đã đưa vào hộp hiện một lần.
3. **#327:** phân loại 16 unit đỏ của workspace-web: lỗi app / test cũ / môi trường. Bước này chỉ báo cáo, chưa sửa.

4. **Sửa sau khi phân loại** (`docs/specs/cr199-unit-triage/tasks.md`; 16 ca = 12 môi trường test, 2 app, 2 test cũ; chữ ký chạy riêng 34/34 xanh). Chỉ làm theo luật đã có, không đổi nghiệp vụ: chữ «đi tới» (`duyet-ky-so.md:147`), CSS Cộng đồng đúng phạm vi (`web-hop-nhat.md:67`), hai test theo CR-191, và khởi tạo i18n trong test (12 ca chữ ký + 9 lỗi nạp).

## Phần B — #321, CHỜ NGƯỜI DÙNG DUYỆT (đổi một phần Q12, chưa code)
Hiện trạng (đọc code `5eda36943`): «Mở khoá» ở Admin gọi `/admin/users/:id/unlock` ngay, không hỏi lý do. `unlockUser` chỉ đặt `active=true` (giữ mật khẩu và nhóm cũ); `guardUnlock` bỏ qua người Evolu. `/admin/company/staff/:id/reopen` đã làm đúng BR-NG-6 (nhóm Nhân viên, mật khẩu tạm mới, đồng bộ group Hợp đồng) và bắt lý do khi người Evolu làm, nhưng Admin chưa dùng. Dữ liệu không phân biệt «đã nghỉ» với «bị khoá»: cả hai đều là `active=false`, nhân viên hiện ở chip «Đã nghỉ».

Phạm vi: chỉ nhân viên nội bộ của công ty khách. Giữ nguyên: gỡ khoá tạm do nhập sai mật khẩu, tài khoản đối tác, nhân viên của chính Evolu.

| # | Cần chốt | Mặc định đề xuất |
|---|---|---|
| B1 | Đội Evolu mở lại nhân viên `active=false` ở Admin | Nút «Mở lại tài khoản» thay «Mở khoá»: bắt nhập lý do, gọi API `reopen` sẵn có, hiện mật khẩu tạm một lần, về nhóm Nhân viên; nhật ký «Thao tác hỗ trợ của Evolu» có lý do |
| B2 | Người chỉ bị khoá (không nghỉ việc) | Theo cùng luật B1, vì dữ liệu không phân biệt được. Sau đó quản trị công ty gán lại nhóm quyền nếu cần. Không migration |
| B3 | API cũ `/unlock` khi Evolu bật lại người `active=false` (đổi Q12: «Evolu qua API cũ giữ nguyên») | Từ chối, yêu cầu dùng «Mở lại tài khoản», để không còn đường lách BR-NG-6 |
| B4 | Đội Evolu cấp lại mật khẩu cho nhân viên công ty khách | Bắt lý do ở giao diện Admin và cả API cũ; lý do vào nhật ký. Sửa script nội bộ đang gọi API cũ cho nhân viên công ty khách |

Duyệt xong mới code. Test: đỏ → xanh cho từng dòng B1–B4; người thao tác khác người tạo dữ liệu; cách ly công ty; giữ nguyên ba nhóm ngoài phạm vi; nhật ký không chứa mật khẩu. Opus soát trước khi gộp; e2e luồng Admin, soát giao diện.

## Chia lát
| Lát | Phần | File chính |
|---|---|---|
| `cr199-staff-head` | A1, A2 | `apps/workspace-web/src/features/company/staff/**`, i18n `company`, e2e `e2e/cr196/` |
| `cr199-unit-triage` | A3 (chỉ báo cáo) | chỉ `docs/specs/cr199-unit-triage/tasks.md` |
| `cr199-unit-fix` | A4 (làm tiếp trong worktree `cr199-unit-triage`) | i18n `v2l.vi.json`, CSS + test community, test `my-signature` |
| `cr199-evolu-reopen` | B | sau khi duyệt; admin-api `users/`, `company/`; admin-web `features/users/` |
