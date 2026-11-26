// CR-196 A10 · §1.7 · BR-NG-1..7 · «Cho nghỉ việc»: xem trước (đếm + chặn) và thực hiện trong MỘT giao dịch — kiểm khu vực, kiểm người
// nhận, `admin.offboard_lock`, các cổng đóng góp (quét hết rồi mới chuyển), chuông gộp. Lỗi ở bất kỳ bước nào ⇒ rollback, không đổi gì.
// Quyền hệ thống (scope `system` + tenant đích) SAU khi kiểm Nhân viên: Quản trị trong cùng giao dịch (§5.10); hàm DEFINER kiểm lại.
import {
  COMPANY_AREA_ERRORS,
  type OffboardPreview,
  type OffboardRequest,
  type OffboardResult,
} from "@ai/contracts/company";
import type { Tx } from "@ai/db";
import { setHubTenantInTx, withHubScope } from "@ai/db/hub-scope";
import type { AuthUser } from "../../lib/auth.middleware";
import type { Db } from "../../lib/db";
import { AppError } from "../../lib/errors";
import type { OffboardBlocker, OffboardContributor, Receiver } from "./offboard.ports";
import {
  countDelegations,
  enqueueBell,
  type LockArgs,
  LockFailed,
  loadPeople,
  offboardLock,
  type People,
} from "./offboard.repo";
import {
  type ActorRole,
  defaultReceiver,
  leaverBlock,
  offboardBellTitle,
  type Person,
  receiverOk,
} from "./offboard.rules";

const STATUS = { ...COMPANY_AREA_ERRORS, FORBIDDEN: 403, NOT_FOUND: 404 } as const;
type Code = keyof typeof STATUS;
const fail = (code: Code, details?: unknown): AppError =>
  new AppError(code, STATUS[code], code, details);

type Target = { tenantId: string; leaverId: string };

export class StaffOffboardService {
  constructor(
    private readonly db: Db,
    private readonly contributors: readonly OffboardContributor[],
  ) {}

  /** Tenant đích: platform_admin được chọn `?tenant_id`, người khác luôn là công ty của mình. */
  static tenantOf(u: AuthUser, tq: string | undefined): string {
    return u.role === "platform_admin" && tq ? tq : u.tenantId;
  }

  #tx<T>(tenantId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
    return withHubScope(this.db, { kind: "system" }, async (tx) => {
      await setHubTenantInTx(tx, tenantId);
      return fn(tx);
    });
  }

  /** Đọc người + kiểm người làm / người nghỉ (cùng thứ tự lỗi với hàm DEFINER). */
  async #guard(tx: Tx, u: AuthUser, t: Target, receiverId: string | null): Promise<People> {
    const ids = [u.userId, t.leaverId, ...(receiverId ? [receiverId] : [])];
    const people = await loadPeople(tx, { tenantId: t.tenantId, ids, leaverId: t.leaverId });
    const actor = { id: u.userId, role: u.role as ActorRole, person: people.byId.get(u.userId) };
    const code = leaverBlock(actor, t.leaverId, people.byId.get(t.leaverId));
    if (code) throw fail(code);
    return people;
  }

  async preview(u: AuthUser, t: Target): Promise<OffboardPreview> {
    return this.#tx(t.tenantId, async (tx) => {
      const people = await this.#guard(tx, u, t, null);
      const recvId = defaultReceiver(t.leaverId, mgr(people));
      const recv = recvId ? toReceiver(people.byId.get(recvId) as Person) : null;
      const items = [];
      for (const c of this.contributors) {
        const s = await c.scan(tx, { ...t, receiver: recv });
        items.push({ kind: c.kind, count: s.count, blockers: s.blockers.length });
      }
      const delegations = await countDelegations(tx, t);
      return { user_id: t.leaverId, default_receiver_id: recvId, items, delegations };
    });
  }

  /**
   * Thứ tự: kiểm người làm/người nghỉ/người nhận → quét mọi cổng (có chặn ⇒ 422, chưa ghi gì) → chuyển theo tập → `offboard_lock`
   * CUỐI (khoá tenant → người nghỉ → người nhận FOR SHARE, kiểm lại, khoá tài khoản, audit kèm số đã chuyển). Lỗi ở lock ⇒ rollback cả
   * phần đã chuyển. Khoá tenant sau ghi hàng HĐ/bước duyệt: admin-api không khoá các hàng đó ⇒ không có vòng chờ (§5 «Quyết định»).
   */
  async execute(
    u: AuthUser,
    t: Target,
    b: OffboardRequest,
    reason?: string,
  ): Promise<OffboardResult> {
    return this.#tx(t.tenantId, async (tx) => {
      const people = await this.#guard(tx, u, t, b.receiver_id);
      const r = people.byId.get(b.receiver_id);
      if (!receiverOk(t.leaverId, r)) throw fail("RECEIVER_INVALID");
      const receiver = toReceiver(r);
      const blockers: OffboardBlocker[] = [];
      for (const c of this.contributors)
        blockers.push(...(await c.scan(tx, { ...t, receiver })).blockers);
      if (blockers.length > 0) throw fail("OFFBOARD_BLOCKED", { blockers });
      const moved = [];
      for (const c of this.contributors)
        moved.push({
          kind: c.kind,
          count: await c.move(tx, { ...t, receiver, actorId: u.userId }),
        });
      await lockOrFail(tx, { ...t, actorId: u.userId, receiverId: receiver.id, reason, moved });
      await this.#bell(tx, moved, receiver.id, people.byId.get(t.leaverId) as Person);
      return { user_id: t.leaverId, receiver_id: receiver.id, moved };
    });
  }

  async #bell(tx: Tx, moved: OffboardResult["moved"], receiverId: string, leaver: Person) {
    const n = (k: string) => moved.filter((m) => m.kind === k).reduce((s, m) => s + m.count, 0);
    const contracts = n("contract");
    const title = offboardBellTitle(n("review_step") + n("task"), contracts, leaver.name);
    if (title) await enqueueBell(tx, { receiverId, leaverId: leaver.id, title });
  }
}

const mgr = (p: People): Person | undefined => (p.managerId ? p.byId.get(p.managerId) : undefined);
const toReceiver = (p: Person): Receiver => ({ id: p.id, contractsLevel: p.contractsLevel });

async function lockOrFail(tx: Tx, a: LockArgs): Promise<void> {
  try {
    await offboardLock(tx, a);
  } catch (e) {
    if (e instanceof LockFailed) throw fail(e.code);
    throw e;
  }
}
