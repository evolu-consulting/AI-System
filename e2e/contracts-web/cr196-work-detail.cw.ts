// CR-196 đợt B lát 12 · «Việc của tôi» phần 2: chi tiết việc (link riêng `?task=`), Bắt đầu làm / Báo xong, Sửa (kể cả việc Xong), Đổi người làm,
// người chỉ xem, tab «Việc của phòng» + Nhắc nhiều việc, 390px. Kịch bản B3, B4, B5, B6, B7, B8 (docs/specs/CR-196/nghiep-vu.md).
// Backend giả `page.route` (nút hiện theo `actions` mà máy chủ giả trả, như thật); chờ phần tử, không sleep. Viết trong lát, chạy cuối đợt.
// B8: B1 ở 390px đã có ở cr196-work-ui.cw.ts; A1, A4 thuộc lát khác. Ở đây lặp B3 trên 390px.
import { expect, type Page, type Route, test } from "@playwright/test";
import { installV2f } from "./v2f-support";

test.skip(process.env.CW_MODE === "ref", "chỉ kiểm hành vi contracts-web");

const json = (r: Route, status: number, body: unknown) =>
  r.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
const QUAN = "0c196000-0000-4000-8000-000000000001";
const KHOA = "0c196000-0000-4000-8000-000000000002";
const TUNG = "0c196000-0000-4000-8000-000000000003";
const NAME: Record<string, string> = { [QUAN]: "Quân", [KHOA]: "Khoa", [TUNG]: "Tùng" };
const person = (id: string) => ({ id, name: NAME[id] ?? "?", left: false });
const tid = (n: number) => `0c196000-0000-4000-8000-0000000002${String(n).padStart(2, "0")}`;
const AT = "2026-10-15T02:00:00.000Z";

type Status = "todo" | "doing" | "done";
type Ev = {
  id: string;
  actor: ReturnType<typeof person>;
  kind: string;
  changes: unknown[];
  at: string;
};
type Task = {
  id: string;
  title: string;
  status: Status;
  due_date: string;
  assignee: string;
  version: number;
  events: Ev[];
};
const task = (n: number, status: Status, due: string, assignee = KHOA): Task => ({
  id: tid(n),
  title: `Việc số ${n}`,
  status,
  due_date: due,
  assignee,
  version: 1,
  events: [{ id: "1", actor: person(QUAN), kind: "created", changes: [], at: AT }],
});

type Sent = { path: string; body: unknown };
type Opts = {
  me: string;
  tabs: string[];
  /** Nút máy chủ giả trả cho người xem (rỗng = chỉ xem). */
  actions: (t: Task) => string[];
  tasks: Task[];
  open?: string;
  /** Nhắc: lần sau bỏ qua hết (nhắc lại ngay). */
  remindTwice?: boolean;
  /** Độ trễ (ms) máy chủ giả trả GET chi tiết — mô phỏng mạng điện thoại chậm khi tải lại sau thao tác. */
  slowGet?: number;
};
async function setup(page: Page, o: Opts) {
  await installV2f(page, { role: "editor" });
  const sent: Sent[] = [];
  let reminded = false;
  const view = (t: Task) => ({
    id: t.id,
    title: t.title,
    status: t.status,
    due_date: t.due_date,
    overdue: t.status !== "done" && t.due_date < "2026-10-18",
    assigner: person(QUAN),
    assignee: person(t.assignee),
    files_count: 0,
    version: t.version,
    created_at: AT,
    updated_at: AT,
    done_at: t.status === "done" ? AT : null,
    cancelled_at: null,
  });
  const detail = (t: Task) => ({
    ...view(t),
    description: "Báo giá bản 2",
    files: [],
    events: t.events,
    last_reminded_at: null,
    cancelled_by: null,
    actions: o.actions(t),
  });
  const ev = (t: Task, kind: string, changes: unknown[]) =>
    t.events.push({
      id: String(t.events.length + 1),
      actor: person(o.me),
      kind,
      changes,
      at: "2026-10-18T02:00:00.000Z",
    });
  const body = (r: Route) => {
    try {
      return r.request().postDataJSON();
    } catch {
      return null;
    }
  };
  const apply = (t: Task, b: Record<string, unknown>, isStatus: boolean) => {
    if (isStatus) {
      const to = b.to as Status;
      ev(t, "status", [{ field: "status", from: t.status, to }]);
      t.status = to;
      return;
    }
    const changes: unknown[] = [];
    if (b.due_date) changes.push({ field: "due_date", from: t.due_date, to: b.due_date });
    if (b.assignee_id) {
      const to = String(b.assignee_id);
      changes.push({
        field: "assignee",
        from: t.assignee,
        to,
        from_name: NAME[t.assignee],
        to_name: NAME[to],
      });
      t.status = "todo";
      t.assignee = to;
    }
    if (b.due_date) t.due_date = String(b.due_date);
    ev(t, b.assignee_id ? "reassign" : "edit", changes);
  };
  const remind = (r: Route) => {
    const b = body(r) as { task_ids: string[] };
    sent.push({ path: "/remind", body: b });
    const skip = o.remindTwice && reminded;
    reminded = true;
    const skipped = b.task_ids.map((task_id) => ({ task_id, reason: "recent" }));
    return json(
      r,
      200,
      skip
        ? { reminded: 0, recipients: 0, skipped }
        : { reminded: b.task_ids.length, recipients: b.task_ids.length, skipped: [] },
    );
  };
  const list = (r: Route) =>
    json(r, 200, {
      items: o.tasks.map(view),
      next_cursor: null,
      today: "2026-10-18",
      counts: { waiting: o.tasks.length, overdue: 0, done_this_week: 0 },
    });
  const one = (r: Route, m: string, path: string) => {
    const hit = /^\/([0-9a-f-]{36})(\/status)?$/.exec(path);
    const t = o.tasks.find((x) => x.id === hit?.[1]);
    if (!hit || !t) return r.fallback();
    if (m === "GET") {
      if (!o.slowGet) return json(r, 200, detail(t));
      const snap = detail(t);
      return new Promise<void>((ok) => setTimeout(ok, o.slowGet)).then(() => json(r, 200, snap));
    }
    const b = body(r) as Record<string, unknown>;
    sent.push({ path, body: b });
    apply(t, b, !!hit[2]);
    t.version += 1;
    return json(r, 200, detail(t));
  };
  const fixed: Record<string, unknown> = {
    "GET /viewer": { level: "manage", can_assign_others: true, tabs: o.tabs },
    "GET /assignees": { items: [QUAN, KHOA, TUNG].map((id) => ({ id, name: NAME[id] })) },
  };
  await page.route("**/pack/contracts/work-items**", (r) => {
    const m = r.request().method();
    const path = new URL(r.request().url()).pathname.replace("/pack/contracts/work-items", "");
    const key = `${m} ${path}`;
    if (fixed[key]) return json(r, 200, fixed[key]);
    if (key === "GET ") return list(r);
    if (key === "POST /remind") return remind(r);
    return one(r, m, path);
  });
  await page.goto(o.open ? `/contracts/approvals?task=${o.open}` : "/contracts/approvals");
  return sent;
}

const sheet = (page: Page) => page.getByTestId("work-detail");
const doerActions = (t: Task) =>
  t.status === "todo"
    ? ["start", "edit", "remind"]
    : t.status === "doing"
      ? ["finish", "edit", "remind"]
      : ["reopen", "edit"];

test("B3 · Khoa mở link việc, Bắt đầu làm → Báo xong: lịch sử ghi 2 dòng đổi trạng thái", async ({
  page,
}) => {
  const t = task(1, "todo", "2026-10-25");
  const sent = await setup(page, {
    me: KHOA,
    tabs: ["assigned"],
    tasks: [t],
    actions: doerActions,
    open: t.id,
  });
  await expect(sheet(page).getByRole("heading", { name: "Việc số 1" })).toBeVisible();
  await sheet(page).getByRole("button", { name: "Bắt đầu làm" }).click();
  await expect(sheet(page).getByText("Cần làm → Đang làm")).toBeVisible();
  await sheet(page).getByRole("button", { name: "Báo xong" }).click();
  await expect(sheet(page).getByText("Đang làm → Xong")).toBeVisible();
  expect(sent.map((s) => s.body)).toEqual([
    { version: 1, to: "doing" },
    { version: 2, to: "done" },
  ]);
  await expect(sheet(page).getByTestId("work-event")).toHaveCount(3); // giao việc + 2 lần đổi trạng thái
  await expect(sheet(page).getByRole("button", { name: "Mở lại" })).toBeVisible();
});

test("B3 · bấm Bắt đầu làm rồi Báo xong ngay (mạng chậm): không báo «người khác sửa», gửi đúng phiên bản", async ({
  page,
}) => {
  // Lỗi UAT 2026-12-03 (390px): máy chủ thật trả cả start lẫn finish khi Cần làm ⇒ «Báo xong» bấm được trước khi tải lại xong.
  const t = task(1, "todo", "2026-10-25");
  const sent = await setup(page, {
    me: KHOA,
    tabs: ["assigned"],
    tasks: [t],
    actions: (x) =>
      (x.status === "done" ? ["reopen", "edit"] : ["start", "finish", "edit"]).filter(
        (a) => !(x.status === "doing" && a === "start"),
      ),
    open: t.id,
    slowGet: 1500,
  });
  await expect(sheet(page).getByRole("heading", { name: "Việc số 1" })).toBeVisible();
  await sheet(page).getByRole("button", { name: "Bắt đầu làm" }).click();
  await sheet(page).getByRole("button", { name: "Báo xong" }).click();
  await expect(sheet(page).getByText("Đang làm → Xong")).toBeVisible();
  expect(sent.map((s) => s.body)).toEqual([
    { version: 1, to: "doing" },
    { version: 2, to: "done" },
  ]);
});

test("B4 · Quân sửa hạn việc đã Xong: lưu được, lịch sử ghi hạn cũ → mới", async ({ page }) => {
  const t = task(2, "done", "2026-10-16");
  const sent = await setup(page, {
    me: QUAN,
    tabs: ["assigned", "given"],
    tasks: [t],
    actions: doerActions,
    open: t.id,
  });
  await sheet(page).getByRole("button", { name: "Sửa", exact: true }).click();
  const dlg = page.getByRole("dialog", { name: "Sửa việc" });
  await dlg.getByLabel("Hạn").fill("2026-10-25");
  await dlg.getByRole("button", { name: "Lưu" }).click();
  await expect(dlg).toBeHidden();
  expect(sent[0]?.body).toEqual({ version: 1, due_date: "2026-10-25" });
  await expect(sheet(page).getByText("Hạn: 16/10/2026 → 25/10/2026")).toBeVisible();
  await expect(sheet(page).getByText("Xong", { exact: true })).toBeVisible(); // vẫn Xong
});

test("B4 · sửa mà không đổi gì ⇒ báo, không gửi; xoá tên ⇒ báo lỗi", async ({ page }) => {
  const t = task(2, "done", "2026-10-16");
  const sent = await setup(page, {
    me: QUAN,
    tabs: ["assigned"],
    tasks: [t],
    actions: doerActions,
    open: t.id,
  });
  await sheet(page).getByRole("button", { name: "Sửa", exact: true }).click();
  const dlg = page.getByRole("dialog", { name: "Sửa việc" });
  await dlg.getByRole("button", { name: "Lưu" }).click();
  await expect(dlg.getByRole("alert")).toHaveText("Chưa có gì thay đổi để lưu");
  await dlg.getByRole("textbox", { name: "Việc cần làm" }).fill("");
  await dlg.getByRole("button", { name: "Lưu" }).click();
  await expect(dlg.getByRole("alert").filter({ hasText: "Nhập việc cần làm" })).toBeVisible();
  expect(sent).toHaveLength(0);
});

test("B5 · Tùng mở link việc của Quân: xem được, không có nút sửa hay thao tác", async ({
  page,
}) => {
  const t = task(3, "doing", "2026-10-25");
  await setup(page, { me: TUNG, tabs: ["assigned"], tasks: [t], actions: () => [], open: t.id });
  await expect(sheet(page).getByRole("heading", { name: "Việc số 3" })).toBeVisible();
  await expect(sheet(page).getByText("Báo giá bản 2")).toBeVisible();
  await expect(sheet(page).getByText(/Bạn chỉ xem/)).toBeVisible();
  for (const name of ["Sửa", "Nhắc", "Huỷ việc", "Bắt đầu làm", "Báo xong", "Mở lại"])
    await expect(sheet(page).getByRole("button", { name, exact: true })).toHaveCount(0);
});

test("B6 · Bình ở «Việc của phòng»: tick 3 việc → Nhắc; nhắc lại ngay ⇒ bỏ qua cả 3", async ({
  page,
}) => {
  const tasks = [
    task(4, "todo", "2026-10-16"),
    task(5, "doing", "2026-10-25", TUNG),
    task(6, "todo", "2026-10-26"),
  ];
  const sent = await setup(page, {
    me: QUAN,
    tabs: ["assigned", "given", "department"],
    tasks,
    actions: doerActions,
    remindTwice: true,
  });
  await page.getByRole("tab", { name: "Việc của phòng" }).click();
  await expect(page.getByTestId("work-row")).toHaveCount(3);
  for (const n of [4, 5, 6])
    await page.getByRole("checkbox", { name: new RegExp(`Việc số ${n}`) }).check();
  await page.getByRole("button", { name: "Nhắc (3)" }).click();
  await expect(page.getByText("Đã nhắc 3 việc")).toBeVisible();
  const first = sent[0]?.body as { task_ids: string[] };
  expect(first.task_ids).toHaveLength(3);
  for (const n of [4, 5, 6])
    await page.getByRole("checkbox", { name: new RegExp(`Việc số ${n}`) }).check();
  await page.getByRole("button", { name: "Nhắc (3)" }).click();
  await expect(page.getByText(/Chưa nhắc được: việc đã Xong hoặc vừa được nhắc/)).toBeVisible();
});

test("B6 · «Việc cả công ty» chỉ hiện cho người có tab này; bấm dòng mở chi tiết", async ({
  page,
}) => {
  const t = task(7, "todo", "2026-10-25");
  await setup(page, {
    me: QUAN,
    tabs: ["assigned", "given", "department", "company"],
    tasks: [t],
    actions: doerActions,
  });
  await page.getByRole("tab", { name: "Việc cả công ty" }).click();
  await page.getByRole("button", { name: "Việc số 7" }).click();
  await expect(sheet(page).getByRole("heading", { name: "Việc số 7" })).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`task=${t.id}`));
  await sheet(page).getByRole("button", { name: "Đóng" }).first().click();
  await expect(sheet(page)).toBeHidden();
});

test("B6 · không có tab «Việc của phòng» / «Việc cả công ty» khi máy chủ không trả", async ({
  page,
}) => {
  await setup(page, { me: KHOA, tabs: ["assigned"], tasks: [], actions: () => [] });
  await expect(page.getByRole("tab", { name: "Việc của phòng" })).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Việc cả công ty" })).toHaveCount(0);
});

test("B7 · An đổi người làm việc Bình giao: về Cần làm, lịch sử ghi người cũ → mới", async ({
  page,
}) => {
  const t = task(8, "doing", "2026-10-25");
  const sent = await setup(page, {
    me: QUAN,
    tabs: ["assigned", "company"],
    tasks: [t],
    actions: doerActions,
    open: t.id,
  });
  await sheet(page).getByRole("button", { name: "Sửa", exact: true }).click();
  const dlg = page.getByRole("dialog", { name: "Sửa việc" });
  await dlg.getByRole("combobox", { name: "Người làm" }).click();
  await page.getByRole("option", { name: "Tùng" }).click();
  await expect(dlg.getByText("việc quay về «Cần làm»")).toBeVisible();
  await dlg.getByRole("button", { name: "Lưu" }).click();
  await expect(dlg).toBeHidden();
  expect(sent[0]?.body).toEqual({ version: 1, assignee_id: TUNG });
  await expect(sheet(page).getByText("Người làm: Khoa → Tùng")).toBeVisible();
  await expect(sheet(page).getByText("Cần làm", { exact: true })).toBeVisible();
});

test("Huỷ việc: hỏi lại, không huỷ khi bấm «Không huỷ»", async ({ page }) => {
  const t = task(9, "todo", "2026-10-25");
  const sent = await setup(page, {
    me: QUAN,
    tabs: ["assigned"],
    tasks: [t],
    actions: () => ["edit", "remind", "cancel"],
    open: t.id,
  });
  await sheet(page).getByRole("button", { name: "Huỷ việc", exact: true }).click();
  await expect(sheet(page).getByText("Việc đã huỷ không mở lại được.")).toBeVisible();
  await sheet(page).getByRole("button", { name: "Không huỷ" }).click();
  await expect(sheet(page).getByRole("button", { name: "Huỷ việc", exact: true })).toBeVisible();
  expect(sent).toHaveLength(0);
});

test.describe("390px", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test("B8 · B3 trên điện thoại: chi tiết không tràn ngang, nút đủ 44px", async ({ page }) => {
    const t = task(1, "todo", "2026-10-25");
    await setup(page, {
      me: KHOA,
      tabs: ["assigned"],
      tasks: [t],
      actions: doerActions,
      open: t.id,
    });
    await expect(sheet(page).getByRole("heading", { name: "Việc số 1" })).toBeVisible();
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(over).toBe(false);
    for (const name of ["Bắt đầu làm", "Sửa", "Nhắc"]) {
      const box = await sheet(page).getByRole("button", { name, exact: true }).boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
    await sheet(page).getByRole("button", { name: "Bắt đầu làm" }).click();
    await expect(sheet(page).getByRole("button", { name: "Báo xong" })).toBeVisible();
  });
});
