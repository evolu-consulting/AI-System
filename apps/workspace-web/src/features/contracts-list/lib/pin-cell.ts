// CR-198: cột «Thao tác» ghim mép phải. Nền ĐỤC (bg-panel) để chữ cuộn ngang không lộ qua; hover khớp dòng (tr có `group`);
// viền trái bằng bóng trong (bảng border-collapse nên viền thật sẽ trôi theo cuộn). Chỉ CSS, không JS.
const PIN_EDGE = "shadow-[inset_1px_0_0_var(--rule-soft)]";
/** Ô thân dòng thường. */
export const PIN_CELL = `sticky right-0 z-[1] bg-panel group-hover:bg-sunk ${PIN_EDGE}`;
/** Ô thân dòng con: nền đục + lớp phủ `bg-sunk/40` nằm dưới nội dung (z âm trong ngữ cảnh chồng của ô). */
export const PIN_CELL_CHILD = `${PIN_CELL} before:absolute before:inset-0 before:-z-10 before:bg-sunk/40 before:content-['']`;
/** Tiêu đề cột: dính trên + dính phải, cao hơn các th khác (z-10) và ô thân. */
export const PIN_HEAD = `sticky top-0 right-0 z-20 bg-sunk ${PIN_EDGE}`;
