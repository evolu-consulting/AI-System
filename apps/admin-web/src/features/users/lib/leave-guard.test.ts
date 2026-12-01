import { describe, expect, test } from "bun:test";
import { shouldBlockLeave } from "./leave-guard";

const at = (pathname: string, search: Record<string, unknown> = {}) => ({ pathname, search });

describe("CR-199 B · chặn rời trang khi còn mật khẩu tạm", () => {
  test("đổi trang, đổi tab hoặc view của trang công ty ⇒ chặn", () => {
    expect(shouldBlockLeave(true, at("/users"), at("/tenants"))).toBe(true);
    expect(
      shouldBlockLeave(
        true,
        at("/tenants/x", { tab: "members" }),
        at("/tenants/x", { tab: "profile" }),
      ),
    ).toBe(true);
    expect(
      shouldBlockLeave(
        true,
        at("/tenants/x", { view: "users" }),
        at("/tenants/x", { view: "partners" }),
      ),
    ).toBe(true);
  });
  test("đổi bộ lọc, tìm kiếm, phân trang ở /users ⇒ không chặn, không còn mật khẩu ⇒ không chặn", () => {
    expect(
      shouldBlockLeave(
        true,
        at("/users", { q: "a" }),
        at("/users", { q: "b", offset: 50, status: "locked" }),
      ),
    ).toBe(false);
    expect(
      shouldBlockLeave(
        true,
        at("/users", { tab: "members" }),
        at("/users", { tab: "members", q: "x" }),
      ),
    ).toBe(false);
    expect(shouldBlockLeave(false, at("/users"), at("/tenants"))).toBe(false);
  });
  test("tab=members: thiếu view và view=users là một, view khác vẫn chặn", () => {
    const a = at("/tenants/x", { tab: "members" });
    const b = at("/tenants/x", { tab: "members", view: "users" });
    expect(shouldBlockLeave(true, a, b)).toBe(false);
    expect(shouldBlockLeave(true, b, a)).toBe(false);
    expect(shouldBlockLeave(true, a, at("/tenants/x", { tab: "members", view: "groups" }))).toBe(
      true,
    );
    expect(shouldBlockLeave(true, b, at("/tenants/x", { tab: "members", view: "partners" }))).toBe(
      true,
    );
  });
});
