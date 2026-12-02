// CR-196 · lát (9) · migration gói 0130: bảng «Việc» (tasks, task_files, task_events) — RLS, lịch sử chỉ thêm, ràng buộc, chỉ mục các tab, chạy lại trên DB đã có dữ liệu.
// DB thật (role contracts_rw). Mọi ca N2: người xem KHÔNG phải người tạo dữ liệu. Đối tác = user kind='external'.
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { tenants, users } from "@ai/test-kit/builders";
import { cloneDb, inPackAs, inPackAsRollback, openOwner, pgCode, type Sql } from "@ai/test-kit/db";

let o: Sql;
let T1 = "";
let T2 = "";
let U1 = ""; // người giao
let U2 = ""; // người làm
let U3 = ""; // nhân viên khác, không dính tới việc nào
let V1 = ""; // công ty khác
const ORG = "c1960000-0000-4000-8000-0000000000a1";
const X = "e1960000-0000-4000-8000-000000000001"; // đối tác của T1
const F1 = "f1960000-0000-4000-8000-000000000001";
const F2 = "f1960000-0000-4000-8000-000000000002";
const F_T2 = "f1960000-0000-4000-8000-000000000009";
let TASK_A = "";
let TASK_B = "";
let TASK_T2 = "";

const counts = (tx: Sql) => tx`select
  (select count(*) from contracts.tasks)::int as tasks,
  (select count(*) from contracts.task_files)::int as files,
  (select count(*) from contracts.task_events)::int as events`;
const asUser = <R>(tenant: string, user: string, fn: (tx: Sql) => Promise<R>) =>
  inPackAs("contracts", tenant, user, fn);
const probe = async (tenant: string, user: string) => (await asUser(tenant, user, counts))[0];
/** Ca thử trong tx hoàn tác: mã SQLSTATE của lỗi, hoặc null nếu câu chạy được. */
const tryAs = (user: string, sqlText: string, tenant = T1) =>
  pgCode(() => inPackAsRollback("contracts", tenant, user, (tx) => tx.unsafe(sqlText)));
const insTask = (tenant: string, by: string, cols = "title", vals = "'Việc'") =>
  `insert into contracts.tasks (tenant_id, assigner_id, assignee_id, due_date, ${cols}) values ('${tenant}', '${by}', '${by}', '2026-12-05', ${vals})`;

beforeAll(async () => {
  await cloneDb("full");
  o = openOwner(2);
  [T1, T2] = (await tenants(o, 2, 9601)) as [string, string];
  [U1, U2, U3] = (await users(o, T1, 3, { from: 9601 })) as [string, string, string];
  [V1] = (await users(o, T2, 1, { from: 9604 })) as [string];
  await o`insert into admin.external_orgs (id, tenant_id, name) values (${ORG}, ${T1}, 'Đối tác việc')`;
  await o`insert into admin.users (id, tenant_id, username, email, password_hash, display_name, role, kind, external_org_id)
    values (${X}, ${T1}, 'ext9601', 'ext9601@kit.test', 'kit-placeholder-hash', 'Khách ngoài', 'member', 'external', ${ORG})`;
  await o`insert into contracts.files (id, tenant_id, org, file_id, name, mime, size_bytes, created_by) values
    (${F1}, ${T1}, ${`t_${T1}`}, 'fb-1', 'bao-gia.pdf', 'application/pdf', 10, ${U1}),
    (${F2}, ${T1}, ${`t_${T1}`}, 'fb-2', 'hop-dong.pdf', 'application/pdf', 10, ${U1}),
    (${F_T2}, ${T2}, ${`t_${T2}`}, 'fb-9', 'khac.pdf', 'application/pdf', 10, ${V1})`;
  // A: U1 giao U2 (kèm 1 tệp + 1 lịch sử). B: U1 tự giao mình. T2: một việc của công ty khác.
  const rows =
    await o`insert into contracts.tasks (tenant_id, title, assigner_id, assignee_id, due_date) values
    (${T1}, 'Chuẩn bị báo giá', ${U1}, ${U2}, '2026-12-05'),
    (${T1}, 'Việc của U1', ${U1}, ${U1}, '2026-12-06'),
    (${T2}, 'Việc công ty khác', ${V1}, ${V1}, '2026-12-05') returning id::text as id, tenant_id::text as t, title`;
  TASK_A = rows.find((r) => r.title === "Chuẩn bị báo giá")?.id as string;
  TASK_B = rows.find((r) => r.title === "Việc của U1")?.id as string;
  TASK_T2 = rows.find((r) => r.t === T2)?.id as string;
  await o`insert into contracts.task_files (tenant_id, task_id, file_id, slot, added_by) values (${T1}, ${TASK_A}, ${F1}, 1, ${U1})`;
  await o`insert into contracts.task_events (tenant_id, task_id, actor_id, kind, changes) values
    (${T1}, ${TASK_A}, ${U1}, 'created', ${o.json([{ field: "assignee", from: null, to: U2 }] as never)})`;
}, 120_000);
afterAll(async () => {
  await o?.end({ timeout: 2 });
});

describe("CR-196 · việc · RLS: ai thấy việc (BR-GV-8, Q1)", () => {
  it("người làm (không phải người tạo) và nhân viên không dính tới việc đều thấy mọi việc của công ty mình: 2 việc, 1 tệp, 1 lịch sử", async () => {
    for (const u of [U2, U3]) expect(await probe(T1, u)).toEqual({ tasks: 2, files: 1, events: 1 });
  });

  it("việc nền (không có user) thấy cả công ty; công ty khác chỉ thấy việc của mình", async () => {
    expect((await probe(T1, ""))?.tasks).toBe(2);
    expect(await probe(T2, V1)).toEqual({ tasks: 1, files: 0, events: 0 });
  });

  it("đối tác (user kind=external) của chính công ty này KHÔNG thấy gì ở cả 3 bảng", async () => {
    expect(await probe(T1, X)).toEqual({ tasks: 0, files: 0, events: 0 });
  });

  it("đối tác không ghi được: INSERT việc và INSERT lịch sử bị RLS chặn (42501)", async () => {
    expect(await tryAs(X, insTask(T1, X))).toBe("42501");
    expect(
      await tryAs(
        X,
        `insert into contracts.task_events (tenant_id, task_id, actor_id, kind) values ('${T1}', '${TASK_A}', '${X}', 'edit')`,
      ),
    ).toBe("42501");
  });

  it("công ty khác không ghi được vào việc của công ty này: INSERT mang tenant lạ = 42501, UPDATE = 0 hàng", async () => {
    expect(await tryAs(V1, insTask(T1, V1), T2)).toBe("42501");
    const upd = await inPackAsRollback(
      "contracts",
      T2,
      V1,
      (tx) => tx`update contracts.tasks set title = 'chiếm' where id = ${TASK_A}`,
    );
    expect(upd.count).toBe(0);
  });
});

describe("CR-196 · việc · lịch sử chỉ thêm (BR-GV-9)", () => {
  it("nhân viên thêm được dòng lịch sử; UPDATE, DELETE, TRUNCATE bằng role ứng dụng đều bị từ chối (42501)", async () => {
    const added = await inPackAsRollback("contracts", T1, U2, async (tx) => {
      await tx`insert into contracts.task_events (tenant_id, task_id, actor_id, kind, changes) values
        (${T1}, ${TASK_A}, ${U2}, 'status', ${tx.json([{ field: "status", from: "todo", to: "doing" }] as never)})`;
      return (await counts(tx))[0]?.events;
    });
    expect(added).toBe(2);
    expect(
      await tryAs(U1, `update contracts.task_events set kind = 'edit' where task_id = '${TASK_A}'`),
    ).toBe("42501");
    expect(await tryAs(U1, `delete from contracts.task_events where task_id = '${TASK_A}'`)).toBe(
      "42501",
    );
    expect(await tryAs(U1, "truncate contracts.task_events")).toBe("42501");
    expect((await probe(T1, U3))?.events).toBe(1); // còn nguyên
  });
});

describe("CR-196 · việc · ràng buộc dữ liệu", () => {
  it("tiêu đề rỗng/khoảng trắng hoặc > 200 ký tự, mô tả > 2.000 ký tự, trạng thái lạ: CHECK (23514)", async () => {
    expect(await tryAs(U1, insTask(T1, U1, "title", "'   '"))).toBe("23514");
    expect(await tryAs(U1, insTask(T1, U1, "title", `'${"a".repeat(201)}'`))).toBe("23514");
    expect(
      await tryAs(U1, insTask(T1, U1, "title, description", `'ok', '${"d".repeat(2001)}'`)),
    ).toBe("23514");
    expect(await tryAs(U1, insTask(T1, U1, "title, status", "'ok', 'xong'"))).toBe("23514");
  });

  it("đúng 200 ký tự tiêu đề và 2.000 ký tự mô tả thì lưu được, phiên bản bắt đầu từ 1", async () => {
    const r = await inPackAsRollback("contracts", T1, U1, (tx) =>
      tx.unsafe(
        `${insTask(T1, U1, "title, description", `'${"a".repeat(200)}', '${"d".repeat(2000)}'`)} returning version`,
      ),
    );
    expect(r[0]?.version).toBe(1);
  });

  it("Xong phải có mốc xong; Đã huỷ phải có người huỷ và mốc huỷ (không lệch pha)", async () => {
    expect(await tryAs(U1, insTask(T1, U1, "title, status", "'ok', 'done'"))).toBe("23514");
    expect(await tryAs(U1, insTask(T1, U1, "title, status, done_at", "'ok', 'todo', now()"))).toBe(
      "23514",
    );
    expect(
      await tryAs(U1, insTask(T1, U1, "title, status, cancelled_at", "'ok', 'cancelled', now()")),
    ).toBe("23514");
    expect(
      await tryAs(U1, insTask(T1, U1, "title, status, done_at", "'ok', 'done', now()")),
    ).toBeNull();
    expect(
      await tryAs(
        U1,
        insTask(
          T1,
          U1,
          "title, status, cancelled_at, cancelled_by",
          `'ok', 'cancelled', now(), '${U1}'`,
        ),
      ),
    ).toBeNull();
  });

  it("tối đa 5 tệp mỗi việc: ô 1..5, ô 6 và ô trùng bị chặn; tệp trùng bị chặn; tệp của công ty khác bị chặn (FK)", async () => {
    const tf = (slot: number, file: string) =>
      `insert into contracts.task_files (tenant_id, task_id, file_id, slot, added_by) values ('${T1}', '${TASK_B}', '${file}', ${slot}, '${U1}')`;
    expect(await tryAs(U1, tf(6, F1))).toBe("23514");
    expect(await tryAs(U1, tf(0, F1))).toBe("23514");
    expect(await tryAs(U1, tf(5, F1))).toBeNull();
    await o.unsafe(tf(1, F1)); // ghi thật bằng owner để thử trùng
    expect(await tryAs(U1, tf(1, F2))).toBe("23505"); // trùng ô
    expect(await tryAs(U1, tf(2, F1))).toBe("23505"); // trùng tệp
    expect(await tryAs(U1, tf(2, F_T2))).toBe("23503"); // tệp công ty khác
    await o`delete from contracts.task_files where task_id = ${TASK_B}`;
  });

  it("lịch sử: loại lạ hoặc `changes` không phải mảng bị chặn (23514); việc không tồn tại bị chặn (23503)", async () => {
    const ev = (kind: string, changes: string, task = TASK_A) =>
      `insert into contracts.task_events (tenant_id, task_id, actor_id, kind, changes) values ('${T1}', '${task}', '${U1}', '${kind}', '${changes}')`;
    expect(await tryAs(U1, ev("xoa", "[]"))).toBe("23514");
    expect(await tryAs(U1, ev("edit", "{}"))).toBe("23514");
    expect(await tryAs(U1, ev("edit", "[]", crypto.randomUUID()))).toBe("23503");
  });
});

describe("CR-196 · việc · chỉ mục các tab (một câu, không N+1)", () => {
  it("danh sách mặc định theo con trỏ, ô số Đang chờ/Trễ hạn và Xong tuần này đọc bằng chỉ mục, không quét cả bảng, không sắp xếp lại", async () => {
    await o.unsafe(
      `insert into contracts.tasks (tenant_id, title, assigner_id, assignee_id, due_date, status, done_at)
       select '${T1}', 'N' || i, md5('a' || (i % 10))::uuid, md5('x' || (i % 30))::uuid, date '2026-12-01' + (i % 30),
              case when i % 7 = 0 then 'done' else 'todo' end, case when i % 7 = 0 then now() end
       from generate_series(1, 3000) i`,
    );
    await o`analyze contracts.tasks`;
    const [ids] =
      (await o`select md5('x1')::uuid::text as a, md5('a1')::uuid::text as b`) as unknown as [
        { a: string; b: string },
      ];
    const [ASSIGNEE, ASSIGNER] = [ids.a, ids.b];
    const plan = (sqlText: string, vals: unknown[]) =>
      o.begin(async (tx) => {
        await tx`set local enable_seqscan = off`;
        const rows = (await tx.unsafe(`explain ${sqlText}`, vals as never[])) as unknown as {
          "QUERY PLAN": string;
        }[];
        return rows.map((r) => r["QUERY PLAN"]).join("\n");
      });
    const list = await plan(
      "select id from contracts.tasks where tenant_id = $1 and assignee_id = $2 and status <> 'cancelled' and (status = 'done', due_date, id) > ($3::boolean, $4::date, $5::uuid) order by (status = 'done'), due_date, id limit 21",
      [T1, ASSIGNEE, false, "2026-12-10", "00000000-0000-0000-0000-000000000000"],
    );
    expect(list).toContain("tasks_assignee_list_idx");
    expect(list).not.toContain("Sort");
    const given = await plan(
      "select id from contracts.tasks where tenant_id = $1 and assigner_id = $2 and assignee_id <> assigner_id and status <> 'cancelled' order by (status = 'done'), due_date, id limit 21",
      [T1, ASSIGNER],
    );
    expect(given).toContain("tasks_assigner_list_idx");
    expect(given).not.toContain("Sort");
    const company = await plan(
      "select id from contracts.tasks where tenant_id = $1 and status <> 'cancelled' order by (status = 'done'), due_date, id limit 21",
      [T1],
    );
    expect(company).toContain("tasks_list_idx");
    expect(company).not.toContain("Sort");
    const waiting = await plan(
      "select count(*) filter (where due_date < $3::date) from contracts.tasks where tenant_id = $1 and assigner_id = $2 and assignee_id <> assigner_id and status in ('todo', 'doing')",
      [T1, ASSIGNER, "2026-12-03"],
    );
    expect(waiting).toMatch(
      /Index (Only )?Scan using tasks_assigner(_list)?_idx|Bitmap Index Scan on tasks_assigner(_list)?_idx/,
    );
    const doneWeek = await plan(
      "select count(*) from contracts.tasks where tenant_id = $1 and assigner_id = $2 and assignee_id <> assigner_id and status = 'done' and done_at >= $3::timestamptz and done_at < $4::timestamptz",
      [T1, ASSIGNER, "2026-11-29T17:00:00Z", "2026-12-06T17:00:00Z"],
    );
    expect(doneWeek).toContain("tasks_assigner_done_idx");
    const ever = await plan(
      "select exists (select 1 from contracts.tasks where tenant_id = $1 and assigner_id = $2 and assignee_id <> assigner_id)",
      [T1, ASSIGNER],
    );
    expect(ever).toContain("tasks_assigner");
    // Thứ tự thật: việc Xong chỉ xuất hiện SAU mọi việc chưa Xong; trang kế (con trỏ) tiếp đúng chỗ.
    const rows = await asUser(
      T1,
      U3,
      (tx) =>
        tx`select id::text, status from contracts.tasks where tenant_id = ${T1} and assignee_id = ${ASSIGNEE} and status <> 'cancelled'
          order by (status = 'done'), due_date, id`,
    );
    const firstDone = rows.findIndex((r) => r.status === "done");
    expect(firstDone).toBeGreaterThan(21);
    expect(rows.slice(firstDone).every((r) => r.status === "done")).toBe(true);
    await o`delete from contracts.tasks where title like 'N%' and tenant_id = ${T1}`;
  });
});

describe("CR-196 · việc · việc không bị xoá (BR-QV-5)", () => {
  it("role ứng dụng xoá việc bị từ chối (42501); chủ bảng xoá việc còn lịch sử bị FK chặn (23503)", async () => {
    expect(await tryAs(U1, `delete from contracts.tasks where id = '${TASK_A}'`)).toBe("42501");
    expect(await pgCode(() => o.unsafe(`delete from contracts.tasks where id = '${TASK_A}'`))).toBe(
      "23503",
    );
    expect((await o`select count(*)::int n from contracts.tasks where id = ${TASK_A}`)[0]?.n).toBe(
      1,
    );
  });

  it("tenant-purge (chạy bằng chủ bảng, con trước cha) vẫn xoá được: lịch sử và tệp trước, việc sau", async () => {
    const [t] =
      await o`insert into contracts.tasks (tenant_id, title, assigner_id, assignee_id, due_date)
      values (${T2}, 'Sẽ bị purge', ${V1}, ${V1}, '2026-12-05') returning id::text as id`;
    const id = t?.id as string;
    await o`insert into contracts.task_files (tenant_id, task_id, file_id, slot, added_by) values (${T2}, ${id}, ${F_T2}, 1, ${V1})`;
    await o`insert into contracts.task_events (tenant_id, task_id, actor_id, kind) values (${T2}, ${id}, ${V1}, 'created')`;
    await o`delete from contracts.task_files where task_id = ${id}`;
    await o`delete from contracts.task_events where task_id = ${id}`;
    await o`delete from contracts.tasks where id = ${id}`;
    expect((await o`select count(*)::int n from contracts.tasks where id = ${id}`)[0]?.n).toBe(0);
  });
});

describe("CR-196 · việc · migration chạy lại trên DB đã có dữ liệu", () => {
  const sqlText = readFileSync(
    new URL(
      "../../../../../../packages/db/migrations-pack-contracts/0130_cr196_tasks.sql",
      import.meta.url,
    ),
    "utf8",
  );
  const tally = () =>
    o`select (select count(*) from contracts.tasks)::int t, (select count(*) from contracts.task_files)::int f,
      (select count(*) from contracts.task_events)::int e, (select count(*) from contracts.files)::int fl`;

  it("chỉ thêm: không ALTER/DROP bảng cũ; chạy lại giữ nguyên số hàng và số policy (2 mỗi bảng); RLS và lịch sử bất biến vẫn đúng", async () => {
    expect(sqlText).not.toMatch(
      /ALTER TABLE|DROP TABLE|TRUNCATE\s+contracts|DELETE FROM|UPDATE contracts/i,
    );
    const before = await tally();
    await o.begin(async (tx) => {
      for (const stmt of sqlText.split("--> statement-breakpoint"))
        if (stmt.trim()) await tx.unsafe(stmt);
    });
    expect(await tally()).toEqual(before);
    const pol = await o`select tablename, count(*)::int n from pg_policies
      where schemaname = 'contracts' and tablename in ('tasks', 'task_files', 'task_events') group by 1 order by 1`;
    expect(pol.map((r) => r.n)).toEqual([2, 2, 2]);
    expect(await probe(T1, X)).toEqual({ tasks: 0, files: 0, events: 0 });
    expect(await tryAs(U1, "delete from contracts.task_events")).toBe("42501");
  });

  it("việc của công ty khác vẫn còn nguyên sau khi chạy lại", async () => {
    expect((await o`select title from contracts.tasks where id = ${TASK_T2}`)[0]?.title).toBe(
      "Việc công ty khác",
    );
  });
});
