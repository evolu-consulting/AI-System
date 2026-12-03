// CR-196 đợt B lát 11 · «Việc của tôi» phần 1: tab «Việc được giao» / «Tôi đã giao», hộp «Giao việc» (người làm theo quyền, hạn +3 ngày, tệp), Nhắc nhiều việc.
// Kịch bản nghiệp vụ B1, B2 và phần «Tôi đã giao» + Nhắc (docs/specs/CR-196/nghiep-vu.md). Backend giả `page.route`; chờ phần tử, không sleep.
// Viết trong lát, chạy ở cuối đợt (Luật 0b). Đồng hồ cố định 2026-10-18 09:00 VN (installV2f) ⇒ hạn mặc định 2026-10-21.
import { expect, type Page, type Route, test } from "@playwright/test";
import { installV2f } from "./v2f-support";

test.skip(process.env.CW_MODE === "ref", "chỉ kiểm hành vi contracts-web");

const json = (r: Route, status: number, body: unknown) =>
  r.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
const QUAN = "0c196000-0000-4000-8000-000000000001";
const KHOA = "0c196000-0000-4000-8000-000000000002";
const TUNG = "0c196000-0000-4000-8000-000000000003";
const FILE = "0c196000-0000-4000-8000-0000000000f1";
const person = (id: string, name: string) => ({ id, name, left: false });
const work = (n: number, status: "todo" | "doing" | "done", due: string, to = KHOA) => ({
  id: `0c196000-0000-4000-8000-0000000001${String(n).padStart(2, "0")}`,
  title: `Việc số ${n}`,
  status,
  due_date: due,
  overdue: status !== "done" && due < "2026-10-18",
  assigner: person(QUAN, "Quân"),
  assignee: person(to, to === KHOA ? "Khoa" : "Tùng"),
  files_count: 0,
  version: 1,
  created_at: "2026-10-15T02:00:00.000Z",
  updated_at: "2026-10-15T02:00:00.000Z",
  done_at: status === "done" ? "2026-10-16T02:00:00.000Z" : null,
  cancelled_at: null,
});

type Sent = { path: string; body: unknown };
async function setup(page: Page, o: { others: boolean; remindSkips?: boolean } = { others: true }) {
  await installV2f(page, { role: "editor" });
  const sent: Sent[] = [];
  const created: ReturnType<typeof work>[] = [];
  const base = [
    work(1, "todo", "2026-10-16"),
    work(2, "doing", "2026-10-25"),
    work(3, "done", "2026-10-14"),
  ];
  const people = o.others
    ? [person(QUAN, "Quân"), person(KHOA, "Khoa"), person(TUNG, "Tùng")]
    : [person(TUNG, "Tùng")];
  const body = (r: Route) => {
    try {
      return r.request().postDataJSON();
    } catch {
      return null;
    }
  };
  const reply: Record<string, (r: Route, u: URL) => unknown> = {
    "GET /viewer": (r) =>
      json(r, 200, {
        level: o.others ? "assign" : "own",
        can_assign_others: o.others,
        tabs: o.others ? ["assigned", "given"] : ["assigned"],
      }),
    "GET /assignees": (r) => json(r, 200, { items: people.map(({ id, name }) => ({ id, name })) }),
    "POST /files": (r) => {
      sent.push({ path: "/files", body: null });
      return json(r, 201, {
        id: FILE,
        name: "bao-gia.pdf",
        mime: "application/pdf",
        size_bytes: 3,
      });
    },
    "POST /remind": (r) => {
      const b = body(r) as { task_ids: string[] };
      sent.push({ path: "/remind", body: b });
      const skipped = b.task_ids.map((task_id) => ({ task_id, reason: "recent" }));
      return json(
        r,
        200,
        o.remindSkips
          ? { reminded: 0, recipients: 0, skipped }
          : { reminded: b.task_ids.length, recipients: 1, skipped: [] },
      );
    },
    "POST ": (r) => {
      const b = body(r) as { title: string };
      sent.push({ path: "", body: b });
      created.push({ ...work(9, "todo", "2026-10-21"), title: b.title });
      return json(r, 201, { id: created[0]?.id });
    },
    "GET ": (r, u) =>
      json(r, 200, {
        items: u.searchParams.get("tab") === "given" ? [...created, ...base] : [],
        next_cursor: null,
        today: "2026-10-18",
        counts: u.searchParams.get("cursor") ? null : { waiting: 2, overdue: 1, done_this_week: 1 },
      }),
  };
  await page.route("**/pack/contracts/work-items**", (r) => {
    const u = new URL(r.request().url());
    const key = `${r.request().method()} ${u.pathname.replace("/pack/contracts/work-items", "")}`;
    return reply[key]?.(r, u) ?? r.fallback();
  });
  await page.goto("/contracts/approvals");
  return sent;
}

const dialog = (page: Page) => page.getByRole("dialog");

test("B1 · Quân giao việc cho Khoa: hạn mặc định +3 ngày, tệp đính kèm, việc hiện ở «Tôi đã giao»", async ({
  page,
}) => {
  const sent = await setup(page);
  await page.getByRole("button", { name: "+ Giao việc" }).click();
  await dialog(page)
    .getByRole("textbox", { name: "Việc cần làm" })
    .fill("Gửi báo giá cho khách ABC");
  await dialog(page).getByRole("combobox", { name: "Người làm" }).click();
  await page.getByRole("option", { name: "Khoa" }).click();
  await dialog(page)
    .getByLabel("Tệp đính kèm", { exact: true })
    .setInputFiles({
      name: "bao-gia.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("abc"),
    });
  await expect(dialog(page).getByText("bao-gia.pdf")).toBeVisible();
  await dialog(page).getByRole("button", { name: "Giao việc", exact: true }).click();
  await expect(dialog(page)).toBeHidden();
  const post = sent.find((s) => s.path === "")?.body as Record<string, unknown>;
  expect(post).toMatchObject({
    title: "Gửi báo giá cho khách ABC",
    assignee_id: KHOA,
    due_date: "2026-10-21",
    file_ids: [FILE],
  });
  await page.getByRole("tab", { name: "Tôi đã giao" }).click();
  await expect(
    page.getByTestId("work-row").filter({ hasText: "Gửi báo giá cho khách ABC" }),
  ).toContainText("Khoa");
});

test("B1 · thiếu việc cần làm hoặc chưa chọn người ⇒ báo lỗi, không gửi", async ({ page }) => {
  const sent = await setup(page);
  await page.getByRole("button", { name: "+ Giao việc" }).click();
  await dialog(page).getByRole("button", { name: "Giao việc", exact: true }).click();
  await expect(
    dialog(page).getByRole("alert").filter({ hasText: "Nhập việc cần làm" }),
  ).toBeVisible();
  await expect(
    dialog(page).getByRole("alert").filter({ hasText: "Chưa chọn người làm" }),
  ).toBeVisible();
  expect(sent.filter((s) => s.path === "")).toHaveLength(0);
});

test("B2 · người không có quyền giao người khác: ô Người làm chỉ có chính mình", async ({
  page,
}) => {
  await setup(page, { others: false });
  await page.getByRole("button", { name: "+ Giao việc" }).click();
  await expect(dialog(page).getByText("Nhóm của bạn chỉ tạo việc cho chính mình.")).toBeVisible();
  const to = dialog(page).getByRole("combobox", { name: "Người làm" });
  await expect(to).toContainText("Tùng");
  await to.click();
  await expect(page.getByRole("option")).toHaveCount(1);
  await expect(page.getByRole("tab", { name: "Tôi đã giao" })).toHaveCount(0);
});

test("Tôi đã giao · ô số, tick nhiều việc ⇒ Nhắc, việc Xong không tick được", async ({ page }) => {
  const sent = await setup(page);
  await page.getByRole("tab", { name: "Tôi đã giao" }).click();
  const stats = page.getByTestId("work-stats");
  await expect(stats).toContainText("Đang chờ");
  await expect(stats).toContainText("Trễ hạn");
  await expect(stats).toContainText("Xong tuần này");
  await expect(page.getByRole("checkbox")).toHaveCount(2); // việc Xong không có ô chọn
  await page.getByRole("checkbox", { name: /Việc số 1/ }).check();
  await page.getByRole("checkbox", { name: /Việc số 2/ }).check();
  await expect(page.getByText("Đã chọn 2 việc")).toBeVisible();
  await page.getByRole("button", { name: "Nhắc (2)" }).click();
  await expect(page.getByText("Đã nhắc 2 việc")).toBeVisible();
  const post = sent.find((s) => s.path === "/remind")?.body as { task_ids: string[] };
  expect(post.task_ids).toHaveLength(2);
  await expect(page.getByRole("button", { name: /^Nhắc \(/ })).toHaveCount(0); // chọn xong được bỏ
});

test("Tôi đã giao · nhắc lại ngay ⇒ báo không nhắc được", async ({ page }) => {
  await setup(page, { others: true, remindSkips: true });
  await page.getByRole("tab", { name: "Tôi đã giao" }).click();
  await page.getByRole("checkbox", { name: /Việc số 1/ }).check();
  await page.getByRole("button", { name: "Nhắc (1)" }).click();
  await expect(page.getByText(/Chưa nhắc được: việc đã Xong hoặc vừa được nhắc/)).toBeVisible();
});

test.describe("390px", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test("Tôi đã giao: không tràn ngang, ô tick và nút đủ 44px", async ({ page }) => {
    await setup(page);
    await page.getByRole("tab", { name: "Tôi đã giao" }).click();
    await expect(page.getByTestId("work-row")).toHaveCount(3);
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(over).toBe(false);
    const box = await page.getByRole("button", { name: "+ Giao việc" }).boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    const ck = await page
      .getByRole("checkbox", { name: /Việc số 1/ })
      .locator("xpath=..")
      .boundingBox();
    expect(ck?.width ?? 0).toBeGreaterThanOrEqual(44);
    expect(ck?.height ?? 0).toBeGreaterThanOrEqual(44);
  });
});
