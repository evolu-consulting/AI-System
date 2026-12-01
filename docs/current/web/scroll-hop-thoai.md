# Cuộn trang và hộp thoại (CR-193)

Cập nhật: 2026-12-01 · Nguồn: cr193-shell (đợt gop-2026-12-01-d7).

#### Yêu cầu: Chuyển trang về đầu, Back khôi phục (nguồn: cr193-shell)
Mở trang mới ⇒ vùng cuộn chính ở đầu; Back ⇒ về đúng chỗ đã đọc; đổi query cùng trang không nhảy.
- Kịch bản: khi chuyển sang trang khác thì cuộn về đầu [test: packages/web-kit/src/scroll-policy.test.ts » đổi trang ⇒ xử lý (về đầu)]
- Kịch bản: khi chỉ đổi query cùng trang thì không cuộn [test: packages/web-kit/src/scroll-policy.test.ts » cùng trang (đổi query/tab) ⇒ không cuộn]
- Kịch bản: khi cuộn, sang trang khác rồi Back thì về vị trí cũ [test: e2e/contracts-web/cr193-scroll.cw.ts » chuyển trang về đầu, Back khôi phục vị trí đã cuộn]

#### Yêu cầu: Tiêu đề và nút «x» hộp thoại canh giữa dọc (nguồn: cr193-shell)
- Kịch bản: khi mở hộp thoại thì tiêu đề và nút «x» cùng hàng 24px [test: thủ công — chỉ là lớp CSS, soát bằng mắt]
