// CR-196 A15 · ô «Chức danh» của bảng nhân viên: chọn chức danh chính (kèm «Thêm chức danh mới…»), dòng «Kiêm …», nút «Kiêm nhiệm».
// Chỉ người có Nhân viên: Quản trị sửa được; còn lại chỉ đọc chữ.
import type { CompanyRole, JobTitle } from "@ai/contracts/company";
import { Button } from "@ai/web-kit/ui/kit/button";
import { ICONS } from "@ai/web-kit/ui/kit/icons";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ai/web-kit/ui/kit/select";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ExtrasDialog } from "./ExtrasDialog";
import { TitleDialog } from "./TitleDialog";
import { useSetMemberTitles } from "./use-member-titles";

const NEW = "__new";

export type TitleCellProps = {
  userId: string;
  personName: string;
  primary: JobTitle | null;
  extras: readonly JobTitle[];
  titles: readonly JobTitle[];
  roles: CompanyRole[] | null;
  canEdit: boolean;
  /** Tải lại danh sách nhân viên + chức danh sau khi đổi. */
  onChanged: () => void;
};

export function TitleCell(p: TitleCellProps) {
  const { t } = useTranslation();
  const [adding, setAdding] = useState(false);
  const [extrasOpen, setExtrasOpen] = useState(false);
  const set = useSetMemberTitles(p.userId, p.personName, p.onChanged);
  const Add = ICONS.add;
  const extraIds = p.extras.map((x) => x.id);

  const choose = (id: string) => {
    if (id === NEW) return setAdding(true);
    set.mutate({ primary: id, extras: extraIds.filter((x) => x !== id) });
  };

  if (!p.canEdit)
    return (
      <div className="flex flex-col text-sm">
        <span>{p.primary?.name ?? t("company.staff.titleEmpty")}</span>
        {p.extras.length > 0 && (
          <span className="text-xs text-muted-foreground">
            {t("company.staff.extraPrefix", { names: p.extras.map((x) => x.name).join(", ") })}
          </span>
        )}
      </div>
    );

  return (
    <div className="flex flex-col gap-1">
      <Select value={p.primary?.id ?? ""} onValueChange={choose} disabled={set.isPending}>
        <SelectTrigger
          className="w-full min-w-40 whitespace-nowrap"
          aria-label={`${t("company.staff.col.title")} ${p.personName}`}
        >
          <SelectValue placeholder={t("company.staff.titlePick")} />
        </SelectTrigger>
        <SelectContent>
          {p.titles.map((x) => (
            <SelectItem key={x.id} value={x.id}>
              {x.name}
            </SelectItem>
          ))}
          <SelectItem value={NEW}>+ {t("company.staff.addTitle")}</SelectItem>
        </SelectContent>
      </Select>
      {p.extras.length > 0 && (
        <span className="text-xs text-muted-foreground">
          {t("company.staff.extraPrefix", { names: p.extras.map((x) => x.name).join(", ") })}
        </span>
      )}
      {p.primary && (
        <Button
          size="sm"
          variant="quiet"
          className="self-start"
          onClick={() => setExtrasOpen(true)}
          aria-label={`${t("company.staff.addExtra")} ${p.personName}`}
        >
          <Add aria-hidden="true" className="size-4" />
          {t("company.staff.addExtra")}
        </Button>
      )}
      <TitleDialog
        open={adding}
        onOpenChange={setAdding}
        editing={null}
        roles={p.roles}
        onChanged={p.onChanged}
        onCreated={(row) => set.mutate({ primary: row.id, extras: extraIds })}
      />
      {p.primary && (
        <ExtrasDialog
          open={extrasOpen}
          onOpenChange={setExtrasOpen}
          userId={p.userId}
          personName={p.personName}
          primary={p.primary}
          extras={extraIds}
          titles={p.titles}
          onChanged={p.onChanged}
        />
      )}
    </div>
  );
}
