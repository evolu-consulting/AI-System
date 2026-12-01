# CR-197 — Chỉnh giao diện sau UAT 01/12 (CÔNG TY, Hợp đồng, Bảng tin, Tin nhắn)

Người dùng duyệt 2026-12-01 («ok làm đi»): 14 mục + 3 mặc định. **Không migration.** Trello #43, #47 tạm dừng, KHÔNG thuộc CR này. Ảnh người dùng gửi: menu hợp đồng (3 nút rời), ô chọn người (dòng có viền), form sửa bài (ảnh hiện hai lần).

## Quyết định (nguồn; thắng `CR-196/nghiep-vu.md` khi lệch)
- **Q1 Email bắt buộc khi THÊM nhân viên** ở CÔNG TY, cả form và máy chủ (`StaffCreateSchema.email` bắt buộc, không null). Thay «Email (không bắt buộc)» ở `CR-196/nghiep-vu.md`. Nhân viên cũ chưa có email và «Mở lại tài khoản» giữ nguyên. `/admin/users` và CLI onboarding giữ nguyên.
- **Q2 Sửa «Ai thấy bài»** cho bài của công ty mình (người sửa được bài). Chỉ gửi `audience` khi người dùng đổi. Thu hẹp ⇒ hỏi xác nhận trước khi lưu, nói rõ công ty bị bỏ ra không còn xem được bài và bình luận. Người được nhắc: giữ đúng cách máy chủ đang làm (xem R4). Mở rộng ⇒ không gửi thêm thông báo. Bài cũ mức `cats` giữ nguyên tới khi người dùng chọn mức khác. Luật máy chủ khác các điều trên ⇒ KHÔNG sửa luật, ghi «Việc còn lại» và báo.
- **Q3 Ô chọn người chung:** chỉ 5 nơi đang dùng `PersonPick` (thêm nhân viên, chuyển phòng, cho nghỉ, uỷ quyền, gán người trong quy trình). `PersonSearchSelect` và ô khác: không đổi, điều phối ghi nợ.

## Yêu cầu
### A. Đã duyệt trước
1. **Lý do không cấp lại được mật khẩu.** Người xem có Phân quyền: Quản trị, dòng KHÁC mình, chưa nghỉ, `can_reset_password=false` ⇒ mục «Cấp lại mật khẩu tạm» vẫn hiện, mờ, kèm «Tài khoản này đang hoặc từng là quản trị công ty. Nhờ đội Evolu.» (đọc được bằng bàn phím và trên điện thoại, không chỉ tooltip). Người xem không có Phân quyền: Quản trị, dòng của mình, người đã nghỉ: như cũ. Không đổi luật máy chủ.
2. **Cảnh báo nhóm có Phân quyền: Quản trị.** Hộp Thêm nhân viên: nhóm đang chọn (kể cả tự điền) có `perm=admin` và người gọi đổi được nhóm ⇒ cảnh báo dưới ô: «Người này sẽ là quản trị công ty. Nếu quên mật khẩu, phải nhờ đội Evolu, kể cả sau khi đổi nhóm.» Đổi nhóm ngay trong bảng sang nhóm như vậy ⇒ hỏi xác nhận trước; Huỷ ⇒ không gọi API, ô về nhóm cũ. `RoleSelect` nói rõ lỗi `EMAIL_REQUIRED`: thiếu email nên chưa vào được nhóm này.

### B. Nhân viên & sơ đồ
3. **Bảng nhân viên (máy tính)** cao tối đa theo màn hình, cuộn riêng (dọc và ngang), tiêu đề cột dính, phân trang ngoài vùng cuộn. Vùng cuộn vào được bằng bàn phím. Điện thoại: cuộn cả trang như cũ.
4. **Dòng** căn giữa theo chiều dọc, chữ căn trái. Bỏ dòng mức quyền dưới Nhóm quyền (bảng và thẻ), gỡ khoá i18n không còn dùng.
5. **Chip** «Đang làm · Chưa đăng nhập · Đã nghỉ · Tất cả» cùng hàng với «Thêm nhân viên»; ô tìm + bộ lọc hàng dưới; hẹp thì xuống dòng, không tràn ngang. Người không có nút Thêm vẫn thấy chip và câu «chỉ xem».
6. **Ô chọn người chung:** phần trình bày ở `packages/web-kit` (nhận dữ liệu và chữ qua props, không gọi API); `shared/ui/PersonPick` giữ props công khai, chỉ lo tìm ở máy chủ, tải dần, thẻ người. Dòng không viền, ô tìm có biểu tượng, ảnh + tên + chức danh, ✓ ở người đang chọn, «bỏ chọn» phân biệt với người, mũi tên chuẩn. Popover rộng bằng ô khi `fill`, không thì ≥ 288px và không tràn màn hình. Có trạng thái đang tải, không có kết quả, lỗi + Thử lại. ↑ ↓ Enter Esc, trả focus về ô; vai trò combobox/listbox đúng; vùng bấm ≥ 44px ở điện thoại. Dùng được trong Dialog.
7. **Form thêm nhân viên:** email bắt buộc (Q1). Bấm Tạo ⇒ báo MỌI ô sai cùng lúc dưới từng ô, focus ô sai đầu tiên; sửa ô nào xoá lỗi ô đó. Lỗi máy chủ theo ô ⇒ dưới ô (`EMAIL_REQUIRED`, `EMAIL_TAKEN`, `USERNAME_TAKEN`); lỗi khác ⇒ khối `role="alert"` nhìn thấy trong hộp, dữ liệu đã nhập giữ nguyên. `VALIDATION_ERROR` có tên ô ⇒ dưới ô. Lời hỏi «Mở lại tài khoản» giữ nguyên (cả vị trí nhìn thấy, CR-196 N12). Test đỏ trước cho từng loại lỗi.
8. **Chức danh:** Sửa/Xoá chỉ icon, có tooltip + `aria-label` kèm tên, Xoá màu cảnh báo, ≥ 44px ở điện thoại. Hộp Thêm/Sửa chức danh: khoảng cách đầu/thân/chân đúng khuôn kit. Hướng kiểm đầu tiên: `<form>` bọc Header/Body/Footer làm mất `flex gap` của `DialogContent`.

### C. Hợp đồng · Bảng tin · Tin nhắn
9. **`/contracts/list`:** máy tính và điện thoại dùng CHUNG một menu «⋯»: Xem · Kiểm tra tệp · Xoá. Giữ điều kiện hiện/khoá (`onVerify`, `deleteAction`, lý do khi nhiều phiên bản); Xoá màu cảnh báo, cuối. Mở/bấm menu không kích hoạt bấm dòng. Áp dụng cả dòng con nếu có ba nút tương tự. Cập nhật mọi e2e, smoke, deployed, prod-journey bấm `row-view`/`row-delete` trực tiếp.
10. **Sửa «Ai thấy bài»** theo Q2, dùng lại `AudienceField`. Bài của đối tác hoặc của công ty khác: không có ô này.
11. **Ảnh/tệp khi sửa bài:** mỗi ảnh hiện đúng một lần, ảnh THẬT dưới nội dung, × gỡ từng ảnh; khi sửa thì ẩn phần ảnh/tệp chỉ xem của thẻ. Ảnh mới thêm xem trước được (thu hồi object URL). Tệp khác là dòng có tên + ×. 📎 không viền, bên trái, cùng hàng Huỷ / Lưu thay đổi. Huỷ ⇒ không đổi gì. Giữ: chỉ gửi `media` khi đổi (CR-147). Hộp đăng bài mới không đổi.
12. **«Ảnh & tệp»:** hai tab rộng bằng nhau, có icon; tab đang chọn chữ đậm + gạch chân màu chính. Tệp: icon loại, tên, dung lượng · người gửi · ngày; Xem / Tải về / Đến tin nhắn là nút icon có tooltip + `aria-label`, ≥ 44px ở điện thoại. Ảnh vẫn lưới theo tháng. Giữ `data-testid`.
13. **Thẻ khi rê vào tên:** hiện sau 600 ms; rời chuột, cuộn danh sách hoặc bấm ⇒ ẩn ngay và huỷ hẹn giờ. Focus bàn phím (`:focus-visible`) cũng xem được; focus do bấm chuột thì không. Esc đóng. Hiện nhẹ (tôn trọng `prefers-reduced-motion`), không che dòng đang xem, không bị vùng cuộn cắt. Không rò timer khi gỡ component.
14. **Mở cuộc trò chuyện:** bỏ khung xám ở thân chat; chưa có dữ liệu ⇒ vòng tải ở giữa, hiện ngay và giữ ≥ 400 ms, rồi nội dung hiện nhẹ. Đã có trong cache ⇒ mở ngay, không vòng tải. Đổi cuộc nhanh liên tiếp không hiện nội dung cuộc cũ, không rò timer. Lỗi tải không bị giữ ở vòng tải. Cuộn tới tin mới nhất và nhảy tới tin không hỏng. Vòng tải có nhãn cho trình đọc màn hình.

## Lát và bản đồ file
| Lát | Mục | Được sửa | Phụ thuộc | Model · soát |
|---|---|---|---|---|
| `cr197-staff-form` | 1, 2, 7 | `features/company/staff/{AddStaff*,StaffMenu,staff.lib,api}*`; một dòng truyền quyền cho menu ở `StaffList.tsx`; `features/company/roles/{RoleSelect,roles-logic}*`; `packages/contracts/src/company*`; `apps/admin-api/src/modules/company/staff.*`; locale `company`; `e2e/cr196/**` TRỪ `_cr196-kit.ts`, `offboard.spec.ts` | — | Sonnet · Opus |
| `cr197-person-pick` | 6 | `packages/web-kit/src/ui/**` (component mới + test), `apps/workspace-web/src/shared/ui/PersonPick*`; `packages/i18n/locales/contracts/{vi,en}.json`; `e2e/cr196/{_cr196-kit,offboard.spec}.ts`, `e2e/cr127/j03*` | — | Sonnet |
| `cr197-post-edit` | 10, 11 | `apps/workspace-web/src/modules/community/**`, locale `community`, `e2e/community-web/**`; máy chủ chỉ thêm test int | — | Sonnet · Opus |
| `cr197-messages` | 12, 13, 14 | `packages/messages-web/**`, locale tin nhắn, `e2e/cr127/j18*`, `e2e/cr169/**`, `e2e/cr179/**` | — | Sonnet |
| `cr197-staff-table` | 3, 4, 5, 8 | `features/company/staff/{StaffTab,StaffFilters,StaffList,StaffCells}*`, `features/company/titles/**`, locale `company`, `e2e/cr196/**` | sau `cr197-staff-form` và `cr197-person-pick` | Sonnet |
| `cr197-list-menu` | 9 | `features/contracts-list/**`; e2e, smoke, deployed, prod-journey dùng `row-*` | cần khoá i18n mới thì sau `cr197-person-pick` | Sonnet |

`features/**` = `apps/workspace-web/src/features/**`. `tests/.lock` mọi lát relock được; `slice:merge` tự gỡ.

## Chốt sau readiness (2026-12-01; thắng phần trên khi lệch)
- **R1 (mục 6)** Đổi vai trò button → combobox làm hỏng `e2e/cr196/_cr196-kit.ts:129-133`, `offboard.spec.ts:35,60`, `e2e/cr127/j03*:27`. Dòng 35 (`toHaveCount(0)`) sẽ xanh giả, phải đổi cùng. Lát `person-pick` sửa ba file này.
- **R2 (mục 7, Q1)** POST thiếu email ⇒ 400 `VALIDATION_ERROR`, `issues[].path=["email"]`. Giữ kiểm tra `EMAIL_REQUIRED` ở service; form xử lý cả hai mã. `details`: `{issues}` lấy `path[0]` (`display_name→name`, `role_id→roleId`, ô khác tương ứng); `{reason}`: `manager_cycle→manager`, `member_is_head→dept`; không rõ ô ⇒ khối alert. `INVALID_REFERENCE {field:"role_id"}` → `roleId`. `NOT_FOUND` khi tạo: «Dữ liệu đã chọn không còn. Tải lại rồi thử lại.»
- **R3 (mục 10)** «Thu hẹp» là hàm thuần theo cấu hình, KHÔNG so danh sách đối tác (chỉ tải 50). Không hỏi khi: không đổi; mức cũ `internal`; mức mới `all`; `companies→companies` mà cả `companies` và `tenants` mới đều chứa tập cũ. Còn lại luôn hỏi. Câu hỏi nói chung «công ty không còn trong phạm vi mới», không liệt kê tên.
- **R4 (mục 10)** Máy chủ chỉ bỏ người của công ty kết nối khỏi danh sách nhắc (`post-mention.repo.ts:168`), đối tác cùng tenant vẫn còn. Chỉ đổi `audience` thì không duyệt lại bài, kể cả mở rộng. KHÔNG sửa máy chủ. KHÔNG gửi `mentionUserIds` (sẽ tắt bước bỏ). Giao diện không hứa bỏ mọi người được nhắc. Int khoá hành vi hiện có: người sửa khác người đăng (đúng luật quyền hiện có), công ty bị bỏ ra không đọc được cả bài lẫn bình luận. Int vẫn phải khoá cả hai luật này.
  - **Người dùng chốt 2026-12-01: giữ cả hai luật máy chủ.** Tên còn trong danh sách nhắc không cho quyền xem bài; chỉ đổi «Ai thấy bài» thì không duyệt lại. Không ghi hai điểm này là nợ phải sửa. «Ai thấy bài» chọn công ty đối tác, không chọn phòng ban; nhân viên công ty mình luôn thấy bài.
- **R5 (Q1)** Mỗi người trong test có email riêng: `staff.service.int.test.ts:133,167,184,250`, `company.test.ts:58-61`, `_cr196-stack.ts:53-62`, `account-help.spec.ts:179-189`, `reopen.spec.ts:175-178,269-317`, `add-staff.spec.ts:18-31`. Ca sai định dạng tên đăng nhập cũng phải có email hợp lệ. Sửa ca POST ở `staff.service.int.test.ts:312-317`. Ca người đã nghỉ chưa có email tạo bằng seed/SQL, vẫn mở lại được.
- **R6 (mục 1)** Dùng `aria-disabled` + chặn `onSelect`, không dùng `disabled` của Radix (bàn phím bỏ qua). Người chỉ có Phân quyền: Quản trị cũng thấy mục này. `account-help.spec.ts:286,367`, `reopen.spec.ts:504`: dòng người khác ⇒ có mục mờ + lý do, dòng của mình ⇒ vẫn không có. `StaffList.tsx` truyền `ctx.canPerm`.
- **R7 (mục 2)** Nhóm quản trị: `role.levels.perm === "admin"`. Đổi trong bảng chỉ hỏi khi nhóm cũ chưa phải nhóm quản trị.
- **R8 (mục 5)** `company-levels.test.ts:59` kiểm mã nguồn `StaffTab`: giữ biểu thức `showViewOnly(...)` trong `StaffTab`; nếu chuyển đi thì `staff-table` sửa test này cùng lúc.
- **R9 (mục 9)** Dòng con (`ChildRows.tsx:99-114`) chỉ có nút Xem: giữ nguyên. Menu nằm trong portal: lọc dòng bằng `row-more`, mở menu rồi tìm mục ở cấp `page`. Sửa: `e2e/cr127/_cr127-kit.ts:111`, `flows3/_flows3-kit.ts:258`, `flows3/hop-dong-*.spec.ts:131`, `prod-journey/_kit.ts:345`, `smoke-journey/smoke-journey.smoke.ts:435,450`, `contracts-web/v2m-delete.cw.ts:50-98`, `deployed/15-user-bugs.deployed.ts:311-375`. Chỉ sửa file, KHÔNG chạy deployed hay prod-journey.
- **R10 (mục 10)** `AudienceField`: thay id cố định `aud-select` bằng `useId()`. Bài `cats`: hiện mức hiện tại bằng `audienceSummary`; đã đổi thì không chọn lại `cats`. So giá trị cuối với gốc, bỏ qua thứ tự id. `audienceError` ⇒ chặn lưu. Chỉ hiện ô khi đủ: `isHostViewer`, `authorSide="host"`, `source!=="connected"`, có `audience`, có quyền `edit`. Lưu lỗi ⇒ giữ form và báo lỗi.
- **R11 (mục 11)** Không sửa `DraftAttachments` (dùng chung với hộp đăng bài); tạo component riêng cho form sửa, ảnh qua `api.fileObjectUrl`, giữ testid `edit-attach*`. Video và mục `url` cũ: dòng có tên + ×.
- **R12 (mục 13)** Thẻ qua portal vào `body`, `position: fixed`, tự lật theo mép màn hình; bắt `scroll` ở pha capture. Focus bàn phím cũng chờ 600 ms. Không hiện cùng tooltip của `TruncText` (`ConversationRow.tsx:124`). Chỉ sửa trong `messages-web`.
- **R13 (mục 14)** Lúc mở, cả `detail` và `msgs` có `data` (kể cả đã cũ) ⇒ không vòng tải; thiếu một ⇒ có, tính 400 ms từ lúc mở; lỗi ⇒ bỏ qua thời gian chờ. Giữ `key` theo cuộc. Chưa hiện tin thì chưa đánh dấu đã đọc (`ChatView.tsx:196`). Chỉ gắn `MessageList` sau vòng tải và giữ yêu cầu nhảy tới tin. Khung chờ ở danh sách và «Ảnh & tệp» giữ nguyên.
- **R14 (test đã khoá)** CR-197 đổi nghĩa các test nêu ở R1, R2, R5, R6, R9: lát sở hữu được sửa đúng phần đó, ghi trong Delta rồi `test:lock:write`. Không nới kiểm tra khác. Test khoá khác đỏ vì hành vi mới: chỉ sửa khi plan này yêu cầu, và nêu trong báo cáo.

## Brief chung
Theo `docs/specs/CR-187/slice-brief.md`, khác: nguồn là file này; commit `[CR-197]`. Điều phối đã tạo worktree bằng `slice:new`, agent không tạo lại.
- **Xong khi:** mọi mục của lát có unit (và int nếu chạm máy chủ); `tsc` các gói đổi xanh; `openspec:check <lát>` xanh; e2e của mục đã viết hoặc cập nhật (điều phối chạy cuối đợt).
- **Được phép đỏ:** chỉ `tests/known-red.json` và `check` đỏ sẵn (TECH-DEBT #316).
- **Thời gian:** ≤ 20 phút, ≤ 60 lần gọi công cụ; quá thì commit phần xanh, ghi «Việc còn lại».
- **Perf:** không thêm lời gọi API theo từng dòng; ảnh và thẻ người vẫn theo lô; không thêm thư viện.
- Dùng kit + token màu có sẵn (`packages/web-kit/src/ui/kit/RULES.md`); nền sáng/tối, 390px không tràn ngang.

## Xong đợt
Opus soát `cr197-staff-form`, `cr197-post-edit` **trước khi gộp** → gộp từng lát → e2e một lần trên evotest → bản test → smoke → soát giao diện (giám đốc và nhân viên; 1440 và 390; sáng và tối) → `STATE.md`. Không push, không prod.
