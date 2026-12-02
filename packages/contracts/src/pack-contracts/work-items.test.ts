// CR-196 · lát (9) · kiểu dùng chung của «Việc»: yêu cầu hợp lệ / không hợp lệ, không lộ trường thừa (email).
import { describe, expect, it } from "bun:test";
import {
  CancelWorkRequestSchema,
  ChangeWorkStatusRequestSchema,
  CreateWorkRequestSchema,
  ListWorkQuerySchema,
  RemindWorkRequestSchema,
  UpdateWorkRequestSchema,
  WorkDetailSchema,
  WorkListSchema,
  WorkPersonSchema,
} from "./work-items";

const U = "0b5e3f1e-3c2a-4a43-9d57-8a6f1c9b2e10";
const U2 = "1c6f4a2f-4d3b-4b54-8e68-9b7a2dac3f21";

describe("CR-196 · việc · yêu cầu tạo / sửa", () => {
  it("tạo việc: cắt khoảng trắng tiêu đề, mô tả và tệp mặc định rỗng; > 5 tệp hoặc tiêu đề > 200 bị từ chối", () => {
    const ok = CreateWorkRequestSchema.parse({
      title: "  Báo giá ",
      assignee_id: U,
      due_date: "2026-12-05",
    });
    expect(ok).toEqual({
      title: "Báo giá",
      description: "",
      assignee_id: U,
      due_date: "2026-12-05",
      file_ids: [],
    });
    const base = { title: "x", assignee_id: U, due_date: "2026-12-05" };
    expect(
      CreateWorkRequestSchema.safeParse({ ...base, file_ids: [U, U2, U, U2, U, U2] }).success,
    ).toBe(false);
    expect(CreateWorkRequestSchema.safeParse({ ...base, title: "a".repeat(201) }).success).toBe(
      false,
    );
    expect(CreateWorkRequestSchema.safeParse({ ...base, due_date: "05/12/2026" }).success).toBe(
      false,
    );
    expect(CreateWorkRequestSchema.safeParse({ ...base, status: "done" }).success).toBe(false);
  });

  it("sửa việc: phải có ít nhất một trường ngoài version", () => {
    expect(UpdateWorkRequestSchema.safeParse({ version: 1 }).success).toBe(false);
    expect(UpdateWorkRequestSchema.safeParse({ version: 1, due_date: "2026-12-10" }).success).toBe(
      true,
    );
    expect(UpdateWorkRequestSchema.safeParse({ due_date: "2026-12-10" }).success).toBe(false);
  });

  it("đổi trạng thái chỉ nhận doing (Bắt đầu / Mở lại) hoặc done (Báo xong); huỷ cần version", () => {
    expect(ChangeWorkStatusRequestSchema.safeParse({ version: 2, to: "done" }).success).toBe(true);
    expect(ChangeWorkStatusRequestSchema.safeParse({ version: 2, to: "todo" }).success).toBe(false);
    expect(ChangeWorkStatusRequestSchema.safeParse({ version: 2, to: "cancelled" }).success).toBe(
      false,
    );
    expect(CancelWorkRequestSchema.safeParse({ version: 3 }).success).toBe(true);
    expect(CancelWorkRequestSchema.safeParse({}).success).toBe(false);
  });

  it("nhắc: 1–50 việc, không trùng (BR-QV-4)", () => {
    expect(RemindWorkRequestSchema.safeParse({ task_ids: [U] }).success).toBe(true);
    expect(RemindWorkRequestSchema.safeParse({ task_ids: [] }).success).toBe(false);
    expect(RemindWorkRequestSchema.safeParse({ task_ids: [U, U] }).success).toBe(false);
    const many = Array.from(
      { length: 51 },
      (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
    );
    expect(RemindWorkRequestSchema.safeParse({ task_ids: many }).success).toBe(false);
    expect(RemindWorkRequestSchema.safeParse({ task_ids: many.slice(0, 50) }).success).toBe(true);
  });

  it("danh sách theo tab: mặc định ẩn việc đã huỷ, không lọc trễ hạn; tab lạ bị từ chối", () => {
    const q = ListWorkQuerySchema.parse({ tab: "given" });
    expect(q.include_cancelled).toBe(false);
    expect(q.overdue).toBe(false);
    expect(ListWorkQuerySchema.safeParse({ tab: "all" }).success).toBe(false);
  });

  it("query là chuỗi: include_cancelled=true, overdue=1 được nhận; ô tìm q cắt khoảng trắng, rỗng hoặc > 100 ký tự bị từ chối", () => {
    const q = ListWorkQuerySchema.parse({
      tab: "company",
      include_cancelled: "true",
      overdue: "1",
      q: "  báo giá ",
    });
    expect(q).toMatchObject({ include_cancelled: true, overdue: true, q: "báo giá" });
    expect(ListWorkQuerySchema.safeParse({ tab: "given", q: "   " }).success).toBe(false);
    expect(ListWorkQuerySchema.safeParse({ tab: "given", q: "a".repeat(101) }).success).toBe(false);
    expect(
      ListWorkQuerySchema.safeParse({ tab: "given", include_cancelled: "maybe" }).success,
    ).toBe(false);
  });

  it("danh sách trả ngày hôm nay của máy chủ (giờ VN) để giao diện tính trễ/còn khớp", () => {
    expect(
      WorkListSchema.safeParse({ items: [], next_cursor: null, today: "2026-12-03", counts: null })
        .success,
    ).toBe(true);
    expect(WorkListSchema.safeParse({ items: [], next_cursor: null, counts: null }).success).toBe(
      false,
    );
  });
});

describe("CR-196 · việc · dữ liệu trả về không lộ email", () => {
  it("người trong việc chỉ có id, tên, cờ đã nghỉ; trường email bị từ chối", () => {
    expect(WorkPersonSchema.safeParse({ id: U, name: "Hồ Minh Quân", left: false }).success).toBe(
      true,
    );
    expect(
      WorkPersonSchema.safeParse({ id: U, name: "A", left: false, email: "a@x.vn" }).success,
    ).toBe(false);
  });

  it("chi tiết việc: tối đa 5 tệp; lịch sử có thay đổi cũ → mới kèm tên người", () => {
    const p = { id: U, name: "An", left: false };
    const detail = {
      id: U2,
      title: "Báo giá",
      status: "done",
      due_date: "2026-12-05",
      overdue: false,
      assigner: p,
      assignee: { ...p, id: U2, left: true },
      files_count: 0,
      version: 3,
      created_at: "2026-12-01T01:00:00.000Z",
      updated_at: "2026-12-02T01:00:00.000Z",
      done_at: "2026-12-02T01:00:00.000Z",
      cancelled_at: null,
      description: "",
      files: [],
      last_reminded_at: null,
      cancelled_by: null,
      actions: ["reopen", "edit"],
      events: [
        {
          id: "12",
          actor: p,
          kind: "reassign",
          at: "2026-12-02T01:00:00.000Z",
          changes: [{ field: "assignee", from: U, to: U2, from_name: "An", to_name: "Bình" }],
        },
      ],
    };
    expect(WorkDetailSchema.safeParse(detail).success).toBe(true);
    const sixFiles = Array.from({ length: 6 }, () => ({
      id: U,
      name: "a",
      mime: "x/y",
      size_bytes: 1,
    }));
    expect(WorkDetailSchema.safeParse({ ...detail, files: sixFiles }).success).toBe(false);
  });
});
