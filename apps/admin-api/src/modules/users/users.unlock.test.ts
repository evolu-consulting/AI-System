// CR-199 B3 · guardUnlock kiểm trên HÀNG ĐÃ KHOÁ (không theo bản đọc trước khi khoá).
import { describe, expect, test } from "bun:test";
import type { Tx } from "@ai/db";
import { isAppError } from "../../lib/errors";
import type { UserRow } from "./users.repo";
import { guardUnlock } from "./users.unlock";

const pa = { userId: "p", tenantId: "t0", role: "platform_admin" as const };
const row = (active: boolean) =>
  ({ id: "u", kind: "internal", tenantId: "t1", active }) as unknown as UserRow;
const run = (seen: UserRow, locked: UserRow) =>
  guardUnlock({} as Tx, pa, "u", { find: async () => seen, lock: async () => locked }).then(
    (r) => r.active,
    (e) => (isAppError(e) ? e.code : String(e)),
  );

describe("CR-199 B3 · guardUnlock đua đọc/khoá", () => {
  test("đọc thấy active=true nhưng khi khoá đã active=false ⇒ USE_REOPEN", async () => {
    expect(await run(row(true), row(false))).toBe("USE_REOPEN");
  });
  test("đọc thấy active=false nhưng khi khoá đã active=true (khoá tạm) ⇒ qua như cũ", async () => {
    expect(await run(row(false), row(true))).toBe(true);
  });
});
