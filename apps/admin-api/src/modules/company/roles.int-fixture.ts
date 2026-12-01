// CR-196 A7 · dữ liệu + client HTTP cho roles.service.int.test.ts (chỉ test dùng). Công ty A (bật Hợp đồng, 3 nhóm mặc định),
// B (công ty khác), C (2 nhóm quản trị R1/R2 cho ca quản trị cuối), người Evolu PU ở tenant `platform`.
import { generateKeyPairSync } from "node:crypto";
import { type Db, withScope } from "@ai/db";
import { Hono } from "hono";
import type postgres from "postgres";
import type { AppVars } from "../../lib/auth-middleware";
import { AppError, toErrorBody } from "../../lib/errors";
import { type JwtKeys, loadJwtKeys, signAccessToken } from "../../lib/jwt";
import { enablePack } from "../packs/packs.service";
import { companyRoutes } from "./company.routes";
import { addUsersToContractsGroups, linkContractsRoles } from "./public";

type Sql = postgres.Sql;
const id = (n: number) => `01900000-0000-7000-8000-00000000a7${String(10 + n)}`;
export const U = {
  A: id(0),
  B: id(1),
  C: id(2),
  M1: id(4),
  M2: id(5),
  M3: id(6),
  S1: id(7),
  S2: id(8),
  V1: id(9),
  GONE: id(10),
  EXT: id(11),
  FOREIGN: id(12),
  X1: id(13),
  X2: id(14),
  PU: id(15),
  ORG: id(40),
} as const;

export type Seeded = { rid: Record<string, string>; pt: string };
type NewUser = { id: string; t: string; name: string; role?: string; kind?: string };

const mkUser = (owner: Sql, u: NewUser) =>
  owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role, kind, external_org_id, company_role_id)
    values (${u.id}, ${u.t}, ${u.name}, 'h', ${u.name}, 'member', ${u.kind ?? "internal"},
      ${u.kind === "external" ? U.ORG : null}, ${u.role ?? null})`;

async function rolesOf(owner: Sql, t: string, prefix = ""): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const r of await owner`select id, key from admin.company_roles where tenant_id = ${t}`)
    out[`${prefix}${r.key}`] = r.id;
  return out;
}

async function seedTenants(owner: Sql): Promise<string> {
  await owner`insert into admin.tenants (id, key, name) values (${U.A}, 'ta', 'A'), (${U.B}, 'tb', 'B'), (${U.C}, 'tc', 'C')`;
  await owner`insert into admin.tenants (id, key, name) values (${id(3)}, 'platform', 'P') on conflict do nothing`;
  await owner`insert into admin.features (key, name) values ('contracts-read', '{"vi":"r"}'::jsonb),
    ('contracts-write', '{"vi":"w"}'::jsonb), ('contracts-admin', '{"vi":"a"}'::jsonb) on conflict do nothing`;
  for (const t of [U.A, U.B, U.C]) await owner`select admin.seed_company_roles(${t}::uuid)`;
  await owner`insert into admin.company_roles (tenant_id, key, name, staff_level, perm_level)
    values (${U.C}, 'r1', '{"vi":"R1"}'::jsonb, 'admin', 'admin'), (${U.C}, 'r2', '{"vi":"R2"}'::jsonb, 'admin', 'admin')`;
  await owner`insert into admin.external_orgs (id, tenant_id, name) values (${U.ORG}, ${U.A}, 'NCC')`;
  return (await owner`select id from admin.tenants where key = 'platform'`)[0]?.id;
}

async function seedUsers(owner: Sql, rid: Record<string, string>, pt: string): Promise<void> {
  const A = U.A;
  for (const [u, n] of [
    [U.M1, "m1"],
    [U.M2, "m2"],
    [U.M3, "m3"],
  ] as const)
    await mkUser(owner, { id: u, t: A, name: n, role: rid.manager });
  for (const [u, n] of [
    [U.S1, "s1"],
    [U.S2, "s2"],
    [U.GONE, "gone"],
  ] as const)
    await mkUser(owner, { id: u, t: A, name: n, role: rid.staff });
  await mkUser(owner, { id: U.V1, t: A, name: "v1", role: rid.viewer });
  await mkUser(owner, { id: U.EXT, t: A, name: "ext", kind: "external" });
  await mkUser(owner, { id: U.FOREIGN, t: U.B, name: "foreign", role: rid.foreign });
  await mkUser(owner, { id: U.X1, t: U.C, name: "x1", role: rid.cr1 });
  await mkUser(owner, { id: U.X2, t: U.C, name: "x2", role: rid.cr2 });
  await owner`insert into admin.users (id, tenant_id, username, password_hash, display_name, role)
    values (${U.PU}, ${pt}, 'evolu', 'h', 'E', 'platform_admin')`;
}

export const platformCall = (db: Db, pt: string) => ({
  ctx: { db },
  actor: { userId: U.PU as string, tenantId: pt, role: "platform_admin" as const },
  scope: { kind: "platform" as const },
});

/** Gieo dữ liệu, bật Hợp đồng cho A, đưa người đang làm vào group theo nhóm (A5). GONE vào group TRƯỚC khi nghỉ. */
export async function seedRoles(owner: Sql, db: Db): Promise<Seeded> {
  const pt = await seedTenants(owner);
  const rid = { ...(await rolesOf(owner, U.A)), ...(await rolesOf(owner, U.C, "c")) };
  rid.foreign = (await rolesOf(owner, U.B)).manager as string;
  await seedUsers(owner, rid, pt);
  await enablePack(platformCall(db, pt), U.A, "contracts");
  await withScope(db, { kind: "platform" }, async (tx) => {
    await linkContractsRoles(tx, [U.A]);
    await addUsersToContractsGroups(tx, { tenantId: U.A, actorId: U.PU });
  });
  await owner`update admin.users set active = false where id = ${U.GONE}`;
  return { rid, pt };
}

export type Req = {
  method: string;
  path: string;
  body?: unknown;
  reason?: string;
  /** Giá trị header `X-Support-Reason` gửi NGUYÊN VĂN (không mã hoá; kể cả rỗng hoặc `%` hỏng). */
  rawReason?: string;
};
export type Client = {
  call: (
    who: string,
    method: string,
    path: string,
    body?: unknown,
    reason?: string,
  ) => Promise<Res>;
  asEvolu: (r: Req) => Promise<Res>;
};
// biome-ignore lint/suspicious/noExplicitAny: thân JSON của test
export type Res = { status: number; json: any };

/** Gắn thêm route ngoài `/admin/company` (vd `/admin/users`) vào app test; gọi bằng đường dẫn đầy đủ bắt đầu `/admin/`. */
export type Mount = (app: Hono<AppVars>, deps: { db: Db; keys: JwtKeys }) => void;

/** App Hono với `companyRoutes` + khoá JWT tạm; trả client gọi theo người (công ty A) hoặc người Evolu. */
export async function makeClient(db: Db, pt: string, mount?: Mount): Promise<Client> {
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  const keys: JwtKeys = await loadJwtKeys({
    JWT_PRIVATE_KEY: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
    JWT_PUBLIC_KEY: publicKey.export({ type: "spki", format: "pem" }).toString(),
    JWT_KID: "a7",
  });
  const app = new Hono<AppVars>();
  app.onError((e, c) =>
    e instanceof AppError
      ? c.json(toErrorBody(e.code, e.message, e.details), e.status)
      : c.text(String(e), 500),
  );
  app.route(
    "/admin/company",
    companyRoutes({ db, keys, limiter: undefined, now: () => new Date() }),
  );
  mount?.(app, { db, keys });
  const send = async (tok: string, r: Req): Promise<Res> => {
    const res = await app.request(
      r.path.startsWith("/admin/") ? r.path : `/admin/company${r.path}`,
      {
        method: r.method,
        headers: {
          authorization: `Bearer ${tok}`,
          "content-type": "application/json",
          ...(r.rawReason !== undefined
            ? { "x-support-reason": r.rawReason }
            : r.reason
              ? { "x-support-reason": encodeURIComponent(r.reason) }
              : {}),
        },
        body: r.body === undefined ? undefined : JSON.stringify(r.body),
      },
    );
    const text = await res.text();
    // Chỉ parse khi là JSON: 404 của Hono (không có route) là chữ thường, phải phân biệt được với 404 nghiệp vụ (JSON).
    const isJson = (res.headers.get("content-type") ?? "").includes("json");
    return { status: res.status, json: text && isJson ? JSON.parse(text) : null };
  };
  const tokenOf = (sub: string, tid: string, role: "member" | "platform_admin") =>
    signAccessToken(keys, { sub, tid, role, sid: null });
  return {
    call: async (who, method, path, body, reason) =>
      send(await tokenOf(who, U.A, "member"), { method, path, body, reason }),
    asEvolu: async (r) => send(await tokenOf(U.PU, pt, "platform_admin"), r),
  };
}
