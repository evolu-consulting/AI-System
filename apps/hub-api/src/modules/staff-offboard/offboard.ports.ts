// CR-196 A10 · §1.7 · cổng đóng góp của «Cho nghỉ việc»: mỗi loại mục (hợp đồng, bước duyệt; đợt B thêm Việc) tự đếm, tự báo chặn và
// tự chuyển THEO TẬP trong giao dịch chung. Service gọi `scan` của mọi cổng trước; có chặn ⇒ ném (rollback cả giao dịch), không ⇒ `move`.
import type { OffboardItemKind } from "@ai/contracts/company";
import type { Tx } from "@ai/db";

export type OffboardBlocker = { kind: OffboardItemKind; ref_id: string; reason: string };

/** Người nhận đã kiểm hợp lệ. `contractsLevel` null = không có nhóm quyền. */
export type Receiver = { id: string; contractsLevel: string | null };

export type ScanArgs = { tenantId: string; leaverId: string; receiver: Receiver | null };
export type MoveArgs = { tenantId: string; leaverId: string; receiver: Receiver; actorId: string };

/** Kết quả quét: tổng số mục + danh sách chặn (≤ BLOCKERS_MAX mỗi loại). */
export type ScanResult = { count: number; blockers: OffboardBlocker[] };

export interface OffboardContributor {
  readonly kind: OffboardItemKind;
  /** Số câu SQL cố định, không phụ thuộc số mục. `receiver` null (xem trước chưa chọn) ⇒ chỉ chặn không phụ thuộc người nhận. */
  scan(tx: Tx, a: ScanArgs): Promise<ScanResult>;
  /** Chỉ gọi khi mọi cổng không có chặn. Trả số mục đã chuyển. Số câu cố định. */
  move(tx: Tx, a: MoveArgs): Promise<number>;
}
