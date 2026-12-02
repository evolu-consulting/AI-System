// CR-196 · lát (9) · 3 bảng «Việc» của gói `contracts` (migration 0130) khai cho bộ RLS (tách khỏi rls-packs.int.test.ts cho ≤ 600 dòng).
// Cha khai trước con; hàng ghi qua role dùng cha giả (bị RLS chặn trước FK).
import type { Sql } from "./db";
import { one, parent, rnd, who } from "./rls-packs-helpers";
import type { RlsTable } from "./rls-suite";

const T = "contracts.tasks";
const TASK_SQL = `insert into ${T} (tenant_id, title, assigner_id, assignee_id, due_date) values ($1, 'Việc', $2, $2, '2026-12-05')`;
const file = (o: Sql, t: string): Promise<string> =>
  one(
    o,
    "insert into contracts.files (tenant_id, org, file_id, name, mime, size_bytes, created_by) values ($1, $2, $3, 'a.pdf', 'application/pdf', 1, $4)",
    [t, `t_${t}`, crypto.randomUUID(), who],
  );

export const taskTables: RlsTable[] = [
  {
    name: "tasks",
    seed: (o, t) => one(o, TASK_SQL, [t, who]),
    insert: (tx, t, pk) =>
      tx.unsafe(
        `insert into ${T} (id, tenant_id, title, assigner_id, assignee_id, due_date) values ($1, $2, 'Việc', $3, $3, '2026-12-05')`,
        [rnd(pk), t, who],
      ),
  },
  {
    name: "task_files",
    seed: async (o, t) =>
      one(
        o,
        "insert into contracts.task_files (tenant_id, task_id, file_id, slot, added_by) values ($1, $2, $3, 1, $4)",
        [t, await parent(o, T, t), await file(o, t), who],
      ),
    insert: (tx, t, pk) =>
      tx.unsafe(
        "insert into contracts.task_files (id, tenant_id, task_id, file_id, slot, added_by) values ($1, $2, $3, $4, 1, $5)",
        [rnd(pk), t, crypto.randomUUID(), crypto.randomUUID(), who],
      ),
  },
  {
    name: "task_events",
    seed: async (o, t) =>
      one(
        o,
        "insert into contracts.task_events (tenant_id, task_id, actor_id, kind) values ($1, $2, $3, 'created')",
        [t, await parent(o, T, t), who],
      ),
    insert: (tx, t) =>
      tx.unsafe(
        "insert into contracts.task_events (tenant_id, task_id, actor_id, kind) values ($1, $2, $3, 'created')",
        [t, crypto.randomUUID(), who],
      ),
  },
];
