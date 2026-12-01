// CR-197 · nội dung PATCH khi sửa bài: media / audience chỉ có khi đổi; không có mentionUserIds.
import { describe, expect, test } from "bun:test";
import type { PostAudience, PostView } from "@ai/contracts/community";
import { buildEditInput } from "./edit-input";

const post = (type: PostView["type"]) =>
  ({ type, body: "b", fields: {}, cats: [] }) as unknown as PostView;
const draft = (o: object) =>
  ({
    body: "b",
    product: "",
    qty: "",
    area: "",
    price: "",
    neededBy: "",
    budget: "",
    ...o,
  }) as never;
const aud: PostAudience = { mode: "internal", cats: [], companies: [], tenants: [] };

describe("buildEditInput", () => {
  test("không đổi media và audience ⇒ không có hai khoá đó, không có mentionUserIds", () => {
    const p = post("note");
    const out = buildEditInput(p, draft({}), {
      media: undefined,
      audience: undefined,
    });
    expect(Object.keys(out).sort()).toEqual(["body", "fields"]);
  });
  test("có đổi ⇒ gửi media và audience", () => {
    const p = post("sell");
    const d = draft({ product: "Gạo" });
    const out = buildEditInput(p, d, { media: [], audience: aud });
    expect(out.media).toEqual([]);
    expect(out.audience).toEqual(aud);
    expect(out.title).toBe("Gạo");
    expect("mentionUserIds" in out).toBe(false);
  });
});
