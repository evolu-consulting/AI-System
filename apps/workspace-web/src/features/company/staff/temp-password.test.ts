// CR-199 #322 · mật khẩu tạm đi thẳng vào hộp hiện một lần, KHÔNG nằm trong `data` của mutation (cache).
import { describe, expect, test } from "bun:test";
import { MutationObserver, QueryClient } from "@tanstack/react-query";
import { passThroughTemp, type TempPassword } from "./temp-password";

const PW = "Mk-Gia-12345-xyz";
const resp = { user_id: "u1", username: "trang", temp_password: PW };

describe("passThroughTemp", () => {
  test("mutation thành công: cache không chứa mật khẩu, hộp vẫn nhận được, đóng hộp thì state hết", async () => {
    const qc = new QueryClient();
    let shown: TempPassword | null = null;
    const show = (v: TempPassword | null) => {
      shown = v;
    };
    const obs = new MutationObserver(qc, {
      mutationFn: async () =>
        passThroughTemp(
          resp,
          (r) => ({ title: "t", username: r.username, password: r.temp_password }),
          show,
        ),
    });
    const out = await obs.mutate();
    expect(shown).toEqual({ title: "t", username: "trang", password: PW });
    expect(JSON.stringify(out)).not.toContain(PW);
    const cache = qc.getMutationCache().getAll();
    expect(cache.length).toBe(1);
    expect(JSON.stringify(cache[0]?.state)).not.toContain(PW);
    show(null);
    expect(shown).toBeNull();
  });
});

describe("đối chứng cách cũ và nối dây", () => {
  test("đối chứng: trả nguyên temp_password từ mutationFn thì cache CHỨA mật khẩu", async () => {
    const qc = new QueryClient();
    const obs = new MutationObserver(qc, { mutationFn: async () => resp });
    await obs.mutate();
    expect(JSON.stringify(qc.getMutationCache().getAll()[0]?.state)).toContain(PW);
  });
  test("AddStaffDialog đưa mật khẩu qua passThroughTemp cho cả create lẫn reopen", async () => {
    const src = await Bun.file(new URL("./AddStaffDialog.tsx", import.meta.url)).text();
    expect(src).toMatch(/passThroughTemp\(r, toBox, p\.onTemp\)/); // create
    expect(src).toMatch(/passThroughTemp\(await reopenStaff\(/); // reopen
    expect(src).not.toMatch(/p\.onDone\([^)]*temp_password/);
  });
});
