// CR-197 · mục 13, 14 · hẹn giờ thẻ người (600 ms), mốc 400 ms của vòng tải — đồng hồ giả, không ngủ thật.
import { describe, expect, test } from "bun:test";
import { createDelay, GATE_MS, gateOpen, TIP_DELAY_MS, type Timers, tipSide } from "./timing";

function fakeClock() {
  let now = 0;
  let seq = 0;
  const jobs = new Map<number, { at: number; fn: () => void }>();
  const timers: Timers = {
    set: (fn, ms) => {
      jobs.set(++seq, { at: now + ms, fn });
      return seq;
    },
    clear: (h) => void jobs.delete(h as number),
  };
  const advance = (ms: number) => {
    now += ms;
    for (const [k, j] of [...jobs]) {
      if (j.at <= now) {
        jobs.delete(k);
        j.fn();
      }
    }
  };
  return { timers, advance, pending: () => jobs.size };
}

describe("createDelay (thẻ người 600 ms)", () => {
  test("chưa tới 600 ms chưa hiện, tới 600 ms hiện", () => {
    const c = fakeClock();
    let fired = 0;
    const d = createDelay(TIP_DELAY_MS, c.timers, () => fired++);
    d.start();
    c.advance(599);
    expect(fired).toBe(0);
    c.advance(1);
    expect(fired).toBe(1);
  });
  test("ẩn ngay huỷ hẹn giờ, không còn timer chờ", () => {
    const c = fakeClock();
    let fired = 0;
    const d = createDelay(TIP_DELAY_MS, c.timers, () => fired++);
    d.start();
    d.cancel();
    expect(c.pending()).toBe(0);
    c.advance(2000);
    expect(fired).toBe(0);
  });
  test("start lại thì chỉ giữ một hẹn giờ (rê vào-ra-vào)", () => {
    const c = fakeClock();
    let fired = 0;
    const d = createDelay(TIP_DELAY_MS, c.timers, () => fired++);
    d.start();
    c.advance(400);
    d.start();
    expect(c.pending()).toBe(1);
    c.advance(599);
    expect(fired).toBe(0);
    c.advance(1);
    expect(fired).toBe(1);
  });
});

describe("gateOpen (mốc 400 ms khi mở cuộc)", () => {
  const base = { startedWithData: false, hasData: false, isError: false, timerDone: false };
  test("mở lần đầu, chưa có dữ liệu ⇒ chờ", () => {
    expect(gateOpen(base)).toBe(false);
  });
  test("tải nhanh hơn 400 ms: có dữ liệu nhưng chưa tới mốc ⇒ vẫn chờ", () => {
    expect(gateOpen({ ...base, hasData: true })).toBe(false);
  });
  test("tải lâu hơn 400 ms: tới mốc mà chưa có dữ liệu ⇒ vẫn chờ; có dữ liệu ⇒ hiện", () => {
    expect(gateOpen({ ...base, timerDone: true })).toBe(false);
    expect(gateOpen({ ...base, hasData: true, timerDone: true })).toBe(true);
  });
  test("đã có đủ cache lúc mở ⇒ hiện ngay, không vòng tải", () => {
    expect(gateOpen({ ...base, startedWithData: true, hasData: true })).toBe(true);
  });
  test("chỉ một trong hai query có cache ⇒ hasData=false ⇒ có vòng tải", () => {
    expect(gateOpen({ ...base, startedWithData: false, hasData: false })).toBe(false);
  });
  test("lỗi một trong hai query ⇒ bỏ qua thời gian chờ", () => {
    expect(gateOpen({ ...base, isError: true })).toBe(true);
  });
  test("mốc là 400 ms", () => {
    expect(GATE_MS).toBe(400);
  });
});

describe("đổi cuộc A→B→A và gỡ component", () => {
  test("mỗi lần đổi cuộc huỷ hẹn giờ cũ; chỉ hẹn giờ của cuộc cuối chạy", () => {
    const c = fakeClock();
    const done: string[] = [];
    let d = createDelay(GATE_MS, c.timers, () => done.push("A1"));
    d.start();
    c.advance(100);
    d.cancel();
    d = createDelay(GATE_MS, c.timers, () => done.push("B"));
    d.start();
    c.advance(100);
    d.cancel();
    d = createDelay(GATE_MS, c.timers, () => done.push("A2"));
    d.start();
    expect(c.pending()).toBe(1);
    c.advance(399);
    expect(done).toEqual([]);
    c.advance(1);
    expect(done).toEqual(["A2"]);
  });
  test("gỡ component (cancel) không để lại timer", () => {
    const c = fakeClock();
    const d = createDelay(GATE_MS, c.timers, () => undefined);
    d.start();
    d.cancel();
    expect(c.pending()).toBe(0);
  });
});

describe("tipSide (thẻ không che dòng đang xem)", () => {
  const vp = { w: 1280, h: 800 };
  const row = (left: number, right: number, top = 300, bottom = 360) => ({
    left,
    right,
    top,
    bottom,
  });
  test("bên phải đủ chỗ ⇒ phải", () => {
    expect(tipSide(row(0, 380), vp)).toBe("right");
  });
  test("bên phải thiếu, bên trái đủ ⇒ trái", () => {
    expect(tipSide(row(300, 1270), vp)).toBe("left");
  });
  test("hai bên thiếu, phía dưới đủ ⇒ dưới", () => {
    expect(tipSide(row(100, 1180), vp)).toBe("bottom");
  });
  test("hai bên và phía dưới thiếu, phía trên đủ ⇒ trên", () => {
    expect(tipSide(row(100, 1180, 700, 790), vp)).toBe("top");
  });
  test("không phía nào vừa ⇒ chọn phía còn nhiều chỗ nhất", () => {
    const small = { w: 300, h: 100 };
    expect(tipSide({ left: 40, right: 100, top: 0, bottom: 100 }, small)).toBe("right");
    expect(tipSide({ left: 200, right: 260, top: 0, bottom: 100 }, small)).toBe("left");
  });
});
