# Ký trên tài liệu · nối API: caption và câu lỗi (fix-cr181-web)

Cập nhật: 2026-12-01 · Nguồn: fix-cr181-web (đợt gop-2026-12-01-d4).

#### Yêu cầu: Ký trên tài liệu nối API (nguồn: fix-cr181-web)
Lưu chữ ký gửi cờ caption (true khi định dạng công ty có dòng dưới chữ ký); máy chủ tự dựng dòng chữ. Mỗi mã lỗi ký có câu nghiệp vụ; bản cũ tự tải lại phiên.
- Kịch bản: khi lưu chữ ký thì body qua được SignSaveBodySchema với caption boolean [test: apps/workspace-web/src/features/doc-sign/doc-sign-api.test.tsx » fix-cr181-web · body khớp schema contracts]
- Kịch bản: khi API trả lỗi ký thì hiện câu riêng, mã lạ ⇒ câu chung [test: apps/workspace-web/src/features/doc-sign/doc-sign-api.test.tsx » signErrorKey: mọi mã đã biết có câu riêng]
