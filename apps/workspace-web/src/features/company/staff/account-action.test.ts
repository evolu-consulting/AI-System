// CR-196 · hành vi chạy «Cấp lại mật khẩu tạm» / «Tắt 2FA» sau xác nhận.
import { describe, expect, test } from "bun:test";
import type { StaffRow } from "@ai/contracts/company";
import { ApiError } from "@ai/web-kit/http";
import { type AccountKind, createAccountRunner } from "./account-action";

const ROW = { user_id: "u1", username: "an", display_name: "An" } as StaffRow;
const PW = "Tmp-Secret-9981";

function setup(call: (k: AccountKind, id: string) => Promise<{ temp_password?: string }>) {
  const log = {
    calls: [] as string[],
    temps: [] as unknown[],
    ok: [] as string[],
    fails: [] as unknown[],
    reloads: 0,
  };
  const run = createAccountRunner({
    call: (k, id) => {
      log.calls.push(`${k}:${id}`);
      return call(k, id);
    },
    showTemp: (t) => log.temps.push(t),
    success: (k) => log.ok.push(k),
    fail: (e) => log.fails.push(e),
    reload: () => {
      log.reloads += 1;
    },
    doneTitle: (r) => `Mật khẩu tạm của ${r.display_name}`,
  });
  return { run, log };
}

describe("createAccountRunner", () => {
  test("cấp lại mật khẩu: gọi đúng một lần, hiện mật khẩu tạm qua showTemp, nạp lại danh sách", async () => {
    const { run, log } = setup(async () => ({ temp_password: PW }));
    expect(await run("reset", ROW)).toBe(true);
    expect(log.calls).toEqual(["reset:u1"]);
    expect(log.temps).toEqual([{ title: "Mật khẩu tạm của An", username: "an", password: PW }]);
    expect(log.ok).toEqual(["reset"]);
    expect(log.reloads).toBe(1);
  });
  test("tắt 2FA: không có mật khẩu tạm để hiện", async () => {
    const { run, log } = setup(async () => ({}));
    await run("disable2fa", ROW);
    expect(log.calls).toEqual(["disable2fa:u1"]);
    expect(log.temps).toEqual([]);
    expect(log.ok).toEqual(["disable2fa"]);
  });
  test("bấm lặp khi đang gửi bị bỏ; xong thì chạy lại được", async () => {
    let release: (v: { temp_password?: string }) => void = () => {};
    const { run, log } = setup(() => new Promise((r) => (release = r)));
    const first = run("reset", ROW);
    expect(await run("reset", ROW)).toBe(false);
    expect(log.calls).toHaveLength(1);
    release({ temp_password: PW });
    await first;
    const again = run("disable2fa", ROW);
    release({});
    expect(await again).toBe(true);
    expect(log.calls).toEqual(["reset:u1", "disable2fa:u1"]);
  });
  test("lỗi quyền (403) ⇒ báo lỗi, không hiện mật khẩu, vẫn nạp lại danh sách", async () => {
    const e = new ApiError(403, "ACCOUNT_ACTION_DENIED" as never, "x", {
      details: { reason: "protected" },
    });
    const { run, log } = setup(async () => {
      throw e;
    });
    await run("reset", ROW);
    expect(log.fails).toEqual([e]);
    expect(log.temps).toEqual([]);
    expect(log.ok).toEqual([]);
    expect(log.reloads).toBe(1);
  });
  test("lỗi mạng ⇒ báo lỗi, không nạp lại; thông báo thành công không chứa mật khẩu", async () => {
    const { run, log } = setup(async () => {
      throw new Error("net");
    });
    await run("reset", ROW);
    expect(log.fails).toHaveLength(1);
    expect(log.reloads).toBe(0);
    const ok = setup(async () => ({ temp_password: PW }));
    await ok.run("reset", ROW);
    expect(JSON.stringify(ok.log.ok)).not.toContain(PW);
  });
});
