// CR-197 · cấp quản lý chỉ gồm trưởng phòng (BR-189-5): lọc từ dữ liệu `/admin/org` đã có, bỏ trùng, tìm không dấu, loại người đang chuyển.
import { describe, expect, test } from "bun:test";
import { headCandidates } from "./heads";

const m = (id: string, name: string, username = id) => ({
  user_id: id,
  username,
  display_name: name,
  manager_id: null,
});
const dep = (g: string, head: string | null) => ({
  group_id: g,
  key: g,
  name: g,
  head_user_id: head,
  parent_group_id: null,
  member_ids: [],
});
const org = {
  members: [m("a", "Đặng Văn Ánh", "anh.dang"), m("b", "Bùi Thu"), m("c", "Cao Minh")],
  departments: [dep("d1", "a"), dep("d2", "a"), dep("d3", "b"), dep("d4", null)],
};

describe("headCandidates", () => {
  test("chỉ trưởng phòng, mỗi người một lần (trưởng nhiều phòng không lặp)", () => {
    expect(headCandidates(org, "").map((x) => x.id)).toEqual(["a", "b"]);
  });
  test("tìm được khi gõ không dấu (tên và tên đăng nhập)", () => {
    expect(headCandidates(org, "dang van anh").map((x) => x.id)).toEqual(["a"]);
    expect(headCandidates(org, "ANH.D").map((x) => x.id)).toEqual(["a"]);
    expect(headCandidates(org, "zzz")).toEqual([]);
  });
  test("loại chính người đang được chuyển phòng", () => {
    expect(headCandidates(org, "", "a").map((x) => x.id)).toEqual(["b"]);
  });
  test("trưởng phòng không có trong danh sách thành viên ⇒ bỏ qua", () => {
    expect(headCandidates({ ...org, departments: [dep("d9", "ghost")] }, "")).toEqual([]);
  });
});
