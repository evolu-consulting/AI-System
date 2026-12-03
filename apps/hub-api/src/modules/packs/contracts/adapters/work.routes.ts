// CR-196 · lát (10) · API «Việc» giao nhau dưới `/pack/contracts/work-items` (Màn 3). Mọi nhân viên đang làm của công ty có gói đều đọc/ghi theo
// luật (quyền SỬA kiểm ở use case từ DB mỗi request, KHÔNG ở token). Đối tác (user ngoài): 403 ở đây, ở tường lửa `externalFirewall` (mặt `/pack/contracts`
// không mở cho đối tác) và ở RLS (policy RESTRICTIVE). Việc không xem được (không có / công ty khác) ⇒ 404 `WORK_NOT_FOUND`.
import {
  CancelWorkRequestSchema,
  ChangeWorkStatusRequestSchema,
  CreateWorkRequestSchema,
  ListWorkQuerySchema,
  RemindWorkRequestSchema,
  UpdateWorkRequestSchema,
  WORK_ERRORS,
} from "@ai/contracts/pack-contracts";
import { type Context, Hono, type MiddlewareHandler } from "hono";
import { z } from "zod";
import { AppError, appError } from "../../../../lib/errors";
import { parseQuery, parseWith, readJson } from "../../../../lib/http";
import { type PackAccessView, type PackGuardVars, packEnabled } from "../../kit/public";
import { WorkFail, type WorkUsecases } from "../application/work.usecase";

const KEY = "contracts";
const who = (c: Context<PackGuardVars>) => {
  const u = c.get("user");
  return { tenantId: u.tenantId, userId: u.userId, userKind: u.userKind };
};
const MSG: Record<string, string> = {
  WORK_NOT_FOUND: "Task not found",
  WORK_FORBIDDEN: "Not allowed on this task",
  WORK_STALE: "Task was changed by someone else",
  WORK_ASSIGNEE_INVALID: "Assignee is not an active employee of this company",
  WORK_DUE_IN_PAST: "Due date is before today",
  WORK_FILES_INVALID: "Invalid attachments",
  WORK_TRANSITION_INVALID: "Invalid status change",
  WORK_CANCELLED: "Task is cancelled",
  WORK_CANCEL_INVALID: "Only open tasks can be cancelled",
  WORK_REMIND_REJECTED: "Task was reminded recently or is done",
  WORK_REMIND_LIMIT: "Too many tasks to remind at once",
  WORK_NO_CHANGE: "Nothing changed",
};
const run = <T>(p: Promise<T>): Promise<T> =>
  p.catch((e) => {
    if (!(e instanceof WorkFail)) throw e;
    if (e.code === "VALIDATION")
      throw appError("VALIDATION_ERROR", {
        issues: [{ path: ["cursor"], code: "invalid_cursor", message: "Invalid cursor" }],
      });
    const status = WORK_ERRORS[e.code as keyof typeof WORK_ERRORS];
    throw new AppError(e.code, status, MSG[e.code] ?? e.code);
  });

/** Gói phải đang bật cho công ty; đối tác không bao giờ vào (BR-GV-8). Không đòi quyền `read` hợp đồng: mức Việc là khu vực riêng (BR-NQ-7). */
const gate =
  (view: PackAccessView): MiddlewareHandler<PackGuardVars> =>
  async (c, next) => {
    const u = c.get("user");
    if (u.userKind === "external") throw new AppError("PACK_FORBIDDEN", 403, "Forbidden");
    if (!(await packEnabled(view, KEY, u.tenantId)))
      throw new AppError("PACK_DISABLED", 403, "Pack is not enabled");
    await next();
  };

/** `assignees` (ô «Người làm»): vắng ⇒ route không gắn. */
export function workRoutes(
  view: PackAccessView,
  uc: WorkUsecases,
  assignees?: (w: { tenantId: string; userId: string }) => Promise<{ id: string; name: string }[]>,
): Hono<PackGuardVars> {
  const r = new Hono<PackGuardVars>();
  const g = gate(view);
  const id = (c: Context<PackGuardVars>) => parseWith(z.uuid(), c.req.param("id"));
  r.get("/work-items/viewer", g, async (c) => c.json(await run(uc.viewer(who(c)))));
  // B2 (BR-GV-2): mức «Việc của mình» chỉ thấy chính mình; còn lại mọi nhân viên đang làm.
  if (assignees)
    r.get("/work-items/assignees", g, async (c) => {
      const w = who(c);
      const [v, all] = await Promise.all([run(uc.viewer(w)), assignees(w)]);
      c.header("cache-control", "no-store");
      return c.json({ items: v.can_assign_others ? all : all.filter((p) => p.id === w.userId) });
    });
  r.get("/work-items", g, async (c) =>
    c.json(await run(uc.list(who(c), parseQuery(c, ListWorkQuerySchema)))),
  );
  r.post("/work-items/remind", g, async (c) => {
    const b = parseWith(RemindWorkRequestSchema, await readJson(c));
    return c.json(await run(uc.remind(who(c), b.task_ids, false)));
  });
  r.post("/work-items", g, async (c) => {
    const b = parseWith(CreateWorkRequestSchema, await readJson(c));
    return c.json(await run(uc.create(who(c), b)), 201);
  });
  r.get("/work-items/:id", g, async (c) => c.json(await run(uc.detail(who(c), id(c)))));
  r.patch("/work-items/:id", g, async (c) => {
    const tid = id(c);
    const b = parseWith(UpdateWorkRequestSchema, await readJson(c));
    return c.json(await run(uc.update(who(c), tid, b)));
  });
  r.post("/work-items/:id/status", g, async (c) => {
    const tid = id(c);
    const b = parseWith(ChangeWorkStatusRequestSchema, await readJson(c));
    return c.json(await run(uc.changeStatus(who(c), tid, b)));
  });
  r.post("/work-items/:id/cancel", g, async (c) => {
    const tid = id(c);
    const b = parseWith(CancelWorkRequestSchema, await readJson(c));
    return c.json(await run(uc.cancel(who(c), tid, b)));
  });
  r.post("/work-items/:id/remind", g, async (c) =>
    c.json(await run(uc.remind(who(c), [id(c)], true))),
  );
  return r;
}
