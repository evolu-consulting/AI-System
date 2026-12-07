import { describe, expect, it } from "bun:test";
import { WORK_FILE_MAX_BYTES, type Work } from "@ai/contracts/pack-contracts";
import {
  assignApiError,
  assignErrors,
  defaultDue,
  dueView,
  fileProblem,
  pruneSelection,
  selectable,
  toggle,
} from "./work-view";

const w = (id: string, status: Work["status"], due = "2026-12-05") =>
  ({ id, status, due_date: due }) as Work;
const TODAY = "2026-12-03";

describe("nhãn hạn", () => {
  it("trễ / hôm nay / còn / xong", () => {
    expect(dueView(w("a", "todo", "2026-12-01"), TODAY)).toEqual({ kind: "late", n: 2 });
    expect(dueView(w("a", "doing", TODAY), TODAY)).toEqual({ kind: "today" });
    expect(dueView(w("a", "todo", "2026-12-06"), TODAY)).toEqual({ kind: "left", n: 3 });
    expect(dueView(w("a", "done", "2026-11-01"), TODAY)).toEqual({ kind: "done" });
  });
  it("hạn mặc định = hôm nay + 3 ngày, qua tháng/năm đúng", () => {
    expect(defaultDue("2026-12-03")).toBe("2026-12-06");
    expect(defaultDue("2026-12-30")).toBe("2027-01-02");
  });
});

describe("chọn nhiều để Nhắc", () => {
  it("việc Xong / huỷ không chọn được; đổi danh sách thì bỏ chọn việc không còn thấy", () => {
    expect(selectable(w("a", "done"))).toBe(false);
    expect(selectable(w("a", "cancelled"))).toBe(false);
    const rows = [w("a", "todo"), w("b", "done")];
    expect([...pruneSelection(new Set(["a", "b", "c"]), rows)]).toEqual(["a"]);
    expect([...toggle(new Set(["a"]), "a")]).toEqual([]);
    expect([...toggle(new Set(), "a")]).toEqual(["a"]);
  });
});

describe("tệp đính kèm", () => {
  it("≤ 5 tệp, mỗi tệp ≤ 40 MB", () => {
    expect(fileProblem(0, [{ name: "a.pdf", size: WORK_FILE_MAX_BYTES }])).toBeNull();
    expect(fileProblem(0, [{ name: "to.pdf", size: WORK_FILE_MAX_BYTES + 1 }])).toEqual({
      key: "fileBig",
      name: "to.pdf",
    });
    expect(
      fileProblem(4, [
        { name: "a", size: 1 },
        { name: "b", size: 1 },
      ])?.key,
    ).toBe("fileCount");
    expect(fileProblem(4, [{ name: "a", size: 1 }])).toBeNull();
  });
});

describe("hộp Giao việc", () => {
  const ok = { title: "Gửi báo giá", assignee: "u1", due: "2026-12-06", description: "" };
  it("hợp lệ ⇒ không lỗi; hạn hôm nay được", () => {
    expect(assignErrors(ok, TODAY)).toEqual({});
    expect(assignErrors({ ...ok, due: TODAY }, TODAY)).toEqual({});
  });
  it("thiếu tên / người / hạn, hạn quá khứ, tên quá dài", () => {
    expect(assignErrors({ ...ok, title: "  " }, TODAY).title).toBe("name");
    expect(assignErrors({ ...ok, title: "x".repeat(201) }, TODAY).title).toBe("nameLong");
    expect(assignErrors({ ...ok, assignee: "" }, TODAY).assignee).toBe("assignee");
    expect(assignErrors({ ...ok, due: "" }, TODAY).due).toBe("due");
    expect(assignErrors({ ...ok, due: "2026-12-02" }, TODAY).due).toBe("duePast");
  });
  it("mã lỗi API → khoá", () => {
    expect(assignApiError("WORK_ASSIGNEE_INVALID")).toBe("assigneeInvalid");
    expect(assignApiError("WORK_FILES_INVALID")).toBe("filesInvalid");
    expect(assignApiError(undefined)).toBe("generic");
  });
});
