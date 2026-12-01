# Sổ Hợp Tác · Tên người duyệt trên «Các bước duyệt» (CR-139)

Cập nhật: 2026-12-01 · Nguồn: cr139b-ui (đợt gop-2026-12-01-d1).

#### Yêu cầu: «Các bước duyệt» hiện tên người duyệt đã được chọn (nguồn: cr139b-ui)
Bước có người duyệt đích danh, trưởng phòng (head_only) hoặc «trưởng phòng của người gửi» hiện «· Tên»; bước «trưởng phòng của người gửi» không tìm được ai ⇒ dòng nhắc quản trị công ty duyệt thay và hãy đặt trưởng phòng; preview cảnh báo (không chặn) khi công ty chưa có phòng nào có trưởng.
- Kịch bản: hành trình cuong.le gửi ⇒ thẻ hiện Trần Thị Bình, chỉ binh.tran duyệt được [test: e2e/journey-approval/cr139b-starter-head.spec.ts » starter_head · thẻ hiện tên trưởng phòng]
