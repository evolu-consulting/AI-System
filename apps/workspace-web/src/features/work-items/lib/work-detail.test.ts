import { describe, expect, it } from "bun:test";
import {
  changeLine,
  detailApiError,
  editErrors,
  editFormOf,
  editPatch,
  eventViews,
  fmtAt,
} from "./work-detail";

const d = {
  title: "Gửi báo giá",
  description: "ABC",
  due_date: "2026-10-20",
  assignee: { id: "u1", name: "Khoa", left: false },
  files: [{ id: "f1", name: "a.pdf", mime: "application/pdf", size_bytes: 1 }],
  version: 3,
};
// Dịch giả: trả khoá + tham số để kiểm đúng cấu trúc, không phụ thuộc i18n.
const t = (k: string, o?: Record<string, unknown>) => `${k}${o ? JSON.stringify(o) : ""}`;

describe("editPatch", () => {
  it("không đổi gì ⇒ null", () => expect(editPatch(d, editFormOf(d), ["f1"])).toBeNull());
  it("chỉ gửi trường đổi + version (sửa hạn việc đã Xong)", () => {
    expect(editPatch(d, { ...editFormOf(d), due: "2026-10-25" }, ["f1"])).toEqual({
      version: 3,
      due_date: "2026-10-25",
    });
  });
  it("đổi người làm, tên có khoảng trắng thừa, bớt tệp", () => {
    expect(
      editPatch(d, { ...editFormOf(d), assignee: "u2", title: "  Gửi báo giá  " }, []),
    ).toEqual({
      version: 3,
      assignee_id: "u2",
      file_ids: [],
    });
  });
});

describe("editErrors", () => {
  const ok = editFormOf(d);
  it("hạn cũ đã qua mà không đổi hạn ⇒ vẫn sửa được", () =>
    expect(editErrors(ok, d, "2026-12-01")).toEqual({}));
  it("đổi hạn về quá khứ ⇒ lỗi; để trống tên ⇒ lỗi", () => {
    expect(editErrors({ ...ok, due: "2026-11-30" }, d, "2026-12-01").due).toBe("duePast");
    expect(editErrors({ ...ok, title: " " }, d, "2026-12-01").title).toBe("name");
  });
});

describe("lịch sử cũ → mới", () => {
  it("hạn dd/mm/yyyy, người làm theo tên, trạng thái theo nhãn, tệp thêm/bớt", () => {
    expect(changeLine({ field: "due_date", from: "2026-10-20", to: "2026-10-25" }, t)).toContain(
      '"from":"20/10/2026","to":"25/10/2026"',
    );
    expect(
      changeLine(
        { field: "assignee", from: "u1", to: "u2", from_name: "Khoa", to_name: "Tùng" },
        t,
      ),
    ).toContain('"from":"Khoa","to":"Tùng"');
    expect(changeLine({ field: "status", from: "todo", to: "doing" }, t)).toContain(
      "workItems.status.todo",
    );
    expect(changeLine({ field: "files", from: null, to: "a.pdf" }, t)).toContain("fileAdd");
    expect(changeLine({ field: "files", from: "a.pdf", to: null }, t)).toContain("fileDrop");
  });
  it("giữ thứ tự máy chủ, người đã nghỉ có chú thích", () => {
    const v = eventViews(
      [
        {
          id: "1",
          actor: { id: "a", name: "Quân", left: false },
          kind: "created",
          changes: [],
          at: "2026-10-15T02:00:00.000Z",
        },
        {
          id: "2",
          actor: { id: "b", name: "Khoa", left: true },
          kind: "status",
          changes: [{ field: "status", from: "todo", to: "doing" }],
          at: "2026-10-16T03:05:00.000Z",
        },
      ],
      t,
    );
    expect(v.map((x) => x.id)).toEqual(["1", "2"]);
    expect(v[1]?.head).toContain("row.left");
    expect(v[1]?.lines).toHaveLength(1);
  });
  it("BR-NG-2: chuyển do nghỉ việc ⇒ một dòng «Chuyển từ A sang B (nghỉ việc)», không lặp dòng người làm", () => {
    const [v] = eventViews(
      [
        {
          id: "9",
          actor: { id: "gd", name: "Giám đốc", left: false },
          kind: "offboard",
          changes: [
            { field: "assignee", from: "q", to: "b", from_name: "Quân", to_name: "Bình" } as never,
          ],
          at: "2026-12-03T03:00:00.000Z",
        },
      ],
      t,
    );
    expect(v?.head).toBe('contracts.workItems.history.offboardMove{"from":"Quân","to":"Bình"}');
    expect(v?.lines).toEqual([]);
  });
  it("giờ Việt Nam", () => expect(fmtAt("2026-10-16T03:05:00.000Z")).toBe("16/10 10:05"));
});

describe("detailApiError", () => {
  it("mã nghiệp vụ → khoá", () => {
    expect(detailApiError("WORK_STALE")).toBe("stale");
    expect(detailApiError("WORK_REMIND_REJECTED")).toBe("remindRejected");
    expect(detailApiError(undefined)).toBe("generic");
  });
});
