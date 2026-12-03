// CR-196 · lát (11) · ô số «Tôi đã giao»: Đang chờ · Trễ hạn · Xong tuần này (máy chủ đếm trên TOÀN BỘ việc của tab, một lần ở trang đầu).
import type { WorkCounts } from "@ai/contracts/pack-contracts";
import { useTranslation } from "react-i18next";

export function WorkStats({ counts }: { counts: WorkCounts }) {
  const { t } = useTranslation();
  const cells = [
    ["waiting", counts.waiting, false],
    ["overdue", counts.overdue, counts.overdue > 0],
    ["doneWeek", counts.done_this_week, false],
  ] as const;
  return (
    <dl className="mb-4 grid grid-cols-3 gap-3 max-sm:gap-2" data-testid="work-stats">
      {cells.map(([k, n, bad]) => (
        <div key={k} className="rounded-lg border border-rule-soft bg-panel px-4 py-3 max-sm:px-3">
          <dd className={`tnum m-0 text-2xl font-semibold ${bad ? "text-late" : "text-ink"}`}>
            {n}
          </dd>
          <dt className="text-sm text-dim">{t(`contracts.workItems.stats.${k}`)}</dt>
        </div>
      ))}
    </dl>
  );
}
