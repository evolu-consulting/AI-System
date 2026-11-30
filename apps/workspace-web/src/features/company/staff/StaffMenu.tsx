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
  disable2fa: "company.staff.menu.disable2fa",
  offboard: "company.staff.menu.offboard",
  reopen: "company.staff.menu.reopen",
};

export function StaffMenu(p: {
  row: StaffRow;
  canAdmin: boolean;
  selfId: string;
  onAction: (a: MenuAction, row: StaffRow) => void;
}) {
  const { t } = useTranslation();
  const actions = menuActions(p.row, p.canAdmin, p.selfId);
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
        {actions.map((a) => (
          <DropdownMenuItem key={a} danger={a === "offboard"} onSelect={() => p.onAction(a, p.row)}>
            {t(LABEL[a])}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
