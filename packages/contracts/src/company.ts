// CR-196 đợt A · docs/specs/CR-196 (BR-NQ-*, BR-CD-*, BR-NV-*, BR-NG-*): module CÔNG TY của admin-api `/admin/company/*`
// — Nhóm quyền (4 khu vực), Chức danh, Nhân viên, Cho nghỉ việc, mức quyền trong `/auth/me`. Mọi DTO đợt A nằm ở đây (A1).
import { z } from "zod";
import { EmailSchema, ListQueryBase, LocalizedTextSchema, UuidSchema as Uuid } from "./common";

// ---- Mức 4 khu vực ----
export const CONTRACTS_LEVELS = ["none", "read", "write", "admin"] as const;
export const STAFF_LEVELS = ["view", "admin"] as const;
export const PERM_LEVELS = ["none", "admin"] as const;
export const TASK_LEVELS = ["own", "assign", "all"] as const;
export const ContractsLevelSchema = z.enum(CONTRACTS_LEVELS);
export const StaffLevelSchema = z.enum(STAFF_LEVELS);
export const PermLevelSchema = z.enum(PERM_LEVELS);
export const TaskLevelSchema = z.enum(TASK_LEVELS);
export type ContractsLevel = z.infer<typeof ContractsLevelSchema>;
export type StaffLevel = z.infer<typeof StaffLevelSchema>;
export type PermLevel = z.infer<typeof PermLevelSchema>;
export type TaskLevel = z.infer<typeof TaskLevelSchema>;

export const AreaLevelsSchema = z.strictObject({
  contracts: ContractsLevelSchema,
  staff: StaffLevelSchema,
  perm: PermLevelSchema,
  task: TaskLevelSchema,
});
export type AreaLevels = z.infer<typeof AreaLevelsSchema>;

/** Khu vực → mức (khoá của `AreaLevels`), dùng cho `requireArea(area, level)`. */
export const AREAS = ["contracts", "staff", "perm", "task"] as const;
export type Area = (typeof AREAS)[number];

/** `/auth/me` · khối `company`; vắng với người ngoài và platform_admin chưa có nhóm. */
export const CompanyMeSchema = z.strictObject({
  role_id: Uuid,
  role_name: z.string().min(1),
  levels: AreaLevelsSchema,
});
export type CompanyMe = z.infer<typeof CompanyMeSchema>;

// ---- Nhóm quyền ----
export const COMPANY_ROLE_KEYS_DEFAULT = ["manager", "staff", "viewer"] as const;
export const COMPANY_ROLE_NAME_MAX = 64;
export const COMPANY_ROLE_KEY_RE = /^[a-z][a-z0-9-]{1,31}$/;
export const COMPANY_ROLES_MAX = 100;
export const CompanyRoleNameSchema = LocalizedTextSchema(COMPANY_ROLE_NAME_MAX);

export const CompanyRoleSchema = z.strictObject({
  id: Uuid,
  key: z.string().regex(COMPANY_ROLE_KEY_RE),
  name: CompanyRoleNameSchema,
  is_default: z.boolean(),
  levels: AreaLevelsSchema,
  member_count: z.number().int().min(0),
  /** Người đang làm (nội bộ, chưa nghỉ, không bị công ty khoá) — «Đang dùng»; `member_count` gồm cả người đã nghỉ (chặn xoá). */
  active_count: z.number().int().min(0),
  version: z.number().int().min(1),
  updated_at: z.string(),
});
export type CompanyRole = z.infer<typeof CompanyRoleSchema>;

/**
 * `GET /admin/company/roles` (không phân trang: ≤ COMPANY_ROLES_MAX). `contracts_ceiling` = trần Evolu cho Hợp đồng
 * (mức cao nhất có entitlement; app tắt ⇒ `none`) — chọn mức Hợp đồng cao hơn ⇒ 422 `ABOVE_CEILING` (BR-NQ-6, A7).
 */
export const CompanyRolesResponseSchema = z.strictObject({
  items: z.array(CompanyRoleSchema).max(COMPANY_ROLES_MAX),
  contracts_ceiling: ContractsLevelSchema,
});
export type CompanyRolesResponse = z.infer<typeof CompanyRolesResponseSchema>;

/** `POST /admin/company/roles` — key do server sinh từ tên; trùng tên (không phân hoa/thường) ⇒ 409 `NAME_TAKEN`. */
export const CompanyRoleCreateSchema = z.strictObject({
  name: CompanyRoleNameSchema,
  levels: AreaLevelsSchema,
});
export type CompanyRoleCreate = z.infer<typeof CompanyRoleCreateSchema>;

/** `PATCH /admin/company/roles/:id` — `version` bắt buộc (409 `VERSION_CONFLICT`); nhóm mặc định: bỏ `name` (BR-NQ-2). */
export const CompanyRoleUpdateSchema = z
  .strictObject({
    version: z.number().int().min(1),
    name: CompanyRoleNameSchema.optional(),
    levels: AreaLevelsSchema.optional(),
  })
  .refine((v) => v.name !== undefined || v.levels !== undefined, { message: "empty_patch" });
export type CompanyRoleUpdate = z.infer<typeof CompanyRoleUpdateSchema>;

/** `PUT /admin/company/members/:user_id/role` — đổi nhóm của người (BR-NQ-3: không đổi nhóm của chính mình). */
export const CompanyRoleAssignSchema = z.strictObject({ role_id: Uuid });
export type CompanyRoleAssign = z.infer<typeof CompanyRoleAssignSchema>;

// ---- Chức danh ----
export const JOB_TITLE_NAME_MAX = 80;
export const TITLES_EXTRAS_MAX = 5;
export const JOB_TITLES_MAX = 500;
export const TitleNameSchema = z.string().trim().min(1).max(JOB_TITLE_NAME_MAX);

export const JobTitleSchema = z.strictObject({
  id: Uuid,
  name: z.string(),
  suggested_role_id: Uuid.nullable(),
  holder_count: z.number().int().min(0),
  version: z.number().int().min(1),
});
export type JobTitle = z.infer<typeof JobTitleSchema>;
export const JobTitlesResponseSchema = z.strictObject({
  items: z.array(JobTitleSchema).max(JOB_TITLES_MAX),
});
export type JobTitlesResponse = z.infer<typeof JobTitlesResponseSchema>;

/** `POST /admin/company/titles` — trùng tên (không phân hoa/thường) ⇒ 409 `NAME_TAKEN` (BR-CD-1). */
export const JobTitleCreateSchema = z.strictObject({
  name: TitleNameSchema,
  suggested_role_id: Uuid.nullable().optional(),
});
export type JobTitleCreate = z.infer<typeof JobTitleCreateSchema>;

/** `PATCH /admin/company/titles/:id` — đổi tên ⇒ mọi người giữ đổi theo (BR-CD-3). */
export const JobTitleUpdateSchema = z
  .strictObject({
    version: z.number().int().min(1),
    name: TitleNameSchema.optional(),
    suggested_role_id: Uuid.nullable().optional(),
  })
  .refine((v) => v.name !== undefined || v.suggested_role_id !== undefined, {
    message: "empty_patch",
  });
export type JobTitleUpdate = z.infer<typeof JobTitleUpdateSchema>;

/** `DELETE /admin/company/titles/:id?replace_with=<id>` — đang có người giữ mà thiếu `replace_with` ⇒ 409 `TITLE_IN_USE`. */
export const JobTitleDeleteQuerySchema = z.strictObject({ replace_with: Uuid.optional() });
export type JobTitleDeleteQuery = z.infer<typeof JobTitleDeleteQuerySchema>;

/** Chức danh của một người: 1 chính (hoặc null) + kiêm nhiệm ≤ 5, không trùng nhau/không trùng chính (BR-CD-2). */
export const PersonTitlesSchema = z
  .strictObject({
    primary: Uuid.nullable(),
    extras: z.array(Uuid).max(TITLES_EXTRAS_MAX),
  })
  .refine((v) => new Set(v.extras).size === v.extras.length, { message: "extras_duplicate" })
  .refine((v) => v.primary === null || !v.extras.includes(v.primary), {
    message: "extras_include_primary",
  })
  .refine((v) => v.primary !== null || v.extras.length === 0, { message: "extras_need_primary" });
export type PersonTitles = z.infer<typeof PersonTitlesSchema>;

/** `PUT /admin/company/members/:user_id/titles`. */
export const PersonTitlesSetSchema = PersonTitlesSchema;
export type PersonTitlesSet = PersonTitles;

// ---- Nhân viên ----
export const STAFF_STATUSES = ["active", "locked", "left"] as const;
export const StaffStatusSchema = z.enum(STAFF_STATUSES);
export type StaffStatus = z.infer<typeof StaffStatusSchema>;

/** `GET /admin/company/staff?q&status&role_id&department_id&limit&offset` — danh sách gộp, một SQL. */
export const StaffListQuerySchema = ListQueryBase.extend({
  status: StaffStatusSchema.optional(),
  role_id: Uuid.optional(),
  department_id: Uuid.optional(),
  tenant_id: Uuid.optional(),
});
export type StaffListQuery = z.infer<typeof StaffListQuerySchema>;

export const StaffRowSchema = z.strictObject({
  user_id: Uuid,
  username: z.string(),
  display_name: z.string(),
  email: z.string().nullable(),
  status: StaffStatusSchema,
  role: z.strictObject({ id: Uuid, name: z.string() }).nullable(),
  department: z.strictObject({ group_id: Uuid, name: z.string() }).nullable(),
  manager: z.strictObject({ user_id: Uuid, display_name: z.string() }).nullable(),
  title_primary: z.strictObject({ id: Uuid, name: z.string() }).nullable(),
  title_extras: z.array(z.strictObject({ id: Uuid, name: z.string() })).max(TITLES_EXTRAS_MAX),
  version: z.number().int().min(1),
  /** BR-NV-8: máy chủ tính (cùng luật với POST). Người gọi không có Nhân viên: Quản trị ⇒ luôn false. Chỉ để hiển thị. */
  can_reset_password: z.boolean(),
  /** Q12: máy chủ tính bằng đúng `reopenDenial` của POST `/reopen`. Chỉ để hiển thị. */
  can_reopen: z.boolean(),
  /** CR-201: «Xoá (tạo nhầm)» — máy chủ tính bằng đúng `deleteDenial` của DELETE (chưa đăng nhập, không dữ liệu, không phải quản trị/chính mình). Chỉ để hiển thị. */
  can_delete: z.boolean(),
});
export type StaffRow = z.infer<typeof StaffRowSchema>;

export const StaffListResponseSchema = z.strictObject({
  items: z.array(StaffRowSchema),
  total: z.number().int().min(0),
  counts: z.strictObject({
    all: z.number().int().min(0),
    active: z.number().int().min(0),
    locked: z.number().int().min(0),
    left: z.number().int().min(0),
  }),
});
export type StaffListResponse = z.infer<typeof StaffListResponseSchema>;

export const STAFF_NAME_MAX = 64;
export const STAFF_USERNAME_RE = /^[a-z0-9._-]{2,32}$/;

/** `POST /admin/company/staff` — tạo tài khoản mật khẩu tạm (BR-NV-3), kèm phòng ban/chức danh/quản lý/nhóm. */
export const StaffCreateSchema = z.strictObject({
  display_name: z.string().trim().min(1).max(STAFF_NAME_MAX),
  username: z.string().trim().toLowerCase().regex(STAFF_USERNAME_RE),
  /** CR-197 Q1: bắt buộc khi thêm nhân viên ở CÔNG TY (nhân viên cũ chưa có email vẫn mở lại được). */
  email: EmailSchema,
  role_id: Uuid,
  department_id: Uuid.nullable().optional(),
  manager_id: Uuid.nullable().optional(),
  titles: PersonTitlesSchema.optional(),
  /** Bắt buộc khi người gọi là nhân sự Evolu hỗ trợ (platform_admin) — ghi nhật ký «Thao tác hỗ trợ». */
  reason: z.string().trim().min(1).max(500).optional(),
});
export type StaffCreate = z.infer<typeof StaffCreateSchema>;

/** Trả về một lần: mật khẩu tạm (không lưu lại, không log). */
export const StaffCreateResponseSchema = z.strictObject({
  user_id: Uuid,
  username: z.string(),
  temp_password: z.string().min(8),
  reopened: z.boolean(),
});
export type StaffCreateResponse = z.infer<typeof StaffCreateResponseSchema>;

/** `VALIDATION_ERROR.details.reason` của API nhân viên (400). */
export const STAFF_REJECT_REASONS = ["member_is_head", "staff_not_left", "staff_left"] as const;
export type StaffRejectReason = (typeof STAFF_REJECT_REASONS)[number];

/** `ACCOUNT_ACTION_DENIED.details.reason` (403): `protected` = cấp lại mật khẩu bị từ chối (BR-NV-8, Q7, Q11); `was_admin` = mở lại tài khoản người đang/từng là quản trị (Q12). */
export const ACCOUNT_DENY_REASONS = ["protected", "was_admin"] as const;
export type AccountDenyReason = (typeof ACCOUNT_DENY_REASONS)[number];

/** `STAFF_DELETE_BLOCKED.details.reason` (409, CR-201): đã đăng nhập · đang/từng là quản trị · còn quản lý/trưởng phòng/giám đốc · còn dữ liệu ở Hub/gói. */
export const STAFF_DELETE_REASONS = ["logged_in", "admin", "has_org", "has_data"] as const;
export type StaffDeleteReason = (typeof STAFF_DELETE_REASONS)[number];

/** `PATCH /admin/company/staff/:id` (A9) — đổi phòng ban (null = ra khỏi phòng) và/hoặc cấp quản lý (null = bỏ). */
export const StaffUpdateSchema = z
  .strictObject({
    department_id: Uuid.nullable().optional(),
    manager_id: Uuid.nullable().optional(),
  })
  .refine((v) => v.department_id !== undefined || v.manager_id !== undefined, {
    message: "empty_patch",
  });
export type StaffUpdate = z.infer<typeof StaffUpdateSchema>;
export const StaffUpdateResponseSchema = z.strictObject({ user_id: Uuid });

/** `POST /admin/company/staff/:id/reset-password` — mật khẩu tạm mới, hiện một lần (BR-NV-3, BR-NV-8: cả người đã đăng nhập; thu hồi mọi phiên). */
export const StaffResetResponseSchema = z.strictObject({ temp_password: z.string().min(8) });
export type StaffResetResponse = z.infer<typeof StaffResetResponseSchema>;

/** `GET /admin/company/staff/suggest-username?name=` (BR-NV-5): gợi ý không dấu, trùng thì thêm số. */
export const UsernameSuggestQuerySchema = z.strictObject({
  name: z.string().trim().min(1).max(STAFF_NAME_MAX),
  tenant_id: Uuid.optional(),
});
export const UsernameSuggestResponseSchema = z.strictObject({ username: z.string() });
export type UsernameSuggestResponse = z.infer<typeof UsernameSuggestResponseSchema>;

// ---- Cho nghỉ việc (BR-NG-*) ----
/** Loại mục phải chuyển; đợt B thêm `task`. */
export const OFFBOARD_ITEM_KINDS = ["contract", "review_step", "task"] as const;
export const OffboardItemKindSchema = z.enum(OFFBOARD_ITEM_KINDS);
export type OffboardItemKind = z.infer<typeof OffboardItemKindSchema>;

export const OffboardItemGroupSchema = z.strictObject({
  kind: OffboardItemKindSchema,
  count: z.number().int().min(0),
  /** Có mục không chuyển được cho người nhận đề xuất ⇒ `blockers` ≥ 1. */
  blockers: z.number().int().min(0),
});
export type OffboardItemGroup = z.infer<typeof OffboardItemGroupSchema>;

/** Hub `GET /company/staff/:user_id/offboard-preview` (platform: `?tenant_id=`). */
export const OffboardPreviewSchema = z.strictObject({
  user_id: Uuid,
  default_receiver_id: Uuid.nullable(),
  items: z.array(OffboardItemGroupSchema),
  /** Uỷ quyền đang có: chỉ liệt kê, không chuyển (§1.7). */
  delegations: z.number().int().min(0),
});
export type OffboardPreview = z.infer<typeof OffboardPreviewSchema>;

/** Hub `POST /company/staff/:user_id/offboard` — một giao dịch, đủ hoặc không gì cả. Lý do hỗ trợ (platform) qua header `X-Support-Reason`. */
export const OffboardRequestSchema = z.strictObject({
  receiver_id: Uuid,
});
export type OffboardRequest = z.infer<typeof OffboardRequestSchema>;

export const OffboardResultSchema = z.strictObject({
  user_id: Uuid,
  receiver_id: Uuid,
  moved: z.array(z.strictObject({ kind: OffboardItemKindSchema, count: z.number().int().min(0) })),
});
export type OffboardResult = z.infer<typeof OffboardResultSchema>;

/** Chi tiết `OFFBOARD_BLOCKED` (422): danh sách chặn, giới hạn 50 mục mỗi loại. */
export const OffboardBlockedDetailsSchema = z.strictObject({
  blockers: z
    .array(z.strictObject({ kind: OffboardItemKindSchema, ref_id: Uuid, reason: z.string() }))
    .max(150),
});
export type OffboardBlockedDetails = z.infer<typeof OffboardBlockedDetailsSchema>;

// ---- Mã lỗi riêng của module (ngoài mã chung ở common.ts) ----
export const COMPANY_AREA_ERRORS = {
  /** PATCH role người nội bộ: role do nhóm quyền suy ra (Q4). */
  ROLE_DERIVED: 422,
  /** Lưu sẽ làm công ty còn 0 người có Phân quyền: Quản trị (BR-NQ-4). */
  LAST_PERM_ADMIN: 409,
  /** Lưu sẽ làm công ty còn 0 người có Nhân viên: Quản trị (BR-NQ-4, BR-NG-7). */
  LAST_STAFF_ADMIN: 409,
  /** Xoá nhóm còn người (BR-NQ-5); `details.member_count`. */
  ROLE_IN_USE: 409,
  /** Mức vượt trần Evolu đặt cho app (BR-NQ-6); `details.area`. */
  ABOVE_CEILING: 422,
  /** Nhóm mặc định: không đổi tên, không xoá (BR-NQ-2). */
  DEFAULT_ROLE_PROTECTED: 409,
  /** Đổi nhóm của chính mình (BR-NQ-3). */
  SELF_ROLE_CHANGE: 403,
  /** Xoá chức danh đang có người giữ mà không chọn chức danh thay thế (BR-CD-4); `details.holder_count`. */
  TITLE_IN_USE: 409,
  /** Kiêm nhiệm quá 5 hoặc trùng chức danh chính (BR-CD-2). */
  TITLES_INVALID: 422,
  /** Cho nghỉ: có mục không chuyển được ⇒ huỷ hết; `details` = OffboardBlockedDetails. */
  OFFBOARD_BLOCKED: 422,
  /** Cho nghỉ: người nhận không đang làm hoặc trùng người nghỉ (BR-NG-3). */
  RECEIVER_INVALID: 422,
  /** Không cho nghỉ chính mình (BR-NG-7). */
  SELF_OFFBOARD: 403,
  /** Người ngoài Evolu thao tác hỗ trợ mà thiếu lý do. */
  REASON_REQUIRED: 422,
  /** Tên đăng nhập/email trùng người đã nghỉ ⇒ hỏi mở lại (BR-NV-4); `details.user_id`. */
  STAFF_LEFT_EXISTS: 409,
  /** Cấp lại mật khẩu: đối tượng là quản trị công ty (BR-NV-8, Q11); `details.reason` = AccountDenyReason. */
  ACCOUNT_ACTION_DENIED: 403,
  /** CR-201: xoá tài khoản tạo nhầm bị chặn; `details.reason` = StaffDeleteReason. */
  STAFF_DELETE_BLOCKED: 409,
  /** CR-199 Q14: Evolu bật lại người nội bộ công ty khách đã active=false qua API cũ `/unlock` ⇒ dùng «Mở lại tài khoản» (`/staff/:id/reopen`). */
  USE_REOPEN: 409,
} as const;
export type CompanyAreaErrorCode = keyof typeof COMPANY_AREA_ERRORS;
