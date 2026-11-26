// CR-196 A15 · hộp «Kiêm nhiệm»: tick tối đa 5 chức danh, không gồm chức danh chính (BR-CD-2).
import type { JobTitle } from "@ai/contracts/company";
import { TITLES_EXTRAS_MAX } from "@ai/contracts/company";
import { Button } from "@ai/web-kit/ui/kit/button";
import { Checkbox } from "@ai/web-kit/ui/kit/checkbox";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ai/web-kit/ui/kit/dialog";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { extraOptions, extrasFull, toggleExtra } from "./titles-logic";
import { useSetMemberTitles } from "./use-member-titles";

export function ExtrasDialog(p: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  userId: string;
  personName: string;
  primary: JobTitle;
  extras: readonly string[];
  titles: readonly JobTitle[];
  onChanged: () => void;
}) {
  const { t } = useTranslation();
  const [picked, setPicked] = useState<string[]>([]);
  useEffect(() => {
    if (p.open) setPicked([...p.extras]);
  }, [p.open, p.extras]);
  const set = useSetMemberTitles(p.userId, p.personName, () => {
    p.onChanged();
    p.onOpenChange(false);
  });
  const full = extrasFull(picked);

  return (
    <Dialog open={p.open} onOpenChange={p.onOpenChange}>
      <DialogContent closeLabel={t("company.common.close")}>
        <DialogHeader>
          <DialogTitle>{t("company.staff.extras.title")}</DialogTitle>
          <DialogDescription>
            <span className="block">
              {t("company.staff.extras.primary", { name: p.primary.name })}
            </span>
            <span className="block">
              {t("company.staff.extras.hint", { max: TITLES_EXTRAS_MAX })}
            </span>
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <ul className="flex flex-col gap-1" data-testid="extras-list">
            {extraOptions(p.titles, p.primary.id).map((x) => {
              const on = picked.includes(x.id);
              return (
                <li key={x.id}>
                  <label
                    htmlFor={`extra-${x.id}`}
                    className="flex min-h-11 cursor-pointer items-center gap-3 text-sm"
                  >
                    <Checkbox
                      id={`extra-${x.id}`}
                      checked={on}
                      disabled={full && !on}
                      onCheckedChange={() => setPicked((c) => toggleExtra(c, x.id))}
                    />
                    {x.name}
                  </label>
                </li>
              );
            })}
          </ul>
        </DialogBody>
        <DialogFooter>
          <Button variant="quiet" onClick={() => p.onOpenChange(false)}>
            {t("company.common.cancel")}
          </Button>
          <Button
            disabled={set.isPending}
            onClick={() => set.mutate({ primary: p.primary.id, extras: picked })}
          >
            {t("company.common.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
