# Cài đặt · Bật «Ký trên tài liệu» (fix-cr181-web)

Cập nhật: 2026-12-01 · Nguồn: fix-cr181-web (đợt gop-2026-12-01-d4).

#### Yêu cầu: Bật ký trên tài liệu (nguồn: fix-cr181-web)
Xác nhận xong thì lưu ngay công tắc và báo «Đã bật ký trên tài liệu», không cần bấm «Lưu định dạng».
- Kịch bản: khi xác nhận bật thì body PUT chỉ đổi cờ on_doc_enabled, đúng schema [test: apps/workspace-web/src/features/settings/signature-settings.test.tsx » onDocBody: chỉ đổi cờ trên bản đã lưu, đúng schema]
