// CR-197 · nguồn «Cấp quản lý»: dùng chung truy vấn `/admin/org` với `useDepartments`; signal của ô chọn không được huỷ truy vấn chung.
import { describe, expect, test } from "bun:test";
import type { OrgResponse } from "@ai/contracts/org";
import { QueryClient } from "@tanstack/react-query";
import { orgFullKey } from "~/features/org/api";
import { headsSource } from "./heads";

const ORG: OrgResponse = {
  members: [{ user_id: "a", username: "a", display_name: "An", manager_id: null }],
  departments: [
    {
      group_id: "d",
      key: "d",
      name: "D",
      head_user_id: "a",
      parent_group_id: null,
      member_ids: [],
    },
  ],
};
const mk = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

describe("headsSource", () => {
  test("huỷ signal của ô chọn khi đang tải ⇒ truy vấn chung không bị huỷ và dữ liệu vẫn về cache", async () => {
    const qc = mk();
    let seen: AbortSignal | undefined;
    let release: (o: OrgResponse) => void = () => {};
    const load = (s?: AbortSignal) => {
      seen = s;
      return new Promise<OrgResponse>((r) => {
        release = r;
      });
    };
    const pick = new AbortController();
    const p = headsSource(qc, load)("", 0, pick.signal);
    pick.abort();
    release(ORG);
    const r = await p;
    expect(seen?.aborted).toBe(false);
    expect(qc.getQueryData(orgFullKey)).toEqual(ORG);
    expect(r.items).toEqual([{ id: "a", name: "An" }]);
  });
  test("dữ liệu đã cũ (quá staleTime) ⇒ tải lại, còn mới ⇒ không tải lại", async () => {
    const qc = mk();
    let n = 0;
    const load = async () => {
      n += 1;
      return ORG;
    };
    qc.setQueryData(orgFullKey, ORG, { updatedAt: Date.now() - 60_000 });
    await headsSource(qc, load)("", 0);
    expect(n).toBe(1);
    await headsSource(qc, load)("", 0);
    expect(n).toBe(1);
  });
  test("hai lời gọi cùng lúc ⇒ chỉ tải một lần", async () => {
    const qc = mk();
    let n = 0;
    const load = async () => {
      n += 1;
      return ORG;
    };
    const src = headsSource(qc, load);
    await Promise.all([src("", 0), src("an", 0)]);
    expect(n).toBe(1);
  });
});
