// CR-196 A14a · danh sách nhân viên: bảng (desktop) hoặc thẻ (điện thoại, không tràn ngang — CR-180).
import type { StaffRow } from "@ai/contracts/company";
import { TruncText } from "@ai/web-kit/ui/kit/trunc-text";
import { useTranslation } from "react-i18next";
import { type CellCtx, ManagerCol, PersonCell, RoleCol, StatusCell, TitleCol } from "./StaffCells";
import { StaffMenu } from "./StaffMenu";
import type { MenuAction } from "./staff.lib";

type Props = {
  rows: readonly StaffRow[];
  ctx: CellCtx;
  showEmail: boolean;
  mobile: boolean;
  onAction: (a: MenuAction, row: StaffRow) => void;
};
// CR-197 mục 3–4: tiêu đề dính (nền đục + viền dưới, dùng border-separate để viền dính theo), ô căn giữa dọc, chữ trái.
const th =
  "sticky top-0 z-10 whitespace-nowrap border-b border-rule bg-panel px-2 py-2 text-left align-middle text-sm font-medium text-dim";
const td = "border-b border-rule px-2 py-2 align-middle";
// Cột thao tác ghim mép phải: bảng rộng hơn khung thì nút ⋯ vẫn thấy.
const pin = "sticky right-0 bg-panel";
// Màn hẹp (< 1400px) không đủ chỗ cho cột Email ⇒ ẩn cột, email hiện dưới tên (nếu không, cột ghim che «Trạng thái»).
// Tailwind v4: `max-[X]` là «nhỏ hơn X» ⇒ cùng số 1400 với `min-[1400px]` của dòng email dưới tên.
// Cột Nhân viên nhận phần rộng CÒN LẠI (`w-full max-w-0`, tối thiểu 10rem): tên dài cắt «…» (rê chuột thấy đủ) thay vì đẩy «Trạng thái» xuống dưới cột ghim.
const personCol = "w-full max-w-0 min-w-40";
const emailCol = "max-[1400px]:hidden";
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
            <div className="flex min-w-0 gap-1 text-sm text-dim">
              <span className="shrink-0">{t("company.staff.col.manager")}:</span>{" "}
              <ManagerCol r={r} c={p.ctx} />
            </div>
          </li>
        ))}
      </ul>
    );
  return (
    <table
      className="w-full border-separate border-spacing-0 text-body [&_tbody_tr:last-child_td]:border-b-0"
      data-testid="staff-table"
    >
      <thead>
        <tr>
          <th className={th}>{t("company.staff.col.person")}</th>
          {p.showEmail && <th className={`${th} ${emailCol}`}>{t("company.staff.col.email")}</th>}
          <th className={th}>{t("company.staff.col.department")}</th>
          <th className={th}>{t("company.staff.col.title")}</th>
          <th className={th}>{t("company.staff.col.manager")}</th>
          <th className={th}>{t("company.staff.col.role")}</th>
          <th className={`${th} w-16 text-center`}>{t("company.staff.col.status")}</th>
          <th className={`${th} ${pin} z-20`}>
            <span className="sr-only">{t("company.staff.col.actions")}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {p.rows.map((r) => (
          <tr key={r.user_id} className="align-middle" data-testid={`staff-row-${r.username}`}>
            <td className={`${td} ${personCol}`}>
              <PersonCell r={r} you={r.user_id === p.ctx.selfId} />
              {p.showEmail && r.email && (
                <TruncText
                  text={r.email}
                  className="block max-w-44 pl-10 text-xs text-dim min-[1400px]:hidden"
                />
              )}
            </td>
            {p.showEmail && (
              <td className={`${td} ${emailCol} text-sm`}>
                <TruncText text={r.email ?? dash} className="block max-w-32" />
              </td>
            )}
            <td className={`${td} min-w-32 text-sm`}>{r.department?.name ?? dash}</td>
            <td className={td}>
              <TitleCol r={r} c={p.ctx} />
            </td>
            <td className={`${td} min-w-28 text-sm`}>
              <ManagerCol r={r} c={p.ctx} oneLine />
            </td>
            <td className={`${td} min-w-40`}>
              <RoleCol r={r} c={p.ctx} />
            </td>
            <td className={`${td} w-16 text-center`}>
              <StatusCell r={r} />
            </td>
            <td className={`${td} ${pin} text-right`}>{menu(r)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
