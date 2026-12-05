// CR-196 A14a · menu ⋯ của một dòng nhân viên. Mục hiện theo `menuActions` (quyền + trạng thái + dòng của mình).
import type { StaffRow } from "@ai/contracts/company";
import { Button } from "@ai/web-kit/ui/kit/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@ai/web-kit/ui/kit/dropdown-menu";
import { ICONS } from "@ai/web-kit/ui/kit/icons";
import { useTranslation } from "react-i18next";
import { type MenuAction, menuActions } from "./staff.lib";

const LABEL: Record<MenuAction, string> = {
  move: "company.staff.menu.move",
  reset: "company.staff.menu.resetPassword",
  resetDenied: "company.staff.menu.resetPassword",
  offboard: "company.staff.menu.offboard",
  reopen: "company.staff.menu.reopen",
  delete: "company.staff.menu.delete",
  deleteDenied: "company.staff.menu.delete",
};

export function StaffMenu(p: {
  row: StaffRow;
  canAdmin: boolean;
  /** Có Phân quyền: Quản trị ⇒ thấy mục «Cấp lại mật khẩu» mờ kèm lý do khi không cấp được. */
  canPerm?: boolean;
  selfId: string;
  onAction: (a: MenuAction, row: StaffRow) => void;
}) {
  const { t } = useTranslation();
  const actions = menuActions(p.row, p.canAdmin, p.selfId, p.canPerm ?? false);
  if (actions.length === 0) return null;
  const More = ICONS.moreActions;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="quiet"
          size="icon"
          aria-label={`${t("company.staff.menu.label")} — ${p.row.display_name}`}
          data-testid={`staff-menu-${p.row.username}`}
        >
          <More aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {actions.map((a) =>
          a === "resetDenied" || a === "deleteDenied" ? (
            // aria-disabled (không dùng disabled của Radix) để bàn phím vẫn tới được và đọc được lý do.
            <DropdownMenuItem
              key={a}
              aria-disabled="true"
              aria-describedby={`${a}-${p.row.user_id}`}
              data-testid={`staff-${a === "resetDenied" ? "reset" : "delete"}-denied-${p.row.username}`}
              className="h-auto flex-col items-start gap-0.5"
              onSelect={(e) => e.preventDefault()}
            >
              <span className="opacity-60">{t(LABEL[a])}</span>
              <span
                aria-hidden="true"
                id={`${a}-${p.row.user_id}`}
                className="max-w-64 whitespace-normal text-xs text-dim"
              >
                {t(`company.staff.menu.${a}`)}
              </span>
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              key={a}
              danger={a === "offboard" || a === "delete"}
              onSelect={() => p.onAction(a, p.row)}
            >
              {t(LABEL[a])}
            </DropdownMenuItem>
          ),
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
