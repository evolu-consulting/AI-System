// CR-199 · cấp quản lý: ứng viên cho một người (loại cấp dưới mọi tầng), gợi ý trưởng phòng của phòng đang chọn, cảnh báo.
import { describe, expect, test } from "bun:test";
import { headCandidates, headIdsOf, managerNotHead, reportsOf, suggestedHead } from "./heads";

const mm = (id: string, mgr: string | null) => ({
  user_id: id,
  username: id,
  display_name: id,
  manager_id: mgr,
});
const dp = (g: string, head: string | null) => ({
  group_id: g,
  key: g,
  name: g,
  head_user_id: head,
  parent_group_id: null,
  member_ids: [],
});
const tree = {
  members: [mm("a", null), mm("b", "a"), mm("c", "b"), mm("d", "c"), mm("x", null), mm("y", "x")],
  departments: [dp("d1", "a"), dp("d2", "b"), dp("d3", "x"), dp("d4", null)],
};
const ids = (l: { id: string }[]) => l.map((h) => h.id);

describe("ứng viên cho một người", () => {
  test("loại chính họ và cấp dưới nhiều tầng", () => {
    expect(ids(headCandidates(tree, "", "a"))).toEqual(["x"]);
    expect(ids(headCandidates(tree, "", "b"))).toEqual(["a", "x"]);
  });
  test("dữ liệu có vòng không treo, vẫn loại cấp dưới", () => {
    const loop = { ...tree, members: [mm("a", "c"), mm("b", "a"), mm("c", "b"), mm("x", null)] };
    expect([...reportsOf(loop.members, "a")].sort()).toEqual(["b", "c"]);
    expect(ids(headCandidates(loop, "", "a"))).toEqual(["x"]);
  });
  test("quản lý cũ không phải trưởng phòng không nằm trong danh sách", () => {
    expect(ids(headCandidates(tree, "", "y"))).toEqual(["a", "b", "x"]);
  });
  test("trưởng phòng được gợi ý đứng đầu", () => {
    expect(ids(headCandidates(tree, "", "y", "b"))).toEqual(["b", "a", "x"]);
  });
});

describe("gợi ý trưởng phòng của phòng đang chọn", () => {
  test("đổi phòng thì gợi ý đổi theo", () => {
    expect(suggestedHead(tree, "d1", "y")?.id).toBe("a");
    expect(suggestedHead(tree, "d3", "y")?.id).toBe("x");
  });
  test("phòng chưa có trưởng phòng hoặc chưa chọn phòng thì không gợi ý", () => {
    expect(suggestedHead(tree, "d4", "y")).toBeNull();
    expect(suggestedHead(tree, "", "y")).toBeNull();
  });
  test("chính người đó là trưởng phòng thì không gợi ý", () => {
    expect(suggestedHead(tree, "d1", "a")).toBeNull();
  });
  test("trưởng phòng là cấp dưới của người đó (sẽ tạo vòng) thì không gợi ý", () => {
    expect(suggestedHead(tree, "d2", "a")).toBeNull();
  });
  test("người mới chưa có id vẫn được gợi ý", () => {
    expect(suggestedHead(tree, "d1")?.id).toBe("a");
  });
});

describe("cảnh báo quản lý không phải trưởng phòng", () => {
  const heads = headIdsOf(tree.departments);
  test("quản lý là trưởng phòng thì không cảnh báo", () => {
    expect(managerNotHead(heads, "a")).toBe(false);
  });
  test("quản lý không phải trưởng phòng thì cảnh báo", () => {
    expect(managerNotHead(heads, "d")).toBe(true);
  });
  test("không có quản lý thì không cảnh báo", () => {
    expect(managerNotHead(heads, null)).toBe(false);
    expect(managerNotHead(heads, undefined)).toBe(false);
  });
  test("org đang tải hoặc lỗi thì không cảnh báo sai", () => {
    expect(managerNotHead(null, "d")).toBe(false);
  });
});
