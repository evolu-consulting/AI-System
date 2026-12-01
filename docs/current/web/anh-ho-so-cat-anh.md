# Cắt và thu nhỏ ảnh đại diện, ảnh bìa (CR-192)

Cập nhật: 2026-12-01 · Nguồn: cr192-img-client (đợt gop-2026-12-01-d6).

#### Yêu cầu: Cắt và thu nhỏ ảnh đại diện, ảnh bìa (nguồn: cr192-img-client)
Chọn ảnh đại diện hoặc ảnh bìa (cá nhân, công ty) mở hộp cắt: kéo chọn vùng, phóng 1–3×; đại diện khung tròn, bìa tỉ lệ 3:1. Máy người dùng thu nhỏ: đại diện 400×400 ≤ 150 KB, bìa 1200×400 ≤ 400 KB; ảnh lớn không bị từ chối.
- Kịch bản: khi chọn vùng và phóng thì toạ độ cắt nằm trong ảnh [test: apps/workspace-web/src/shared/image-crop/crop.test.ts » tâm ra ngoài ảnh ⇒ kẹp trong ảnh]
- Kịch bản: khi ảnh 6000×4000 thì đại diện vẫn ra 400×400 dưới 150 KB [test: apps/workspace-web/src/shared/image-crop/crop.test.ts » đại diện: ảnh 6000×4000 vẫn ra 400×400 dưới 150 KB]
- Kịch bản: khi ảnh bìa thì ra 1200×400 dưới 400 KB [test: apps/workspace-web/src/shared/image-crop/crop.test.ts » bìa: 1200×400 dưới 400 KB]
- Kịch bản: khi vẫn quá nặng thì thu nhỏ dần, không từ chối [test: apps/workspace-web/src/shared/image-crop/crop.test.ts » chất lượng nhỏ nhất vẫn quá nặng ⇒ thu nhỏ dần, không từ chối]
- Kịch bản: khi chọn ảnh qua hộp cắt thì bố cục hồ sơ không đổi [test: e2e/community-web/cr192-crop.cs.ts » C1 · đổi ảnh đại diện qua hộp cắt, bố cục hồ sơ không đổi]

#### Yêu cầu: Bìa mặc định (nguồn: cr192-img-client)
Chưa có ảnh bìa ⇒ dải màu chuyển theo màu chính, không chữ, đẹp cả sáng và tối; không có «Dùng ảnh mẫu».
- Kịch bản: khi chưa có bìa thì thấy dải màu trơn không chữ [test: e2e/community-web/cr192-crop.cs.ts » C2 · ảnh bìa 6000×4000: hộp cắt 3:1, ra 1200×400, huỷ không đổi]
