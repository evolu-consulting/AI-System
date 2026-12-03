// CR-196 · lát (11) · một dòng việc: ô chọn (chỉ tab «Tôi đã giao», việc chưa Xong) · trạng thái · tên việc · người · hạn. Không gọi API.
import type { Work } from "@ai/contracts/pack-contracts";
import { useTranslation } from "react-i18next";
import { dueView, selectable } from "../lib/work-view";

export function WorkRow(p: {
  w: Work;
  today: string;
  /** `assigned`: hiện người giao; `given`: hiện người làm. */
  who: "assigner" | "assignee";
  checked: boolean | null;
  onToggle: () => void;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const { w } = p;
  const person = p.who === "assigner" ? w.assigner : w.assignee;
  const due = dueView(w, p.today);
  const name = person.left ? t("contracts.workItems.row.left", { name: person.name }) : person.name;
  return (
    <li
      data-testid="work-row"
      className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-rule-soft px-4 py-2.5 first:border-t-0"
    >
      {p.checked !== null &&
        (selectable(w) ? (
          <label className="flex shrink-0 items-center justify-center max-sm:size-11">
            <input
              type="checkbox"
              checked={p.checked}
              onChange={p.onToggle}
              aria-label={t("contracts.workItems.row.select", { title: w.title })}
              className="size-[18px] max-sm:size-6"
            />
          </label>
        ) : (
          <span className="size-[18px] shrink-0 max-sm:size-11" aria-hidden="true" />
        ))}
      <span className="tag shrink-0">{t(`contracts.workItems.status.${w.status}`)}</span>
      <button
        type="button"
        data-testid="work-open"
        onClick={p.onOpen}
        className="min-w-0 flex-1 basis-48 break-words text-left font-semibold text-ink hover:underline max-sm:min-h-11"
      >
        {w.title}
      </button>
      <span className="min-w-0 shrink-0 text-sm">
        <span className="block text-xs text-dim">{t(`contracts.workItems.row.${p.who}`)}</span>
        {name}
      </span>
      <span className="tnum shrink-0 text-sm" data-testid="work-due">
        {due.kind === "late" && (
          <span className="font-semibold text-late">
            {t("contracts.workItems.row.dueLate", { n: due.n })}
          </span>
        )}
        {due.kind === "today" && (
          <span className="font-semibold text-late">{t("contracts.workItems.row.dueToday")}</span>
        )}
        {due.kind === "left" && (
          <span>
            {w.due_date.split("-").reverse().join("/")}{" "}
            <span className="text-xs text-dim">
              {t("contracts.workItems.row.dueLeft", { n: due.n })}
            </span>
          </span>
        )}
        {due.kind === "done" && (
          <span className="text-dim">{w.due_date.split("-").reverse().join("/")}</span>
        )}
      </span>
    </li>
  );
}
