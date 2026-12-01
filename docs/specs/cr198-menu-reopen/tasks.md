---
id: cr198-menu-reopen
lát: cr198-menu-reopen
cr: CR-198
làn: nhanh
migration: không
phụ thuộc:
---
## Plan (ngắn)
CR-198 ý 3 (nợ #323): ở Tin nhắn, bấm «⋯» → chọn một mục → bấm «⋯» lại sau ~130 ms thì có lúc menu không mở (`conv-more` `data-state="closed"`; `danh-sach-trai.spec.ts:109-112` lúc đạt lúc hỏng). Lát này ĐO trước (ca e2e tất định theo độ trễ), chỉ sửa khi số đo chỉ rõ nguyên nhân.

## Làm
- [x] Ca đo `e2e/cr190/menu-bam-lai.spec.ts` (nhóm `cr127`, `testMatch` đã có `**/cr190/*.spec.ts`): chuỗi chuột thật `page.mouse`; độ trễ giữa «thả chuột chọn mục» và «bấm lại ⋯» = 0/30/60/100/150/250 ms × 6 lần; ghi sự kiện chuột (target, defaultPrevented), `body.style.pointerEvents`, `data-scroll-locked`, số `aria-hidden` ở gốc, số `[role=menu]` + `data-state`, `data-state` của `conv-more` (đổi `data-state` của nút = `onOpenChange` vì `open` do `useRowMenu` điều khiển từ ngoài). In bảng `CR198-MENU-TABLE` + một lượt hỏng/một lượt đạt.
- [ ] Chạy đo (lượt 1) — CHƯA CHẠY, xem «Việc còn lại».
- [ ] Sửa app — KHÔNG làm vì chưa có số đo (luật lát: không sửa theo phỏng đoán).

## Không làm / Chạm
- Không đổi `RowMenu.tsx`, `ConversationRow.tsx`, `web-kit`. Không sửa `danh-sach-trai.spec.ts`. Chỉ thêm 1 file e2e.

## Test tối thiểu
- `e2e/cr190/menu-bam-lai.spec.ts` (đo; đang kỳ vọng 0 lần hỏng ở mọi độ trễ — sẽ đỏ nếu lỗi thật).

## Quyết định trong lúc làm
- Đọc mã Radix đang cài (`dismissable-layer@1.1.19`, `menu@2.1.24`, `dropdown-menu@2.1.24`) để DỰ ĐOÁN (chưa phải kết luận): trong lúc menu đang đóng dần (`open=false` nhưng nội dung còn gắn vì hoạt ảnh `animate-out`), lớp `DismissableLayer` vẫn nghe `pointerdown` ở `document` và `isPointerEventsEnabled` đã đúng lại (body hết `pointer-events:none` ngay khi `open=false`). Bấm `⋯` lúc đó: `Trigger.onPointerDown` → `onOpenToggle` (open=true, React xử lý trước) rồi `document pointerdown` của lớp cũ coi là «bấm ra ngoài» → `onDismiss` → `onOpenChange(false)` ⇒ mở rồi đóng ngay. Nếu đúng thì cũng xảy ra với `modal={false}` (lớp vẫn còn trong cửa sổ hoạt ảnh), nên `modal={false}` KHÔNG chắc sửa được; ứng viên sửa tại `packages/messages-web`: `onInteractOutside` của `DropdownMenuContent` gọi `preventDefault()` khi `event.detail.originalEvent.target` nằm trong nút `⋯`. Cần số đo xác nhận (bảng + nhật ký sự kiện: pointerdown đích `conv-more`, `prevented=true`, `data-state` open rồi closed trong vài ms).
- Lượt đo bị chặn: `run-tests.ps1 -Step e2e -Filter "e2e/cr127/playwright.cr127.config.ts"` không phải tên việc (e2e nhận tên việc); với `-Filter cr127` thì `evotest-scope.ts` (luật 5d/D4: worktree lát `evolu-wt\` không chạy rộng) từ chối «123 spec e2e > 60», exit 6, trước khi upload. Lối thoát duy nhất là `-Wave`/`EVOTEST_WAVE=1`, ghi rõ «cho điều phối» ⇒ lát không tự dùng, không tìm đường vòng.
- Không dựng ca đo bằng DOM giả ở unit (không có happy-dom/jsdom trong repo; thêm thư viện là điểm dừng cứng).

## Delta (so với docs/current)
Trạng thái gộp: chưa gộp

Không thay đổi hành vi (lý do: lát chỉ thêm ca đo e2e `e2e/cr190/menu-bam-lai.spec.ts`; chưa đo được nên chưa sửa app; nếu số đo chỉ rõ nguyên nhân thì lát sửa sau sẽ thêm Delta cho `docs/current` về Tin nhắn).

## Số đo
| Độ trễ (ms) | 0 | 30 | 60 | 100 | 150 | 250 |
|---|---|---|---|---|---|---|
| Hỏng / 6 trước sửa | chưa đo | chưa đo | chưa đo | chưa đo | chưa đo | chưa đo |
| Hỏng / 6 sau sửa | — | — | — | — | — | — |

Số lịch sử (log cr127 còn lưu, không do lát này đo): trước CR-197 hỏng 4/11 lượt; có CR-197 hỏng 3/7 lượt. Lượt máy chậm (18 phút) đều đạt.

## Việc còn lại
1. Điều phối chạy lượt đo (cần `-Wave` vì lát bị chặn phạm vi), từ commit chứa `menu-bam-lai.spec.ts`: `powershell -NoProfile -File deploy/evotest/run-tests.ps1 -Step e2e -Filter "cr127" -Wave` (đặt `EVOTEST_KEY="$HOME\.ssh\evoc_key"`). Đọc `CR198-MENU-TABLE`, `CR198-MENU-FAIL`, `CR198-MENU-OK` trong log `.data/evotest`.
2. Nếu bảng đỏ ở độ trễ ~30–150 ms và nhật ký khớp dự đoán ở «Quyết định trong lúc làm» ⇒ sửa ở `packages/messages-web/src/components/RowMenu.tsx` (`onInteractOutside` bỏ qua pointerdown trên chính nút `⋯`), kèm test; chạy lượt 2 (mong bảng 0/6 ở mọi độ trễ), rồi điền Delta + «Số đo».
3. Nếu bảng xanh ở mọi độ trễ ⇒ không tái hiện bằng chuột thật tất định; giữ ca đo, ghi «chưa xác định», KHÔNG sửa app.
