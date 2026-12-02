// CR-196 · lát (9) · luật thuần của việc: tạo, đổi trạng thái, sửa (cũ → mới).
// Người làm (Khoa) KHÔNG phải người giao (Quân) trong mọi ca đổi trạng thái / sửa (luật N2).
import { describe, expect, it } from "bun:test";
import type { WorkRef, WorkStatus, WorkViewer } from "./work.types";
import { planCreateWork } from "./work-create.rules";
import { type EditCurrent, planEditWork } from "./work-edit.rules";
import { planStatusChange } from "./work-status.rules";

const NOW = new Date("2026-12-02T05:00:00Z"); // 12:00 giờ VN, thứ Tư 02/12/2026
const QUAN: WorkViewer = { userId: "u-quan", level: "assign" };
const KHOA: WorkViewer = { userId: "u-khoa", level: "own" };
const BINH: WorkViewer = { userId: "u-binh", level: "own" };
const AN: WorkViewer = { userId: "u-an", level: "manage" };
const TUNG: WorkViewer = { userId: "u-tung", level: "own" };
const ref = (status: WorkStatus, isHeadOfAssignee = false): WorkRef => ({
  assignerId: QUAN.userId,
  assigneeId: KHOA.userId,
  status,
  isHeadOfAssignee,
});

describe("CR-196 · việc · tạo việc (GV-1…4)", () => {
  const base = { title: "  Chuẩn bị báo giá  ", assigneeId: KHOA.userId, dueDate: "2026-12-05" };
  const facts = {
    viewer: QUAN,
    now: NOW,
    assigneeActive: true,
    knownFileIds: new Set(["f1", "f2"]),
  };

  it("mức Giao việc giao cho người khác: lưu tiêu đề đã cắt khoảng trắng và ghi lịch sử «giao» (GV-2, GV-9)", () => {
    const r = planCreateWork(base, facts);
    expect(r).toEqual({
      ok: true,
      value: {
        title: "Chuẩn bị báo giá",
        description: "",
        assigneeId: "u-khoa",
        dueDate: "2026-12-05",
        fileIds: [],
      },
      event: {
        kind: "created",
        changes: [
          { field: "title", from: null, to: "Chuẩn bị báo giá" },
          { field: "assignee", from: null, to: "u-khoa" },
          { field: "due_date", from: null, to: "2026-12-05" },
        ],
      },
    });
  });

  it("mức Việc của mình chỉ tạo cho chính mình; giao người khác bị từ chối (GV-2)", () => {
    const f = { ...facts, viewer: TUNG };
    expect(planCreateWork({ ...base, assigneeId: TUNG.userId }, f).ok).toBe(true);
    expect(planCreateWork(base, f)).toEqual({ ok: false, code: "WORK_FORBIDDEN" });
  });

  it("không giao cho người đã nghỉ / không thuộc công ty (GV-3)", () => {
    expect(planCreateWork(base, { ...facts, assigneeActive: false })).toEqual({
      ok: false,
      code: "WORK_ASSIGNEE_INVALID",
    });
  });

  it("hạn không trước hôm nay: hôm nay được, hôm qua bị chặn; quanh nửa đêm theo giờ VN (GV-4)", () => {
    expect(planCreateWork({ ...base, dueDate: "2026-12-02" }, facts).ok).toBe(true);
    expect(planCreateWork({ ...base, dueDate: "2026-12-01" }, facts)).toEqual({
      ok: false,
      code: "WORK_DUE_IN_PAST",
    });
    const late = { ...facts, now: new Date("2026-12-02T17:30:00Z") }; // 00:30 ngày 03/12 giờ VN
    expect(planCreateWork({ ...base, dueDate: "2026-12-02" }, late).ok).toBe(false);
    expect(planCreateWork({ ...base, dueDate: "2026-12-03" }, late).ok).toBe(true);
  });

  it("tiêu đề rỗng hoặc > 200, mô tả > 2.000 ký tự thì từ chối; đúng 200 và 2.000 thì được (GV-1)", () => {
    expect(planCreateWork({ ...base, title: "   " }, facts)).toEqual({
      ok: false,
      code: "VALIDATION",
    });
    expect(planCreateWork({ ...base, title: "a".repeat(201) }, facts).ok).toBe(false);
    expect(planCreateWork({ ...base, title: "a".repeat(200) }, facts).ok).toBe(true);
    expect(planCreateWork({ ...base, description: "d".repeat(2001) }, facts).ok).toBe(false);
    expect(planCreateWork({ ...base, description: "d".repeat(2000) }, facts).ok).toBe(true);
  });

  it("tối đa 5 tệp, không trùng, phải là tệp của công ty (GV-1)", () => {
    const five = ["f1", "f2", "f3", "f4", "f5"];
    const known = new Set(five);
    expect(planCreateWork({ ...base, fileIds: five }, { ...facts, knownFileIds: known }).ok).toBe(
      true,
    );
    const six = [...five, "f6"];
    expect(
      planCreateWork({ ...base, fileIds: six }, { ...facts, knownFileIds: new Set(six) }),
    ).toEqual({
      ok: false,
      code: "WORK_FILES_INVALID",
    });
    expect(planCreateWork({ ...base, fileIds: ["f1", "f1"] }, facts).ok).toBe(false);
    expect(planCreateWork({ ...base, fileIds: ["la"] }, facts).ok).toBe(false);
  });
});

describe("CR-196 · việc · đổi trạng thái (GV-5, GV-6)", () => {
  it("người làm (không phải người giao): Cần làm → Đang làm → Xong; ghi lịch sử từng bước, Xong có mốc xong", () => {
    const a = planStatusChange(KHOA, ref("todo"), "doing", NOW);
    expect(a).toEqual({
      ok: true,
      patch: { status: "doing", doneAt: null },
      event: { kind: "status", changes: [{ field: "status", from: "todo", to: "doing" }] },
    });
    const b = planStatusChange(KHOA, ref("doing"), "done", NOW);
    expect(b).toMatchObject({ ok: true, patch: { status: "done", doneAt: NOW } });
  });

  it("«Báo xong» thẳng từ Cần làm; Xong → Đang làm («Mở lại») xoá mốc xong", () => {
    expect(planStatusChange(KHOA, ref("todo"), "done", NOW)).toMatchObject({
      ok: true,
      patch: { status: "done" },
    });
    expect(planStatusChange(QUAN, ref("done"), "doing", NOW)).toMatchObject({
      ok: true,
      patch: { status: "doing", doneAt: null },
    });
  });

  it("bước không hợp lệ bị chặn: Đang làm → Đang làm, Xong → Xong", () => {
    expect(planStatusChange(KHOA, ref("doing"), "doing", NOW)).toEqual({
      ok: false,
      code: "WORK_TRANSITION_INVALID",
    });
    expect(planStatusChange(KHOA, ref("done"), "done", NOW)).toEqual({
      ok: false,
      code: "WORK_TRANSITION_INVALID",
    });
  });

  it("việc đã huỷ không đổi trạng thái được nữa", () => {
    expect(planStatusChange(AN, ref("cancelled"), "doing", NOW)).toEqual({
      ok: false,
      code: "WORK_CANCELLED",
    });
  });

  it("người giao và mức Quản lý mọi việc đổi được; trưởng phòng và người chỉ xem thì không", () => {
    expect(planStatusChange(QUAN, ref("todo"), "done", NOW).ok).toBe(true);
    expect(planStatusChange(AN, ref("todo"), "done", NOW).ok).toBe(true);
    expect(planStatusChange(BINH, ref("todo", true), "done", NOW)).toEqual({
      ok: false,
      code: "WORK_FORBIDDEN",
    });
    expect(planStatusChange(TUNG, ref("todo"), "done", NOW)).toEqual({
      ok: false,
      code: "WORK_FORBIDDEN",
    });
  });
});

describe("CR-196 · việc · sửa kiểu Jira (QV-1, QV-2)", () => {
  const cur = (status: WorkStatus, head = false): EditCurrent => ({
    ...ref(status, head),
    title: "Gọi lại khách",
    description: "",
    dueDate: "2026-12-04",
    files: [],
  });
  const facts = (viewer: WorkViewer, extra: Partial<Parameters<typeof planEditWork>[2]> = {}) => ({
    viewer,
    now: NOW,
    newAssigneeActive: true,
    fileNames: new Map<string, string>(),
    ...extra,
  });

  it("người giao sửa hạn việc đã Xong: lưu được, lịch sử ghi hạn cũ → mới, việc vẫn Xong (B4)", () => {
    const r = planEditWork(cur("done"), { dueDate: "2026-12-10" }, facts(QUAN));
    expect(r).toMatchObject({
      ok: true,
      patch: { dueDate: "2026-12-10" },
      event: {
        kind: "edit",
        changes: [{ field: "due_date", from: "2026-12-04", to: "2026-12-10" }],
      },
      reassigned: null,
    });
    expect((r as { patch: Record<string, unknown> }).patch.status).toBeUndefined();
  });

  it("người giao, người làm, trưởng phòng của người làm, mức Quản lý mọi việc sửa được; người chỉ xem thì không", () => {
    for (const v of [QUAN, KHOA, AN])
      expect(planEditWork(cur("todo"), { title: "Mới" }, facts(v)).ok).toBe(true);
    expect(planEditWork(cur("todo", true), { title: "Mới" }, facts(BINH)).ok).toBe(true);
    expect(planEditWork(cur("todo"), { title: "Mới" }, facts(TUNG))).toEqual({
      ok: false,
      code: "WORK_FORBIDDEN",
    });
    expect(planEditWork(cur("todo", false), { title: "Mới" }, facts(BINH))).toEqual({
      ok: false,
      code: "WORK_FORBIDDEN",
    });
  });

  it("đổi người làm đưa việc về Cần làm; người làm cũ và mới đều được báo; việc Xong xoá mốc xong (QV-2)", () => {
    const r = planEditWork(cur("done"), { assigneeId: "u-quan" }, facts(AN));
    expect(r).toMatchObject({
      ok: true,
      patch: { assigneeId: "u-quan", status: "todo", doneAt: null },
      reassigned: { from: "u-khoa", to: "u-quan" },
      event: {
        kind: "reassign",
        changes: [
          { field: "assignee", from: "u-khoa", to: "u-quan" },
          { field: "status", from: "done", to: "todo" },
        ],
      },
    });
    const todo = planEditWork(cur("todo"), { assigneeId: "u-quan" }, facts(AN));
    expect(todo).toMatchObject({ ok: true, event: { changes: [{ field: "assignee" }] } });
    expect((todo as { patch: Record<string, unknown> }).patch.status).toBeUndefined();
  });

  it("mức Việc của mình chỉ chuyển việc cho chính mình; người nhận phải đang làm (GV-2, GV-3)", () => {
    expect(planEditWork(cur("todo"), { assigneeId: "u-tung" }, facts(KHOA))).toEqual({
      ok: false,
      code: "WORK_FORBIDDEN",
    });
    expect(planEditWork(cur("todo", true), { assigneeId: BINH.userId }, facts(BINH)).ok).toBe(true);
    expect(
      planEditWork(cur("todo"), { assigneeId: "u-quan" }, facts(AN, { newAssigneeActive: false })),
    ).toEqual({
      ok: false,
      code: "WORK_ASSIGNEE_INVALID",
    });
  });

  it("đổi hạn về trước hôm nay bị chặn; giữ nguyên hạn đã trễ khi sửa trường khác thì không bị chặn (GV-4)", () => {
    expect(planEditWork(cur("todo"), { dueDate: "2026-12-01" }, facts(QUAN))).toEqual({
      ok: false,
      code: "WORK_DUE_IN_PAST",
    });
    const overdue = { ...cur("doing"), dueDate: "2026-11-20" };
    expect(
      planEditWork(overdue, { title: "Gọi khách lại", dueDate: "2026-11-20" }, facts(QUAN)).ok,
    ).toBe(true);
  });

  it("sửa không đổi gì (kể cả tiêu đề chỉ khác khoảng trắng) thì báo không đổi; việc đã huỷ không sửa được", () => {
    expect(planEditWork(cur("todo"), {}, facts(QUAN))).toEqual({
      ok: false,
      code: "WORK_NO_CHANGE",
    });
    expect(planEditWork(cur("todo"), { title: " Gọi lại khách " }, facts(QUAN))).toEqual({
      ok: false,
      code: "WORK_NO_CHANGE",
    });
    expect(planEditWork(cur("cancelled"), { title: "Mới" }, facts(AN))).toEqual({
      ok: false,
      code: "WORK_CANCELLED",
    });
  });

  it("tiêu đề > 200 hoặc mô tả > 2.000 ký tự thì từ chối", () => {
    expect(planEditWork(cur("todo"), { title: "a".repeat(201) }, facts(QUAN))).toEqual({
      ok: false,
      code: "VALIDATION",
    });
    expect(planEditWork(cur("todo"), { description: "d".repeat(2001) }, facts(QUAN))).toEqual({
      ok: false,
      code: "VALIDATION",
    });
  });

  it("tệp: thêm lấy ô trống nhỏ nhất, bớt ghi tên, tối đa 5, tệp lạ bị từ chối; mỗi tệp một dòng lịch sử", () => {
    const withFiles: EditCurrent = {
      ...cur("todo"),
      files: [
        { id: "f1", name: "a.pdf", slot: 1 },
        { id: "f3", name: "c.pdf", slot: 3 },
      ],
    };
    const names = new Map([
      ["f4", "d.pdf"],
      ["f5", "e.pdf"],
    ]);
    const r = planEditWork(
      withFiles,
      { fileIds: ["f1", "f4", "f5"] },
      facts(QUAN, { fileNames: names }),
    );
    expect(r).toMatchObject({
      ok: true,
      filesToRemove: ["f3"],
      filesToAdd: [
        { fileId: "f4", name: "d.pdf", slot: 2 },
        { fileId: "f5", name: "e.pdf", slot: 3 },
      ],
      event: {
        changes: [
          { field: "files", from: "c.pdf", to: null },
          { field: "files", from: null, to: "d.pdf" },
          { field: "files", from: null, to: "e.pdf" },
        ],
      },
    });
    const six = ["f1", "f3", "f4", "f5", "f6", "f7"];
    const many = new Map(six.map((id) => [id, `${id}.pdf`]));
    expect(planEditWork(withFiles, { fileIds: six }, facts(QUAN, { fileNames: many }))).toEqual({
      ok: false,
      code: "WORK_FILES_INVALID",
    });
    expect(planEditWork(withFiles, { fileIds: ["f1", "la"] }, facts(QUAN))).toEqual({
      ok: false,
      code: "WORK_FILES_INVALID",
    });
  });
});
