// CR-196 A8 · BR-CD-1..5: chức danh công ty (danh sách, chính + kiêm nhiệm, xoá có thay thế). Ghi qua `configWrite` (một tx + audit).
import {
  JOB_TITLES_MAX,
  type JobTitle,
  type JobTitleCreate,
  type JobTitlesResponse,
  type JobTitleUpdate,
  type PersonTitles,
} from "@ai/contracts/company";
import { type Db, type DbScope, type Tx, withScope } from "@ai/db";
import { auditOf } from "../../lib/audit/audit.write";
import { configWrite } from "../../lib/config/config-write";
import { appError, companyError } from "../../lib/errors";
import { uniqueViolation } from "../../lib/pg-errors";
import type { TestHooks } from "../../lib/test-hooks";
import { isPermAdmin } from "../users/users.privilege";
import { type Actor, resolveTenantScope } from "../users/users.rules";
import * as repo from "./titles.repo";

export type TitleCall = {
  ctx: { db: Db; hooks?: TestHooks };
  actor: Actor;
  scope: DbScope;
  /** CR-196 A11b: lý do hỗ trợ của người Evolu → `summary.support_reason`. */
  supportReason?: string;
};

function tenantOf(c: TitleCall, q: string | undefined, op: "read" | "write"): string {
  const r = resolveTenantScope(c.actor, q, op);
  if ("code" in r) throw appError(r.code);
  if (r.tenantId === null) throw appError("TENANT_REQUIRED");
  return r.tenantId;
}

export function listTitles(c: TitleCall, q: string | undefined): Promise<JobTitlesResponse> {
  const t = tenantOf(c, q, "read");
  return withScope(c.ctx.db, c.scope, async (tx) => ({
    items: await repo.listTitles(tx, t, JOB_TITLES_MAX),
  }));
}

/** Nhóm gợi ý phải cùng công ty; nhóm có Phân quyền: Quản trị chỉ người có Phân quyền: Quản trị (hoặc Evolu) được gợi ý (Q4). */
async function assertRole(tx: Tx, c: TitleCall, t: string, roleId: string | null | undefined) {
  if (!roleId) return;
  const perm = await repo.rolePerm(tx, t, roleId);
  if (perm === null) throw appError("NOT_FOUND");
  if (perm === "admin" && !(await isPermAdmin(tx, c.actor))) throw appError("FORBIDDEN");
}

/** Bắt unique tên ⇒ 409 NAME_TAKEN (BR-CD-1). */
async function nameGuard<T>(p: Promise<T>): Promise<T> {
  try {
    return await p;
  } catch (e) {
    if (uniqueViolation(e) === repo.TITLE_NAME_INDEX) throw appError("NAME_TAKEN");
    throw e;
  }
}

export function createTitle(
  c: TitleCall,
  q: string | undefined,
  input: JobTitleCreate,
): Promise<JobTitle> {
  const t = tenantOf(c, q, "write");
  return configWrite(c, "group.save", async (tx, ch) => {
    await assertRole(tx, c, t, input.suggested_role_id);
    const row = await nameGuard(
      repo.insertTitle(tx, t, input.name, input.suggested_role_id ?? null, JOB_TITLES_MAX),
    );
    if (!row) throw companyError("TITLES_INVALID", { max: JOB_TITLES_MAX });
    ch.changed({ entity: "user", tenantId: t });
    ch.audit(
      auditOf("create", "config", {
        entityId: row.id,
        entityName: row.name,
        tenantId: t,
        before: null,
        after: null,
        summary: { kind: "job_title", name: row.name },
      }),
    );
    return row;
  });
}

export function updateTitle(
  c: TitleCall,
  q: string | undefined,
  id: string,
  input: JobTitleUpdate,
): Promise<JobTitle> {
  const t = tenantOf(c, q, "write");
  return configWrite(c, "group.save", async (tx, ch) => {
    const cur = await repo.findTitle(tx, t, id, true);
    if (!cur) throw appError("NOT_FOUND");
    if (cur.version !== input.version) throw appError("VERSION_CONFLICT");
    await assertRole(tx, c, t, input.suggested_role_id);
    const row = await nameGuard(
      repo.updateTitle(tx, t, id, {
        version: input.version,
        name: input.name,
        role: { set: input.suggested_role_id !== undefined, id: input.suggested_role_id ?? null },
      }),
    );
    if (!row) throw appError("VERSION_CONFLICT");
    ch.changed({ entity: "user", tenantId: t });
    ch.audit(
      auditOf("update", "config", {
        entityId: id,
        entityName: row.name,
        tenantId: t,
        before: null,
        after: null,
        summary: { kind: "job_title", name: row.name, before: { name: cur.name } },
      }),
    );
    return { ...row, holder_count: await repo.holderCount(tx, t, id) };
  });
}

/** BR-CD-4: đang có người giữ ⇒ bắt buộc `replace_with` (chuyển cả chính + kiêm nhiệm, gộp trùng, giữ ≤ 5). */
export function deleteTitle(
  c: TitleCall,
  q: string | undefined,
  id: string,
  replaceWith: string | undefined,
): Promise<void> {
  const t = tenantOf(c, q, "write");
  return configWrite(c, "group.save", async (tx, ch) => {
    if (replaceWith === id) throw companyError("TITLES_INVALID");
    const locked = await repo.lockTitles(tx, t, replaceWith ? [id, replaceWith] : [id]);
    const cur = locked.find((x) => x.id === id);
    if (!cur) throw appError("NOT_FOUND");
    const holders = await repo.holderCount(tx, t, id);
    if (holders > 0) {
      if (!replaceWith) throw companyError("TITLE_IN_USE", { holder_count: holders });
      if (!locked.some((x) => x.id === replaceWith)) throw appError("NOT_FOUND");
      await repo.moveHolders(tx, t, id, replaceWith);
    }
    await repo.deleteTitle(tx, t, id);
    ch.changed({ entity: "user", tenantId: t });
    ch.audit(
      auditOf("delete", "config", {
        entityId: id,
        entityName: cur.name,
        tenantId: t,
        before: null,
        after: null,
        summary: { kind: "job_title", name: cur.name, holders, replace_with: replaceWith ?? null },
      }),
    );
  });
}

/** `PUT /members/:user_id/titles` (BR-CD-2). Người phải thuộc công ty của người gọi, nội bộ và đang hoạt động. */
export function setPersonTitles(
  c: TitleCall,
  q: string | undefined,
  userId: string,
  input: PersonTitles,
): Promise<PersonTitles> {
  const t = tenantOf(c, q, "write");
  return configWrite(c, "group.save", async (tx, ch) => {
    const u = await repo.lockInternalUser(tx, t, userId);
    if (!u) throw appError("NOT_FOUND");
    const ids = [...(input.primary ? [input.primary] : []), ...input.extras];
    if (ids.length > 0 && (await repo.countExistingTitles(tx, t, ids)) !== ids.length)
      throw appError("NOT_FOUND");
    const before = await repo.currentTitles(tx, t, userId);
    await repo.replacePersonTitles(tx, t, userId, input.primary, input.extras);
    ch.changed({ entity: "user", tenantId: t });
    ch.audit(
      auditOf("update", "user", {
        entityId: userId,
        entityName: u.username,
        tenantId: t,
        before: null,
        after: null,
        summary: {
          titles: input,
          before: { titles: { primary: before.primary, extras: before.extras } },
        },
      }),
    );
    return input;
  });
}

/**
 * Cầu cho `org.service.setJobTitle` (cùng tx của người gọi): người phải nội bộ + đang hoạt động + đúng công ty (khoá hàng);
 * đặt chức danh chính theo tên (tìm-hoặc-tạo, không phân hoa/thường). Trả tên ĐÃ LƯU (cách viết của danh sách) và tên cũ.
 * null ⇒ bỏ chức danh chính VÀ kiêm nhiệm (kiêm nhiệm không đứng một mình). Có tên ⇒ giữ kiêm nhiệm, trừ cái trùng chính mới.
 */
export async function setPrimaryTitleByName(
  tx: Tx,
  t: string,
  userId: string,
  name: string | null,
): Promise<{ username: string; before: string | null; name: string | null }> {
  const u = await repo.lockInternalUser(tx, t, userId);
  if (!u) throw appError("NOT_FOUND");
  const before = await repo.copyTitle(tx, t, userId);
  const cur = await repo.currentTitles(tx, t, userId);
  if (name === null) {
    if (cur.primary) await repo.replacePersonTitles(tx, t, userId, null, []);
    return { username: u.username, before, name: null };
  }
  const found = await repo.findOrCreateByName(tx, t, name, JOB_TITLES_MAX);
  if (!found) throw companyError("TITLES_INVALID", { max: JOB_TITLES_MAX });
  await repo.replacePersonTitles(
    tx,
    t,
    userId,
    found.id,
    cur.extras.filter((x) => x !== found.id),
  );
  return { username: u.username, before, name: found.name };
}
