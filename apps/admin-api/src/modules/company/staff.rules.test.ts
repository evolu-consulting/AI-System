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
const me = (levels: AreaLevels | null = LV(), contracts: string[] = ["read", "write"]) => ({
  id: "me",
  platform: false,
  levels,
  contracts,
});
const who = (o: Partial<AccountFacts> = {}): AccountFacts => ({
  id: "t",
  active: true,
  kind: "internal",
  role: "member",
  levels: LV({ staff: "view" }),
  contracts: ["read"],
  ...o,
});

describe("accountDenial (BR-NV-8, Q7, Q8)", () => {
  test("cho phép: đồng mức hoặc thấp hơn ở mọi khu vực", () => {
    expect(accountDenial(me(), who())).toBeNull();
    expect(accountDenial(me(), who({ levels: LV({ task: "own" }) }))).toBeNull();
  });
  test("từ chối theo thứ tự: đối tác → chính mình → đã nghỉ → thiếu Nhân viên: Quản trị", () => {
    expect(accountDenial(me(), who({ kind: "external" }))).toBe("not_found");
    expect(accountDenial(me(), who({ id: "me" }))).toBe("self");
    expect(accountDenial(me(), who({ active: false }))).toBe("left");
    expect(accountDenial(me(LV({ staff: "view" })), who())).toBe("no_staff_admin");
    expect(accountDenial(me(null), who())).toBe("no_staff_admin");
  });
  test("quản trị công ty: tenant_admin hoặc Phân quyền: Quản trị ⇒ protected", () => {
    expect(accountDenial(me(), who({ role: "tenant_admin" }))).toBe("protected");
    expect(accountDenial(me(), who({ levels: LV({ perm: "admin" }) }))).toBe("protected");
    expect(accountDenial(me(LV({ perm: "admin" })), who({ role: "tenant_admin" }))).toBe(
      "protected",
    );
  });
  test("mức cao hơn ở BẤT KỲ khu vực nào ⇒ higher", () => {
    expect(accountDenial(me(), who({ contracts: ["admin"] }))).toBe("higher");
    expect(accountDenial(me(), who({ levels: LV({ task: "all" }) }))).toBe("higher");
    expect(
      accountDenial(
        me(LV({ staff: "admin", task: "own" })),
        who({ levels: LV({ task: "assign", staff: "view" }) }),
      ),
    ).toBe("higher");
  });
  test("Hợp đồng so TỪNG VIỆC: admin không kéo theo write/read; tập không lồng nhau ⇒ higher", () => {
    expect(accountDenial(me(LV(), ["write"]), who({ contracts: ["read"] }))).toBe("higher");
    expect(accountDenial(me(LV(), ["read", "write"]), who({ contracts: ["admin"] }))).toBe(
      "higher",
    );
    expect(
      accountDenial(me(LV(), ["read", "write", "admin"]), who({ contracts: ["admin"] })),
    ).toBeNull();
    expect(accountDenial(me(LV(), []), who({ contracts: [] }))).toBeNull();
  });
  test("không xác định được mức ⇒ từ chối (fail-closed)", () => {
    expect(accountDenial(me(), who({ levels: null }))).toBe("unknown_level");
    const bad = { ...LV(), task: "x" } as unknown as AreaLevels;
    expect(accountDenial(me(), who({ levels: bad }))).toBe("unknown_level");
  });
  test("người Evolu: chỉ chặn đối tác, đã nghỉ; không so mức, không chặn quản trị", () => {
    const evolu = { id: "pu", platform: true, levels: null, contracts: [] };
    expect(accountDenial(evolu, who({ role: "tenant_admin", levels: null }))).toBeNull();
    expect(accountDenial(evolu, who({ kind: "external" }))).toBe("not_found");
    expect(accountDenial(evolu, who({ active: false }))).toBe("left");
  });
});
