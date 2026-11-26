import { describe, expect, it } from "bun:test";
import {
  contractsReceiverBlock,
  defaultReceiver,
  leaverBlock,
  lockCodeOf,
  offboardBellTitle,
  type Person,
  receiverOk,
  reviewMoveBlock,
  type TaskLink,
  taskHasWork,
  taskMoveBlock,
} from "./offboard.rules";

const p = (id: string, o: Partial<Person> = {}): Person => ({
  id,
  usable: true,
  internal: true,
  platform: false,
  name: id,
  staffLevel: "view",
  permLevel: "none",
  contractsLevel: "write",
  ...o,
});

describe("offboard.rules", () => {
  it("leaverBlock: thứ tự FORBIDDEN → SELF_OFFBOARD → NOT_FOUND; platform được làm", () => {
    const admin = p("a", { staffLevel: "admin" });
    expect(leaverBlock({ id: "a", role: "member", person: p("a") }, "b", p("b"))).toBe("FORBIDDEN");
    expect(leaverBlock({ id: "a", role: "member", person: admin }, "b", undefined)).toBe(
      "NOT_FOUND",
    );
    expect(leaverBlock({ id: "a", role: "member", person: admin }, "a", admin)).toBe(
      "SELF_OFFBOARD",
    );
    expect(leaverBlock({ id: "a", role: "member", person: admin }, "b", p("b"))).toBeNull();
    expect(
      leaverBlock({ id: "z", role: "platform_admin", person: undefined }, "b", p("b")),
    ).toBeNull();
    const permT = p("b", { permLevel: "admin" });
    expect(leaverBlock({ id: "a", role: "member", person: admin }, "b", permT)).toBe("FORBIDDEN");
    const both = p("a", { staffLevel: "admin", permLevel: "admin" });
    expect(leaverBlock({ id: "a", role: "tenant_admin", person: both }, "b", permT)).toBeNull();
    expect(
      leaverBlock({ id: "z", role: "platform_admin", person: undefined }, "b", permT),
    ).toBeNull();
    const lockedAdmin = p("a", { staffLevel: "admin", usable: false });
    expect(leaverBlock({ id: "a", role: "tenant_admin", person: lockedAdmin }, "b", p("b"))).toBe(
      "FORBIDDEN",
    );
  });
  it("receiverOk / defaultReceiver: đang làm, nội bộ, khác người nghỉ", () => {
    expect(receiverOk("l", p("r"))).toBe(true);
    expect(receiverOk("l", p("l"))).toBe(false);
    expect(receiverOk("l", p("r", { usable: false }))).toBe(false);
    expect(receiverOk("l", p("r", { internal: false }))).toBe(false);
    expect(defaultReceiver("l", p("m"))).toBe("m");
    expect(defaultReceiver("l", p("m", { usable: false }))).toBeNull();
    expect(defaultReceiver("l", undefined)).toBeNull();
  });
  it("reviewMoveBlock: việc nhóm duyệt chuyển được; ngoài nhóm / giao đích danh ⇒ chặn", () => {
    const t = { kind: "review", need: "one", groupId: "g", inGroup: true };
    expect(reviewMoveBlock(t)).toBeNull();
    expect(reviewMoveBlock({ ...t, inGroup: null })).toBeNull();
    expect(reviewMoveBlock({ ...t, inGroup: false })).toBe("TARGET_NOT_IN_GROUP");
    expect(reviewMoveBlock({ ...t, kind: "ask" })).toBe("TASK_NOT_CLAIMABLE");
    expect(reviewMoveBlock({ ...t, groupId: null })).toBe("TASK_NOT_CLAIMABLE");
  });
});

describe("offboard.rules · chặn + chữ", () => {
  it("contractsReceiverBlock, offboardBellTitle, lockCodeOf", () => {
    expect(contractsReceiverBlock("none")).toBe("RECEIVER_NO_CONTRACTS");
    expect(contractsReceiverBlock(null)).toBe("RECEIVER_NO_CONTRACTS");
    expect(contractsReceiverBlock("read")).toBeNull();
    expect(offboardBellTitle(4, 2, "Hà")).toBe("Bạn nhận lại 4 việc và 2 hợp đồng từ Hà");
    expect(offboardBellTitle(0, 2, "Hà")).toBe("Bạn nhận lại 2 hợp đồng từ Hà");
    expect(offboardBellTitle(0, 0, "Hà")).toBeNull();
    expect(lockCodeOf("LAST_STAFF_ADMIN")).toBe("LAST_STAFF_ADMIN");
    expect(lockCodeOf("boom")).toBeNull();
  });
  it("taskMoveBlock: đang giữ / đích danh / chuyển cấp; người gửi, duyệt mọi người, đã được giao ⇒ chặn", () => {
    const base: TaskLink = {
      kind: "review",
      need: "one",
      groupId: "g",
      claimed: false,
      named: false,
      voted: false,
      escalate: false,
      inGroup: true,
      recvNamed: false,
      recvStarter: false,
    };
    expect(taskMoveBlock({ ...base, claimed: true })).toBeNull();
    expect(taskMoveBlock({ ...base, claimed: true, inGroup: false })).toBe("TARGET_NOT_IN_GROUP");
    expect(taskMoveBlock({ ...base, named: true, groupId: null, kind: "ask" })).toBeNull();
    expect(taskMoveBlock({ ...base, named: true, need: "all" })).toBe("ALL_VOTE_TASK");
    expect(taskMoveBlock({ ...base, named: true, need: "all", voted: true })).toBeNull();
    expect(taskHasWork({ claimed: false, named: true, voted: true, escalate: false })).toBe(false);
    expect(taskMoveBlock({ ...base, named: true, recvNamed: true })).toBe(
      "RECEIVER_ALREADY_ASSIGNED",
    );
    expect(taskMoveBlock({ ...base, named: true, recvStarter: true })).toBe("RECEIVER_IS_STARTER");
    expect(
      taskMoveBlock({ ...base, escalate: true, recvStarter: true, inGroup: false }),
    ).toBeNull();
  });
});
