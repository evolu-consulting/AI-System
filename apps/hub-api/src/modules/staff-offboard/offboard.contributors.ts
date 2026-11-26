// CR-196 A10 · hai cổng đóng góp đợt A (§1.7): hợp đồng đang phụ trách (`contracts.contracts.owner_user_id`, dưới role gói trong tx chung)
// và bước duyệt đang giữ (`hub.review_tasks.claimed_by`, luật `reassignBlock`). Mỗi cổng: quét 1 câu + chuyển 1 câu, theo tập, không vòng lặp SQL.
import { sql } from "drizzle-orm";
import { withPackRoleInTx } from "../packs/kit/public";
import type { OffboardBlocker, OffboardContributor } from "./offboard.ports";
import { BLOCKERS_MAX, contractsReceiverBlock, reviewMoveBlock } from "./offboard.rules";

const CONTRACTS = "contracts";

/** Hợp đồng: mọi HĐ người nghỉ phụ trách (kể cả đã xong — còn nhắc hạn/nghĩa vụ). Lịch sử HĐ ghi `owner_assigned` kèm `reason=offboard`. */
export const contractsContributor: OffboardContributor = {
  kind: "contract",
  async scan(tx, a) {
    const [r] = await withPackRoleInTx(tx, CONTRACTS, a.tenantId, () =>
      tx.execute<{ n: number; ids: string[] | null }>(sql`
        select count(*)::int as n, (array_agg(c.id::text order by c.id))[1:${BLOCKERS_MAX}::int] as ids
        from contracts.contracts c
        where c.tenant_id = ${a.tenantId}::uuid and c.owner_user_id = ${a.leaverId}::uuid`),
    );
    const count = Number(r?.n ?? 0);
    const reason = a.receiver ? contractsReceiverBlock(a.receiver.contractsLevel) : null;
    const blockers: OffboardBlocker[] =
      count > 0 && reason
        ? (r?.ids ?? []).map((id) => ({ kind: "contract" as const, ref_id: id, reason }))
        : [];
    return { count, blockers };
  },
  async move(tx, a) {
    const [r] = await withPackRoleInTx(tx, CONTRACTS, a.tenantId, () =>
      tx.execute<{ n: number }>(sql`
        with u as (
          update contracts.contracts set owner_user_id = ${a.receiver.id}::uuid, updated_at = now()
          where tenant_id = ${a.tenantId}::uuid and owner_user_id = ${a.leaverId}::uuid returning id),
        e as (
          insert into contracts.contract_events (tenant_id, contract_id, type, actor_user_id, data)
          select ${a.tenantId}::uuid, u.id, 'owner_assigned', ${a.actorId}::uuid,
            jsonb_build_object('from', ${a.leaverId}::uuid, 'to', ${a.receiver.id}::uuid, 'reason', 'offboard') from u)
        select count(*)::int as n from u`),
    );
    return Number(r?.n ?? 0);
  },
};

type TaskRow = {
  id: string;
  kind: string;
  need: string;
  group_id: string | null;
  in_group: boolean | null;
};

/** Bước duyệt đang giữ (task nhóm đã nhận): chuyển `claimed_by` như «Giao cho người khác» (`claim.repo.assignClaim`), theo tập. */
export const reviewTasksContributor: OffboardContributor = {
  kind: "review_step",
  async scan(tx, a) {
    const rid = a.receiver?.id ?? null;
    const rows = await tx.execute<TaskRow>(sql`
      select t.id::text as id, t.kind, coalesce(t.need, 'one') as need, t.assignee_group_id::text as group_id,
        case when ${rid}::uuid is null then null else exists (
          select 1 from admin.group_members gm join admin.users u on u.id = gm.user_id and u.tenant_id = gm.tenant_id
          where gm.group_id = t.assignee_group_id and gm.tenant_id = t.tenant_id and gm.user_id = ${rid}::uuid
            and u.active and not u.locked_by_tenant) end as in_group
      from hub.review_tasks t
      where t.tenant_id = ${a.tenantId}::uuid and t.status = 'open' and t.claimed_by = ${a.leaverId}::uuid
      order by t.id`);
    const blockers: OffboardBlocker[] = [];
    for (const t of rows) {
      const reason = reviewMoveBlock({ ...t, groupId: t.group_id, inGroup: t.in_group });
      if (reason && blockers.length < BLOCKERS_MAX)
        blockers.push({ kind: "review_step", ref_id: t.id, reason });
    }
    return { count: rows.length, blockers };
  },
  async move(tx, a) {
    const [r] = await tx.execute<{ n: number }>(sql`
      with u as (
        update hub.review_tasks t set claimed_by = ${a.receiver.id}::uuid, claimed_at = now(),
          claim_deadline_at = now() + make_interval(hours => coalesce((select s.claim_release_h
            from hub.tenant_flow_settings s where s.tenant_id = t.tenant_id), 24))
        where t.tenant_id = ${a.tenantId}::uuid and t.status = 'open' and t.claimed_by = ${a.leaverId}::uuid
        returning t.id)
      select count(*)::int as n from u`);
    return Number(r?.n ?? 0);
  },
};

/** Thứ tự cố định; đợt B thêm cổng Việc vào đây. */
export const OFFBOARD_CONTRIBUTORS: readonly OffboardContributor[] = [
  reviewTasksContributor,
  contractsContributor,
];
