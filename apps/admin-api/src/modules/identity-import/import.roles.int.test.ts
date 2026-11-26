// CR-112 S6 · ADM-FR-81: importer identity (N5) tạo tenant MỚI + 3 Group vai ⇒ cũng tạo 3 hàng vai mặc định trỏ đúng Group
// (như bật gói). Dữ liệu export GIẢ.
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import {
  type CtxN5,
  mkExport,
  startN5,
  tenantOfOrg,
  userX,
} from "../../../../../tests/acceptance/N5/_support/n5";
import { runIdentityImport } from "./identity-import.run";

let c: CtxN5;
beforeAll(async () => {
  c = await startN5();
}, 60_000);
afterAll(async () => {
  await c?.stop();
});

describe("CR-112 S6 · ADM-FR-81 · import tạo vai mặc định", () => {
  it("ADM-FR-81 · import tenant mới ⇒ 3 vai mặc định (viewer/editor/owner) trỏ Group vai contracts", async () => {
    const raw = mkExport(
      [{ id: "org-s6", name: "S6 Co", tenant_key: "s6-co" }],
      [userX("own@s6.test", "org-s6", "owner")],
    );
    await runIdentityImport(c.db, raw, { actorId: c.padmin, apply: true });
    const tid = (await tenantOfOrg(c.sql, "org-s6"))[0]?.id as string;
    const rows = await c.sql<{ key: string; level: string; gk: string }[]>`
      select r.key, r.level, g.key as gk from admin.app_roles r join admin.groups g on g.id = r.group_id
      where r.tenant_id = ${tid} and r.is_default order by r.key`;
    expect([...rows]).toEqual([
      { key: "editor", level: "write", gk: "contracts-editor" },
      { key: "owner", level: "admin", gk: "contracts-owner" },
      { key: "viewer", level: "read", gk: "contracts-viewer" },
    ]);
  });
});

describe("CR-196 A5 · import giữ nhóm quyền công ty nhất quán", () => {
  const raw = () =>
    mkExport(
      [{ id: "org-a5", name: "A5 Co", tenant_key: "a5-co" }],
      [
        userX("own@a5.test", "org-a5", "owner"),
        userX("edt@a5.test", "org-a5", "editor"),
        userX("vwr@a5.test", "org-a5", "viewer"),
      ],
    );
  const state = async (tid: string) => ({
    users: await c.sql<{ u: string; role: string; cr: string; g: string }[]>`
      select u.username as u, u.role, cr.key as cr, g.key as g from admin.users u
      join admin.company_roles cr on cr.id = u.company_role_id
      left join admin.group_members m on m.user_id = u.id
      left join admin.groups g on g.id = m.group_id where u.tenant_id = ${tid} order by 1`,
    linked: await c.sql<
      { key: string; r: string }[]
    >`select cr.key, ar.key as r from admin.company_roles cr
      join admin.app_roles ar on ar.id = cr.contracts_role_id where cr.tenant_id = ${tid} order by 1`,
  });

  it("A5 · import ⇒ owner→Quản lý (tenant_admin), editor→Nhân viên, viewer→Chỉ xem; nhóm nối vai app; đúng group; import lại không nhân đôi", async () => {
    await runIdentityImport(c.db, raw(), { actorId: c.padmin, apply: true });
    const tid = (await tenantOfOrg(c.sql, "org-a5"))[0]?.id as string;
    const first = await state(tid);
    expect(first.users.map(({ role, cr, g }) => ({ role, cr, g }))).toEqual([
      { role: "member", cr: "staff", g: "contracts-editor" },
      { role: "tenant_admin", cr: "manager", g: "contracts-owner" },
      { role: "member", cr: "viewer", g: "contracts-viewer" },
    ]);
    expect(first.linked.map((r) => ({ ...r }))).toEqual([
      { key: "manager", r: "owner" },
      { key: "staff", r: "editor" },
      { key: "viewer", r: "viewer" },
    ]);
    await runIdentityImport(c.db, raw(), { actorId: c.padmin, apply: true });
    expect(await state(tid)).toEqual(first);
  });
});
