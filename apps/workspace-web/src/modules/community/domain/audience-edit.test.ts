// CR-197 · R3 · sửa «Ai thấy bài»: so sánh người xem (bỏ qua thứ tự) + khi nào phải hỏi xác nhận (hàm thuần theo cấu hình).
import { describe, expect, test } from "bun:test";
import type { PostAudience } from "@ai/contracts/community";
import { needsNarrowConfirm, sameAudience } from "./audience-edit";

const a = (mode: PostAudience["mode"], o: Partial<PostAudience> = {}): PostAudience => ({
  mode,
  cats: [],
  companies: [],
  tenants: [],
  ...o,
});

describe("sameAudience", () => {
  test("bỏ qua thứ tự id", () => {
    expect(
      sameAudience(
        a("companies", { companies: ["x", "y"], tenants: ["t1", "t2"] }),
        a("companies", { companies: ["y", "x"], tenants: ["t2", "t1"] }),
      ),
    ).toBe(true);
  });
  test("khác chế độ hoặc khác tập ⇒ khác", () => {
    expect(sameAudience(a("all"), a("internal"))).toBe(false);
    expect(
      sameAudience(a("companies", { companies: ["x"] }), a("companies", { companies: ["y"] })),
    ).toBe(false);
    expect(sameAudience(a("cats", { cats: ["c1"] }), a("cats", { cats: ["c1", "c2"] }))).toBe(
      false,
    );
    expect(sameAudience(a("companies", { tenants: ["t"] }), a("companies"))).toBe(false);
  });
});

describe("needsNarrowConfirm", () => {
  test("không đổi ⇒ không hỏi", () => {
    expect(needsNarrowConfirm(a("suppliers"), a("suppliers"))).toBe(false);
    expect(
      needsNarrowConfirm(a("cats", { cats: ["a", "b"] }), a("cats", { cats: ["b", "a"] })),
    ).toBe(false);
  });
  test("mức cũ «Chỉ nội bộ» ⇒ không hỏi", () => {
    for (const m of ["all", "suppliers", "buyers", "companies", "cats"] as const)
      expect(needsNarrowConfirm(a("internal"), a(m, { companies: ["x"] }))).toBe(false);
  });
  test("mức mới «Tất cả đối tác» ⇒ không hỏi", () => {
    for (const m of ["internal", "suppliers", "buyers", "companies", "cats"] as const)
      expect(needsNarrowConfirm(a(m, { companies: ["x"] }), a("all"))).toBe(false);
  });
  test("thu hẹp từ «Tất cả» hoặc đổi sang «Chỉ nội bộ» ⇒ hỏi", () => {
    expect(needsNarrowConfirm(a("all"), a("suppliers"))).toBe(true);
    expect(needsNarrowConfirm(a("all"), a("internal"))).toBe(true);
    expect(needsNarrowConfirm(a("suppliers"), a("internal"))).toBe(true);
  });
  test("đổi ngang nhà cung cấp ⇄ khách hàng ⇒ hỏi (không so danh sách đối tác)", () => {
    expect(needsNarrowConfirm(a("suppliers"), a("buyers"))).toBe(true);
    expect(needsNarrowConfirm(a("buyers"), a("suppliers"))).toBe(true);
  });
  test("bài cũ mức theo nhóm hàng đổi sang mức khác (trừ «Tất cả») ⇒ hỏi", () => {
    expect(needsNarrowConfirm(a("cats"), a("suppliers"))).toBe(true);
    expect(needsNarrowConfirm(a("cats", { cats: ["a"] }), a("cats", { cats: ["b"] }))).toBe(true);
    expect(needsNarrowConfirm(a("cats"), a("companies", { companies: ["x"] }))).toBe(true);
  });
});

describe("needsNarrowConfirm · «Chọn công ty»", () => {
  test("công ty → công ty: chỉ thêm (cả companies và tenants chứa tập cũ) ⇒ không hỏi", () => {
    const old = a("companies", { companies: ["x"], tenants: ["t1"] });
    expect(
      needsNarrowConfirm(old, a("companies", { companies: ["x", "y"], tenants: ["t1", "t2"] })),
    ).toBe(false);
    expect(
      needsNarrowConfirm(old, a("companies", { companies: ["x"], tenants: ["t1", "t2"] })),
    ).toBe(false);
  });
  test("công ty → công ty: bỏ một công ty trong cộng đồng hoặc công ty kết nối ⇒ hỏi", () => {
    const old = a("companies", { companies: ["x", "y"], tenants: ["t1", "t2"] });
    expect(
      needsNarrowConfirm(old, a("companies", { companies: ["x"], tenants: ["t1", "t2"] })),
    ).toBe(true);
    expect(
      needsNarrowConfirm(old, a("companies", { companies: ["x", "y"], tenants: ["t1"] })),
    ).toBe(true);
    expect(
      needsNarrowConfirm(old, a("companies", { companies: ["x", "z"], tenants: ["t1", "t2"] })),
    ).toBe(true);
  });
  test("công ty → mức khác (trừ «Tất cả») ⇒ hỏi; mức khác → công ty ⇒ hỏi", () => {
    expect(needsNarrowConfirm(a("companies", { companies: ["x"] }), a("suppliers"))).toBe(true);
    expect(needsNarrowConfirm(a("suppliers"), a("companies", { companies: ["x"] }))).toBe(true);
    expect(needsNarrowConfirm(a("buyers"), a("companies", { tenants: ["t"] }))).toBe(true);
  });
});
