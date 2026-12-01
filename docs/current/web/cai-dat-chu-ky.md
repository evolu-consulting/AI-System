# Web · Mục «Chữ ký» trong Cài đặt (fix-cr181-uat)

Cập nhật: 2026-12-01 · Nguồn: fix-cr181-uat (đợt gop-2026-12-01-d4).

#### Yêu cầu: Mục «Chữ ký» trong Cài đặt (nguồn: fix-cr181-uat)
Nhóm «Chung» với mục «Chữ ký» luôn có trong Cài đặt cho mọi thành viên, kể cả khi chưa nhận ra gói nào; chỉ quản trị công ty sửa được.
- Kịch bản: khi chưa nhận ra gói nào thì vẫn có mục Chữ ký [test: apps/workspace-web/src/features/settings/components/SettingsNav.test.ts » fix-cr181-uat · lỗi 4 · chưa nhận ra gói nào (đang tải / quyền gói trống) ⇒ vẫn có «Chữ ký» (mọi thành viên thấy)]
