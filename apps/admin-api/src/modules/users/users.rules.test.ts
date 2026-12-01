// ADM-BR-08, ADM-BR-05 · biên luật users (plan M1 §8).
import { describe, expect, test } from "bun:test";
import {
  checkLastAdmin,
  checkRoleAssignment,
  checkRoleChange,
  externalRoleAllowed,
  isSupportTarget,
} from "./users.rules";

const pa = { userId: "p", tenantId: "t0", role: "platform_admin" as const };

describe("ADM-BR-08 · checkLastAdmin", () => {
  test("ADM-BR-08 · đổi tenant_admin → tenant_admin hoặc active=true không bao giờ là mất admin", () => {
    const t = { role: "tenant_admin" as const, active: true };
    expect(checkLastAdmin(t, { role: "tenant_admin" }, 0)).toBeNull();
    expect(checkLastAdmin(t, { role: "member", active: true }, 0)).toMatchObject({
      code: "LAST_ADMIN",
    });
  });
});

describe("ADM-BR-05 · role", () => {
  test("ADM-BR-05 · platform_admin không tự đổi role mình kể cả khi đích hợp lệ; giữ nguyên role → null", () => {
    expect(checkRoleChange(pa, { id: "p", role: "platform_admin" }, "tenant_admin")).toMatchObject({
      code: "SELF_ACTION_FORBIDDEN",
    });
    expect(checkRoleChange(pa, { id: "x", role: "member" }, "member")).toBeNull();
    expect(checkRoleAssignment(pa, false, "member")).toBeNull();
  });
});

describe("CR-102a · externalRoleAllowed", () => {
  test("user ngoài chỉ member; user nội bộ mọi role", () => {
    expect(externalRoleAllowed("external", "member")).toBe(true);
    expect(externalRoleAllowed("external", "tenant_admin")).toBe(false);
    expect(externalRoleAllowed("external", "platform_admin")).toBe(false);
    expect(externalRoleAllowed("internal", "tenant_admin")).toBe(true);
  });
});

describe("CR-199 Q14 · isSupportTarget (nhân viên nội bộ của công ty khác, người gọi là Evolu)", () => {
  const u = (kind: "internal" | "external", tenantId: string) => ({ kind, tenantId });
  test("chỉ đúng khi người gọi platform_admin + người nội bộ + khác công ty", () => {
    expect(isSupportTarget(pa, u("internal", "t1"))).toBe(true);
    expect(isSupportTarget(pa, u("internal", "t0"))).toBe(false); // nhân viên Evolu
    expect(isSupportTarget(pa, u("external", "t1"))).toBe(false); // đối tác
    const ta = { userId: "a", tenantId: "t1", role: "tenant_admin" as const };
    expect(isSupportTarget(ta, u("internal", "t2"))).toBe(false); // người gọi không phải Evolu
    expect(isSupportTarget({ ...ta, role: "member" }, u("internal", "t1"))).toBe(false);
  });
});
