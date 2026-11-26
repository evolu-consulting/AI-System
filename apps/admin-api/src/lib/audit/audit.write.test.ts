// ADM-FR-51, ADM-BR-04 · M4-R10 · `auditOf` lọc before/after qua allowlist; `auditSnapshot` ném khi allowlist chứa
// khoá cấm (lỗi lập trình). Phần DB (`recordAudit`) ở lib/config/config-write.int.test.ts.
import { describe, expect, it } from "bun:test";
import {
  AUDIT_FIELDS,
  FORBIDDEN_AUDIT_KEYS,
  isSupportWrite,
  normalizeSupportReason,
} from "./audit.rules";
import { auditOf } from "./audit.write";

describe("ADM-FR-51 · auditOf", () => {
  it("lọc before/after theo allowlist, null giữ null, mặc định entityVersion null", () => {
    const row = auditOf("update", "tenant", {
      entityId: "t1",
      entityName: "acme",
      tenantId: "t1",
      before: { key: "acme", name: "A", version: 1, id: "t1", updated_at: "x" },
      after: null,
      summary: { note: "x" },
    });
    expect(row).toEqual({
      action: "update",
      entity: "tenant",
      entityId: "t1",
      entityName: "acme",
      tenantId: "t1",
      before: { key: "acme", name: "A", version: 1 },
      after: null,
      entityVersion: null,
      summary: { note: "x" },
      snapshot: undefined,
    });
  });

  it("ADM-BR-04 · secret: bỏ value/last4/ciphertext", () => {
    const row = auditOf("create", "secret", {
      entityId: null,
      entityName: "K",
      tenantId: null,
      before: null,
      after: { name: "K", note: "n", value: "sk-x", last4: "abcd", ciphertext: "c", iv: "i" },
    });
    expect(row.after).toEqual({ name: "K", note: "n" });
  });
});

describe("ADM-BR-04 · allowlist không chứa khoá cấm", () => {
  it("không entity nào có trường ∈ FORBIDDEN_AUDIT_KEYS", () => {
    for (const fields of Object.values(AUDIT_FIELDS)) {
      for (const f of fields) expect(FORBIDDEN_AUDIT_KEYS).not.toContain(f);
    }
  });
});

describe("CR-196 A11b · quyết định nhãn hỗ trợ", () => {
  const evolu = { isPlatform: true, tenantId: "P" };
  it("isSupportWrite: người Evolu + tenant khác ⇒ true; tenant nền tảng, toàn hệ thống, người công ty ⇒ false", () => {
    expect(isSupportWrite(evolu, "X", "user")).toBe(true);
    expect(isSupportWrite(evolu, "P", "user")).toBe(false);
    expect(isSupportWrite(evolu, null, "user")).toBe(false);
    expect(isSupportWrite({ isPlatform: false, tenantId: "X" }, "X", "user")).toBe(false);
    expect(isSupportWrite({ isPlatform: false, tenantId: "X" }, "Y", "user")).toBe(false);
  });
  it("CR-196 A12 · isSupportWrite: việc vận hành nền tảng (tenant, quota, entitlement, feature) ⇒ không nhãn; user/group/grant/config ⇒ nhãn", () => {
    for (const e of ["tenant", "quota", "entitlement", "feature"])
      expect(isSupportWrite(evolu, "X", e)).toBe(false);
    for (const e of ["user", "group", "grant", "config"])
      expect(isSupportWrite(evolu, "X", e)).toBe(true);
  });
  it("normalizeSupportReason: trim, rỗng/quá 500 ⇒ null", () => {
    expect(normalizeSupportReason(" a ")).toBe("a");
    expect(normalizeSupportReason("")).toBeNull();
    expect(normalizeSupportReason(undefined)).toBeNull();
    expect(normalizeSupportReason("a".repeat(501))).toBeNull();
  });
});
