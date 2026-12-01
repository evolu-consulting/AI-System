// CR-197 · luật an toàn khi sửa bài (hàm thuần): gửi «Ai thấy bài» khi nào, hỏi gì; khi nào được dùng bản đang xem làm bản gốc.
import type { PostAudience } from "@ai/contracts/community";
import { needsNarrowConfirm, sameAudience } from "./audience-edit";

export type AudienceSend = {
  send: PostAudience | undefined;
  confirm: "none" | "narrow" | "concurrent";
};

/** `snap` = bản chụp lúc mở form · `latest` = giá trị mới nhất trong dữ liệu bài · `current` = lựa chọn đang hiện trong form.
 *  Không đụng ô (current = snap) ⇒ KHÔNG gửi, dù `latest` đã đổi (tránh ghi đè «Chỉ nội bộ» của đồng nghiệp bằng giá trị cũ).
 *  Đã đụng ô mà `latest` khác `snap` ⇒ luôn hỏi «người khác vừa đổi», rồi mới cho lưu đè. */
export function audienceToSend(i: {
  snap: PostAudience;
  latest: PostAudience;
  current: PostAudience;
}): AudienceSend {
  const none: AudienceSend = { send: undefined, confirm: "none" };
  if (sameAudience(i.snap, i.current) || sameAudience(i.latest, i.current)) return none;
  if (!sameAudience(i.snap, i.latest)) return { send: i.current, confirm: "concurrent" };
  return { send: i.current, confirm: needsNarrowConfirm(i.latest, i.current) ? "narrow" : "none" };
}

const statusOf = (e: unknown): number | undefined =>
  typeof e === "object" && e !== null && "status" in e && typeof e.status === "number"
    ? e.status
    : undefined;

/** Tải bản gốc (`GET /posts/:id/source`) lỗi. Chỉ chủ quản sửa bài của công ty mình nhận 404 (không phải người đăng) mới được dùng
 *  bản đang xem: người xem chủ quản luôn nhận bản gốc (`post.sql.ts:91-93`), `source` chỉ trả cho người đăng (`post.service.ts:345`).
 *  Mọi lỗi khác, và mọi lỗi của đối tác (bản đang xem là bản đã che) ⇒ chặn lưu. */
export function sourceFallback(
  err: unknown,
  ctx: { isHost: boolean; authorSide: "host" | "partner"; source: "own" | "connected" | undefined },
): "usePost" | "blocked" {
  const own = ctx.isHost && ctx.authorSide === "host" && ctx.source !== "connected";
  return own && statusOf(err) === 404 ? "usePost" : "blocked";
}
