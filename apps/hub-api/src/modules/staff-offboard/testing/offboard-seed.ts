// CR-196 A10 · dữ liệu int dùng chung của «Cho nghỉ việc»: công ty của `claimWorld` + nhóm quyền (mặc định + 3 nhóm thử) + người phụ
// + platform_admin ở tenant `platform` (để audit gắn nhãn hỗ trợ). Chỉ dùng trong test.
import { tenantId, users } from "@ai/test-kit/builders";
import type { Sql } from "@ai/test-kit/db";
import type { AuthUser } from "../../../lib/auth.middleware";
import { type ClaimWorld, claimWorld } from "../../processes/testing/claim-seed";

export type OffboardWorld = ClaimWorld & {
  role: Record<string, string>;
  /** người phụ: Z đã nghỉ, còn lại đang làm (nhóm Nhân viên). */
  extra: string[];
  P: string;
};

export async function offboardWorld(o: Sql, n: number, extra: number): Promise<OffboardWorld> {
  const w = await claimWorld(o, n);
  await o`select admin.seed_company_roles(${w.T})`;
  await o`insert into admin.company_roles (tenant_id, key, name, is_default, contracts_level, staff_level, perm_level, task_level)
    values (${w.T}, 'permonly', '{"vi":"P"}', false, 'write', 'view', 'admin', 'own'),
           (${w.T}, 'staffonly', '{"vi":"S"}', false, 'write', 'admin', 'none', 'own'),
           (${w.T}, 'nocontracts', '{"vi":"N"}', false, 'none', 'view', 'none', 'own')`;
  const role: Record<string, string> = {};
  for (const r of await o<
    { id: string; key: string }[]
  >`select id::text, key from admin.company_roles
      where tenant_id = ${w.T}`)
    role[r.key] = r.id;
  const more = (await users(o, w.T, extra, { from: n * 100 + 60 })) as string[];
  for (const u of [w.S, w.A, w.B, w.H, w.X, ...more])
    await o`update admin.users set company_role_id = ${role.staff as string} where id = ${u}`;
  await o`update admin.users set company_role_id = ${role.manager as string} where id = ${w.TA}`;
  await o`insert into admin.tenants (id, key, name) values (${tenantId(n * 10 + 9)}, 'platform', 'Evolu')
    on conflict do nothing`;
  const [pt] = await o<{ id: string }[]>`select id::text from admin.tenants where key = 'platform'`;
  const [P] = (await users(o, pt?.id as string, 1, { from: n * 100 + 90 })) as [string];
  await o`update admin.users set role = 'platform_admin' where id = ${P}`;
  return { ...w, role, extra: more, P };
}

export const setRole = (o: Sql, w: OffboardWorld, uid: string, key: string) =>
  o`update admin.users set company_role_id = ${w.role[key] as string} where id = ${uid}`;

export const asUser = (w: OffboardWorld, userId: string, role = "member"): AuthUser =>
  ({ userId, tenantId: w.T, role }) as AuthUser;

export const ownedOpen = (
  o: Sql,
  w: OffboardWorld,
  c: { owner: string; n: number; status?: string },
) =>
  o`insert into contracts.contracts (id, tenant_id, title, created_by, status, owner_user_id)
    select gen_random_uuid(), ${w.T}, 'HĐ ' || i, ${w.S}, ${c.status ?? "draft"}, ${c.owner} from generate_series(1, ${c.n}::int) i`;

export async function errOf(p: Promise<unknown>) {
  try {
    await p;
    return null;
  } catch (e) {
    const x = e as { code?: string; status?: number; details?: unknown };
    return { code: x.code, status: x.status, details: x.details };
  }
}
