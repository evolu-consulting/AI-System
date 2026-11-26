---
id: cr196-a18-e2e
lát: cr196-a18-e2e
cr: CR-196
làn: nhanh
migration: không
phụ thuộc: A1–A17
---
## Plan (ngắn)
Việc e2e riêng `cr196` (stack thật journey-approval: admin-api + hub-api + workspace-web) chứa hành trình A1–A12 và 5 spec màn hình đợt A (trước đó dựng nhầm trên admin-web + người dùng `acme/binh/an` không tồn tại ở workspace-web). Sửa e2e cũ theo nhãn mới (tenant_admin hết tab «Thành viên» ở admin-web; OrgPage admin bị gỡ).

## Làm
- [x] `e2e/cr196/` : `playwright.cr196.config.ts` (cổng 3600..3607, DB `cr196`, Redis DB journey), `_cr196-stack.ts` (nhóm Kế toán, chức danh, người «Chưa đăng nhập»/«Đã nghỉ»), `_cr196-kit.ts` (nhân vật An/Bình/Quân/Khoa, API, đăng nhập)
- [x] Công ty mới `cr196` (hành trình), `cr196s` (4 spec màn hình), `cr196o` (Cho nghỉ việc, phá dữ liệu) trong `e2e/journey-approval/_ja-stack.ts`; đăng ký META `test-e2e-par.rules.ts`
- [x] 5 spec chuyển từ `e2e/cr196-*.spec.ts` sang `e2e/cr196/*.spec.ts`, dùng fixture thật (không còn `acme`/`binh`/`an`/id giả)
- [x] Sửa cũ: `cr112-nav`, `cr121-c14-tabs` (tenant_admin 4 tab), `cr196-admin-cleanup` (id thật), xoá `cr189-admin-org-ui` (màn Cơ cấu admin đã gỡ ở A17)
- [ ] Kết quả chạy evotest + khoá `tests/.lock` (xem «Việc còn lại»)

## Không làm / Chạm
Không sửa mã sản phẩm. A13 (backfill bản sao prod) phủ bởi int `packages/db/src/cr196-backfill.int.test.ts`.
Chưa phủ bằng e2e (đợt B chưa có UI hoặc cần quy trình duyệt): tab «Việc cả công ty» (A6 kiểm bằng `/auth/me` đổi mức ngay), ô «Phụ trách hợp đồng» (A11 kiểm danh sách đang làm), duyệt bước 2 của Khoa (A9 kiểm chỉ-xem), chuông gộp (A10).

## Test tối thiểu
`powershell -File deploy/evotest/run-tests.ps1 -Step e2e -Filter cr196`

## Quyết định trong lúc làm
- Nhân vật: An = `e2e-giamdoc` (quản trị), Bình = `e2e-kd-truong`, Quân = `e2e-kd-nv`, Khoa = `e2e-ketoan`, Trang tạo trong spec.
- 4 spec màn hình dùng chung công ty `cr196s`; Cho nghỉ việc dùng `cr196o` vì đổi dữ liệu không hoàn tác.
- Ca «bị chặn» của Cho nghỉ việc dựng bằng API: đưa Bình sang nhóm «Không dùng Hợp đồng» rồi trả lại.

## Delta (so với docs/current)
Trạng thái gộp: chưa gộp

### ADDED web/cong-ty-nghiem-thu-dot-a.md
#### Yêu cầu: Hành trình nghiệm thu đợt A (mỗi bước do đúng vai làm)
- Kịch bản: A1 thêm chức danh Phó giám đốc gợi ý nhóm Quản lý [test: e2e/cr196/journey-a.spec.ts » A1 · An thêm chức danh]
- Kịch bản: A2 gán kiêm nhiệm không đổi quyền [test: e2e/cr196/journey-a.spec.ts » A2 · An gán Bình kiêm nhiệm]
- Kịch bản: A3 đổi tên chức danh thì người giữ đổi theo [test: e2e/cr196/journey-a.spec.ts » A3 · An đổi tên]
- Kịch bản: A4 thêm nhân viên, nhóm quyền tự điền, mật khẩu tạm một lần [test: e2e/cr196/journey-a.spec.ts » A4 · An thêm]
- Kịch bản: A5 nhân viên mới đăng nhập bằng email và đổi mật khẩu [test: e2e/cr196/journey-a.spec.ts » A5 · Trang đăng nhập]
- Kịch bản: A6 gán nhóm mới có hiệu lực ngay không đăng nhập lại [test: e2e/cr196/journey-a.spec.ts » A6 · An tạo nhóm]
- Kịch bản: A7 người không có Phân quyền chỉ xem, API từ chối [test: e2e/cr196/journey-a.spec.ts » A7 · Bình mở Nhóm quyền]
- Kịch bản: A8 không tắt được người quản trị cuối [test: e2e/cr196/journey-a.spec.ts » A8 · An tắt Phân quyền]
- Kịch bản: A9 người chỉ xem hợp đồng không sửa được [test: e2e/cr196/journey-a.spec.ts » A9 · Khoa]
- Kịch bản: A10 cho nghỉ việc chuyển hợp đồng và đăng xuất [test: e2e/cr196/journey-a.spec.ts » A10 · An cho Quân nghỉ]
- Kịch bản: A11 người nghỉ không còn trong danh sách đang làm [test: e2e/cr196/journey-a.spec.ts » A11 · Bình]
- Kịch bản: A12 mở lại tài khoản thì đăng nhập lại, nhóm Nhân viên [test: e2e/cr196/journey-a.spec.ts » A12 · An mở lại]
- Kịch bản: A13 người dùng cũ sau backfill giữ quyền [test: packages/db/src/cr196-backfill.int.test.ts » Q3 · chạy backfill]

## Lỗi sản phẩm
- `apps/workspace-web/src/platform/auth/domain/login-machine.ts:34-52` (`AccessCaps`/`capsOf`/`isOpen`) + `features/auth/lib/guard.ts:59` (`requireSession` → `bouncesHome`): module «company» (`/company/*`, A13) không có trong `caps` (chỉ contracts/community) ⇒ MỌI điều hướng tới `/company/staff` và `/company/roles` (gõ URL hoặc bấm thanh bên «Nhân viên & sơ đồ»/«Nhóm quyền») bị đẩy về `/contracts` (Tổng quan). Tái hiện: đăng nhập quản trị công ty vào Sổ Hợp Tác, bấm «Nhân viên & sơ đồ» ⇒ vẫn ở Tổng quan. Màn CÔNG TY không dùng được ⇒ chặn cả 6 spec job `cr196` (evotest 876f495de: 0 pass 6 fail, `company-tab-*`/`company-roles-page` không bao giờ hiện). Cần sửa: `isOpen`/caps cho module `company` theo `me.company` (mức ≥ Xem một khu vực).
- (A20 đã gieo nhóm quyền khi tạo công ty; stack e2e không còn gieo bằng SQL, chỉ đặt locale vi.)
- Admin-web, tenant_admin (BR-QT-1/7 bỏ có chủ ý) làm 4 ca cũ đỏ trên evotest (run root@1): `e2e/access-user-tab.spec.ts` (ADM-FR-36 · lan: bảng «Users»), `e2e/groups-list.spec.ts` (ADM-FR-62 · M3-R24: tab «Thành viên» không còn), `e2e/partners.spec.ts` (ADM-FR-74: mục con «Đối tác»), `e2e/users.spec.ts` (ADM-FR-04 · BR-09: bảng «Users»). Không phải lỗi sản phẩm: ca viết cho hành vi đã gỡ; chưa sửa (xem «Việc còn lại»).

## Việc còn lại
- Sau khi sửa lỗi `company` caps ở trên: chạy lại `run-tests.ps1 -Step e2e -Filter cr196`; đỏ nào còn lại là selector/nhãn của 5 spec cũ + hành trình A1–A12 (chưa từng chạy tới ca nào) ⇒ qc sửa rồi `test:lock:write`. Spec mở trang bằng `goCompany` (thanh bên + tab); khi sửa xong có thể quay về `page.goto`.
- Root admin-web đã sửa theo A12 và xanh (evotest: users, partners, groups-list, access-user-tab, cr112-nav, cr121-c14-tabs, cr196-admin-cleanup: 29 pass; ca users «hoa sửa chính mình» bỏ sang cr196/staff).
- Chưa làm (hết lượt, bị chặn bởi lỗi sản phẩm không liên quan): `e2e/contracts-web` (`legacy-routes.cw.ts`, `mobile-rules.cw.ts`, `org-visibility.cw.ts` còn `/contracts/settings/members`; mục «Sơ đồ tổ chức» đã chuyển sang CÔNG TY), ảnh nền `s01-login-*` (nhãn «Tên đăng nhập hoặc email»), `e2e/deployed/02-contracts-pages.deployed.ts`. Chưa chạy job contracts-web.
