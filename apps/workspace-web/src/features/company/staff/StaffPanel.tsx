// CR-197 mục 3 · khung bảng nhân viên: MỘT vùng cuộn (dọc + ngang) cho máy tính, tiêu đề dính; phân trang nằm ngoài vùng cuộn.
// Điện thoại: không có vùng cuộn riêng (thẻ, cuộn cả trang). Đổi `resetKey` (trang, lọc, từ khoá) ⇒ chỉ cuộn về đầu, KHÔNG dựng lại bảng (dựng lại làm mất hộp xác nhận/ô chọn đang mở);
// tải lại sau khi sửa một dòng không đổi `resetKey` ⇒ giữ vị trí cuộn.
import type { StaffListResponse, StaffRow } from "@ai/contracts/company";
import { Button } from "@ai/web-kit/ui/kit/button";
import { Skeleton } from "@ai/web-kit/ui/kit/skeleton";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Pager, type PagerState } from "~/features/table";
import type { CellCtx } from "./StaffCells";
import { StaffList } from "./StaffList";
import type { MenuAction } from "./staff.lib";

type Props = {
  state: "pending" | "error" | "success";
  data: StaffListResponse | undefined;
  onRetry: () => void;
  ctx: CellCtx;
  showEmail: boolean;
  mobile: boolean;
  filtered: boolean;
  resetKey: string;
  pager: PagerState;
  onAction: (a: MenuAction, row: StaffRow) => void;
};

// Cao tối đa = màn hình trừ phần đầu trang (thanh trên, tab, chip, bộ lọc, phân trang, lề đáy); sàn 15rem (max-h) để cửa sổ thấp vẫn dùng được; KHÔNG đặt min-h: ít dòng, trống hay lỗi thì khung vừa nội dung.
const SCROLL =
  "max-h-[max(15rem,calc(100dvh-27rem))] overflow-auto overscroll-contain [scrollbar-gutter:stable] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";

export function StaffPanel(p: Props) {
  const { t } = useTranslation();
  const rows = p.data?.items ?? [];
  const box = useRef<HTMLDivElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: chỉ cuộn về đầu khi trang, lọc hoặc từ khoá đổi
  useEffect(() => {
    box.current?.scrollTo({ top: 0 });
  }, [p.resetKey]);
  const scrollProps = p.mobile
    ? {}
    : {
        tabIndex: 0,
        role: "region",
        "aria-label": t("company.staff.tableRegion"),
      };
  return (
    <div className="overflow-hidden rounded-lg border border-rule bg-panel">
      <div
        ref={box}
        data-testid="staff-scroll"
        className={p.mobile ? "max-sm:overflow-x-hidden" : SCROLL}
        {...scrollProps}
      >
        {p.state === "pending" && (
          <Skeleton className="m-3 h-24" aria-label={t("company.common.loading")} />
        )}
        {p.state === "error" && (
          <div className="flex items-center gap-3 p-4" role="alert">
            <span>{t("company.common.loadError")}</span>
            <Button variant="outline" size="sm" onClick={p.onRetry}>
              {t("company.common.retry")}
            </Button>
          </div>
        )}
        {p.state === "success" && rows.length > 0 && (
          <StaffList
            rows={rows}
            ctx={p.ctx}
            showEmail={p.showEmail}
            mobile={p.mobile}
            onAction={p.onAction}
          />
        )}
        {p.state === "success" && rows.length === 0 && (
          <p className="m-0 px-3 py-4 text-body text-dim">
            {p.filtered ? t("company.staff.emptyFiltered") : t("company.staff.empty")}
          </p>
        )}
      </div>
      <Pager t={p.pager} />
    </div>
  );
}
