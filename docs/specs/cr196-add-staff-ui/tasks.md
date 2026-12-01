---
id: cr196-add-staff-ui
lát: cr196-add-staff-ui
cr: CR-196
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
- N11: `handleAppError` (query-errors.ts) quyết định: 403 luôn nạp lại `/me` + `reportForbidden`; 409 chỉ toast khi mutation không có `meta.ownConflict`.
- N12: tách lời hỏi mở lại tài khoản thành `ReopenAsk`, tự cuộn vào vùng nhìn thấy, nút cao ≥ 44px trên điện thoại.

## Làm
- [x] Test đỏ trước (thiếu `handleAppError`, thiếu `ReopenAsk`), rồi sửa.
- [x] `query-client.ts`: QueryCache dùng hàm cũ; MutationCache đọc `mutation.meta`.
- [x] Cờ `meta: { ownConflict: true }` (khai báo kiểu qua `Register.mutationMeta`) cho 11 mutation của `features/company`.
- [x] `ReopenAsk.tsx` + dùng trong `AddStaffDialog.tsx` (còn 166 dòng).

## Không làm / Chạm
Không đổi quyền, API, contract, migration, toast kit, e2e. Mutation ngoài `features/company` và lỗi của query giữ nguyên.

## Test tối thiểu
- `apps/workspace-web/src/features/pack-state/lib/query-errors.test.ts`
- `apps/workspace-web/src/features/company/staff/ReopenAsk.test.tsx`

## Quyết định trong lúc làm
- Gắn cờ cho cả 11 mutation: DeleteRole, RoleDialog, RoleSelect, AddStaff (tạo + mở lại), MoveDialog, Offboard, use-staff-actions (mở lại), DeleteTitle, TitleDialog, use-member-titles. Mỗi cái đã đọc: lỗi nào cũng ra câu qua `*ErrorKey` (toast.error hoặc lỗi tại ô/khối chặn), nên không mất thông báo.
- `createAccountRunner` (reset mật khẩu, không phải useMutation) không có cờ vì không đi qua MutationCache.
- Nút trong lời hỏi dùng `size="sm"` (kit đã có `max-sm:min-h-11`) + class dự phòng.

## Việc còn lại (QC viết e2e, cần trình duyệt)
- [x] (QC) Không có toast sai: thêm nhân viên trùng người đã nghỉ ⇒ lời hỏi hiện, KHÔNG có toast «Dữ liệu vừa được người khác cập nhật — tải lại để xem.».
- [x] (QC) Ở 390px: bộ chọn `[data-testid="staff-reopen-ask"]` (role alert) và nút «Mở lại tài khoản» (`getByRole("button", { name: "Mở lại tài khoản" })`) nằm trọn trong vùng nhìn thấy, cao ≥ 44px. Người không có Phân quyền: Quản trị: thấy câu «Nhờ quản trị công ty mở lại tài khoản.», không có nút.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-2026-12-01-d8)

### MODIFIED admin/ho-so-cong-ty.md
#### Yêu cầu: Thông báo lỗi 409 không trùng
Màn hình tự báo lỗi nghiệp vụ 409 thì không hiện thêm toast «dữ liệu vừa được cập nhật»; lỗi 403 vẫn nạp lại quyền.
- Kịch bản: khi 409 không có cờ thì có toast chung [test: apps/workspace-web/src/features/pack-state/lib/query-errors.test.ts » 409 không có cờ thì có toast]
- Kịch bản: khi 409 có cờ ownConflict thì không toast chung [test: apps/workspace-web/src/features/pack-state/lib/query-errors.test.ts » 409 có cờ ownConflict thì không toast]
- Kịch bản: khi 403 có cờ thì vẫn nạp lại me và reportForbidden [test: apps/workspace-web/src/features/pack-state/lib/query-errors.test.ts » 403 có cờ vẫn nạp lại me và reportForbidden]

#### Yêu cầu: Lời hỏi mở lại tài khoản thấy trọn trên điện thoại
Lời hỏi tự cuộn vào vùng nhìn thấy, nút cao ít nhất 44px; người không có Phân quyền: Quản trị chỉ thấy câu nhắc.
- Kịch bản: khi có quyền thì thấy lời hỏi và nút Mở lại tài khoản [test: apps/workspace-web/src/features/company/staff/ReopenAsk.test.tsx » canPerm true thì có lời hỏi và nút Mở lại tài khoản]
- Kịch bản: khi không có quyền thì chỉ thấy câu nhắc [test: apps/workspace-web/src/features/company/staff/ReopenAsk.test.tsx » canPerm false thì chỉ có câu nhắc, không có nút]
- Kịch bản: cuộn ở 390px và không có toast sai [test: e2e/cr196/reopen.spec.ts » CR-196 N12 · 390×844: lời hỏi và nút «Mở lại tài khoản» nằm trọn vùng cuộn, không bị chân hộp che, nút cao ≥ 44px, không tràn ngang]
