// CR-197 mục 9: các mục của menu «⋯» mỗi dòng hợp đồng — Xem · Kiểm tra tệp (nếu có) · Xoá (cuối, sau đường ngăn).
import { deleteAction } from "./delete-action";

export type RowMenuEntry =
  | { kind: "view" }
  | { kind: "verify" }
  | { kind: "separator" }
  /** `blocked`: nhiều phiên bản ⇒ vẫn hiện mục, không xoá được, kèm lý do. */
  | { kind: "delete"; blocked: boolean };

export function rowMenuEntries(
  r: { can_delete?: boolean | undefined; versions_count?: number | null | undefined },
  canVerify: boolean,
): RowMenuEntry[] {
  const out: RowMenuEntry[] = [{ kind: "view" }];
  if (canVerify) out.push({ kind: "verify" });
  const del = deleteAction(r);
  if (del !== "hidden")
    out.push({ kind: "separator" }, { kind: "delete", blocked: del === "versions" });
  return out;
}
