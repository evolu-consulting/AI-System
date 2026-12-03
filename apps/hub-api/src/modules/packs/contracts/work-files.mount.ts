// CR-196 · lát (11) · nối tải tệp cho «Việc»: byte lên FileBox org `t_<tenant>` (cùng kho tệp HĐ), dòng `contracts.files` ghi với `created_by` = người tải.
// FileBox put NGOÀI tx; ghi DB lỗi ⇒ xoá byte vừa đưa lên. Gắn dưới `/pack/contracts` ở `packs.contracts-attachments.ts` (FileBox vắng ⇒ không gắn).
import type { Db } from "@ai/db";
import { sql } from "drizzle-orm";
import type { Hono } from "hono";
import {
  createPackUow,
  orgForTenant,
  type PackAccessView,
  type PackFileboxClient,
  type PackGuardVars,
  packTenantOnly,
  workDirectoryOf,
} from "../kit/public";
import { type WorkFileStore, workFilesRoutes } from "./adapters/work-files.routes";

export function workFilesModule(
  db: Db,
  view: PackAccessView,
  filebox: (org: string) => PackFileboxClient,
): Hono<PackGuardVars> {
  const uow = packTenantOnly(
    createPackUow(db, "contracts", (tx, tenantId) => ({
      files: {
        insert: (r: {
          id: string;
          org: string;
          fileId: string;
          versionId: string;
          name: string;
          mime: string;
          size: number;
          by: string;
        }) =>
          tx.execute(sql`insert into contracts.files (id, tenant_id, org, file_id, version_id, name, mime, size_bytes, created_by)
            values (${r.id}::uuid, ${tenantId}::uuid, ${r.org}, ${r.fileId}, ${r.versionId}, ${r.name}, ${r.mime}, ${r.size}, ${r.by}::uuid)`),
      },
      links: {
        find: async (taskId: string, fileId: string) => {
          const [row] = await tx.execute<{ org: string; file_id: string }>(
            sql`select f.org, f.file_id from contracts.task_files tf
              join contracts.files f on f.id = tf.file_id and f.tenant_id = tf.tenant_id
              where tf.tenant_id = ${tenantId}::uuid and tf.task_id = ${taskId}::uuid
                and tf.file_id = ${fileId}::uuid and f.deleted_at is null`,
          );
          return row ?? null;
        },
      },
    })),
  );
  const base: Omit<WorkFileStore, "link"> = {
    async add(who, f) {
      const org = orgForTenant(who.tenantId);
      const put = await filebox(org).postFile(f.name, f.bytes);
      const id = Bun.randomUUIDv7();
      const size = f.bytes.byteLength;
      await uow
        .tenant(who, (r) =>
          r.files.insert({
            id,
            org,
            fileId: put.fileId,
            versionId: put.versionId,
            name: f.name,
            mime: f.mime,
            size,
            by: who.userId,
          }),
        )
        .catch(async (e) => {
          // Dọn byte vừa đưa lên; lỗi dọn KHÔNG che lỗi gốc (tệp mồ côi: nợ «dọn tệp việc mồ côi»).
          await filebox(org)
            .deleteFile(put.fileId)
            .catch((x) => console.error("work-files: không xoá được byte mồ côi", put.fileId, x));
          throw e;
        });
      return { id, name: f.name, mime: f.mime, size_bytes: size };
    },
  };
  const store: WorkFileStore = {
    ...base,
    async link(who, taskId, fileId) {
      const ref = await uow.tenant(who, (r) => r.links.find(taskId, fileId));
      return ref ? filebox(ref.org).getLink(ref.file_id) : null;
    },
  };
  const directory = workDirectoryOf(db);
  const active = async (w: { tenantId: string; userId: string }) => {
    const me = (await directory(w, [w.userId])).people.get(w.userId);
    return !!me && !me.left;
  };
  return workFilesRoutes(view, store, active);
}
