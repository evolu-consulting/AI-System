// CR-197 · mục 13, 14 · phần thời gian và vị trí tách thuần để test bằng đồng hồ giả: hẹn giờ (thẻ người 600 ms, vòng tải 400 ms).
export const TIP_DELAY_MS = 600;
export const GATE_MS = 400;

export type Timers = { set: (fn: () => void, ms: number) => unknown; clear: (h: unknown) => void };
export const realTimers: Timers = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
};

/** Một hẹn giờ duy nhất: `start` huỷ cái đang chờ rồi hẹn lại; `cancel` huỷ hẳn (ẩn ngay, đổi cuộc, gỡ component). */
export function createDelay(ms: number, timers: Timers, fire: () => void) {
  let h: unknown = null;
  let waiting = false;
  const cancel = () => {
    if (waiting) timers.clear(h);
    waiting = false;
  };
  return {
    start() {
      cancel();
      waiting = true;
      h = timers.set(() => {
        waiting = false;
        fire();
      }, ms);
    },
    cancel,
  };
}

/** Bao giờ khung chat được hiện nội dung: có đủ cache lúc mở · lỗi (bỏ qua thời gian chờ) · hoặc có dữ liệu và đã qua mốc `GATE_MS`. */
export function gateOpen(i: {
  startedWithData: boolean;
  hasData: boolean;
  isError: boolean;
  timerDone: boolean;
}): boolean {
  return i.startedWithData || i.isError || (i.hasData && i.timerDone);
}
