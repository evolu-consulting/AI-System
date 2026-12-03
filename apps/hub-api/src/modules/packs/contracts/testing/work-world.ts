// CR-196 · lát (10) · dữ liệu + dây nối dùng chung cho int test API «Việc» (DB thật). Chỉ dùng trong test.
// Công ty T1: Q (Giao việc) · K (Giao việc, phòng D1) · L (Việc của mình, phòng D1) · H (Giao việc, trưởng phòng D1) · M (Quản lý mọi việc) ·
// O (Việc của mình, không dính tới việc nào) · Z (đã nghỉ) · X (đối tác). Công ty T2: V.

import type { Db } from "@ai/db";
import { department, tenants, users } from "@ai/test-kit/builders";
import type { Sql } from "@ai/test-kit/db";
import { createPackUow, workDirectoryOf } from "../../kit/public";
import { workRepo } from "../adapters/work.repo";
import type { WorkRepo } from "../application/work.ports";
import { workUsecases } from "../application/work.usecase";

export type WorkWorld = {
  T1: string;
  T2: string;
  Q: string;
  K: string;
  L: string;
  H: string;
  M: string;
  O: string;
  Z: string;
  X: string;
  V: string;
  D1: string;
  F1: string;
  F2: string;
  FT2: string;
  /** Tệp do Q tải lên (hợp đồng mật): chỉ Q gắn được. */
  F3: string;
};
export const who = (T: string, userId: string, userKind: "internal" | "external" = "internal") => ({
  tenantId: T,
  userId,
  userKind,
});

export async function workWorld(o: Sql, n: number): Promise<WorkWorld> {
  const [T1, T2] = (await tenants(o, 2, n)) as [string, string];
  const [Q, K, L, H, M, O, Z] = (await users(o, T1, 7, { from: n })) as string[] as [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ];
  const [V] = (await users(o, T2, 1, { from: n + 20 })) as [string];
  const names: [string, string][] = [
    [Q, "Quân"],
    [K, "Khoa"],
    [L, "Lan"],
    [H, "Hoa"],
    [M, "Mai"],
    [O, "Oanh"],
    [Z, "Zung"],
  ];
  for (const [id, name] of names)
    await o`update admin.users set display_name = ${name} where id = ${id}`;
  await o`select admin.seed_company_roles(${T1})`;
  await o`insert into admin.company_roles (tenant_id, key, name, is_default, contracts_level, staff_level, perm_level, task_level)
    values (${T1}, 'own', '{"vi":"Việc của mình"}', false, 'write', 'view', 'none', 'own')`;
  const role = async (key: string) =>
    (
      await o<
        { id: string }[]
      >`select id::text from admin.company_roles where tenant_id = ${T1} and key = ${key}`
    )[0]?.id as string;
  for (const [u, key] of [
    [Q, "staff"],
    [K, "staff"],
    [H, "staff"],
    [M, "manager"],
    [L, "own"],
    [O, "own"],
    [Z, "staff"],
  ] as const)
    await o`update admin.users set company_role_id = ${await role(key)} where id = ${u}`;
  await o`update admin.users set active = false where id = ${Z}`;
  const D1 = await department(o, T1, `d1-${n}`, { head: H, members: [K, L] });
  const ORG = `c${n}000-0000-4000-8000-0000000000a1`;
  const X = `e${n}000-0000-4000-8000-000000000001`;
  await o`insert into admin.external_orgs (id, tenant_id, name) values (${ORG}, ${T1}, 'Đối tác việc')`;
  await o`insert into admin.users (id, tenant_id, username, email, password_hash, display_name, role, kind, external_org_id)
    values (${X}, ${T1}, ${`ext${n}`}, ${`ext${n}@kit.test`}, 'kit-placeholder-hash', 'Khách ngoài', 'member', 'external', ${ORG})`;
  const F1 = `f${n}000-0000-4000-8000-000000000001`;
  const F2 = `f${n}000-0000-4000-8000-000000000002`;
  const F3 = `f${n}000-0000-4000-8000-000000000003`;
  const FT2 = `f${n}000-0000-4000-8000-000000000009`;
  await o`insert into contracts.files (id, tenant_id, org, file_id, name, mime, size_bytes, created_by) values
    (${F1}, ${T1}, ${`t_${T1}`}, 'fb-1', 'bao-gia.pdf', 'application/pdf', 10, ${Q}),
    (${F2}, ${T1}, ${`t_${T1}`}, 'fb-2', 'hop-dong.pdf', 'application/pdf', 10, ${K}),
    (${F3}, ${T1}, ${`t_${T1}`}, 'fb-3', 'hop-dong-mat.pdf', 'application/pdf', 10, ${Q}),
    (${FT2}, ${T2}, ${`t_${T2}`}, 'fb-9', 'khac.pdf', 'application/pdf', 10, ${V})`;
  return { T1, T2, Q, K, L, H, M, O, Z, X, V, D1, F1, F2, F3, FT2 };
}

/** Use case thật trên DB thật + bộ đếm câu SQL nghiệp vụ (mỗi lời gọi repo / directory / notify.enqueue có lô = 1 câu). `clock.now` chỉnh được. */
export function workApi(db: Db, clock: { now: Date }) {
  const calls = { n: 0 };
  const count = <T extends object>(obj: T): T =>
    new Proxy(obj, {
      get(t, k) {
        const v = (t as Record<string | symbol, unknown>)[k];
        return typeof v === "function"
          ? (...a: unknown[]) => {
              calls.n++;
              return (v as (...x: unknown[]) => unknown).apply(t, a);
            }
          : v;
      },
    });
  const base = createPackUow(db, "contracts", (tx, t) => ({ work: workRepo(tx, t) as WorkRepo }));
  const uow = {
    tenant: <R>(w: Parameters<typeof base.tenant>[0], fn: Parameters<typeof base.tenant<R>>[1]) =>
      base.tenant(w, (r) =>
        fn({
          ...r,
          work: count(r.work),
          notify: {
            enqueue: (rows) => {
              if (rows.length > 0) calls.n++;
              return r.notify.enqueue(rows);
            },
          },
        }),
      ),
  } as never;
  const dir = workDirectoryOf(db);
  const uc = workUsecases({
    uow,
    directory: (...a) => {
      calls.n++;
      return dir(...a);
    },
    now: () => clock.now,
  });
  return { uc, calls };
}

export const snap = async (o: Sql, T: string) =>
  (
    await o`select (select count(*) from contracts.tasks where tenant_id = ${T})::int as tasks,
      (select count(*) from contracts.task_events where tenant_id = ${T})::int as events,
      (select count(*) from contracts.task_files where tenant_id = ${T})::int as files,
      (select count(*) from hub.notifications where tenant_id = ${T})::int as bells`
  )[0];
export const bellsOf = (o: Sql, T: string) =>
  o<
    { u: string; kind: string; title: string; link: string }[]
  >`select user_id::text as u, kind, title, link
    from hub.notifications where tenant_id = ${T} order by seq`;
