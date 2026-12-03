// CR-196 · lát (11) · `POST /work-items/files` (multipart `file`): tải byte tệp đính kèm cho «Giao việc». Lưu `contracts.files` với `created_by` = người tải
// (lát 10: `knownFiles` chỉ nhận tệp do chính người gắn tải lên). Chỉ nhân viên nội bộ của công ty có gói (đối tác 403); ≤ 20 MB; đuôi theo danh sách nhận của tệp kèm HĐ.
import { WORK_FILE_MAX_BYTES } from "@ai/contracts/pack-contracts";
import { type Context, Hono, type MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import { AppError, appError } from "../../../../lib/errors";
import { parseWith } from "../../../../lib/http";
import { type PackAccessView, type PackGuardVars, packEnabled } from "../../kit/public";
import { acceptedExtensions, mimeByName } from "../domain/contract-files.rules";
import { cleanFileName, fileNameOf } from "./upload.routes";

const SLACK = 64 * 1024;
const tooLarge = () => new AppError("FILE_TOO_LARGE", 413, "File too large");

export type WorkFileStore = {
  /** Đưa byte lên kho + ghi dòng `contracts.files`; trả dòng đã ghi. */
  add: (
    w: { tenantId: string; userId: string },
    f: { name: string; mime: string; bytes: Uint8Array },
  ) => Promise<{ id: string; name: string; mime: string; size_bytes: number }>;
  /** Link tải ngắn hạn của tệp ĐÃ GẮN vào việc (mọi nhân viên xem được việc đều tải được, BR-GV-8); không gắn / đã xoá ⇒ null. */
  link: (
    w: { tenantId: string; userId: string },
    taskId: string,
    fileId: string,
  ) => Promise<string | null>;
};

const gate =
  (view: PackAccessView): MiddlewareHandler<PackGuardVars> =>
  async (c, next) => {
    const u = c.get("user");
    if (u.userKind === "external") throw new AppError("PACK_FORBIDDEN", 403, "Forbidden");
    if (!(await packEnabled(view, "contracts", u.tenantId)))
      throw new AppError("PACK_DISABLED", 403, "Pack is not enabled");
    await next();
  };

/** `active`: người gọi còn là nhân viên ĐANG LÀM (đọc DB mỗi request, như lát 10); đã nghỉ ⇒ false. Kiểm TRƯỚC khi nhận byte. */
export type WorkFileActive = (w: { tenantId: string; userId: string }) => Promise<boolean>;

/** Người gọi phải còn là nhân viên ĐANG LÀM (đọc DB mỗi request); đã nghỉ (còn phiên) ⇒ 403 `WORK_FORBIDDEN`. Dùng cho tải lên và lấy link tệp. */
const requireActive =
  (active: WorkFileActive): MiddlewareHandler<PackGuardVars> =>
  async (c, next) => {
    const u = c.get("user");
    if (!(await active({ tenantId: u.tenantId, userId: u.userId })))
      throw new AppError("WORK_FORBIDDEN", 403, "Not allowed on this task");
    await next();
  };

export function workFilesRoutes(
  view: PackAccessView,
  store: WorkFileStore,
  active: WorkFileActive,
): Hono<PackGuardVars> {
  const r = new Hono<PackGuardVars>();
  r.post(
    "/work-items/files",
    gate(view),
    requireActive(active),
    bodyLimit({
      maxSize: WORK_FILE_MAX_BYTES + SLACK,
      onError: () => Promise.reject(tooLarge()),
    }),
    async (c: Context<PackGuardVars>) => {
      const form = await c.req.formData().catch(() => null);
      const file = form?.getAll("file").find((f): f is File => f instanceof Blob);
      if (!file) throw appError("VALIDATION_ERROR");
      if (file.size > WORK_FILE_MAX_BYTES) throw tooLarge();
      const name = cleanFileName(fileNameOf(file));
      const mime = mimeByName(name);
      if (!mime)
        throw new AppError(
          "FILE_TYPE",
          415,
          `Unsupported type — accepted: ${acceptedExtensions()}`,
        );
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (bytes.byteLength === 0) throw new AppError("FILE_TYPE", 415, "Empty file");
      const u = c.get("user");
      return c.json(
        await store.add({ tenantId: u.tenantId, userId: u.userId }, { name, mime, bytes }),
        201,
      );
    },
  );
  r.get("/work-items/:id/files/:fileId/link", gate(view), requireActive(active), async (c) => {
    const u = c.get("user");
    const task = parseWith(z.uuid(), c.req.param("id"));
    const file = parseWith(z.uuid(), c.req.param("fileId"));
    const url = await store.link({ tenantId: u.tenantId, userId: u.userId }, task, file);
    if (!url) throw appError("NOT_FOUND");
    c.header("cache-control", "no-store");
    return c.json({ url });
  });
  return r;
}
