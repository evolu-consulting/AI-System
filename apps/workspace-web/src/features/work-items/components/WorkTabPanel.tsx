// CR-196 · lát (11) · nội dung tab «Việc được giao» / «Tôi đã giao»: ô số (chỉ «Tôi đã giao») · lọc · danh sách 20 việc/lần · «Tải thêm» · chọn nhiều ⇒ Nhắc.
import type { WorkTab } from "@ai/contracts/pack-contracts";
import { Button } from "@ai/web-kit/ui/kit/button";
import { toast } from "@ai/web-kit/ui/toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Panel } from "~/components/shared/layout";
import { Skeleton } from "~/components/ui/skeleton";
import { OptionSelect } from "~/shared/ui/OptionSelect";
import { remindWorks, type WorkFilter, workKeys } from "../api";
import { pruneSelection, toggle } from "../lib/work-view";
import { useAssignees, useWorkList } from "../use-work";
import { WorkRow } from "./WorkRow";
import { WorkStats } from "./WorkStats";

const CHIPS = ["all", "todo", "doing", "done", "overdue"] as const;
type Chip = (typeof CHIPS)[number];
const filterOf = (c: Chip, who: string): WorkFilter => ({
  ...(c === "todo" || c === "doing" || c === "done" ? { status: c } : {}),
  ...(c === "overdue" ? { overdue: true } : {}),
  ...(who ? { assignee_id: who } : {}),
});

export function WorkTabPanel({ tab, onOpen }: { tab: WorkTab; onOpen: (id: string) => void }) {
  const { t } = useTranslation();
  // «Tôi đã giao», «Việc của phòng», «Việc cả công ty»: có ô số, lọc người làm, tick nhiều việc ⇒ Nhắc. «Việc được giao»: chỉ danh sách.
  const given = tab !== "assigned";
  const [chip, setChip] = useState<Chip>("all");
  const [who, setWho] = useState("");
  const [sel, setSel] = useState<ReadonlySet<string>>(new Set());
  const { q, rows, counts, today } = useWorkList(tab, filterOf(chip, who));
  const people = useAssignees(given);
  const qc = useQueryClient();
  const picked = pruneSelection(sel, rows);
  const remind = useMutation({
    mutationFn: () => remindWorks([...picked]),
    onSuccess: (r) => {
      const k = r.reminded === 0 ? "none" : r.skipped.length > 0 ? "doneSkipped" : "done";
      const text = t(`contracts.workItems.bulk.${k}`, { n: r.reminded, skipped: r.skipped.length });
      if (r.reminded === 0) toast.error(text);
      else toast.success(text);
      setSel(new Set());
      qc.invalidateQueries({ queryKey: workKeys.all });
    },
    onError: () => toast.error(t("contracts.workItems.bulk.error")),
  });
  return (
    <div data-testid={`work-tab-${tab}`}>
      {given && counts && <WorkStats counts={counts} />}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <fieldset className="m-0 flex min-w-0 flex-wrap gap-2 border-0 p-0">
          <legend className="sr-only">{t("contracts.workItems.filter.label")}</legend>
          {CHIPS.map((c) => (
            <button
              key={c}
              type="button"
              className="chip"
              aria-pressed={chip === c}
              onClick={() => setChip(c)}
            >
              {t(`contracts.workItems.filter.${c}`)}
            </button>
          ))}
        </fieldset>
        {given && (
          <OptionSelect
            value={who}
            onValueChange={setWho}
            aria-label={t("contracts.workItems.filter.who")}
          >
            <option value="">{t("contracts.workItems.filter.whoAll")}</option>
            {(people.data?.items ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </OptionSelect>
        )}
      </div>
      {picked.size > 0 && (
        <div
          role="status"
          className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-rule-soft bg-sunk px-4 py-2.5"
        >
          <b className="mr-auto">{t("contracts.workItems.bulk.selected", { n: picked.size })}</b>
          <Button size="sm" variant="quiet" onClick={() => setSel(new Set())}>
            {t("contracts.workItems.bulk.clear")}
          </Button>
          <Button
            size="sm"
            variant="primary"
            busy={remind.isPending}
            onClick={() => remind.mutate()}
          >
            {t("contracts.workItems.bulk.remind", { n: picked.size })}
          </Button>
        </div>
      )}
      {q.isPending ? (
        <Skeleton className="h-24 w-full" />
      ) : q.isError ? (
        <p role="alert" className="text-sm text-late">
          {t("contracts.workItems.loadError")}
        </p>
      ) : (
        <Panel>
          {rows.length === 0 ? (
            <p className="m-0 px-6 py-10 text-center font-semibold" data-testid="work-empty">
              {t("contracts.workItems.empty")}
            </p>
          ) : (
            <ul className="m-0 list-none p-0">
              {rows.map((w) => (
                <WorkRow
                  key={w.id}
                  w={w}
                  today={today}
                  who={given ? "assignee" : "assigner"}
                  onOpen={() => onOpen(w.id)}
                  checked={given ? picked.has(w.id) : null}
                  onToggle={() => setSel(toggle(picked, w.id))}
                />
              ))}
            </ul>
          )}
          {q.hasNextPage && (
            <div className="border-t border-rule-soft p-3 text-center">
              <Button variant="quiet" busy={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>
                {t("contracts.workItems.more")}
              </Button>
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}
