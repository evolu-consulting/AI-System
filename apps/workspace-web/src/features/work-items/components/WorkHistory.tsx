// CR-196 · lát (12) · «Lịch sử thay đổi» của việc: ai · lúc nào · cũ → mới (task_events, không xoá). Trình bày thuần.
import type { WorkEvent } from "@ai/contracts/pack-contracts";
import { useTranslation } from "react-i18next";
import { eventViews } from "../lib/work-detail";

export function WorkHistory({ events }: { events: readonly WorkEvent[] }) {
  const { t } = useTranslation();
  const rows = eventViews(events, t);
  return (
    <section aria-labelledby="wk-history">
      <h3 id="wk-history" className="m-0 text-sm font-semibold">
        {t("contracts.workItems.history.title")}
      </h3>
      <ul className="m-0 mt-2 flex list-none flex-col gap-2 p-0" data-testid="work-history">
        {rows.map((e) => (
          <li key={e.id} className="flex gap-3 text-sm" data-testid="work-event">
            <time className="tnum w-24 shrink-0 text-xs text-dim">{e.at}</time>
            <span className="min-w-0 break-words">
              {e.head}
              {e.lines.map((l) => (
                <span key={l} className="block text-dim">
                  {l}
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
