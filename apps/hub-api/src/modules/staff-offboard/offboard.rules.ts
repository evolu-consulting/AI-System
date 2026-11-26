// CR-196 A10 · luật thuần của «Cho nghỉ việc» (BR-NG-1/3/7): ai được làm, người nhận hợp lệ, mục duyệt chuyển được, chữ chuông gộp.
import { reassignBlock } from "../processes/public";

export const BLOCKERS_MAX = 50;

/** Một người đọc từ admin.users + company_roles (một câu, đã lọc đúng công ty). */
export type Person = {
  id: string;
  usable: boolean;
  internal: boolean;
  platform: boolean;
  name: string;
  staffLevel: string | null;
  permLevel: string | null;
  contractsLevel: string | null;
};

export type ActorRole = "platform_admin" | "tenant_admin" | "member";

/** Thứ tự lỗi (cùng `admin.offboard_lock`): không có Nhân viên: Quản trị ⇒ FORBIDDEN · chính mình ⇒ SELF_OFFBOARD · không thấy ⇒ NOT_FOUND ·
 *  người nghỉ có Phân quyền: Quản trị mà người làm không có (không phải platform) ⇒ FORBIDDEN. */
export function leaverBlock(
  actor: { id: string; role: ActorRole; person: Person | undefined },
  leaverId: string,
  leaver: Person | undefined,
): "FORBIDDEN" | "NOT_FOUND" | "SELF_OFFBOARD" | null {
  const staffAdmin = actor.person?.usable === true && actor.person.staffLevel === "admin";
  if (actor.role !== "platform_admin" && !staffAdmin) return "FORBIDDEN";
  if (leaverId === actor.id) return "SELF_OFFBOARD";
  if (!leaver || !leaver.internal || leaver.platform) return "NOT_FOUND";
  // Quyết định 21 (như A9 B2): chỉ Phân quyền: Quản trị / platform cho nghỉ người có Phân quyền: Quản trị.
  const mayPerm = actor.role === "platform_admin" || actor.person?.permLevel === "admin";
  if (leaver.permLevel === "admin" && !mayPerm) return "FORBIDDEN";
  return null;
}

/** BR-NG-3: người nhận đang làm, nội bộ, cùng công ty (đã lọc ở câu đọc), không phải người nghỉ. */
export function receiverOk(leaverId: string, r: Person | undefined): r is Person {
  return r !== undefined && r.usable && r.internal && !r.platform && r.id !== leaverId;
}

/** Người nhận mặc định = quản lý trực tiếp nếu hợp lệ, không thì null. */
export function defaultReceiver(leaverId: string, manager: Person | undefined): string | null {
  return receiverOk(leaverId, manager) ? manager.id : null;
}

/**
 * Bước duyệt đang giữ chuyển được không: cùng luật «Giao cho người khác» (`reassignBlock`, quyền hệ thống) + người nhận phải trong nhóm.
 * `inGroup` null = chưa chọn người nhận (xem trước) ⇒ không xét.
 */
export function reviewMoveBlock(t: {
  kind: string;
  need: string;
  groupId: string | null;
  inGroup: boolean | null;
}): string | null {
  const facts = { status: "open", kind: t.kind, need: t.need, groupId: t.groupId, head: null };
  const block = reassignBlock({ userId: "", role: "platform_admin" }, facts);
  if (block) return block;
  return t.inGroup === false ? "TARGET_NOT_IN_GROUP" : null;
}

/** Một bước duyệt mở có dính người nghỉ: đang giữ (`claimed`), giao đích danh (`named`), chuyển cấp tới (`escalate`). */
export type TaskLink = {
  kind: string;
  need: string;
  groupId: string | null;
  claimed: boolean;
  named: boolean;
  /** Người nghỉ đã bỏ phiếu ở task «mọi người» ⇒ phần đích danh đã xong, không chuyển. */
  voted: boolean;
  escalate: boolean;
  /** null = chưa chọn người nhận (xem trước). */
  inGroup: boolean | null;
  recvNamed: boolean | null;
  recvStarter: boolean | null;
};

/**
 * Chặn (không bao giờ bỏ qua im lặng): người nhận là người gửi ở bước loại người gửi ⇒ RECEIVER_IS_STARTER; đang giữ ⇒ `reviewMoveBlock`;
 * đích danh: duyệt «mọi người» ⇒ ALL_VOTE_TASK (đổi người giữa chừng làm sai phiếu), người nhận đã được giao ⇒ RECEIVER_ALREADY_ASSIGNED.
 * Chuyển cấp tới một người: luôn chuyển được.
 */
export function taskMoveBlock(t: TaskLink): string | null {
  const named = t.named && !t.voted;
  if (t.recvStarter === true && (t.claimed || named)) return "RECEIVER_IS_STARTER";
  if (t.claimed) {
    const b = reviewMoveBlock(t);
    if (b) return b;
  }
  if (named && t.need === "all") return "ALL_VOTE_TASK";
  if (named && t.recvNamed === true) return "RECEIVER_ALREADY_ASSIGNED";
  return null;
}

/** Hợp đồng: người nhận phải dùng được Hợp đồng (mức ≠ Không). */
export function contractsReceiverBlock(contractsLevel: string | null): string | null {
  return contractsLevel === null || contractsLevel === "none" ? "RECEIVER_NO_CONTRACTS" : null;
}

/** Chuông gộp cho người nhận (nghiep-vu «Nhận lại việc vì đồng nghiệp nghỉ»); 0 mục ⇒ null (không báo). */
export function offboardBellTitle(tasks: number, contracts: number, from: string): string | null {
  const parts = [tasks > 0 ? `${tasks} việc` : "", contracts > 0 ? `${contracts} hợp đồng` : ""];
  const what = parts.filter(Boolean).join(" và ");
  return what ? `Bạn nhận lại ${what} từ ${from}`.slice(0, 200) : null;
}

const LOCK_CODES = [
  "FORBIDDEN",
  "NOT_FOUND",
  "SELF_OFFBOARD",
  "RECEIVER_INVALID",
  "LAST_PERM_ADMIN",
  "LAST_STAFF_ADMIN",
] as const;
export type LockCode = (typeof LOCK_CODES)[number];

/** Mã lỗi do `admin.offboard_lock` RAISE (MESSAGE = mã); lỗi khác ⇒ null (ném lại nguyên lỗi). */
export function lockCodeOf(message: string | undefined): LockCode | null {
  return (LOCK_CODES as readonly string[]).includes(message ?? "") ? (message as LockCode) : null;
}

/** Task có phần phải chuyển (đích danh đã bỏ phiếu thì không). */
export const taskHasWork = (
  t: Pick<TaskLink, "claimed" | "named" | "voted" | "escalate">,
): boolean => t.claimed || t.escalate || (t.named && !t.voted);
