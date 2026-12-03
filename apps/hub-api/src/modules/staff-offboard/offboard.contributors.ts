// CR-196 A10 · hai cổng đóng góp đợt A (§1.7): hợp đồng đang phụ trách (`contracts.contracts.owner_user_id`, dưới role gói trong tx chung)
// và bước duyệt mở dính người nghỉ (đang giữ `claimed_by`, giao đích danh `review_task_assignees.user_id`, chuyển cấp `escalate_user_id`).
// Mỗi cổng: quét 1 câu + chuyển 1 câu, theo tập, không vòng lặp SQL. Index: hub 0175 + `review_task_assignees_user_idx`.
import { sql } from "drizzle-orm";
import { withPackRoleInTx } from "../packs/kit/public";
import type { OffboardBlocker, OffboardContributor } from "./offboard.ports";
import { BLOCKERS_MAX, contractsReceiverBlock, taskHasWork, taskMoveBlock } from "./offboard.rules";

const CONTRACTS = "contracts";

/** HĐ chuyển: nháp / đang xử lý / đã xong (người phụ trách nhận nhắc hạn, quyền thấy), chưa bị bản khác thay. Bị từ chối / bị thay = lịch sử. */
const OPEN_CONTRACT = sql`c.status in ('draft', 'processing', 'done') and c.superseded_at is null`;

/** Hợp đồng. Lịch sử HĐ ghi `owner_assigned` kèm `reason=offboard`. */
export const contractsContributor: OffboardContributor = {
  kind: "contract",
  async scan(tx, a) {
    const [r] = await withPackRoleInTx(tx, CONTRACTS, a.tenantId, () =>
      tx.execute<{ n: number; ids: string[] | null }>(sql`
        select count(*)::int as n, (array_agg(c.id::text order by c.id))[1:${BLOCKERS_MAX}::int] as ids
        from contracts.contracts c
        where c.tenant_id = ${a.tenantId}::uuid and c.owner_user_id = ${a.leaverId}::uuid and ${OPEN_CONTRACT}`),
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
          update contracts.contracts c set owner_user_id = ${a.receiver.id}::uuid, updated_at = now()
          where c.tenant_id = ${a.tenantId}::uuid and c.owner_user_id = ${a.leaverId}::uuid and ${OPEN_CONTRACT}
          returning c.id),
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
  claimed: boolean;
  named: boolean;
  voted: boolean;
  escalate: boolean;
  in_group: boolean | null;
  recv_named: boolean | null;
  recv_starter: boolean | null;
};

/** Hàng giao (kể cả `delegated` — chiếm chỗ UNIQUE (task_id, user_id)); `own` = chỉ hàng của chính người đó (bỏ hàng uỷ quyền). */
const isNamed = (who: string, own = false) => sql`exists (select 1 from hub.review_task_assignees a
  where a.tenant_id = t.tenant_id and a.task_id = t.id and a.user_id = ${who}::uuid
    and (not ${own}::boolean or a.via <> 'delegated'))`;

/** Người nghỉ đã bỏ phiếu (chính mình hoặc được bỏ thay) ở task «mọi người». */
const hasVoted = (who: string) => sql`exists (select 1 from hub.review_task_votes v
  where v.tenant_id = t.tenant_id and v.task_id = t.id and (v.user_id = ${who}::uuid or v.on_behalf_of = ${who}::uuid))`;

/** Cùng nguồn `claim.repo.starterOut` (N2-FR-05): bước duyệt bật `exclude_starter` và `who` là người gửi. */
const starterOut = (
  who: string,
) => sql`(t.kind = 'review' and exists (select 1 from hub.stage_runs s
  join hub.process_runs pr on pr.id = t.process_run_id and pr.tenant_id = t.tenant_id
  cross join lateral (select pr.snapshot->'stages'->(s.stage_idx::int)->'after' as af) x
  where s.id = t.stage_run_id and s.tenant_id = t.tenant_id and pr.started_by = ${who}::uuid
    and x.af->>'kind' = 'review' and x.af->'exclude_starter' = 'true'::jsonb))`;

/** Người nhận vắng (xem trước) ⇒ cột theo người nhận = null. Uuid giả không trùng ai để câu SQL văn bản cố định. */
const NOBODY = "00000000-0000-0000-0000-000000000000";

/** Bước duyệt: một câu quét (ba nguồn), một câu chuyển (giữ + chuyển cấp trên task, đích danh trên assignees). */
export const reviewTasksContributor: OffboardContributor = {
  kind: "review_step",
  async scan(tx, a) {
    const has = a.receiver !== null;
    const rid = a.receiver?.id ?? NOBODY;
    const L = a.leaverId;
    const rows = await tx.execute<TaskRow>(sql`
      select t.id::text as id, t.kind, coalesce(t.need, 'one') as need, t.assignee_group_id::text as group_id,
        coalesce(t.claimed_by = ${L}::uuid, false) as claimed, ${isNamed(L, true)} as named, ${hasVoted(L)} as voted,
        coalesce(t.escalate_user_id = ${L}::uuid, false) as escalate,
        case when ${has}::boolean then exists (
          select 1 from admin.group_members gm join admin.users u on u.id = gm.user_id and u.tenant_id = gm.tenant_id
          where gm.group_id = t.assignee_group_id and gm.tenant_id = t.tenant_id and gm.user_id = ${rid}::uuid
            and u.active and not u.locked_by_tenant) end as in_group,
        case when ${has}::boolean then ${isNamed(rid)} end as recv_named,
        case when ${has}::boolean then ${starterOut(rid)} end as recv_starter
      from hub.review_tasks t
      where t.tenant_id = ${a.tenantId}::uuid and t.status = 'open'
        and (t.claimed_by = ${L}::uuid or t.escalate_user_id = ${L}::uuid
          or t.id in (select a.task_id from hub.review_task_assignees a
            where a.user_id = ${L}::uuid and a.tenant_id = ${a.tenantId}::uuid and a.via <> 'delegated'))
      order by t.id`);
    const blockers: OffboardBlocker[] = [];
    for (const t of rows) {
      const reason = taskMoveBlock({
        ...t,
        groupId: t.group_id,
        inGroup: t.in_group,
        recvNamed: t.recv_named,
        recvStarter: t.recv_starter,
      });
      if (reason && blockers.length < BLOCKERS_MAX)
        blockers.push({ kind: "review_step", ref_id: t.id, reason });
    }
    return { count: rows.filter(taskHasWork).length, blockers };
  },
  async move(tx, a) {
    const L = a.leaverId;
    const R = a.receiver.id;
    const [r] = await tx.execute<{ n: number }>(sql`
      with t1 as (
        update hub.review_tasks t set
          claimed_by = case when t.claimed_by = ${L}::uuid then ${R}::uuid else t.claimed_by end,
          claimed_at = case when t.claimed_by = ${L}::uuid then now() else t.claimed_at end,
          claim_deadline_at = case when t.claimed_by = ${L}::uuid then now() + make_interval(hours => coalesce(
            (select s.claim_release_h from hub.tenant_flow_settings s where s.tenant_id = t.tenant_id), 24))
            else t.claim_deadline_at end,
          escalate_user_id = case when t.escalate_user_id = ${L}::uuid then ${R}::uuid else t.escalate_user_id end
        where t.tenant_id = ${a.tenantId}::uuid and t.status = 'open'
          and (t.claimed_by = ${L}::uuid or t.escalate_user_id = ${L}::uuid)
        returning t.id),
      a1 as (
        update hub.review_task_assignees a set user_id = ${R}::uuid
        from hub.review_tasks t
        where a.tenant_id = ${a.tenantId}::uuid and a.user_id = ${L}::uuid and a.via <> 'delegated'
          and t.id = a.task_id and t.tenant_id = a.tenant_id and t.status = 'open'
          and not exists (select 1 from hub.review_task_votes v where v.tenant_id = a.tenant_id
            and v.task_id = a.task_id and (v.user_id = ${L}::uuid or v.on_behalf_of = ${L}::uuid))
        returning a.task_id as id)
      select count(distinct id)::int as n from (select id from t1 union all select id from a1) x`);
    return Number(r?.n ?? 0);
  },
};

/** Việc dở của người nghỉ (BR-NG-1/2): Cần làm / Đang làm. Giữ trạng thái và hạn; việc Xong / đã huỷ ở lại tên người nghỉ (lịch sử). */
const OPEN_WORK = sql`t.status in ('todo', 'doing')`;

/**
 * Việc giao nhau (`contracts.tasks`). Một câu quét + một câu chuyển (đổi người làm + `version` + dòng lịch sử `offboard` «Chuyển từ A sang B» trong CÙNG câu),
 * chạy trong giao dịch chung của dịch vụ cho nghỉ việc ⇒ lỗi ở bất kỳ cổng nào sau đó là rollback CẢ việc đã chuyển (đủ hoặc không gì cả).
 * Việc người nghỉ ĐÃ GIAO cho người khác không đổi (vẫn chạy; giao diện hiện «A (đã nghỉ)»). Không chặn: người nhận đã kiểm đang làm ở dịch vụ.
 */
export const workContributor: OffboardContributor = {
  kind: "task",
  async scan(tx, a) {
    const [r] = await withPackRoleInTx(tx, CONTRACTS, a.tenantId, () =>
      tx.execute<{ n: number }>(sql`select count(*)::int as n from contracts.tasks t
        where t.tenant_id = ${a.tenantId}::uuid and t.assignee_id = ${a.leaverId}::uuid and ${OPEN_WORK}`),
    );
    return { count: Number(r?.n ?? 0), blockers: [] };
  },
  async move(tx, a) {
    const [r] = await withPackRoleInTx(tx, CONTRACTS, a.tenantId, () =>
      tx.execute<{ n: number }>(sql`
        with u as (
          update contracts.tasks t set assignee_id = ${a.receiver.id}::uuid, version = t.version + 1, updated_at = now()
          where t.tenant_id = ${a.tenantId}::uuid and t.assignee_id = ${a.leaverId}::uuid and ${OPEN_WORK}
          returning t.id),
        e as (
          insert into contracts.task_events (tenant_id, task_id, actor_id, kind, changes)
          select ${a.tenantId}::uuid, u.id, ${a.actorId}::uuid, 'offboard',
            jsonb_build_array(jsonb_build_object('field', 'assignee', 'from', ${a.leaverId}::text, 'to', ${a.receiver.id}::text)) from u)
        select count(*)::int as n from u`),
    );
    return Number(r?.n ?? 0);
  },
};

/** Thứ tự cố định: bước duyệt, hợp đồng, việc. */
export const OFFBOARD_CONTRIBUTORS: readonly OffboardContributor[] = [
  reviewTasksContributor,
  contractsContributor,
  workContributor,
];
