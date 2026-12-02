// CR-196 · lát (9) · BR-NG-2: lịch sử khi chuyển việc dở sang người nhận lúc cho nghỉ việc. Giữ nguyên trạng thái và hạn; chỉ đổi người làm.
import type { WorkEventDraft } from "./work.types";

/** «Chuyển từ A sang B (nghỉ việc)»: một dòng `offboard` có thay đổi người làm; trạng thái và hạn KHÔNG đổi nên không có dòng. */
export const offboardTransferEvent = (fromUserId: string, toUserId: string): WorkEventDraft => ({
  kind: "offboard",
  changes: [{ field: "assignee", from: fromUserId, to: toUserId }],
});
