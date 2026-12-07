// CR-196 · lỗi UAT prod 2026-12-07: bấm tệp đính kèm trong chi tiết việc chỉ mở tab mới (tệp tải ngầm, trình duyệt chặn tab) ⇒ người dùng
// không xem, không tải được. Nay bấm tên tệp ⇒ hộp «Xem» dùng chung (như tệp HĐ): tên tệp + «Tải về» đúng tên; ảnh/PDF/Word xem ngay.
// Backend giả `page.route`; chờ phần tử, không sleep.
import { expect, type Route, test } from "@playwright/test";
import { installV2f } from "./v2f-support";

test.skip(process.env.CW_MODE === "ref", "chỉ kiểm hành vi contracts-web");

const json = (r: Route, status: number, body: unknown) =>
  r.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
const QUAN = "0c196000-0000-4000-8000-000000000001";
const KHOA = "0c196000-0000-4000-8000-000000000002";
const TASK = "0c196000-0000-4000-8000-000000000301";
const FILE = "0c196000-0000-4000-8000-000000000401";
const AT = "2026-10-15T02:00:00.000Z";
const NAME = "Lich_trinh_Da_Lat.txt";
const person = (id: string, name: string) => ({ id, name, left: false });

test("bấm tệp đính kèm của việc ⇒ hộp Xem có nội dung + Tải về đúng tên, không mở tab mới", async ({
  page,
}) => {
  await installV2f(page, { role: "editor" });
  const base = {
    id: TASK,
    title: "Việc có tệp",
    status: "todo",
    due_date: "2026-10-25",
    overdue: false,
    assigner: person(QUAN, "Quân"),
    assignee: person(KHOA, "Khoa"),
    files_count: 1,
    version: 1,
    created_at: AT,
    updated_at: AT,
    done_at: null,
    cancelled_at: null,
  };
  const detail = {
    ...base,
    description: "",
    files: [{ id: FILE, name: NAME, mime: "text/plain", size_bytes: 11 }],
    events: [{ id: "1", actor: base.assigner, kind: "created", changes: [], at: AT }],
    last_reminded_at: null,
    cancelled_by: null,
    actions: ["start"],
  };
  await page.route("**/pack/contracts/work-items**", (r) => {
    const path = new URL(r.request().url()).pathname.replace("/pack/contracts/work-items", "");
    if (path === "/viewer")
      return json(r, 200, { level: "edit", can_assign_others: false, tabs: ["assigned"] });
    if (path === "/assignees") return json(r, 200, { items: [] });
    if (path === "") {
      return json(r, 200, {
        items: [base],
        next_cursor: null,
        today: "2026-10-18",
        counts: { waiting: 1, overdue: 0, done_this_week: 0 },
      });
    }
    if (path === `/${TASK}`) return json(r, 200, detail);
    if (path === `/${TASK}/files/${FILE}/link`) return json(r, 200, { url: "/_fb/d/abc123?sig=x" });
    return r.fallback();
  });
  // Như FileBox thật: trả byte kèm `attachment` (mở tab thì trình duyệt chỉ tải ngầm).
  await page.route("**/_fb/d/abc123**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/octet-stream",
      headers: { "content-disposition": `attachment; filename=${NAME}` },
      body: "Đà Lạt 3 ngày",
    }),
  );
  let popups = 0;
  page.on("popup", () => {
    popups += 1;
  });
  await page.goto(`/contracts/approvals?task=${TASK}`);
  const sheet = page.getByTestId("work-detail");
  await sheet.getByRole("button", { name: NAME }).click();
  const dlg = page.getByRole("dialog", { name: NAME });
  await expect(dlg).toBeVisible();
  await expect(dlg.getByText("Đà Lạt 3 ngày")).toBeVisible();
  const dl = page.waitForEvent("download");
  await dlg.getByTestId("fview-download").click();
  expect((await dl).suggestedFilename()).toBe(NAME);
  expect(popups).toBe(0);
});
