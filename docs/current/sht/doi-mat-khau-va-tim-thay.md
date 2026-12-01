# Sổ Hợp Tác · Đổi mật khẩu tại chỗ và công tắc «cho tìm thấy» (CR-187)

Cập nhật: 2026-12-01 · Nguồn: cr187-pw-and-discover (đợt gop-2026-12-01-d6).

#### Yêu cầu: Đổi mật khẩu tại chỗ trong Sổ Hợp Tác (nguồn: cr187-pw-and-discover)
Menu tài khoản mở hộp thoại hiện tại / mới / nhập lại; độ mạnh hiện khi gõ.
- Kịch bản: khi nhập sai mật khẩu hiện tại thì lỗi hiện trong hộp [test: apps/workspace-web/src/features/shell/lib/change-password.test.ts » sai mật khẩu hiện tại (400 INVALID_CURRENT_PASSWORD) ⇒ lỗi ở ô hiện tại]
- Kịch bản: khi nhập đúng và khớp thì gọi API đổi mật khẩu một lần [test: apps/workspace-web/src/features/shell/lib/change-password.test.ts » hợp lệ ⇒ gọi API với (hiện tại, mới) và báo ok]
- Kịch bản: hành trình đổi mật khẩu trong trình duyệt [test: e2e/contracts-web/cr187-password.cw.ts » đổi mật khẩu tại chỗ: sai hiện tại ⇒ lỗi trong hộp, rồi đúng ⇒ đã đổi]

#### Yêu cầu: Công tắc «Cho công ty khác tìm thấy công ty mình» ở Đối tác (nguồn: cr187-pw-and-discover)
Chỉ quản trị công ty thấy; bật khi đủ tên pháp lý + MST, thiếu thì khoá và nói lý do; đã gỡ khỏi Admin.
⚠ Đã đổi tiếp (cr191-partner-connect, đã gộp): công tắc nay do quản trị Sổ Hợp Tác (nhóm Toàn quyền) đổi; vai khác THẤY công tắc khoá kèm lý do thay vì không thấy; xem [ket-noi-doi-tac.md](ket-noi-doi-tac.md).
- Kịch bản: khi vai khác quản trị công ty thì không thấy thẻ [test: apps/workspace-web/src/features/partners/lib/discoverable.test.ts » vai khác quản trị công ty không thấy thẻ] ⚠ Test: tiêu đề không còn trong file ⚠ Đã đổi tiếp (cr191-partner-connect): vai khác thấy công tắc khoá kèm lý do
- Kịch bản: khi thiếu MST thì công tắc khoá và báo lý do [test: apps/workspace-web/src/features/partners/lib/discoverable.test.ts » thiếu MST hoặc tên pháp lý ⇒ khoá + báo lý do]
- Kịch bản: hành trình bật công tắc [test: e2e/contracts-web/cr187-discover.cw.ts » quản trị công ty: bật công tắc ⇒ một PUT {listed:true}] ⚠ Test: tiêu đề không còn trong file
