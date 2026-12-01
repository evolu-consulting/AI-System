// CR-197 · sửa bài: nội dung gửi lên. Chỉ gửi `media` / `audience` khi người dùng đổi; KHÔNG BAO GIỜ gửi `mentionUserIds` (R4).
import type { MediaItem, PostAudience, PostView, UpdatePostInput } from "@ai/contracts/community";
import type { draftFromFields } from "./compose";

type Draft = ReturnType<typeof draftFromFields>;
/** Chỉ gửi `media` / `audience` khi đổi; luôn gửi nội dung + trường của loại bài. */
export function buildEditInput(
  p: PostView,
  d: Draft,
  o: { media: MediaItem[] | undefined; audience: PostAudience | undefined },
): UpdatePostInput {
  const fields: Record<string, string | null> =
    p.type === "note" ? {} : { product: d.product, qty: d.qty, area: d.area };
  if (p.type === "sell") fields.price = d.price.trim() === "" ? null : d.price;
  if (p.type === "buy") Object.assign(fields, { neededBy: d.neededBy, budget: d.budget });
  return {
    body: d.body,
    fields,
    ...(p.type !== "note" ? { title: d.product } : {}),
    ...(o.media ? { media: o.media } : {}),
    ...(o.audience ? { audience: o.audience } : {}),
  };
}
