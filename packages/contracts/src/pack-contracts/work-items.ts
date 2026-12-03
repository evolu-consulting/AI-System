// CR-196 · đợt B · lát (9) · «Việc» giao nhau trong công ty: kiểu dùng chung cho API (lát 10) và giao diện (lát 11, 12).
// Nguồn nghiệp vụ: docs/specs/CR-196/nghiep-vu.md (Màn 3, BR-GV-*, BR-QV-*, Bảng quyền). Không lộ email / thông tin thừa: người chỉ có id + tên + cờ «đã nghỉ».
import { z } from "zod";
import { IsoDateTime, UuidSchema } from "../common";
import { PackErrorCode } from "../packs";

export const WORK_TITLE_MAX = 200;
export const WORK_DESCRIPTION_MAX = 2000;
export const WORK_FILES_MAX = 5;
/** Mỗi tệp đính kèm việc tối đa 20 MB (hộp «Giao việc», lát 11). */
export const WORK_FILE_MAX_BYTES = 20 * 1024 * 1024;
/** BR-QV-6 · CR-151: danh sách tải dần 20 việc. */
export const WORK_PAGE_SIZE = 20;
/** BR-QV-3: mỗi việc tối đa 1 lần nhắc mỗi 4 giờ. */
export const WORK_REMIND_GAP_HOURS = 4;
/** BR-QV-4: nhắc nhiều việc, tối đa 50 việc một lần. */
export const WORK_REMIND_BATCH_MAX = 50;
/** Hộp «Giao việc»: hạn mặc định hôm nay + 3 ngày. */
export const WORK_DUE_DEFAULT_DAYS = 3;

/** Ngày lịch `YYYY-MM-DD` (giờ Việt Nam). */
export const WorkDateSchema = z.iso.date();

/** Cần làm · Đang làm · Xong · Đã huỷ. «Trễ hạn» KHÔNG phải trạng thái: nhãn tính ra (BR-GV-7). */
export const WORK_STATUSES = ["todo", "doing", "done", "cancelled"] as const;
export const WorkStatusSchema = z.enum(WORK_STATUSES);
export type WorkStatus = z.infer<typeof WorkStatusSchema>;

/** Mức khu vực «Việc» của nhóm quyền: Việc của mình · Giao việc · Quản lý mọi việc (DB `company_roles.task_level` = own | assign | all). */
export const WORK_LEVELS = ["own", "assign", "manage"] as const;
export const WorkLevelSchema = z.enum(WORK_LEVELS);
export type WorkLevel = z.infer<typeof WorkLevelSchema>;

/** Tab trong «Việc của tôi» (tab «Chờ tôi duyệt / ký» đã có, không thuộc việc giao). */
export const WORK_TABS = ["assigned", "given", "department", "company"] as const;
export const WorkTabSchema = z.enum(WORK_TABS);
export type WorkTab = z.infer<typeof WorkTabSchema>;

/** Nút trên chi tiết việc: Bắt đầu làm, Báo xong, Mở lại, Sửa, Nhắc, Huỷ việc. */
export const WORK_ACTIONS = ["start", "finish", "reopen", "edit", "remind", "cancel"] as const;
export const WorkActionSchema = z.enum(WORK_ACTIONS);
export type WorkAction = z.infer<typeof WorkActionSchema>;

export const WORK_EVENT_KINDS = [
  "created",
  "status",
  "edit",
  "reassign",
  "remind",
  "cancel",
  "offboard",
] as const;
export const WorkEventKindSchema = z.enum(WORK_EVENT_KINDS);
export type WorkEventKind = z.infer<typeof WorkEventKindSchema>;

export const WORK_FIELDS = [
  "title",
  "description",
  "due_date",
  "assignee",
  "status",
  "files",
] as const;
export const WorkFieldSchema = z.enum(WORK_FIELDS);
export type WorkField = z.infer<typeof WorkFieldSchema>;

/** Người trong việc: không email. `left` = đã nghỉ ⇒ màn hình ghi «A (đã nghỉ)» (BR-NG-2). */
export const WorkPersonSchema = z.strictObject({
  id: UuidSchema,
  name: z.string().max(128),
  left: z.boolean(),
});
export type WorkPerson = z.infer<typeof WorkPersonSchema>;

export const WorkFileSchema = z.strictObject({
  id: UuidSchema,
  name: z.string().max(255),
  mime: z.string().max(128),
  size_bytes: z.number().int().min(0),
});
export type WorkFile = z.infer<typeof WorkFileSchema>;

/**
 * Một thay đổi cũ → mới (BR-GV-9). `title|description|due_date|status`: giá trị chữ (`due_date` = `YYYY-MM-DD`);
 * `assignee`: id người; `files`: thêm = `{from: null, to: tên tệp}`, bớt = `{from: tên tệp, to: null}`. Lưu trong `task_events.changes`.
 */
export const WorkChangeSchema = z.strictObject({
  field: WorkFieldSchema,
  from: z.string().max(2000).nullable(),
  to: z.string().max(2000).nullable(),
});
export type WorkChange = z.infer<typeof WorkChangeSchema>;

/** Dòng lịch sử trả cho giao diện: `assignee` kèm tên hai đầu (người đã nghỉ vẫn có tên). */
export const WorkEventSchema = z.strictObject({
  id: z.string().regex(/^\d{1,19}$/),
  actor: WorkPersonSchema,
  kind: WorkEventKindSchema,
  changes: z.array(
    WorkChangeSchema.extend({
      from_name: z.string().max(128).nullable().optional(),
      to_name: z.string().max(128).nullable().optional(),
    }),
  ),
  at: IsoDateTime,
});
export type WorkEvent = z.infer<typeof WorkEventSchema>;

/** Dòng trong danh sách. */
export const WorkSchema = z.strictObject({
  id: UuidSchema,
  title: z.string().min(1).max(WORK_TITLE_MAX),
  status: WorkStatusSchema,
  due_date: WorkDateSchema,
  /** Trễ hạn = chưa Xong, chưa huỷ và hạn trước hôm nay (giờ Việt Nam) — máy chủ tính (BR-GV-7). */
  overdue: z.boolean(),
  assigner: WorkPersonSchema,
  assignee: WorkPersonSchema,
  files_count: z.number().int().min(0).max(WORK_FILES_MAX),
  version: z.number().int().min(1),
  created_at: IsoDateTime,
  updated_at: IsoDateTime,
  done_at: IsoDateTime.nullable(),
  cancelled_at: IsoDateTime.nullable(),
});
export type Work = z.infer<typeof WorkSchema>;

/** Chi tiết (khung trượt phải): thêm mô tả, tệp, lịch sử, nút nào hiện cho người xem. */
export const WorkDetailSchema = WorkSchema.extend({
  description: z.string().max(WORK_DESCRIPTION_MAX),
  files: z.array(WorkFileSchema).max(WORK_FILES_MAX),
  events: z.array(WorkEventSchema),
  last_reminded_at: IsoDateTime.nullable(),
  /** Người huỷ (việc Đã huỷ); `null` khi chưa huỷ. Không email. */
  cancelled_by: WorkPersonSchema.nullable(),
  /** Nút hiện cho người đang xem, tính ở máy chủ (cùng luật kiểm lúc lưu). Người chỉ xem: mảng rỗng (BR-GV-8). */
  actions: z.array(WorkActionSchema),
});
export type WorkDetail = z.infer<typeof WorkDetailSchema>;

/** Hộp «Giao việc». `assignee_id` mức «Việc của mình» chỉ được là chính mình (BR-GV-2). */
export const CreateWorkRequestSchema = z.strictObject({
  title: z.string().trim().min(1).max(WORK_TITLE_MAX),
  description: z.string().max(WORK_DESCRIPTION_MAX).default(""),
  assignee_id: UuidSchema,
  due_date: WorkDateSchema,
  file_ids: z.array(UuidSchema).max(WORK_FILES_MAX).default([]),
});
export type CreateWorkRequest = z.infer<typeof CreateWorkRequestSchema>;

/** Sửa như Jira (BR-QV-1): chỉ gửi trường đổi; `file_ids` = danh sách tệp SAU khi sửa. `version` chống ghi đè đồng thời. */
export const UpdateWorkRequestSchema = z
  .strictObject({
    version: z.number().int().min(1),
    title: z.string().trim().min(1).max(WORK_TITLE_MAX).optional(),
    description: z.string().max(WORK_DESCRIPTION_MAX).optional(),
    assignee_id: UuidSchema.optional(),
    due_date: WorkDateSchema.optional(),
    file_ids: z.array(UuidSchema).max(WORK_FILES_MAX).optional(),
  })
  .refine((v) => Object.keys(v).some((k) => k !== "version"), { message: "NO_CHANGE" });
export type UpdateWorkRequest = z.infer<typeof UpdateWorkRequestSchema>;

/** «Bắt đầu làm» / «Mở lại» ⇒ `doing`; «Báo xong» ⇒ `done` (BR-GV-5, GV-6). */
export const ChangeWorkStatusRequestSchema = z.strictObject({
  version: z.number().int().min(1),
  to: z.enum(["doing", "done"]),
});
export type ChangeWorkStatusRequest = z.infer<typeof ChangeWorkStatusRequestSchema>;

export const CancelWorkRequestSchema = z.strictObject({ version: z.number().int().min(1) });
export type CancelWorkRequest = z.infer<typeof CancelWorkRequestSchema>;

/** Nhắc một hoặc nhiều việc (BR-QV-3, QV-4): tối đa 50, không trùng. */
export const RemindWorkRequestSchema = z.strictObject({
  task_ids: z
    .array(UuidSchema)
    .min(1)
    .max(WORK_REMIND_BATCH_MAX)
    .refine((a) => new Set(a).size === a.length, { message: "DUPLICATE" }),
});
export type RemindWorkRequest = z.infer<typeof RemindWorkRequestSchema>;

export const WORK_SKIP_REASONS = ["done", "cancelled", "recent", "forbidden", "not_found"] as const;
export const WorkSkipReasonSchema = z.enum(WORK_SKIP_REASONS);
export type WorkSkipReason = z.infer<typeof WorkSkipReasonSchema>;

export const RemindWorkResponseSchema = z.strictObject({
  reminded: z.number().int().min(0).max(WORK_REMIND_BATCH_MAX),
  /** Số người làm nhận chuông (mỗi người một chuông gộp). */
  recipients: z.number().int().min(0),
  skipped: z.array(z.strictObject({ task_id: UuidSchema, reason: WorkSkipReasonSchema })),
});
export type RemindWorkResponse = z.infer<typeof RemindWorkResponseSchema>;

/**
 * Con trỏ không trong suốt, theo thứ tự danh sách `(status = 'done', hạn, id)`: việc chưa Xong trước (hạn tăng dần), việc Xong xuống CUỐI
 * (bản mẫu). Máy chủ mã hoá/giải mã (`encodeWorkCursor` / `decodeWorkCursor`); người dùng không đọc nội dung.
 */
export const WorkCursorSchema = z.string().min(1).max(200);

/**
 * Danh sách theo tab, thứ tự `ORDER BY (status = 'done'), due_date, id`. Mặc định ẩn việc đã huỷ (BR-QV-5).
 * Lọc theo người làm (Tôi đã giao), phòng (Việc cả công ty), trạng thái, chip «Trễ hạn» (`overdue`: chưa Xong và hạn trước `today`),
 * ô tìm `q` theo tiêu đề (BR-GV-8: xem việc «qua link hoặc tìm kiếm»; không phân biệt hoa/thường và dấu, dùng `contracts.fold`).
 * Tab «Tôi đã giao» KHÔNG gồm việc tự giao cho mình (`assignee <> tôi`). Giá trị query là chuỗi (`true`/`false`).
 */
export const ListWorkQuerySchema = z.strictObject({
  tab: WorkTabSchema,
  cursor: WorkCursorSchema.optional(),
  assignee_id: UuidSchema.optional(),
  department_id: UuidSchema.optional(),
  status: WorkStatusSchema.optional(),
  overdue: z.stringbool().default(false),
  include_cancelled: z.stringbool().default(false),
  q: z.string().trim().min(1).max(100).optional(),
});
export type ListWorkQuery = z.infer<typeof ListWorkQuerySchema>;

/** Ô số: đếm trên TOÀN BỘ việc của tab (BR-QV-6), không phải trang đang tải. */
export const WorkCountsSchema = z.strictObject({
  /** Đang chờ = Cần làm + Đang làm. */
  waiting: z.number().int().min(0),
  overdue: z.number().int().min(0),
  /** Xong trong tuần này (thứ Hai → Chủ nhật, giờ Việt Nam). */
  done_this_week: z.number().int().min(0),
});
export type WorkCounts = z.infer<typeof WorkCountsSchema>;

export const WorkListSchema = z.strictObject({
  items: z.array(WorkSchema).max(WORK_PAGE_SIZE),
  next_cursor: WorkCursorSchema.nullable(),
  /** Hôm nay `YYYY-MM-DD` theo giờ Việt Nam của máy chủ: giao diện tính «trễ N ngày / còn N ngày» khớp với `overdue`. */
  today: WorkDateSchema,
  /** Chỉ có ở trang đầu (không `cursor`). */
  counts: WorkCountsSchema.nullable(),
});
export type WorkList = z.infer<typeof WorkListSchema>;

/** Người đang xem: mức Việc + tab hiện cho họ + có giao được cho người khác không. */
export const WorkViewerSchema = z.strictObject({
  level: WorkLevelSchema,
  can_assign_others: z.boolean(),
  tabs: z.array(WorkTabSchema),
});
export type WorkViewer = z.infer<typeof WorkViewerSchema>;

/** Mã lỗi nghiệp vụ → HTTP. `NOT_FOUND` / `VALIDATION` dùng mã có sẵn của gói. */
export const WORK_ERRORS = {
  /** Không có việc này (hoặc công ty khác). */
  WORK_NOT_FOUND: 404,
  /** Không đủ quyền với việc này (GV-5, QV-1, QV-3, QV-5; mức «Việc của mình» giao cho người khác: GV-2). */
  WORK_FORBIDDEN: 403,
  /** Ghi đè đồng thời: `version` cũ. */
  WORK_STALE: 409,
  /** Người làm đã nghỉ, không thuộc công ty hoặc không tồn tại (GV-3, NG-5). */
  WORK_ASSIGNEE_INVALID: 422,
  /** Hạn trước hôm nay khi tạo hoặc khi đổi hạn (GV-4). */
  WORK_DUE_IN_PAST: 422,
  /** Quá 5 tệp, tệp trùng, hoặc tệp không thuộc công ty (GV-1). */
  WORK_FILES_INVALID: 422,
  /** Chuyển trạng thái không hợp lệ (GV-5). */
  WORK_TRANSITION_INVALID: 409,
  /** Việc đã huỷ không đổi được nữa (quyết định lát 9). */
  WORK_CANCELLED: 409,
  /** Chỉ huỷ được việc Cần làm / Đang làm (quyết định lát 9). */
  WORK_CANCEL_INVALID: 409,
  /** Nhắc một việc còn trong 4 giờ kể từ lần nhắc trước, hoặc việc đã Xong (QV-3). */
  WORK_REMIND_REJECTED: 409,
  /** Nhắc quá 50 việc một lần (BR-QV-4). */
  WORK_REMIND_LIMIT: 422,
  /** Sửa mà không đổi gì. */
  WORK_NO_CHANGE: 422,
} as const;
type WorkOwnCode = keyof typeof WORK_ERRORS;
const WORK_CODES = Object.keys(WORK_ERRORS) as WorkOwnCode[];
export const WorkErrorCode = z.enum([...PackErrorCode.options, ...WORK_CODES]);
export type WorkErrorCode = z.infer<typeof WorkErrorCode>;

/** Hộp «Giao việc» · ô «Người làm»: máy chủ trả sẵn danh sách ĐƯỢC PHÉP chọn (mức «Việc của mình» chỉ có chính mình; còn lại mọi nhân viên đang làm). */
export const WorkAssigneesSchema = z.strictObject({
  items: z.array(z.strictObject({ id: UuidSchema, name: z.string().max(128) })).max(1000),
});
export type WorkAssignees = z.infer<typeof WorkAssigneesSchema>;
