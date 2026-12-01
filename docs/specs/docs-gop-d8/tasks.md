---
id: docs-gop-d8
lát: docs-gop-d8
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: docs-gop-d7
---
## Plan (ngắn)
Gộp Delta đợt 8 (CR-196) vào `docs/current`: ĐÚNG 27 lát `cr196-*`, theo `%cI` commit thêm `tasks.md`; bốn lát cuối LUÔN theo thứ tự: cr196-account-help → cr196-reset-admin-only → cr196-reopen-admin-only → cr196-add-staff-ui. Không làm cr197-*, cr198-*, lát «không đổi hành vi», lát d1–d7 chưa archive. Q11–Q13 thay Q8, Q10.

Thứ tự (27): a3-email-login, a2-titles, a1-company-roles, a6-area-guard, a4-backfill, a11a-health, a13-company-shell, a8-titles-api, a15-titles-tab, a5-seed-hooks, a11b-support-audit, a12-admin-cleanup, a10-offboard, a7-roles-api, a16-roles-ui, a19-role-bell, a9-staff-api, a14-staff-ui, a20-tenant-roles, a18-e2e, ui-ws, ui-admin, visibility, account-help, reset-admin-only, reopen-admin-only, add-staff-ui.

## Làm
Đã áp + archive (`--dot gop-2026-12-01-d8`), 23 lát; `openspec:check` trước khi áp: 23 xanh, 4 đỏ.

Đã ÁP nhưng GIỮ «chưa gộp» (4) vì `openspec:check` đỏ chỉ do liên kết `[test:]`; đã đánh `⚠ Test:` tại Kịch bản. KHÔNG áp lại; chỉ archive sau khi sửa liên kết:
| Lát | Kịch bản (file đích) | Tiêu đề không còn | Tiêu đề gần nhất trong file (có thể do cr197-*) |
|---|---|---|---|
| cr196-a6-area-guard | `admin/gac-khu-vuc.md:10` | `area-guard.int.test.ts » người ngoài và người đã nghỉ` | `:159` «người ngoài ⇒ 403; người đã nghỉ/bị khoá (token còn hạn) ⇒ 401…» |
| cr196-a5-seed-hooks | `admin/nhom-quyen-gieo-tao.md:15` | `users.service.int.test.ts » PATCH role kiểu cũ trên người nội bộ` | `:176` «A5 · createUser tham số role kiểu cũ…», `:186` «A9 · PATCH role trên người nội bộ ⇒ 422 ROLE_DERIVED…» |
| cr196-a14-staff-ui | `sht/cong-ty-nhan-vien.md:13` | `staff.lib.test.ts » quyền: cột email và menu` | `:47` «quyền: cột email chỉ cho Nhân viên: Quản trị; menu ⋯ theo cờ và quyền» |
| cr196-account-help | `company/nhan-vien-tai-khoan-ui.md:12` | `e2e/cr196/account-help.spec.ts » … quản trị công ty không thấy mục «Cấp lại mật khẩu tạm» …` | `:282` «CR-197 mục 1 · BR-NV-8 · dòng của mình không có mục…, dòng quản trị công ty khác: mục mờ kèm lý do» (đổi bởi cr197-staff-form, commit a60061128) |

File `docs/current` MỚI (25): `admin/{dang-nhap,nhom-quyen-cong-ty,gac-khu-vuc,nhom-quyen-backfill,nhom-quyen-gieo-tao,cong-ty-nhom-quyen-mac-dinh,gac-nhan-vien,co-quan-tri-cong-ty}.md`, `platform/{chuc-danh,chuc-danh-api,nhom-quyen-api}.md`, `web/{cong-ty-khung,cong-ty-chuc-danh,cong-ty-nhom-quyen,cong-ty-nghiem-thu-dot-a}.md`, `sht/{cong-ty-nhan-vien,cong-ty-them-nhan-vien,cong-ty-cho-nghi-viec,cong-ty-sua-ui-dot-a}.md`, thư mục MỚI `company/{nhan-vien-api,cho-nghi-viec,nhan-vien-tai-khoan,nhan-vien-tai-khoan-ui,nhan-vien-mo-lai,nhan-vien-cap-lai-mat-khau-q13}.md`. Mục MODIFIED thêm cuối file cũ ở «Delta gộp 2026-12-01 (đợt gop-2026-12-01-d8)»: `admin/kiem-tra-vai-app.md` (luật 1/6/7), `admin/catalog-quota-audit.md` (nhãn hỗ trợ Evolu, dọn admin-web), `admin/cong-ty-5-tab.md` (chuông đổi nhóm), `admin/tong-quan-bento.md`, `admin/ho-so-cong-ty.md` (banner, 409, lời hỏi mở lại), `sht/cai-dat-va-quyen.md` (Phạm vi xem hợp đồng). Chú thích `⚠ Đã đổi tiếp` tại chỗ: `admin/tenant-user.md` (3 chỗ), `community/nghiep-vu.md:28`, `admin/chuc-vu-nhan-vien.md` (cuối file), `admin/cong-ty-5-tab.md`, `admin/ho-so-cong-ty.md` (tab Thành viên), `sht/cai-dat-va-quyen.md` (bảng Cài đặt, menu tài khoản, `:193-194`). `current/README.md` + `docs/INDEX.md` thêm 1 dòng.

## Không làm / Chạm
Không sửa code/test/`tests/.lock`/`CLAUDE.md`/STATE/TECH-DEBT/CODEMAP/PRODUCTION-NOTES/RELEASES. Chạm `docs/current/**`, `docs/INDEX.md`, `tasks.md` các lát (chỉ dòng trạng thái). Phần «Giao việc» (đợt B): không có trong Delta nào của 27 lát, không mô tả. Mục xác thực hai lớp ở Delta cr196-account-help (1 Yêu cầu + 1 Kịch bản menu) KHÔNG đưa vào `docs/current` theo lệnh điều phối (không thêm, không nhắc).

## Test tối thiểu
`openspec:check <lát>` chạy TRƯỚC khi áp; `openspec:check docs-gop-d8`; `openspec:pending` không còn 23 lát đã archive (còn 4 lát đỏ liên kết).

## Quyết định trong lúc làm
- **Kịch bản bị xoá: 0** (không có khối REMOVED; mọi chỗ sửa trong `docs/current` chỉ thêm hậu tố `⚠ Đã đổi tiếp`/`⚠ Chờ gộp` hoặc chèn câu, nguyên văn cũ giữ). Một câu bị thay có chủ ý, bảng dưới. Q11–Q13 không xoá Kịch bản nào của docs/current (các luật mật khẩu/mở lại chưa từng có ở đó); chỉ thay trong Delta của lát chưa gộp (xem bảng «Quyền trước/sau»).
- **Câu mô tả bị thay/đổi (đọc `git diff -- docs/current | grep '^-'`: 14 dòng, đều là sửa tại chỗ giữ nguyên văn + hậu tố):**
| Dòng cũ | Thay bởi | Mã |
|---|---|---|
| Tab công ty «cả hai vai thấy 5 tab» (`admin/cong-ty-5-tab.md`, `admin/ho-so-cong-ty.md`) | thêm «tenant_admin KHÔNG thấy Thành viên» | a12 (BR-QT-1/7), code `workspace-tabs.ts:35` |
| R1 «tenant_admin chưa có mức Quản trị ở app đang bật» (`admin/kiem-tra-vai-app.md`) | thêm «chỉ gói contracts» | a11a |
| `admin/tenant-user.md` BR-08 / vai hệ thống / FR-04-05; `community/nghiep-vu.md:28` | thêm trỏ tới luật mới | a6, a1, Q11–Q13 |
| `sht/cai-dat-va-quyen.md` (bảng Cài đặt, menu tài khoản, `:193-194` bỏ `⚠ Chờ gộp: cr196-a13-company-shell`) | `⚠ Đã đổi tiếp` | visibility, a13 |
- **Bảng luật quyền trước/sau (mật khẩu, mở lại, quản trị):**
| Luật | Trước (Q8/Q10; a9-staff-api, a14-staff-ui) | Sau, đang hiệu lực | Câu chốt `file:dòng` |
|---|---|---|---|
| Ai cấp lại mật khẩu tạm | Nhân viên: Quản trị | Phân quyền: Quản trị (quản trị công ty) hoặc Evolu; người chỉ có Nhân viên: Quản trị bị 403 (Q11) | `company/nhan-vien-tai-khoan.md:5` (luật hiện hành), `:23` |
| Ai mở lại / bật lại tài khoản | Nhân viên: Quản trị | Phân quyền: Quản trị; gỡ khoá tạm người đang làm, đối tác, Evolu giữ như trước (Q12) | `company/nhan-vien-mo-lai.md:5` |
| Người đang hoặc từng là quản trị | quản trị khác ⇒ `protected` | chỉ Evolu; đang là ⇒ `protected`, từng là ⇒ `was_admin`; áp `/admin/users/:id/reset-password`, `/unlock` (khi `active=false`) (Q13) | `company/nhan-vien-cap-lai-mat-khau-q13.md:5`, `company/nhan-vien-mo-lai.md:5` |
| Cờ `was_company_admin` (0047) | không có | trigger `users_derive_role` bật, không tự tắt | `admin/co-quan-tri-cong-ty.md:5`; code `packages/db/migrations/0047_cr196_was_company_admin.sql:3,24` |
| Cờ trong danh sách | `can_reset_password` theo mức | `can_reset_password`, `can_reopen` do máy chủ; người không phải quản trị công ty luôn false | `company/nhan-vien-tai-khoan.md` (Yêu cầu «Cờ trong danh sách») |
Chú thích `⚠ Đã đổi tiếp` đặt ở `company/nhan-vien-api.md:11` (Quyền ghi), `:22-23` (hai Kịch bản), `sht/cong-ty-nhan-vien.md` (hai Kịch bản), `sht/cong-ty-them-nhan-vien.md` (trùng người đã nghỉ).
- **Grep `docs/current` (cấp lại mật khẩu, mở lại, unlock, reset-password, was_company_admin, tenant_admin, chưa đăng nhập):** ngoài 25 file mới, câu về mật khẩu/mở lại chỉ còn ở `admin/tenant-user.md:18`, `community/nghiep-vu.md:28` (đã gắn `⚠ Đã đổi tiếp`); không còn câu nào theo Q8/Q10 mà không được gắn dấu.
- **Quy trình, AI, bí mật (TECH-DEBT #328):** không tìm thấy mục #328 trong `docs/TECH-DEBT.md`. Câu chốt Q4: `docs/specs/CR-196/decisions.md:36` và `nghiep-vu.md:94`, `:364` (Nhân viên: Quản trị không kèm quyền quy trình, AI, bí mật; không thành tenant_admin). Các nguồn khớp nhau, không có mâu thuẫn để ghi «Chưa rõ».
- **Lệch spec ↔ code: 0.** Đã Grep có: `staff.rules.ts:82-109` (`no_perm_admin`, `protected`, `was_admin`, thứ tự luật), `staff.routes.ts:59-62` (reopen/reset-password gác `requireArea("perm","admin")`), `users.service.ts:319-322` (`guardUnlock`, Q12), `:349-353` (`assertReset`), `0047_cr196_was_company_admin.sql`, mã lỗi `ROLE_DERIVED`/`LAST_PERM_ADMIN`/`LAST_STAFF_ADMIN`/`STAFF_LEFT_EXISTS`/`DEFAULT_ROLE_PROTECTED`/`ABOVE_CEILING`/`SELF_ROLE_CHANGE`/`REASON_REQUIRED` ở `apps/admin-api/src/lib/errors.ts`, nút «Mở CÔNG TY» (`OpenCompanyButton.tsx`), menu tài khoản không còn «Thành viên & điểm đối tác». Chưa Grep: ngưỡng p95 (150 ms), 500 chức danh/người, hiệu lực 44px.
- **Chờ gộp mới (4):** `company/nhan-vien-api.md:16` (cr197-staff-form: email bắt buộc khi thêm nhân viên); `sht/cong-ty-them-nhan-vien.md:6` (cr197-staff-form); `sht/cong-ty-nhan-vien.md:6` (cr197-staff-table); `company/nhan-vien-tai-khoan-ui.md:12` (cr197-staff-form: mục «Cấp lại mật khẩu tạm» hiện mờ kèm lý do, không ẩn). Chưa thấy `cr198-*` đổi các mục này.
- **Chưa rõ (3):**
  1. Cảnh báo/hỏi xác nhận khi cấp quyền quản trị cho nhóm (cr197-staff-form) chưa gộp nên `admin/gac-khu-vuc.md` chưa nói; Delta cr196-a9-staff-api hỏi «chuyển nhóm có Phân quyền: Quản trị cho người chưa có email có bị chặn không»: code trả lời `roles.service.ts:150-153` (`EMAIL_REQUIRED`) nhưng spec CR-196 chưa viết. Không tự thêm vào docs/current.
  2. Hộp «Cho nghỉ việc» yêu cầu Nhân viên: Quản trị (`company/cho-nghi-viec.md`), trong khi cấp lại mật khẩu/mở lại cần Phân quyền: Quản trị (Q11–Q12): ba thao tác nhân sự có hai mức khác nhau; spec không nêu lý do, giữ nguyên.
  3. `company/nhan-vien-api.md` nêu «Mở lại và cấp lại mật khẩu» là một Yêu cầu có Kịch bản gốc (a9) mà Delta Q11/Q12 đã thay ở phần quyền; giữ hai Kịch bản và gắn dấu, chưa có spec riêng nói người nào chạy được trên API cũ `/admin/users/*` ngoài `company/nhan-vien-tai-khoan.md`.
- **Mục mở d1–d7 còn lại (chưa đổi):** 3 Chờ gộp cũ (`engine/quy-trinh-3-cong-ty.md:7`, `engine/quy-trinh-cr127.md:50`, `pack-contracts/tin-nhan.md:107`) còn nguyên; hai mục Chờ gộp cr196-a13 (`sht/cai-dat-va-quyen.md:193-194`) đã gỡ vì lát đã áp.
- **Tranh chấp test trong Delta cr196-a9-staff-api (đã QC xử lý 26/11):** không đưa vào docs/current.

- Điều phối soát: khôi phục Yêu cầu «Không có «Tắt 2FA» ở CÔNG TY» (Q6) ở `company/nhan-vien-tai-khoan.md` và Kịch bản menu ở `company/nhan-vien-tai-khoan-ui.md`. Đây là luật cấm đang có test, không phải đề xuất 2FA; câu «KHÔNG đưa vào» ở trên không còn đúng. Luật API cũ đã có: `reset-password` ở Q13 và Q11, `unlock` ở Q12.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d10)

Không thay đổi hành vi (lý do: chỉ gộp tài liệu Delta vào docs/current, không đổi code)

## Việc còn lại
- 4 lát đỏ liên kết test (bảng trên): sửa liên kết rồi `openspec:archive`, KHÔNG áp Delta lần hai. Hai lát (cr196-account-help, cr196-a14-staff-ui) liên quan trực tiếp tới cr197-staff-form/table: gộp đợt 9 rồi đối chiếu `⚠ Chờ gộp`.
- Chưa gộp: cr197-*, cr198-*, các lát d1–d7 đã áp nhưng đỏ liên kết (xem d7).
