# Community · Hồ sơ người: ảnh đại diện, ảnh bìa, thẻ người (CR-147b)

Cập nhật: 2026-12-01 · Nguồn: cr147b-people-profile (đợt gop-2026-12-01-d2).

#### Yêu cầu: Người dùng tự đổi ảnh đại diện (nguồn: cr147b-people-profile)
Ảnh JPG/PNG/WebP ≤ 2 MB, client cắt vuông giữa ảnh (≤ 256 px); chưa có ảnh ⇒ chữ cái đầu; có nút xoá. Chỉ đổi được ảnh của chính mình.
- Kịch bản: khi người dùng chọn ảnh hợp lệ thì lưu, đọc lại thấy ảnh, xoá bằng null thì về chữ cái đầu [test: apps/hub-api/src/modules/people/people.int.test.ts » tự đổi avatar + ảnh bìa, đọc lại, xoá bằng null]
- Kịch bản: khi người khác cùng công ty hoặc công ty khác ghi vào hàng của tôi thì bị chặn (RLS) [test: apps/hub-api/src/modules/people/people.int.test.ts » N2 · người khác cùng công ty không ghi được hàng của tôi]
- Kịch bản: khi ảnh sai định dạng hoặc quá lớn thì bị từ chối [test: apps/hub-api/src/modules/people/people.int.test.ts » luật ảnh (cùng CR-138)]
- Kịch bản: khi chọn tệp thì kiểm định dạng/dung lượng theo loại ảnh và cắt vuông giữa ảnh [test: apps/workspace-web/src/modules/community/domain/image.test.ts » định dạng + dung lượng theo loại ảnh; apps/workspace-web/src/modules/community/domain/image.test.ts » cắt vuông giữa ảnh] ⚠ Test: file không tồn tại
- Kịch bản: khi chưa có ảnh thì avatar là chữ cái đầu của tên (một từ ⇒ 1 chữ, nhiều từ ⇒ từ đầu + từ cuối) [test: packages/web-kit/src/ui/PersonAvatar.test.ts » một từ ⇒ 1 chữ]
- Kịch bản: khi người dùng đổi rồi xoá ảnh ở hồ sơ cá nhân thì thấy ảnh, tải lại vẫn còn, xoá về chữ cái đầu [test: e2e/community-web/cr147b-people.cs.ts » P1 · đổi + xoá ảnh đại diện ở hồ sơ cá nhân]

#### Yêu cầu: Ảnh bìa hồ sơ cá nhân (nguồn: cr147b-people-profile)
Chỉ chính người đó đổi; cùng luật PNG/JPG/WebP ≤ 3 MB với ảnh bìa công ty.
- Kịch bản: khi tệp sai định dạng thì báo «Chỉ nhận ảnh JPG, PNG hoặc WebP» và không lưu; ảnh hợp lệ thì còn sau khi tải lại [test: e2e/community-web/cr147b-people.cs.ts » P2 · ảnh bìa cá nhân: đổi, tải lại còn, tệp sai định dạng bị từ chối]

#### Yêu cầu: Chủ sở hữu đổi ảnh bìa công ty ngay ở hồ sơ công ty (nguồn: cr147b-people-profile)
Dùng chung nguồn `company_settings.cover` (CR-138), không lưu chỗ thứ hai; nút «Đổi ảnh bìa» chỉ hiện khi `caps.companyAdmin`.
- Kịch bản: khi người không phải chủ sở hữu hoặc đối tác đổi ảnh bìa công ty thì 403 và ảnh không đổi [test: apps/hub-api/src/modules/packs/contracts/company-cover.int.test.ts » không phải chủ sở hữu (editor) ⇒ 403, đối tác ⇒ 403]
- Kịch bản: khi chủ sở hữu đổi hoặc xoá thì người khác thấy ngay và cùng nguồn với /company/cover [test: apps/hub-api/src/modules/packs/contracts/company-cover.int.test.ts » chủ sở hữu đổi + xoá: người khác (editor, đối tác) thấy ngay]
- Kịch bản: khi chủ sở hữu tenant B đổi thì chỉ đổi bìa của B, người tenant A mang tenant B bị 403 [test: apps/hub-api/src/modules/packs/contracts/company-cover.int.test.ts » chéo tenant: chủ sở hữu B chỉ đổi bìa của B]
- Kịch bản: khi chủ sở hữu bấm «Đổi ảnh bìa» ở trang công ty thì ảnh hiện, tải lại còn, xoá về nền màu chủ đạo [test: e2e/community-web/cr147b-people.cs.ts » P3 · chủ sở hữu đổi ảnh bìa công ty ngay ở trang công ty]

#### Yêu cầu: Thẻ người theo lô (chức vụ, phòng ban, avatar) (nguồn: cr147b-people-profile)
`GET /people?ids=` (≤ 50 id, một câu SQL) trả tên, chức vụ, avatar, phòng ban đầu tiên theo khoá; hồ sơ cá nhân hiện chức vụ + phòng ban.
- Kịch bản: khi xin nhiều id thì trả thẻ đủ trường, id lạ/chéo tenant bị bỏ [test: apps/hub-api/src/modules/people/people.int.test.ts » đọc thẻ người theo lô]
