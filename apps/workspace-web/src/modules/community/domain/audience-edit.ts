// CR-197 · sửa «Ai thấy bài»: hàm thuần (không gọi API, không so danh sách đối tác — chỉ tải 50).
import type { PostAudience } from "@ai/contracts/community";

const sameSet = (x: readonly string[], y: readonly string[]): boolean =>
  x.length === y.length && new Set([...x, ...y]).size === new Set(x).size;
const hasAll = (big: readonly string[], small: readonly string[]): boolean =>
  small.every((s) => big.includes(s));

/** Hai cấu hình «Ai thấy bài» như nhau (bỏ qua thứ tự id). */
export function sameAudience(a: PostAudience, b: PostAudience): boolean {
  return (
    a.mode === b.mode &&
    sameSet(a.cats, b.cats) &&
    sameSet(a.companies, b.companies) &&
    sameSet(a.tenants, b.tenants)
  );
}

/** R3: hỏi xác nhận trước khi lưu, trừ khi chắc chắn không bỏ công ty nào: không đổi · mức cũ «Chỉ nội bộ» · mức mới «Tất cả» ·
 *  «Chọn công ty» chỉ thêm (cả công ty đối tác và công ty kết nối đều chứa tập cũ). */
export function needsNarrowConfirm(old: PostAudience, next: PostAudience): boolean {
  if (sameAudience(old, next)) return false;
  if (old.mode === "internal" || next.mode === "all") return false;
  if (old.mode === "companies" && next.mode === "companies")
    return !(hasAll(next.companies, old.companies) && hasAll(next.tenants, old.tenants));
  return true;
}
