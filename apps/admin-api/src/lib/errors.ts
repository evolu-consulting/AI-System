// ADM-NFR-06, ADM-FR-01, ADM-FR-10 · lỗi có mã (CONVENTIONS §5, spec M0 §3.1, M1 §3). Status lấy từ API_ERRORS (một nguồn).

import { APP_ROLE_ERRORS, type AppRoleErrorCode } from "@ai/contracts/app-roles";
import { API_ERRORS, type ErrorCode } from "@ai/contracts/common";
import { COMPANY_AREA_ERRORS, type CompanyAreaErrorCode } from "@ai/contracts/company";
import type { ErrorResponse } from "@ai/contracts/errors";
import { EXTERNAL_ORG_ERRORS, type ExternalOrgErrorCode } from "@ai/contracts/external-orgs";
import { ORG_DEPT_ERRORS, type OrgDeptErrorCode } from "@ai/contracts/org";
import { TENANT_PROFILE_ERRORS, type TenantProfileErrorCode } from "@ai/contracts/tenants";
import type { ContentfulStatusCode } from "hono/utils/http-status";

export class AppError extends Error {
  constructor(
    readonly code: string,
    readonly status: ContentfulStatusCode,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
  }

  /** Header thêm vào phản hồi lỗi (vd `Retry-After` của 429/503 giới hạn đăng nhập, L1). Gán ngay sau khi tạo. */
  headers?: Readonly<Record<string, string>>;
}

/** Message tiếng Anh cố định theo mã; web dịch theo `code`. Không chứa dữ liệu người dùng. */
const MESSAGES: Record<ErrorCode, string> = {
  VALIDATION_ERROR: "Invalid request",
  TENANT_REQUIRED: "tenant_id is required",
  ROLE_NOT_ALLOWED: "Role not allowed",
  EMAIL_REQUIRED: "Email is required for this role",
  PASSWORD_UNCHANGED: "New password must differ from the current one",
  INVALID_CURRENT_PASSWORD: "Current password is incorrect",
  INVALID_REFERENCE: "Referenced item does not exist",
  INPUT_MAP_INVALID: "Invalid input map",
  INVALID_CURRENT_CODE: "Verification code is incorrect",
  IMPORT_INVALID: "The configuration file is invalid",
  SECRETS_REQUIRED: "Secret values are required for this import",
  UNAUTHORIZED: "Unauthorized",
  INVALID_CREDENTIALS: "Invalid company code, username or password",
  INVALID_REFRESH_TOKEN: "Invalid refresh token",
  REFRESH_SUPERSEDED: "Refresh token was just rotated",
  INVALID_CHANGE_TOKEN: "Invalid or expired change token",
  INVALID_TOTP_TOKEN: "Invalid or expired sign-in step",
  INVALID_OTP: "Verification code is incorrect",
  FORBIDDEN: "Forbidden",
  ACCOUNT_LOCKED: "Account is locked",
  SELF_ACTION_FORBIDDEN: "This action cannot be applied to yourself",
  NOT_FOUND: "Not found",
  VERSION_CONFLICT: "Version conflict",
  KEY_TAKEN: "Key is already taken",
  USERNAME_TAKEN: "Username is already taken",
  EMAIL_TAKEN: "Email is already taken",
  LAST_ADMIN: "Cannot remove the last active admin",
  PLATFORM_TENANT_LOCKED: "The platform tenant cannot be locked",
  SECRET_NAME_TAKEN: "Secret name is already taken",
  SECRET_IN_USE: "Secret is in use by workflows",
  WORKFLOW_IN_USE: "Workflow is in use",
  SCHEMA_BREAKS_COMMANDS: "Input schema change breaks commands",
  WORKFLOW_DISABLED: "Workflow is disabled",
  COMMAND_NAME_TAKEN: "Command name is already taken",
  CORE_FEATURE_PROTECTED: "The core feature cannot be changed this way",
  BETA_GROUP_PROTECTED: "The beta-testers group cannot be deleted",
  NOT_ENTITLED: "Feature is not entitled for this tenant",
  NAME_TAKEN: "Name is already taken",
  NOT_RESTORABLE: "This change cannot be restored",
  RESTORE_REF_MISSING: "A referenced record no longer exists",
  TOTP_ALREADY_ENABLED: "Two-factor authentication is already enabled",
  TOTP_NOT_ENABLED: "Two-factor authentication is not enabled",
  TOTP_SETUP_EXPIRED: "Two-factor setup has expired; start again",
  PAYLOAD_TOO_LARGE: "Payload is too large",
  TEMP_LOCKED: "Temporarily locked",
  INTERNAL_ERROR: "Internal server error",
};

export function appError(code: ErrorCode, details?: unknown): AppError {
  return new AppError(code, API_ERRORS[code] as ContentfulStatusCode, MESSAGES[code], details);
}

const EXT_MESSAGES: Record<ExternalOrgErrorCode, string> = {
  EXTERNAL_USER_NOT_ALLOWED: "This action is not allowed for partner (external) users",
  EXTERNAL_ORG_INACTIVE: "The partner company is deactivated",
  USER_DEACTIVATED: "The user is deactivated",
};

/** CR-102a · mã lỗi user ngoài (khối riêng `EXTERNAL_ORG_ERRORS`, không thuộc `API_ERRORS` khoá 46). */
export function extOrgError(code: ExternalOrgErrorCode, details?: unknown): AppError {
  return new AppError(code, EXTERNAL_ORG_ERRORS[code], EXT_MESSAGES[code], details);
}

const ORG_DEPT_MESSAGES: Record<OrgDeptErrorCode, string> = {
  DEPT_NOT_EMPTY: "Department still has people or sub-departments",
  MEMBER_IS_HEAD: "This person is a department head; change the head first",
  DEPT_IN_USE: "Department still has open review tasks assigned to it",
};

/** CR-189 · mã lỗi sửa cơ cấu (khối riêng `ORG_DEPT_ERRORS`). `details` = số đếm / id liên quan. */
export function orgDeptError(code: OrgDeptErrorCode, details?: unknown): AppError {
  return new AppError(code, ORG_DEPT_ERRORS[code], ORG_DEPT_MESSAGES[code], details);
}

const PROFILE_MESSAGES: Record<TenantProfileErrorCode, string> = {
  LEADER_NOT_MEMBER: "CEO and director must be active members of this company",
  DIRECTORY_NEEDS_PROFILE: "Legal name and tax code are required to be listed in the directory",
};

/** CR-121 · mã lỗi hồ sơ công ty (khối riêng `TENANT_PROFILE_ERRORS`). `details.fields` = trường sai. */
export function tenantProfileError(code: TenantProfileErrorCode, details?: unknown): AppError {
  return new AppError(code, TENANT_PROFILE_ERRORS[code], PROFILE_MESSAGES[code], details);
}

const ROLE_MESSAGES: Record<AppRoleErrorCode, string> = {
  DEFAULT_ROLE_PROTECTED: "Default roles cannot be deleted or change level",
  ROLE_HAS_MEMBERS: "Role still has members",
  PACK_NOT_ROLEABLE: "Roles are only available for installed business packs",
  ROLE_GROUP_MANAGED: "This group belongs to a role; delete the role instead",
  ROLE_KEY_RESERVED: "This role key is reserved for default roles",
  ROLE_GROUP_CONFLICT: "A default role group key is used by a custom role",
};

/** CR-112 · mã lỗi vai theo app (khối riêng `APP_ROLE_ERRORS`); ở đây để service không phải biết kiểu status của HTTP. */
export function roleError(code: AppRoleErrorCode, details?: unknown): AppError {
  return new AppError(
    code,
    APP_ROLE_ERRORS[code] as ContentfulStatusCode,
    ROLE_MESSAGES[code],
    details,
  );
}

export function isAppError(err: unknown, code?: ErrorCode): err is AppError {
  return err instanceof AppError && (code === undefined || err.code === code);
}

/** Không thêm key `details` khi vắng, để body khớp tuyệt đối `{error:{code,message}}`. */
export function toErrorBody(code: string, message: string, details?: unknown): ErrorResponse {
  return details === undefined
    ? { error: { code, message } }
    : { error: { code, message, details } };
}

const COMPANY_MESSAGES: Record<CompanyAreaErrorCode, string> = {
  ROLE_DERIVED: "The role is derived from the permission group",
  LAST_PERM_ADMIN: "The company must keep at least one active permissions admin",
  LAST_STAFF_ADMIN: "The company must keep at least one active staff admin",
  ROLE_IN_USE: "The permission group still has members",
  ABOVE_CEILING: "The level is above the ceiling set for this app",
  DEFAULT_ROLE_PROTECTED: "A default permission group cannot be renamed or deleted",
  SELF_ROLE_CHANGE: "You cannot change your own permission group",
  TITLE_IN_USE: "The job title still has holders",
  TITLES_INVALID: "Invalid job titles",
  OFFBOARD_BLOCKED: "Some items cannot be handed over",
  RECEIVER_INVALID: "The receiver is not valid",
  SELF_OFFBOARD: "You cannot offboard yourself",
  REASON_REQUIRED: "A reason is required for support actions",
  STAFF_LEFT_EXISTS: "A former staff member already uses this username or email",
  ACCOUNT_ACTION_DENIED: "This account action is not allowed for this person",
  STAFF_DELETE_BLOCKED: "This account cannot be deleted; use offboarding instead",
  USE_REOPEN: "Use reopen account (with a reason) for this person",
};

/** CR-196 · mã lỗi khu vực/nhóm quyền (khối riêng `COMPANY_AREA_ERRORS`). */
export function companyError(code: CompanyAreaErrorCode, details?: unknown): AppError {
  return new AppError(code, COMPANY_AREA_ERRORS[code], COMPANY_MESSAGES[code], details);
}
