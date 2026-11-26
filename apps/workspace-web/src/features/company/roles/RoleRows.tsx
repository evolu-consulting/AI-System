// CR-196 A16 · bảng nhóm quyền (từ `sm`) / thẻ (điện thoại, vùng bấm ≥ 44px, không tràn ngang). Bấm dòng ⇒ mở hộp.
import type { CompanyRole } from "@ai/contracts/company";
import { Badge } from "@ai/web-kit/ui/kit/badge";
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
import { localName } from "../titles/titles-logic";
import { AREA_ORDER, levelLabelKey, usageOf } from "./roles-logic";

type Props = {
  items: readonly CompanyRole[];
  activeByRole: Map<string, number> | null;
  onOpen: (r: CompanyRole) => void;
};

function Usage({ r, active }: { r: CompanyRole; active: number | null }) {
  const { t } = useTranslation();
  const u = usageOf(r.member_count, active);
  return (
    <span>
      {t("company.roles.inUse", { count: u.active })}
      {u.left > 0 && (
        <span className="ml-1 text-muted-foreground" title={t("company.roles.inUseLeftHint")}>
          {t("company.roles.inUseLeft", { count: u.left })}
        </span>
      )}
    </span>
  );
}

export function RoleRows(p: Props) {
  const { t, i18n } = useTranslation();
  const nameOf = (r: CompanyRole) => localName(r.name, i18n.language);
  const badge = (r: CompanyRole) => (
    <Badge
      status={r.is_default ? "info" : "idle"}
      icon={
        r.is_default ? <ICONS.locked className="size-3.5" /> : <ICONS.person className="size-3.5" />
      }
    >
      {t(r.is_default ? "company.roles.badge.default" : "company.roles.badge.custom")}
    </Badge>
  );
  const act = (r: CompanyRole) => (p.activeByRole ? (p.activeByRole.get(r.id) ?? 0) : null);
  return (
    <>
      <div className="hidden rounded-lg border bg-card sm:block" data-testid="roles-table">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("company.roles.col.name")}</TableHead>
              {AREA_ORDER.map((a) => (
                <TableHead key={a}>{t(`company.levels.area.${a}`)}</TableHead>
              ))}
              <TableHead>{t("company.roles.col.inUse")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {p.items.map((r) => (
              <TableRow key={r.id} data-testid={`role-row-${r.key}`}>
                <TableCell className="font-medium">
                  <button
                    type="button"
                    className="flex min-h-9 items-center gap-2 text-left hover:underline"
                    aria-label={t("company.roles.edit", { name: nameOf(r) })}
                    onClick={() => p.onOpen(r)}
                  >
                    {nameOf(r)} {badge(r)}
                  </button>
                </TableCell>
                {AREA_ORDER.map((a) => (
                  <TableCell key={a}>{t(levelLabelKey(a, r.levels[a]))}</TableCell>
                ))}
                <TableCell>
                  <Usage r={r} active={act(r)} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul className="flex flex-col gap-3 sm:hidden" data-testid="roles-cards">
        {p.items.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              onClick={() => p.onOpen(r)}
              aria-label={t("company.roles.edit", { name: nameOf(r) })}
              className="flex min-h-11 w-full flex-col gap-2 rounded-lg border bg-card p-4 text-left"
            >
              <span className="flex flex-wrap items-center gap-2 font-semibold">
                <span className="break-words">{nameOf(r)}</span> {badge(r)}
              </span>
              {AREA_ORDER.map((a) => (
                <span key={a} className="flex justify-between gap-2 text-sm">
                  <span className="text-muted-foreground">{t(`company.levels.area.${a}`)}</span>
                  <span>{t(levelLabelKey(a, r.levels[a]))}</span>
                </span>
              ))}
              <span className="flex justify-between gap-2 text-sm">
                <span className="text-muted-foreground">{t("company.roles.col.inUse")}</span>
                <Usage r={r} active={act(r)} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
