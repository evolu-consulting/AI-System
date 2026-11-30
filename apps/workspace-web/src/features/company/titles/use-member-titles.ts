// CR-196 A15 · đặt chức danh chính + kiêm nhiệm của một người (dùng cho TitleCell và ExtrasDialog).
import type { PersonTitlesSet } from "@ai/contracts/company";
import { toast } from "@ai/web-kit/ui/toast";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { setMemberTitles } from "./api";
import { titleErrorKey } from "./titles-logic";

export function useSetMemberTitles(userId: string, personName: string, onChanged: () => void) {
  const { t } = useTranslation();
  return useMutation({
    meta: { ownConflict: true },
    mutationFn: (body: PersonTitlesSet) => setMemberTitles(userId, body),
    onSuccess: () => {
      toast.success(t("company.staff.toast.titleChanged", { name: personName }));
      onChanged();
    },
    onError: (e) => {
      const m = titleErrorKey(e);
      toast.error(t(m.key, m.values));
      onChanged();
    },
  });
}
