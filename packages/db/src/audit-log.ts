// ADM-FR-51 · ghi `admin.audit_log` (plan M4 §4.1, M4-R10): một câu INSERT nhiều hàng, cùng transaction với thay đổi.
// Chỉ làm việc DB; allowlist/snapshot (`auditSnapshot`) là việc của admin-api `lib/audit` trước khi gọi.
import { type SQL, sql } from "drizzle-orm";
import type { AUDIT_ACTION_VALUES, AUDIT_ENTITY_VALUES } from "./schema/ops";
import type { Tx } from "./scope";

export type AuditActionValue = (typeof AUDIT_ACTION_VALUES)[number];
export type AuditEntityValue = (typeof AUDIT_ENTITY_VALUES)[number];
type Json = Readonly<Record<string, unknown>>;

/** Một hàng audit chưa gắn actor/`config_version` (`ConfigSink.audit`, plan §4.1). */
export type AuditInput = {
  /** Đặt trước khi cần trả id hàng audit cho client (restore: `audit_id`); vắng → `gen_random_uuid()`. */
  id?: string;
  action: AuditActionValue;
  entity: AuditEntityValue;
  entityId: string | null;
  entityName: string;
  /** NULL = toàn hệ thống (chỉ platform ghi/đọc được, RLS). */
  tenantId: string | null;
  before: Json | null;
  after: Json | null;
  entityVersion?: number | null;
  summary?: Json;
  snapshot?: boolean;
};

export type AuditMeta = {
  /** NULL = hệ thống. */
  actorId: string | null;
  /** `config_version` sau bump; NULL khi transaction không bump (users reset-password, 2FA). */
  v: number | null;
  /** CR-196 A11b: lý do hỗ trợ (header X-Support-Reason); chỉ ghi vào `summary.support_reason` khi hàng được gắn `support`. */
  supportReason?: string | null;
};

const json = (x: Json | null | undefined): string | null => (x == null ? null : JSON.stringify(x));

function valuesRow(r: AuditInput): SQL {
  return sql`(${r.id ?? null}::uuid, ${r.tenantId}::uuid, ${r.action}, ${r.entity}, ${r.entityId}::uuid, ${r.entityName},
    ${r.entityVersion ?? null}::int, ${json(r.before)}::jsonb, ${json(r.after)}::jsonb,
    ${json(r.summary ?? {})}::jsonb, ${r.snapshot ?? false}::boolean)`;
}

/**
 * Chèn mọi hàng bằng MỘT câu (không gì sau nó chờ khoá: bảng không FK). `actor_username` = snapshot `users.username`
 * lấy bằng subselect một lần (actor luôn thấy chính mình trong scope của mình). `rows` rỗng → không làm gì.
 */
export async function insertAuditRows(
  tx: Tx,
  rows: readonly AuditInput[],
  meta: AuditMeta,
): Promise<void> {
  if (rows.length === 0) return;
  // CR-196 A11b (BR-QT-3): actor là người Evolu (platform_admin của tenant `platform`) ghi hàng của tenant KHÁC ⇒
  // `summary.support = true` (+ `support_reason`). Quyết định ở đây để mọi đường ghi audit đều được gắn, không sót.
  // Luật thuần tương ứng: `isSupportWrite` (admin-api audit.rules.ts).
  await tx.execute(sql`
    insert into admin.audit_log (id, tenant_id, actor_id, actor_username, action, entity, entity_id, entity_name,
      config_version, entity_version, before, after, summary, snapshot)
    select coalesce(v.id, gen_random_uuid()), v.tenant_id, ${meta.actorId}::uuid, a.username,
      v.action, v.entity, v.entity_id, v.entity_name, ${meta.v}::int, v.entity_version, v.before, v.after,
      v.summary || case
        when a.is_platform and v.tenant_id is not null and v.tenant_id <> a.tenant_id
          and v.entity not in ('tenant', 'quota', 'entitlement', 'feature') -- CR-196 A12: việc vận hành nền tảng
          then jsonb_build_object('support', true)
            || case when ${meta.supportReason ?? null}::text is null then '{}'::jsonb
                    else jsonb_build_object('support_reason', ${meta.supportReason ?? null}::text) end
        else '{}'::jsonb end,
      v.snapshot
    from (values ${sql.join(rows.map(valuesRow), sql`, `)})
      as v(id, tenant_id, action, entity, entity_id, entity_name, entity_version, before, after, summary, snapshot)
    left join lateral (
      select u.username, u.tenant_id, (u.role = 'platform_admin' and t.key = 'platform') as is_platform
      from admin.users u join admin.tenants t on t.id = u.tenant_id
      where u.id = ${meta.actorId}::uuid) a on true`);
}
