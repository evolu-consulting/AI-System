// CR-196 · lát (10) · nối «Việc» giao nhau (lớp 4 của gói): `PackUow` (role `contracts_rw`, RLS tenant + chỉ nội bộ) + repo + use case + route,
// gắn dưới `/pack/contracts` ở `packs.mount.ts`. Quyền/người đọc hộ qua kit (`workDirectoryOf`); `now` để test tiêm.
import type { Db, Tx } from "@ai/db";
import type { Hono } from "hono";
import {
  createPackUow,
  type PackAccessView,
  type PackGuardVars,
  packTenantOnly,
  workAssigneesOf,
  workDirectoryOf,
} from "../kit/public";
import { workRepo } from "./adapters/work.repo";
import { workRoutes } from "./adapters/work.routes";
import { workUsecases } from "./application/work.usecase";

const KEY = "contracts";
const repos = (tx: Tx, t: string) => ({ work: workRepo(tx, t) });

export function workModule(
  db: Db,
  view: PackAccessView,
  d: { now?: () => Date } = {},
): Hono<PackGuardVars> {
  return workRoutes(
    view,
    workUsecases({
      uow: packTenantOnly(createPackUow(db, KEY, repos)),
      directory: workDirectoryOf(db),
      now: d.now ?? (() => new Date()),
    }),
    workAssigneesOf(db),
  );
}
