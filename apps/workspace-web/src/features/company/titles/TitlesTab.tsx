// CR-196 A15 · tab «Chức danh»: bảng (máy tính) / danh sách thẻ (điện thoại), thêm · sửa · xoá. Chỉ Nhân viên: Quản trị thấy nút (máy chủ kiểm lại).
import type { JobTitle } from "@ai/contracts/company";
import { Button } from "@ai/web-kit/ui/kit/button";
import { ICONS } from "@ai/web-kit/ui/kit/icons";
import { Skeleton } from "@ai/web-kit/ui/kit/skeleton";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { showViewOnly } from "../lib/company-levels";
import { useCompanyLevels } from "../lib/use-company-levels";
import { DeleteTitleDialog } from "./DeleteTitleDialog";
import { TitleDialog } from "./TitleDialog";
import { TitleRows } from "./TitleRows";
import { useReloadTitles, useSuggestRoles, useTitles } from "./use-titles";

export function TitlesTab() {
  const { t } = useTranslation();
  const { canStaffAdmin, loading } = useCompanyLevels();
  const q = useTitles();
  const roles = useSuggestRoles();
  const reload = useReloadTitles();
  const [form, setForm] = useState<{ editing: JobTitle | null } | null>(null);
  const [del, setDel] = useState<JobTitle | null>(null);
  const items = q.data?.items ?? [];
  const Add = ICONS.add;

  return (
    <div data-testid="company-titles-tab" className="flex flex-col gap-4">
      {canStaffAdmin ? (
        <div className="flex justify-end">
          <Button onClick={() => setForm({ editing: null })}>
            <Add aria-hidden="true" className="size-4" />
            {t("company.titles.add")}
          </Button>
        </div>
      ) : showViewOnly(canStaffAdmin, loading) ? (
        <p className="text-sm text-muted-foreground">{t("company.common.viewOnly")}</p>
      ) : null}
      {q.isPending ? (
        <Skeleton className="h-40 w-full" />
      ) : q.isError ? (
        <div role="alert" className="flex items-center gap-3 text-sm">
          {t("company.common.loadError")}
          <Button size="sm" variant="quiet" onClick={() => q.refetch()}>
            {t("company.common.retry")}
          </Button>
        </div>
      ) : items.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          {t(canStaffAdmin ? "company.titles.empty" : "company.titles.emptyView")}
        </p>
      ) : (
        <TitleRows
          items={items}
          roles={roles}
          canEdit={canStaffAdmin}
          onEdit={(x) => setForm({ editing: x })}
          onDelete={setDel}
        />
      )}
      <TitleDialog
        open={form !== null}
        onOpenChange={(o) => !o && setForm(null)}
        editing={form?.editing ?? null}
        roles={roles}
        onChanged={reload}
      />
      <DeleteTitleDialog target={del} all={items} onClose={() => setDel(null)} onChanged={reload} />
    </div>
  );
}
