import { describe, expect, test } from "bun:test";
import type { AreaLevels } from "@ai/contracts/company";
import {
  type AccountFacts,
  accountDenial,
  baseUsername,
  canSeeEmail,
  pickUsername,
  resolveCreateRole,
} from "./staff.rules";

describe("staff.rules", () => {
  test("baseUsername: tên + họ không dấu", () => {
    expect(baseUsername("Phạm Thu Trang")).toBe("trang.pham");
    expect(baseUsername("Đặng  Văn Ân")).toBe("an.dang");
    expect(baseUsername("Minh")).toBe("minh");
    expect(baseUsername("!!")).toBe("user");
  });
  test("pickUsername: trùng thì thêm số", () => {
    expect(pickUsername("trang.pham", new Set())).toBe("trang.pham");
    expect(pickUsername("trang.pham", new Set(["trang.pham"]))).toBe("trang.pham2");
    expect(pickUsername("a", new Set())).toBe("a2");
    expect(pickUsername("a.b", new Set(["a.b", "a.b2"]))).toBe("a.b3");
  });
  test("canSeeEmail / resolveCreateRole", () => {
    expect(canSeeEmail({ platform: false, staff: "view" })).toBe(false);
    expect(canSeeEmail({ platform: false, staff: "admin" })).toBe(true);
    expect(canSeeEmail({ platform: true, staff: undefined })).toBe(true);
    const a = { requested: "r", titleSuggested: "t", defaultId: "d" };
    expect(resolveCreateRole({ ...a, canChoose: true })).toBe("r");
    expect(resolveCreateRole({ ...a, canChoose: false })).toBe("t");
    expect(resolveCreateRole({ ...a, canChoose: false, titleSuggested: null })).toBe("d");
  });
});

const LV = (o: Partial<AreaLevels> = {}): AreaLevels => ({
  contracts: "write",
  staff: "admin",
  perm: "none",
  task: "assign",
  ...o,
});
const me = (levels: AreaLevels | null = LV({ perm: "admin", staff: "view" }), active = true) => ({
  id: "me",
  platform: false,
  active,
  levels,
});
const who = (o: Partial<AccountFacts> = {}): AccountFacts => ({
  id: "t",
  active: true,
  kind: "internal",
  role: "member",
  levels: LV({ staff: "view" }),
  ...o,
});

describe("accountDenial (BR-NV-8, Q7, Q11)", () => {
  test("quản trị công ty (kể cả chỉ Nhân viên: Xem) cấp lại được cho người thường, mọi mức, chưa có nhóm quyền, chưa từng đăng nhập", () => {
    expect(accountDenial(me(), who())).toBeNull();
    expect(
      accountDenial(me(), who({ levels: LV({ contracts: "admin", task: "all" }) })),
    ).toBeNull();
    expect(accountDenial(me(), who({ levels: null }))).toBeNull();
  });
  test("từ chối theo thứ tự: đối tác → chính mình → đã nghỉ → người gọi không phải quản trị công ty", () => {
    expect(accountDenial(me(), who({ kind: "external" }))).toBe("not_found");
    expect(accountDenial(me(), who({ id: "me" }))).toBe("self");
    expect(accountDenial(me(), who({ active: false }))).toBe("left");
    expect(accountDenial(me(LV({ staff: "admin" })), who())).toBe("no_perm_admin");
    expect(accountDenial(me(null), who())).toBe("no_perm_admin");
    expect(accountDenial(me(LV({ perm: "admin" }), false), who())).toBe("no_perm_admin");
  });
  test("đối tượng là quản trị công ty (tenant_admin, platform_admin hoặc Phân quyền: Quản trị) ⇒ protected", () => {
    expect(accountDenial(me(), who({ role: "tenant_admin" }))).toBe("protected");
    expect(accountDenial(me(), who({ role: "platform_admin" }))).toBe("protected");
    expect(accountDenial(me(), who({ levels: LV({ perm: "admin" }) }))).toBe("protected");
  });
  test("người Evolu: chỉ chặn đối tác, chính mình, đã nghỉ; không chặn quản trị", () => {
    const evolu = { id: "pu", platform: true, active: true, levels: null };
    expect(accountDenial(evolu, who({ role: "tenant_admin", levels: null }))).toBeNull();
    expect(accountDenial(evolu, who({ kind: "external" }))).toBe("not_found");
    expect(accountDenial(evolu, who({ active: false }))).toBe("left");
  });
});
