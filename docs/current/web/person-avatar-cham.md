# Chạm avatar hiện họ tên (CR-185)

Cập nhật: 2026-12-01 · Nguồn: fix-cr185-tap (đợt gop-2026-12-01-d5).

#### Yêu cầu: Chạm avatar hiện họ tên (nguồn: fix-cr185-tap)
Trên điện thoại, chạm một cái vào avatar người (kể cả khi ngón rung nhẹ) hiện họ tên trong 2,5 s; kéo xa hơn 10px là cuộn, không hiện.
- Kịch bản: khi ngón tay lệch dưới 10px thì vẫn là chạm, trên 10px là cuộn [test: packages/web-kit/src/ui/kit/touch-tip.test.ts » ngón tay rung vài px vẫn là chạm, kéo xa là cuộn]
