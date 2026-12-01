// CR-197 · luật an toàn khi sửa bài: khi nào gửi audience / hỏi xác nhận; khi nào được dùng bản đang xem làm bản gốc.
import { describe, expect, test } from "bun:test";
import type { PostAudience } from "@ai/contracts/community";
import {
  audienceChangedByOthers,
  audienceToSend,
  settleAudience,
  sourceFallback,
} from "./edit-guard";

const a = (mode: PostAudience["mode"], o: Partial<PostAudience> = {}): PostAudience => ({
  mode,
  cats: [],
  companies: [],
  tenants: [],
  ...o,
});

describe("audienceToSend", () => {
  test("không đụng ô ⇒ không bao giờ gửi audience, dù prop đã đổi sang «Chỉ nội bộ»", () => {
    const r = audienceToSend({ snap: a("all"), latest: a("internal"), current: a("all") });
    expect(r).toEqual({ send: undefined, confirm: "none" });
  });
  test("đã đụng ô, prop không đổi: theo luật thu hẹp", () => {
    expect(audienceToSend({ snap: a("all"), latest: a("all"), current: a("internal") })).toEqual({
      send: a("internal"),
      confirm: "narrow",
    });
    expect(
      audienceToSend({ snap: a("internal"), latest: a("internal"), current: a("all") }),
    ).toEqual({
      send: a("all"),
      confirm: "none",
    });
  });
  test("đã đụng ô mà đồng nghiệp vừa đổi (prop khác bản chụp) ⇒ luôn hỏi «người khác vừa đổi», kể cả khi mở rộng", () => {
    const r = audienceToSend({ snap: a("all"), latest: a("internal"), current: a("suppliers") });
    expect(r).toEqual({ send: a("suppliers"), confirm: "concurrent" });
    const wide = audienceToSend({ snap: a("suppliers"), latest: a("internal"), current: a("all") });
    expect(wide.confirm).toBe("concurrent");
  });
  test("lựa chọn trùng giá trị mới nhất ⇒ không cần gửi", () => {
    expect(
      audienceToSend({ snap: a("all"), latest: a("internal"), current: a("internal") }),
    ).toEqual({
      send: undefined,
      confirm: "none",
    });
  });
  test("bỏ qua thứ tự id khi so", () => {
    const s = a("companies", { companies: ["x", "y"] });
    expect(
      audienceToSend({ snap: s, latest: s, current: a("companies", { companies: ["y", "x"] }) })
        .send,
    ).toBeUndefined();
  });
});

describe("sourceFallback", () => {
  const host = { isHost: true, authorSide: "host", source: undefined } as const;
  test("chủ quản, bài của công ty mình, 404 (không phải người đăng) ⇒ dùng bản đang xem", () => {
    expect(sourceFallback({ status: 404 }, host)).toBe("usePost");
  });
  test("lỗi khác (mạng, 5xx, 403) ⇒ chặn", () => {
    for (const status of [0, 403, 500, 503])
      expect(sourceFallback({ status }, host)).toBe("blocked");
    expect(sourceFallback(new Error("x"), host)).toBe("blocked");
    expect(sourceFallback(undefined, host)).toBe("blocked");
  });
  test("đối tác: mọi lỗi (kể cả 404) ⇒ chặn", () => {
    const partner = { isHost: false, authorSide: "partner", source: undefined } as const;
    expect(sourceFallback({ status: 404 }, partner)).toBe("blocked");
    expect(sourceFallback({ status: 404 }, { ...partner, authorSide: "host" })).toBe("blocked");
  });
  test("bài của công ty kết nối ⇒ chặn", () => {
    expect(sourceFallback({ status: 404 }, { ...host, source: "connected" })).toBe("blocked");
  });
  test("bài do đối tác đăng, người xem chủ quản ⇒ chặn", () => {
    expect(sourceFallback({ status: 404 }, { ...host, authorSide: "partner" })).toBe("blocked");
  });
});

describe("audienceChangedByOthers", () => {
  test("hiện khi dữ liệu bài khác bản chụp lúc mở form, bỏ qua thứ tự id", () => {
    expect(audienceChangedByOthers(a("all"), a("internal"))).toBe(true);
    expect(audienceChangedByOthers(a("all"), a("all"))).toBe(false);
    expect(
      audienceChangedByOthers(
        a("companies", { companies: ["x", "y"] }),
        a("companies", { companies: ["y", "x"] }),
      ),
    ).toBe(false);
  });
});

const run = async (
  snap: PostAudience,
  current: PostAudience,
  start: PostAudience,
  onAsk: (n: number, set: (x: PostAudience) => void) => boolean,
) => {
  let latest = start;
  const asked: string[] = [];
  const r = await settleAudience({
    snap,
    current,
    getLatest: () => latest,
    ask: async (kind) => {
      asked.push(kind);
      return onAsk(asked.length, (x) => {
        latest = x;
      });
    },
  });
  return { r, asked };
};

describe("settleAudience (lập kế hoạch → hỏi → kiểm lại)", () => {
  test("không đụng ô ⇒ không hỏi, không gửi", async () => {
    const { r, asked } = await run(a("all"), a("all"), a("internal"), () => true);
    expect(asked).toEqual([]);
    expect(r).toEqual({ ok: true, send: undefined });
  });
  test("không đổi trong lúc hỏi ⇒ chỉ hỏi một lần rồi gửi", async () => {
    const { r, asked } = await run(a("all"), a("suppliers"), a("all"), () => true);
    expect(asked).toEqual(["narrow"]);
    expect(r).toEqual({ ok: true, send: a("suppliers") });
  });
  test("prop đổi khi đang hỏi ⇒ hỏi lại câu «người khác vừa đổi» rồi mới gửi", async () => {
    const { r, asked } = await run(a("all"), a("suppliers"), a("all"), (n, set) => {
      if (n === 1) set(a("internal"));
      return true;
    });
    expect(asked).toEqual(["narrow", "concurrent"]);
    expect(r).toEqual({ ok: true, send: a("suppliers") });
  });
  test("prop đổi hai lần ⇒ hỏi lại đúng, chỉ gửi khi khớp trạng thái mới nhất", async () => {
    const { r, asked } = await run(a("all"), a("suppliers"), a("all"), (n, set) => {
      if (n === 1) set(a("internal"));
      if (n === 2) set(a("buyers"));
      return true;
    });
    expect(asked).toEqual(["narrow", "concurrent", "concurrent"]);
    expect(r.ok).toBe(true);
  });
});

describe("settleAudience · huỷ và đổi liên tục", () => {
  test("Huỷ ở bất kỳ bước nào ⇒ không gửi", async () => {
    const first = await run(a("all"), a("suppliers"), a("all"), () => false);
    expect(first.r).toEqual({ ok: false });
    const second = await run(a("all"), a("suppliers"), a("all"), (n, set) => {
      if (n === 1) set(a("internal"));
      return n === 1;
    });
    expect(second.asked).toEqual(["narrow", "concurrent"]);
    expect(second.r).toEqual({ ok: false });
  });
  test("đổi trong lúc hỏi thành đúng lựa chọn của người dùng ⇒ không cần gửi", async () => {
    const { r } = await run(a("all"), a("suppliers"), a("all"), (n, set) => {
      if (n === 1) set(a("suppliers"));
      return true;
    });
    expect(r).toEqual({ ok: true, send: undefined });
  });
});
