# Sổ Hợp Tác · Nhượng quyền / Hợp tác: form và ghi kỳ (CR-152b)

Cập nhật: 2026-12-01 · Nguồn: cr152b-kinds-ui (đợt gop-2026-12-01-d2).

#### Yêu cầu: Form riêng theo loại hợp đồng (nguồn: cr152b-kinds-ui)
Chọn Nhượng quyền ⇒ ba tab Chung / Phí / Pháp lý; ô «Đã đăng ký Bộ Công Thương» và ngày chỉ hiện khi tick «Bên nhượng quyền ở nước ngoài». Chọn Hợp tác ⇒ cách chia, phần của mình %, kỳ đối soát và banner theo có chia / không chia. Ô AI chưa chắc viền vàng; hai loại không có giá trị HĐ, kho, bảng sản phẩm.
- Kịch bản: khi bên nhượng quyền không ở nước ngoài thì ô Bộ Công Thương ẩn, tick thì hiện [test: apps/workspace-web/src/features/contract-form/lib/kind-terms.test.ts » Bộ Công Thương chỉ hiện khi bên nhượng quyền ở nước ngoài]
- Kịch bản: khi chọn cách tính phí thì chỉ hiện tỷ lệ hoặc số tiền cố định, Hợp tác không chia thì ẩn phần chia [test: apps/workspace-web/src/features/contract-form/lib/kind-terms.test.ts » Nhượng quyền: tỷ lệ hoặc số tiền theo cách tính phí, Hợp tác không chia ẩn phần chia]
- Kịch bản: khi lưu thì số kiểu Việt đổi thành số, ô rỗng hoặc ẩn xoá khoá, % ngoài 0–100 bị chặn [test: apps/workspace-web/src/features/contract-form/lib/kind-terms.test.ts » thân PUT: số kiểu Việt, ô rỗng/ẩn ⇒ null, % ngoài 0–100 ⇒ bad]
- Kịch bản: khi AI chưa chắc một ô thì tô vàng tới khi người sửa [test: apps/workspace-web/src/features/contract-form/lib/kind-terms.test.ts » ô AI chưa chắc tô vàng tới khi người sửa]

#### Yêu cầu: Tóm tắt và ghi kỳ ở chi tiết hợp đồng (nguồn: cr152b-kinds-ui)
Khối tóm tắt: phí ban đầu, phí định kỳ, còn hiệu lực (Nhượng quyền) hoặc cách chia (Hợp tác) kèm danh sách kỳ. Nút «Ghi doanh thu kỳ…» (Nhượng quyền) / «Ghi đối soát kỳ…» (Hợp tác có chia) mở hộp, hiện số tiền tính ra trước khi lưu; người không có quyền sửa mốc không thấy nút; Hợp tác không chia không có nút.
- Kịch bản: khi doanh thu kỳ 820 triệu, phí 5% thì hộp hiện phí 41 triệu, thêm 1% quảng cáo thì 49,2 triệu [test: apps/workspace-web/src/features/contract-form/lib/kind-terms.test.ts » phí kỳ Nhượng quyền: 5% × 820 triệu + 1% quảng cáo = 49,2 triệu, cố định thì lấy số cố định]
- Kịch bản: khi lợi nhuận chung 500 triệu, mình 60% thì mình 300 triệu, đối tác 200 triệu, tổng đúng từng đồng [test: apps/workspace-web/src/features/contract-form/lib/kind-terms.test.ts » chia Hợp tác: mình 60% của 500 triệu = 300 triệu, đối tác 200 triệu, tổng đúng từng đồng]
- Kịch bản: khi hợp đồng còn 36 tháng thì hiện số tháng còn hiệu lực [test: apps/workspace-web/src/features/contract-form/lib/kind-terms.test.ts » số tháng còn hiệu lực]
- Kịch bản: khi người được giao ghi doanh thu kỳ cho HĐ Nhượng quyền thì thấy phí tính ra, lưu xong kỳ hiện số đã ghi [test: e2e/cr152/kinds-ui.spec.ts » Nhượng quyền theo %: tóm tắt phí + ghi doanh thu kỳ thấy phí tính ra rồi lưu]
- Kịch bản: khi Hợp tác không chia thì chỉ có ghi nhớ và không có nút ghi đối soát [test: e2e/cr152/kinds-ui.spec.ts » Hợp tác không chia: chỉ có ghi nhớ, không có nút ghi đối soát]
