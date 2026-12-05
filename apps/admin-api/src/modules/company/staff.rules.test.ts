import { describe, expect, test } from "bun:test";
import type { AreaLevels } from "@ai/contracts/company";
import {
  type AccountFacts,
  accountDenial,
  adminState,
  baseUsername,
  canSeeEmail,
  type DeleteFacts,
  deleteDenial,
  pickUsername,
  reopenDenial,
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
  wasAdmin: false,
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

describe("reopenDenial (BR-NV-2, BR-NG-6, Q12)", () => {
  const left = (o: Partial<AccountFacts> = {}) => who({ active: false, ...o });
  test("quản trị công ty mở lại người thường đã nghỉ, mọi mức quyền Nhân viên của người gọi", () => {
    expect(reopenDenial(me(), left())).toBeNull();
    expect(
      reopenDenial(me(LV({ perm: "admin", staff: "view" })), left({ levels: null })),
    ).toBeNull();
  });
  test("thứ tự: không phải nội bộ → đang làm → người gọi không phải quản trị công ty → từng/đang là quản trị", () => {
    expect(reopenDenial(me(), left({ kind: "external" }))).toBe("not_found");
    expect(reopenDenial(me(), who())).toBe("not_left");
    expect(reopenDenial(me(LV({ staff: "admin" })), who())).toBe("not_left");
    expect(reopenDenial(me(LV({ staff: "admin" })), left())).toBe("no_perm_admin");
    expect(reopenDenial(me(null), left())).toBe("no_perm_admin");
    expect(reopenDenial(me(LV({ perm: "admin" }), false), left())).toBe("no_perm_admin");
    expect(reopenDenial(me(LV({ staff: "admin" })), left({ wasAdmin: true }))).toBe(
      "no_perm_admin",
    );
  });
  test("đối tượng từng hoặc đang là quản trị (cờ, tenant_admin, platform_admin, Phân quyền: Quản trị) ⇒ was_admin", () => {
    expect(reopenDenial(me(), left({ wasAdmin: true }))).toBe("was_admin");
    expect(reopenDenial(me(), left({ role: "tenant_admin" }))).toBe("was_admin");
    expect(reopenDenial(me(), left({ role: "platform_admin" }))).toBe("was_admin");
    expect(reopenDenial(me(), left({ levels: LV({ perm: "admin" }) }))).toBe("was_admin");
  });
  test("người Evolu mở lại được cả người từng là quản trị; vẫn chặn đối tác và người đang làm", () => {
    const evolu = { id: "pu", platform: true, active: true, levels: null };
    expect(reopenDenial(evolu, left({ wasAdmin: true, role: "tenant_admin" }))).toBeNull();
    expect(reopenDenial(evolu, left({ kind: "external" }))).toBe("not_found");
    expect(reopenDenial(evolu, who())).toBe("not_left");
  });
  test("adminState: đang là (vai trò hoặc nhóm) / chỉ từng là (cờ) / chưa từng", () => {
    expect(adminState(who({ role: "tenant_admin", wasAdmin: true }))).toBe("current");
    expect(adminState(who({ levels: LV({ perm: "admin" }) }))).toBe("current");
    expect(adminState(who({ wasAdmin: true }))).toBe("former");
    expect(adminState(who())).toBeNull();
  });
});

describe("accountDenial (Q13): người từng là quản trị chỉ Evolu cấp lại mật khẩu", () => {
  test("chỉ còn cờ wasAdmin (nay ở nhóm thường) ⇒ was_admin; đang là quản trị vẫn protected", () => {
    expect(accountDenial(me(), who({ wasAdmin: true }))).toBe("was_admin");
    expect(accountDenial(me(), who({ wasAdmin: true, role: "tenant_admin" }))).toBe("protected");
    expect(accountDenial(me(), who({ wasAdmin: false }))).toBeNull();
  });
  test("thứ tự trước đó giữ nguyên: đối tác, chính mình, đã nghỉ, người gọi không phải quản trị công ty", () => {
    expect(accountDenial(me(), who({ wasAdmin: true, kind: "external" }))).toBe("not_found");
    expect(accountDenial(me(), who({ wasAdmin: true, id: "me" }))).toBe("self");
    expect(accountDenial(me(), who({ wasAdmin: true, active: false }))).toBe("left");
    expect(accountDenial(me(LV({ staff: "admin" })), who({ wasAdmin: true }))).toBe(
      "no_perm_admin",
    );
  });
  test("người Evolu vẫn cấp lại được cho người từng là quản trị", () => {
    const evolu = { id: "pu", platform: true, active: true, levels: null };
    expect(accountDenial(evolu, who({ wasAdmin: true }))).toBeNull();
  });
});

describe("staff.rules · CR-201 deleteDenial", () => {
  const lv = (staff: "admin" | "view") =>
    ({ contracts: "none", staff, perm: "none", task: "own" }) as AreaLevels;
  const me = { id: "m", platform: false, active: true, levels: lv("admin") };
  const target: DeleteFacts = {
    id: "t",
    active: true,
    kind: "internal",
    role: "member",
    levels: lv("view"),
    wasAdmin: false,
    loggedIn: false,
    orgRefs: false,
    hubRefs: false,
  };
  test("được khi chưa đăng nhập, không dữ liệu, không phải quản trị", () => {
    expect(deleteDenial(me, target)).toBeNull();
    expect(deleteDenial(me, { ...target, active: false })).toBeNull();
  });
  test("thứ tự lý do cố định", () => {
    expect(deleteDenial(me, { ...target, kind: "external" })).toBe("not_found");
    expect(deleteDenial({ ...me, id: "t" }, target)).toBe("self");
    expect(deleteDenial({ ...me, levels: lv("view") }, target)).toBe("no_staff_admin");
    expect(deleteDenial({ ...me, active: false }, target)).toBe("no_staff_admin");
    expect(deleteDenial(me, { ...target, loggedIn: true, hubRefs: true })).toBe("logged_in");
    expect(deleteDenial(me, { ...target, wasAdmin: true, orgRefs: true })).toBe("admin");
    expect(deleteDenial(me, { ...target, role: "tenant_admin" })).toBe("admin");
    expect(deleteDenial(me, { ...target, orgRefs: true, hubRefs: true })).toBe("has_org");
    expect(deleteDenial(me, { ...target, hubRefs: true })).toBe("has_data");
  });
  test("người Evolu không cần mức Nhân viên nhưng vẫn theo mọi điều kiện còn lại", () => {
    const evolu = { id: "e", platform: true, active: true, levels: null };
    expect(deleteDenial(evolu, target)).toBeNull();
    expect(deleteDenial(evolu, { ...target, loggedIn: true })).toBe("logged_in");
  });
});
