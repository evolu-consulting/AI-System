---
id: cr199-unit-triage
lát: cr199-unit-triage
cr: CR-199
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
CR-199 phần A3 (TECH-DEBT #327): phân loại unit đỏ của `apps/workspace-web`. Phần 1 (phân loại) chỉ báo cáo; phần 2 (A4, commit `fix: [CR-199] …` trên nhánh này) sửa 16 ca đó.
Nhánh `slice/cr199-unit-triage` từ `staging` `b2194d98e`. Số liệu do máy này đo ngày 2026-12-01.

## Làm
- Chạy một lượt `bun run test` trong `apps/workspace-web` (script `bun test src scripts rsbuild.config.test.ts`): **1599 đạt, 16 đỏ, 1615 ca, 265 file**. Đúng 16 ca đỏ trong danh sách đã nêu, không thêm, không thiếu.
- Chạy riêng từng file đỏ (6 file, tuần tự). Chạy thêm `bun test src/modules/community` một lần (đếm lỗi nạp i18n) và vài lượt ghép hai file/thư mục để tìm nguồn rò rỉ trạng thái.
- Không ca nào có trong `tests/known-red.json`. Không file test nào nằm trong `tests/.lock`.

### Bảng 16 ca đỏ
Viết tắt: `GS` = `apps/workspace-web/src/features/my-signature`. «Riêng» = chạy một mình file đó.

| # | File » tiêu đề | Chung / riêng | Loại | Nguyên nhân | Bằng chứng | Cách sửa nhỏ nhất | Test khoá? | Rủi ro người dùng | Đã sửa (A4) |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `GS/gate.test.tsx` » màn chặn › bắt buộc ⇒ không có «Làm sau», không bắt buộc ⇒ có… | đỏ / **xanh** (9/9) | MÔI TRƯỜNG | i18n cả tiến trình đã bị file khác khởi tạo ⇒ `t()` trả chữ thật, test tìm khoá thô | nhóm A | nhóm A | không | không (chữ có đủ trong `docframe.vi.json`) | có · nhóm A (helper i18n + chữ thật) |
| 2 | `GS/gate.test.tsx` » màn chặn › initials = own… | đỏ / xanh | MÔI TRƯỜNG | như #1 | nhóm A | nhóm A | không | không | có · nhóm A (helper i18n + chữ thật) |
| 3 | `GS/gate.test.tsx` » Chữ ký của tôi › can_change = false… | đỏ / xanh | MÔI TRƯỜNG | như #1 | nhóm A | nhóm A | không | không | có · nhóm A (helper i18n + chữ thật) |
| 4 | `GS/gate.test.tsx` » Chữ ký của tôi › đã xin ⇒ báo chờ… | đỏ / xanh | MÔI TRƯỜNG | như #1 | nhóm A | nhóm A | không | không | có · nhóm A (helper i18n + chữ thật) |
| 5 | `GS/gate.test.tsx` » Chữ ký của tôi › thẻ chữ ký số «Chưa được gán» | đỏ / xanh | MÔI TRƯỜNG | như #1 | nhóm A | nhóm A | không | không | có · nhóm A (helper i18n + chữ thật) |
| 6 | `GS/my-signature.test.tsx` » SignatureCreator › chỉ hiện cách được phép | đỏ / **xanh** (12/12) | MÔI TRƯỜNG | như #1 | nhóm A | nhóm A | không | không | có · nhóm A (helper i18n + chữ thật) |
| 7 | `GS/my-signature.test.tsx` » SignatureCreator › «Làm sau» ẩn khi bắt buộc, hiện khi cho phép | đỏ / xanh | MÔI TRƯỜNG | như #1 | nhóm A | nhóm A | không | không | có · nhóm A (helper i18n + chữ thật) |
| 8 | `GS/my-signature.test.tsx` » SignatureCreator › bước chữ ký tắt có tiêu đề khác | đỏ / xanh | MÔI TRƯỜNG | như #1 | nhóm A | nhóm A | không | không | có · nhóm A (helper i18n + chữ thật) |
| 9 | `GS/my-signature.test.tsx` » CR-188 dòng dưới chữ ký + phông › ô «Dòng dưới chữ ký»… | đỏ / xanh | MÔI TRƯỜNG | như #1 | nhóm A | nhóm A | không | không | có · nhóm A (helper i18n + chữ thật) |
| 10 | `GS/sig-docs.test.tsx` » CR-188 phiên bản chữ ký › danh sách có số bản… | đỏ / **xanh** (4/4) | MÔI TRƯỜNG | như #1 | nhóm A | nhóm A | không | không | có · nhóm A (helper i18n + chữ thật) |
| 11 | `GS/sig-docs.test.tsx` » CR-188 ngăn giấy tờ đã ký › có ô lọc loại + từ ngày + đến ngày… | đỏ / xanh | MÔI TRƯỜNG | như #1 | nhóm A | nhóm A | không | không | có · nhóm A (helper i18n + chữ thật) |
| 12 | `GS/sig-docs.test.tsx` » CR-188 ngăn giấy tờ đã ký › đang tải thì không hiện «rỗng»… | đỏ / xanh | MÔI TRƯỜNG | như #1 | nhóm A | nhóm A | không | không | có · nhóm A (helper i18n + chữ thật) |
| 13 | `src/features/contract-approval/lib/card-status.test.ts` » từ vựng thẻ duyệt trong chuỗi contracts › nút người duyệt: 'Duyệt' · 'Trả lại sửa', không 'Đạt' / 'đi tới' | đỏ / **đỏ** (14/15) | **APP** (chữ) | Chuỗi mới có «đi tới» trong tệp vi của contracts, trái luật từ vựng | nhóm B | nhóm B | không | thấp, chỉ chữ | có · nhóm B (chữ «đến») |
| 14 | `src/modules/community/domain/logic.test.ts` » audience › văn bản + lỗi | đỏ / **không nạp được** (lỗi i18n, nhóm E) | **TEST CŨ** | Nhãn nhóm đổi từ «Chỉ nhà cung cấp» thành «Nhà cung cấp» có chủ ý (CR-191) | nhóm C | nhóm C | không | không | có · nhóm C/D (test theo luật mới) |
| 15 | `src/modules/community/domain/logic.test.ts` » compose + format › trường bắt buộc theo loại | đỏ / không nạp được | **TEST CŨ** | Số lượng không còn bắt buộc (CR-191) | nhóm D | nhóm D | không | không | có · nhóm C/D (test theo luật mới) |
| 16 | `src/modules/community/ui/styles/scope.test.ts` » CSS Community scoped › mọi selector có tiền tố data-mod community và biến chỉ --cm hoặc --lg | đỏ / **đỏ** (1/1) | **APP** (CSS, ngầm) + test quá chặt | 3 selector `.companyrows`/`.companyrow` không có `[data-mod="community"]`; 10 selector `.composedlg[data-mod=…]` đúng ý luật nhưng test chỉ nhận chuỗi bắt đầu bằng `[data-mod=…]` | nhóm F | nhóm F | không | thấp, chưa có va chạm thật | có · nhóm F (CSS + test) |

Tóm theo loại: **MÔI TRƯỜNG 12** (#1–#12), **APP 2** (#13 chữ, #16 CSS; không ca nào chạm chữ ký, duyệt, quyền hay dữ liệu khách), **TEST CŨ 2** (#14, #15), **CHƯA RÕ 0**.

### Nhóm A · 12 ca chữ ký: i18n bị file khác khởi tạo trước (MÔI TRƯỜNG)
- 3 file `GS/*` mong **khoá thô** (`contracts.mySig.later`…) nên chỉ đúng khi i18next CHƯA khởi tạo. Chạy riêng cả 3 file: 25/25 xanh. Chạy chung: đỏ, và nội dung nhận được là chữ thật («Create your signature», «Documents signed with this signature»).
- Nguồn rò rỉ (có bằng chứng): `bun test src/components/shared/shared.test.tsx src/features/my-signature/gate.test.tsx` ⇒ 5 đỏ; thay bằng `src/components/shared/Refreshing.test.tsx` ⇒ vẫn 5 đỏ; cả thư mục `src/components` + gate ⇒ 5 đỏ; `src/app` + gate ⇒ xanh. Hai file đó gọi `initI18n()` (`src/app/i18n.ts:60`) rồi `changeLanguage` và không trả lại (`shared.test.tsx:8-11`, `Refreshing.test.tsx:7-10`). i18next là singleton của cả tiến trình `bun test`. Ghép với `LoginForm.test`/`ReopenAsk.test` thì xanh chỉ vì gate chạy trước (cảnh báo «pass in an i18next instance»), tức đỏ hay xanh phụ thuộc thứ tự nạp. Chạy riêng `src/features/` cũng xanh phần chữ ký.
- Chữ có đủ cho các khoá được kiểm trong `packages/i18n/locales/contracts/docframe.vi.json` (đã đọc: `later`, `titleInitials`, `how.draw`, `captionLabel`, `page.locked/requested/notAssigned`, `versions.item`, `docs.title/to/empty/loadErr`). Logic chữ ký (`gate`, `allowedMethods`, `shouldBlock`…) xanh khi chạy riêng, nên không có lỗi nghiệp vụ ẩn ở nhóm này.
- Cùng loại đã vá một lần: `apps/workspace-web/src/features/settings/signature-settings.test.tsx:18-23` ép `cimode` (commit `b921af1d6`, CR-196).
- **Bẫy:** lúc rò rỉ, các ca phủ định (`gate.test.tsx:57`, `my-signature.test.tsx:32,36`: `not.toContain("contracts.mySig…")`) xanh giả vì chữ thật không bao giờ chứa khoá. Sửa nhóm A thì mới thật sự kiểm được.
- Cách sửa nhỏ nhất (một lát, 3 file test): `beforeAll(async () => { await initI18n(); await i18n.changeLanguage("cimode"); })` + `afterAll` trả lại `vi`, đúng khuôn `signature-settings.test.tsx`. Không đụng code app. Không khoá.

### Nhóm B · #13 «đi tới» (APP, chữ)
- Luật đang có hiệu lực: `docs/current/sht/duyet-ky-so.md:147` «khi đọc chuỗi tiếng Việt của ứng dụng Hợp đồng thì không còn "Cần quyết", "Giai đoạn", "Đạt", "đi tới"». Test: `card-status.test.ts:227-229` (quét mọi `*.vi.json` trong `packages/i18n/locales/contracts`).
- Code trái luật: `packages/i18n/locales/contracts/v2l.vi.json:385-386` «Còn {{count}} vai chưa giao người. Hợp đồng **đi tới** bước đó sẽ dừng chờ.» Thêm bởi commit `07e5f6458` (CR-182, 2026-11-18). `docs/specs/CR-182/decisions.md:11` dùng «HĐ đi tới đó dừng chờ» làm lời mô tả cho nhóm làm, không có quyết định nào bỏ luật từ vựng của CR-123. Vì vậy KHÔNG xếp TEST CŨ.
- Hậu quả: quản trị công ty (Cài đặt › Quy trình duyệt, chân sơ đồ giao việc theo vai) thấy chữ «đi tới» mà luật từ vựng đã bỏ. Chỉ là câu chữ, không đổi dữ liệu, quyền hay luồng.
- Cách sửa nhỏ nhất: đổi hai dòng chữ thành «Hợp đồng đến bước đó sẽ dừng chờ.» (khoá không đổi). Cách khác: thu hẹp test chỉ quét chuỗi thẻ duyệt; nên chọn cách đầu vì luật nói cả ứng dụng. Test không khoá.

### Nhóm C · #14 «Nhà cung cấp» (TEST CŨ)
- Test `logic.test.ts:121-123` mong `audienceSummary({mode:"suppliers"}, "note")` = «Chỉ nhà cung cấp»; code trả «Nhà cung cấp» (`domain/audience.ts:27-41` ⇒ `audienceLabel` ⇒ `community.audience.suppliers`).
- Luật đổi có chủ ý: commit `1bea0ea29` (CR-191, 2026-11-19) đổi `packages/i18n/locales/community/vi.json:119-120` từ «Chỉ nhà cung cấp»/«Chỉ khách hàng» thành «Nhà cung cấp»/«Khách hàng». Luật đi kèm: BR-191-7 (`docs/specs/CR-187/nghiep-vu.md:54`: «Tất cả đối tác · Chỉ nội bộ · Nhà cung cấp · Khách hàng · Chọn công ty…») và `docs/current/community/ai-thay-bai-ket-noi.md:6`. Không còn chỗ nào trong app hay e2e dùng «Chỉ nhà cung cấp».
- Cách sửa nhỏ nhất: `logic.test.ts:123` ⇒ «Nhà cung cấp». Không khoá. Không rủi ro.

### Nhóm D · #15 số lượng không bắt buộc (TEST CŨ)
- Test `logic.test.ts:190-196` mong «Cần bán» thiếu `product` và `qty`; «Cần mua» thiếu `area, neededBy, product, qty`. Code `domain/compose.ts:53` chỉ bắt `product` («CR-191: số lượng, đơn vị, đơn giá không bắt buộc»).
- Luật: `docs/current/community/hien-thi.md:309` «khi bài chỉ có tên hàng thì đăng được (số lượng, đơn vị, đơn giá gộp, không bắt buộc)» [test: `composer-audience.test.ts`]. Commit `1bea0ea29`. Test mới đã thay phần này, `logic.test.ts` bị bỏ sót.
- Cách sửa nhỏ nhất: `logic.test.ts:190` ⇒ `["product"]`; `:191-196` ⇒ `["area","neededBy","product"]`. Không khoá. Không rủi ro.

### Nhóm E · lỗi nạp i18n của Community (MÔI TRƯỜNG, không ảnh hưởng app thật)
- Đo: `bun test src/modules/community` một mình ⇒ 259 đạt, 10 đỏ = 1 ca `scope.test` (#16) + **9 file không nạp được**: `application/attach`, `domain/brand`, `domain/composer-audience`, `domain/cr193-uat`, `domain/format`, `domain/logic`, `domain/quote`, `domain/scope-icon`, `i18n/i18n.test`. Lỗi: `TypeError: i18next.addResourceBundle is not a function` ở `modules/community/i18n/index.ts:18` (do `registerCommunityVi()` gọi ngay ở `:20`).
- Nguyên nhân: i18next 26.4.2 chỉ gắn `addResourceBundle` lên instance trong `init()` (`node_modules/i18next/dist/esm/i18next.js:1888-1893`). File i18n của Community cố ý KHÔNG tự init (`i18n/index.ts:1-3`), shell init.
- App thật: **không bị**. `main.tsx:24` `initI18n().then(render, render)` ⇒ cây React chỉ vẽ sau khi i18n khởi tạo. Community chỉ tải lười: mọi import từ shell đi qua `modules/community/manifest.ts` (chỉ kéo `application/host` kiểu + `domain/base`; trang `ui/entry`, `ui/settings/*`, `ui/embed/*` nạp bằng `import()` ở `manifest.ts:64,161,165`). Nếu `initI18n` lỗi thì `init()` vẫn gắn hàm trước khi nạp nên vẫn không ném.
- Chạy chung 9 file này nạp được vì file khác đã init i18next trước; lỗi chỉ lộ khi chạy riêng file/thư mục (kể cả `test:affected`).
- Cách sửa nhỏ nhất: tệp phụ trợ test (ví dụ `src/test/i18n-ready.ts`: init i18next `vi` nếu chưa `isInitialized`) import ở dòng ĐẦU 9 file; hoặc `[test] preload` riêng cho `apps/workspace-web`. Không sửa `i18n/index.ts` (giữ «module không tự init»). Không khoá.

### Nhóm F · #16 CSS scope (APP ngầm + test quá chặt)
- Luật: `docs/current/web/web-hop-nhat.md:67` «CSS Community nằm dưới `[data-mod="community"]` với biến `--cm-*` (hoặc `--lg`); test chặn selector ngoài phạm vi». Test: `scope.test.ts:17-19`.
- Danh sách báo (đều trong `modules/community/ui/styles/mobile.css`): (i) 10 dòng `.composedlg[data-mod="community"] …` (dòng 83-128, 165); (ii) `.companyrows` (dòng 139, 148) và `.companyrow` (dòng 154) **không có** `[data-mod="community"]`.
- (i) Đúng ý luật: `Composer.tsx:307-310` gắn `data-mod="community"` và `composedlg` trên CÙNG một thẻ trong hộp thoại (portal ra ngoài thân app); sửa có chủ ý ở `6f67a4e1e` (CR-195). Test chỉ nhận chuỗi bắt đầu bằng `[data-mod=…]` nên **quá chặt**.
- (ii) Trái luật: commit `e78bcaec7` (CR-195 BR-195-8) thêm `.companyrows/.companyrow` trần vì `CompanyPickDialog.tsx:39-47` là hộp thoại portal, không có thẻ `data-mod` bọc. Hậu quả: khi chunk Community đã nạp, hai tên lớp này có hiệu lực toàn app. Hiện chỉ `CompanyPicker.tsx` và `CompanyPickDialog.tsx` dùng (grep `apps`, `packages`), nên chưa hỏng màn nào; sẽ va chạm khi một module khác dùng tên lớp này.
- Cách sửa nhỏ nhất: gắn `data-mod="community"` lên `DialogContent` của `CompanyPickDialog` + đổi 3 selector thành `[data-mod="community"] .companyrows/.companyrow`; chỉnh test nhận `^(\.[\w-]+)?\[data-mod="community"\]`. Chạm CSS thấy được ⇒ cần soát UI hộp «Chọn công ty» (điện thoại và máy tính). Test không khoá.

## Không làm / Chạm
Phần phân loại chỉ ghi tệp này. Phần A4 sửa đúng 16 ca (xem «Đã sửa»); không sửa `tests/known-red.json`, `docs/current`, STATE, TECH-DEBT, `features/company/staff/**`; không chạy e2e, int, Playwright, build. Không có ca nào nghi lỗi nghiệp vụ ở tầng máy chủ nên không cần trỏ test int.

## Test tối thiểu
Không thêm test (chỉ phân loại). Đã chạy: `bun run test` của gói một lượt; 6 file đỏ chạy riêng; `bun test src/modules/community` một lần; vài lượt ghép hai file/thư mục để kiểm rò rỉ i18n.

## Quyết định trong lúc làm
- #13 xếp APP (không TEST CŨ) vì luật `duyet-ky-so.md:147` còn hiệu lực và CR-182 không có quyết định bỏ luật từ vựng.
- #16 xếp APP vì còn 3 selector trần trái luật; phần `.composedlg[data-mod]` là test quá chặt (sửa cả hai).
- Không chạy lại «cho chắc»; chỉ ghép file khi có giả thuyết rò rỉ i18n.

## Đề xuất chia lát sửa (chưa làm)
1. **L1 · test i18n sẵn sàng** (Sonnet, ≤ 20 phút): nhóm A (3 file `GS/*`, cimode) + nhóm E (tệp phụ trợ + 9 file Community). Làm TRƯỚC L2 vì cùng chạm `logic.test.ts`.
2. **L2 · test Community lỗi thời** (nối tiếp sau L1, chung `logic.test.ts`): nhóm C + D, ba chỗ mong đợi, không đổi code.
3. **L3 · chữ «đi tới»** (độc lập): nhóm B, hai dòng chữ trong `v2l.vi.json`; chạy `card-status.test.ts` + test i18n hợp nhất.
4. **L4 · CSS scope Community** (độc lập, có UI): nhóm F, `mobile.css` + `CompanyPickDialog.tsx` + `scope.test.ts`; cần soát UI hộp «Chọn công ty».
Song song được: L1 ∥ L3 ∥ L4; L2 sau L1. Xong thì chạy lại một lượt `bun run test` của gói, kỳ vọng 0 đỏ.

## Đã sửa (A4)
Commit: `fix: [CR-199] sửa 16 unit đỏ của workspace-web` (hash: `git log --grep "fix: [CR-199] sửa 16 unit đỏ"`). Cột «Đã sửa» trong bảng trên.
- **Nhóm A + E (i18n trong test)**: thêm `apps/workspace-web/src/app/i18n-test.ts` (khởi tạo i18n thật bằng `initI18n` đúng như `main.tsx`; `viReady` chờ nạp và ép `vi`). Ba file `my-signature` gọi `beforeAll(viReady)` và so CHỮ THẬT; ca phủ định đều có đối chứng ngược lại ngay trong ca (vd «Làm sau» có khi cho phép, «Tải ảnh» có khi bật tải ảnh, «Xin đổi chữ ký» có khi chưa xin). 8 file Community import helper TRƯỚC module cần i18n (4 file dùng `t()` thêm `beforeAll(viReady)`; `cr193-uat.test.ts` đã tự init nên giữ nguyên). Không đổi `modules/community/i18n/index.ts`, không đổi thứ tự khởi tạo của app, không mock toàn cục.
- **Nhóm B**: `v2l.vi.json:385-386` «đi tới» ⇒ «đến». Bản `en` giữ nguyên. e2e (`cr182-assign.cw.ts:103`, `cr181/journey-dot2.spec.ts:60`) chỉ khớp «Còn n vai chưa giao người» nên không đổi. Chỉ `docs/specs/CR-181/prototype.html` còn câu cũ (bản mẫu, không sửa).
- **Nhóm C + D**: `logic.test.ts` theo BR-191-7 và «chỉ bắt buộc tên hàng»; vẫn khẳng định «Chỉ nội bộ», `area`/`neededBy` của Cần mua và `body` của Thông báo còn bắt buộc.
- **Nhóm F**: `.companyrows`/`.companyrow` ⇒ `[data-mod="community"] .…` (`mobile.css`). `CompanyPickDialog.tsx` là hộp trong portal, KHÔNG có tổ tiên `data-mod` (kiểm trong code: `DialogContent` gắn thẳng vào body) nên gắn `data-mod="community"` + `data-accent` lên chính `DialogContent` (không bọc thêm thẻ ⇒ bố cục flex/cuộn của hộp không đổi). Độ ưu tiên: (0,1,0) ⇒ (0,2,0); không còn luật nào khác nhắm hai lớp này (grep CSS toàn app và web-kit), nên mọi thuộc tính (display, flex-direction, margin, padding, list-style, flex, align-items, gap, min-height, cursor) giữ nguyên giá trị. Luật gốc `[data-mod="community"] { --cm-* }` trên `DialogContent` chỉ khai biến. `scope.test.ts` nhận `.lớp[data-mod="community"] …`, vẫn chặn selector trần (kể cả một vế sau dấu phẩy), `data-mod` không ở phần tử gốc, của module khác, và biến lạ; có ba ca đối chứng.
- **e2e (chỉ viết, điều phối chạy)**: `e2e/community-web/cr199-company-pick.cm.ts` (1280 và 390): `data-mod` trên hộp, `.companyrows` flex cột, `.companyrow` flex min-height 44px, ô chọn cùng dòng với tên, hàng xếp dọc. File mới nên `tests/.lock` thêm đúng 1 dòng (`test:lock:write` + `verify` OK, 1658 file). Không sửa file test khoá nào.

## Delta (so với docs/current)
Trạng thái gộp: đã gộp 2026-12-01 (đợt gop-cr199)

CSS, test và hạ tầng test: không thay đổi hành vi. Chỉ đổi một câu chữ nhìn thấy được:

### MODIFIED sht/duyet-ky-so.md
#### Yêu cầu: Người duyệt chỉ thấy Duyệt · Trả lại sửa · Từ chối (nguồn: s13-sign-contract-ui, fix-cr181-approver)
Ở bước duyệt, người có quyền chỉ thấy ba nút Duyệt, Trả lại sửa, Từ chối (Từ chối và Trả lại bắt buộc ghi lý do). Không dùng chữ "Đạt" hay "Cần quyết". Công ty bật ký trên tài liệu và HĐ có tệp cần ký thì ô vẽ chữ ký được thay bằng khung «Ký trên tài liệu» (số chỗ ký của bạn, đã ký x/y tệp, «Mở và ký»); nút Duyệt khoá tới khi ký đủ, tệp đính kèm thành tuỳ chọn. Người duyệt không có ô chỗ ký riêng vẫn thấy khung và phải ký mọi tệp cần ký (vị trí tự chọn); x là số tệp chính người này đã Lưu trong lượt hiện tại. Không có tệp cần ký thì không vẽ tay, máy chủ gắn chữ ký của người duyệt.
- Kịch bản: khi người duyệt mở thẻ thì đúng ba nút, không Xác nhận/Đọc lại [test: apps/workspace-web/src/features/contract-approval/lib/card-status.test.ts » nút theo vai (người duyệt chỉ thấy Duyệt · Trả lại sửa · Từ chối)]
- Kịch bản: khi đọc chuỗi tiếng Việt của ứng dụng Hợp đồng (kể cả câu «Còn n vai chưa giao người. Hợp đồng đến bước đó sẽ dừng chờ.» ở chân sơ đồ giao việc) thì không còn "Cần quyết", "Giai đoạn", "Đạt", "đi tới" [test: apps/workspace-web/src/features/contract-approval/lib/card-status.test.ts » từ vựng thẻ duyệt trong chuỗi contracts]
- Kịch bản: khi bật ký thì không cần chữ ký tay, chỉ cần ý kiến [test: apps/workspace-web/src/features/contract-files/components/sign-files.test.tsx » ô vẽ tay ẩn, không cần chữ ký/tệp, chỉ cần ý kiến]
- Kịch bản: tiến độ ký của người duyệt tính từ phiên [test: apps/workspace-web/src/features/doc-sign/lib/contract-view.test.ts » chưa ký đủ ⇒ chưa ready]
- Kịch bản: mã lỗi SIGN_REQUIRED / SIGN_NOT_READY hiện câu nghiệp vụ [test: apps/workspace-web/src/features/doc-sign/lib/contract-view.test.ts » mã lỗi ký ⇒ khoá i18n]
- Kịch bản: khi chưa ký đủ thì nút Duyệt khoá, ký đủ thì mở, và không có ô vẽ tay [test: apps/workspace-web/src/features/contract-files/components/sign-files.test.tsx » Đạt khoá khi chưa ký đủ, mở khi đủ, không có ô vẽ tay]
- Kịch bản: khi người duyệt không có ô riêng thì y là mọi tệp cần ký và x là tệp mình đã Lưu [test: apps/workspace-web/src/features/doc-sign/lib/contract-view.test.ts » lượt Duyệt, người duyệt KHÔNG có ô riêng: y = mọi tệp cần ký, x = tệp chính mình đã Lưu]

## Việc còn lại
- Điều phối chạy e2e `e2e/community-web/cr199-company-pick.cm.ts` (và soát UI hộp «Chọn công ty…» ở 1280 và 390).
- Chưa kiểm: bản dịch `en` của `v2l` (giữ nguyên theo yêu cầu); `.companyrow` chỉ grep trong `apps` và `packages`.
