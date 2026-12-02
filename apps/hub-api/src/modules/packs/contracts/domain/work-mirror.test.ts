// CR-196 · lát (9) · bản sao domain (`work.types.ts`, ADR-0023) khớp kiểu dùng chung `packages/contracts/src/pack-contracts/work-items.ts`.
import { describe, expect, it } from "bun:test";
import * as C from "@ai/contracts";
import type {
  WorkAction,
  WorkErrorCode,
  WorkEventKind,
  WorkField,
  WorkLevel,
  WorkStatus,
  WorkTab,
} from "./work.types";
import * as D from "./work.types";

// `satisfies` ép danh sách đủ và đúng kiểu miền; `toEqual` với bản contracts ép hai bên không lệch.
const statuses = ["todo", "doing", "done", "cancelled"] as const satisfies readonly WorkStatus[];
const levels = ["own", "assign", "manage"] as const satisfies readonly WorkLevel[];
const tabs = ["assigned", "given", "department", "company"] as const satisfies readonly WorkTab[];
const actions = [
  "start",
  "finish",
  "reopen",
  "edit",
  "remind",
  "cancel",
] as const satisfies readonly WorkAction[];
const kinds = [
  "created",
  "status",
  "edit",
  "reassign",
  "remind",
  "cancel",
  "offboard",
] as const satisfies readonly WorkEventKind[];
const fields = [
  "title",
  "description",
  "due_date",
  "assignee",
  "status",
  "files",
] as const satisfies readonly WorkField[];
const codes = [
  "WORK_FORBIDDEN",
  "WORK_STALE",
  "WORK_ASSIGNEE_INVALID",
  "WORK_DUE_IN_PAST",
  "WORK_FILES_INVALID",
  "WORK_TRANSITION_INVALID",
  "WORK_CANCELLED",
  "WORK_CANCEL_INVALID",
  "WORK_REMIND_REJECTED",
  "WORK_REMIND_LIMIT",
  "WORK_NO_CHANGE",
] as const satisfies readonly WorkErrorCode[];

describe("CR-196 · việc · domain khớp contracts", () => {
  it("hằng số giới hạn bằng nhau (200 · 2.000 · 5 tệp · 4 giờ · 50 việc · +3 ngày)", () => {
    expect([D.WORK_TITLE_MAX, D.WORK_DESCRIPTION_MAX, D.WORK_FILES_MAX]).toEqual([
      C.WORK_TITLE_MAX,
      C.WORK_DESCRIPTION_MAX,
      C.WORK_FILES_MAX,
    ]);
    expect([D.WORK_REMIND_GAP_HOURS, D.WORK_REMIND_BATCH_MAX, D.WORK_DUE_DEFAULT_DAYS]).toEqual([
      C.WORK_REMIND_GAP_HOURS,
      C.WORK_REMIND_BATCH_MAX,
      C.WORK_DUE_DEFAULT_DAYS,
    ]);
  });

  it("trạng thái, mức, tab, nút, loại lịch sử, trường đổi khớp từng giá trị", () => {
    expect([...C.WORK_STATUSES]).toEqual([...statuses]);
    expect([...C.WORK_LEVELS]).toEqual([...levels]);
    expect([...C.WORK_TABS]).toEqual([...tabs]);
    expect([...C.WORK_ACTIONS]).toEqual([...actions]);
    expect([...C.WORK_EVENT_KINDS]).toEqual([...kinds]);
    expect([...C.WORK_FIELDS]).toEqual([...fields]);
  });

  it("mọi mã lỗi của luật thuần có trong bảng lỗi → HTTP của contracts", () => {
    for (const c of codes) expect(Object.keys(C.WORK_ERRORS)).toContain(c);
    expect(C.WorkErrorCode.options).toContain("WORK_NOT_FOUND");
  });
});
