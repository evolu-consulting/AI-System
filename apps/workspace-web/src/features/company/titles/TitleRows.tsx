// CR-196 A15 · hiển thị danh sách chức danh: bảng từ `sm` trở lên, thẻ một cột ở điện thoại (CR-180: vùng bấm ≥ 44px, không tràn ngang).
import type { CompanyRole, JobTitle } from "@ai/contracts/company";
import { Button } from "@ai/web-kit/ui/kit/button";
import { ICONS } from "@ai/web-kit/ui/kit/icons";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@ai/web-kit/ui/kit/table";
import { useTranslation } from "react-i18next";
import { localName } from "./titles-logic";

type Props = {
  items: readonly JobTitle[];
  roles: CompanyRole[] | null;
  canEdit: boolean;
  onEdit: (x: JobTitle) => void;
  onDelete: (x: JobTitle) => void;
};

function Actions({ x, p }: { x: JobTitle; p: Props }) {
  const { t } = useTranslation();
  const Edit = ICONS.edit;
  const Remove = ICONS.remove;
  if (!p.canEdit) return null;
  return (
    <div className="flex gap-2">
      <Button
        size="sm"
        variant="quiet"
        onClick={() => p.onEdit(x)}
        aria-label={`${t("company.common.edit")} ${x.name}`}
      >
        <Edit aria-hidden="true" className="size-4" />
        {t("company.common.edit")}
      </Button>
      <Button
        size="sm"
        variant="danger"
        onClick={() => p.onDelete(x)}
        aria-label={`${t("company.common.delete")} ${x.name}`}
      >
        <Remove aria-hidden="true" className="size-4" />
        {t("company.common.delete")}
      </Button>
    </div>
  );
}

export function TitleRows(p: Props) {
  const { t, i18n } = useTranslation();
  const roleOf = (x: JobTitle) =>
    (() => {
      const r = p.roles?.find((y) => y.id === x.suggested_role_id);
      return r ? localName(r.name, i18n.language) : t("company.common.none");
    })();
  return (
    <>
      <div className="hidden rounded-lg border bg-card sm:block" data-testid="titles-table">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("company.titles.col.name")}</TableHead>
              <TableHead>{t("company.titles.col.usage")}</TableHead>
              {p.roles && <TableHead>{t("company.titles.col.suggestedRole")}</TableHead>}
              {p.canEdit && <TableHead>{t("company.titles.col.actions")}</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {p.items.map((x) => (
              <TableRow key={x.id} data-testid={`title-row-${x.id}`}>
                <TableCell className="font-medium">{x.name}</TableCell>
                <TableCell>{t("company.titles.usage", { count: x.holder_count })}</TableCell>
                {p.roles && <TableCell>{roleOf(x)}</TableCell>}
                {p.canEdit && (
                  <TableCell>
                    <Actions x={x} p={p} />
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul className="flex flex-col gap-3 sm:hidden" data-testid="titles-cards">
        {p.items.map((x) => (
          <li key={x.id} className="flex flex-col gap-2 rounded-lg border bg-card p-4">
            <span className="break-words font-semibold">{x.name}</span>
            <span className="text-sm text-muted-foreground">
              {t("company.titles.usage", { count: x.holder_count })}
            </span>
            {p.roles && <span className="text-sm text-muted-foreground">{roleOf(x)}</span>}
            <Actions x={x} p={p} />
          </li>
        ))}
      </ul>
    </>
  );
}
