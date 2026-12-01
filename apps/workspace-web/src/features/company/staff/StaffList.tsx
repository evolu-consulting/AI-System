// CR-196 A14a · danh sách nhân viên: bảng (desktop) hoặc thẻ (điện thoại, không tràn ngang — CR-180).
import type { StaffRow } from "@ai/contracts/company";
import { TruncText } from "@ai/web-kit/ui/kit/trunc-text";
import { useTranslation } from "react-i18next";
import { type CellCtx, PersonCell, RoleCol, StatusCell, TitleCol } from "./StaffCells";
import { StaffMenu } from "./StaffMenu";
import type { MenuAction } from "./staff.lib";

type Props = {
  rows: readonly StaffRow[];
  ctx: CellCtx;
  showEmail: boolean;
  mobile: boolean;
  onAction: (a: MenuAction, row: StaffRow) => void;
};
const th = "px-3 py-2 text-left text-sm font-medium text-dim";
const td = "px-3 py-2";
const dash = "—";

export function StaffList(p: Props) {
  const { t } = useTranslation();
  const menu = (r: StaffRow) => (
    <StaffMenu
      row={r}
      canAdmin={p.ctx.canAdmin}
      canPerm={p.ctx.canPerm}
      selfId={p.ctx.selfId}
      onAction={p.onAction}
    />
  );
  if (p.mobile)
    return (
      <ul data-testid="staff-cards" className="m-0 list-none p-0">
        {p.rows.map((r) => (
          <li
            key={r.user_id}
            data-testid={`staff-row-${r.username}`}
            className="flex min-w-0 flex-col gap-2 border-t border-rule px-4 py-3 first:border-t-0"
          >
            <div className="flex items-center justify-between gap-2">
              <PersonCell r={r} you={r.user_id === p.ctx.selfId} />
              {menu(r)}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm text-dim">
              <StatusCell r={r} />
              <span className="min-w-0 truncate">{r.department?.name ?? dash}</span>
            </div>
            {p.showEmail && r.email && (
              <TruncText text={r.email} className="block text-sm text-dim" />
            )}
            <TitleCol r={r} c={p.ctx} />
            <RoleCol r={r} c={p.ctx} />
            <span className="text-sm text-dim">
              {t("company.staff.col.manager")}: {r.manager?.display_name ?? dash}
            </span>
          </li>
        ))}
      </ul>
    );
  return (
    <table className="w-full border-collapse text-body" data-testid="staff-table">
      <thead>
        <tr>
          <th className={th}>{t("company.staff.col.person")}</th>
          {p.showEmail && <th className={th}>{t("company.staff.col.email")}</th>}
          <th className={th}>{t("company.staff.col.department")}</th>
          <th className={th}>{t("company.staff.col.title")}</th>
          <th className={th}>{t("company.staff.col.manager")}</th>
          <th className={th}>{t("company.staff.col.role")}</th>
          <th className={th}>{t("company.staff.col.status")}</th>
          <th className={th}>
            <span className="sr-only">{t("company.staff.col.actions")}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {p.rows.map((r) => (
          <tr
            key={r.user_id}
            className="border-t border-rule align-top"
            data-testid={`staff-row-${r.username}`}
          >
            <td className={td}>
              <PersonCell r={r} you={r.user_id === p.ctx.selfId} />
            </td>
            {p.showEmail && (
              <td className={`${td} text-sm`}>
                <TruncText text={r.email ?? dash} className="block max-w-48" />
              </td>
            )}
            <td className={`${td} text-sm`}>{r.department?.name ?? dash}</td>
            <td className={td}>
              <TitleCol r={r} c={p.ctx} />
            </td>
            <td className={`${td} text-sm`}>{r.manager?.display_name ?? dash}</td>
            <td className={td}>
              <RoleCol r={r} c={p.ctx} />
            </td>
            <td className={td}>
              <StatusCell r={r} />
            </td>
            <td className={`${td} text-right`}>{menu(r)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
