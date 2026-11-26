// CR-196 A14a · ô dùng chung của bảng (desktop) và thẻ (điện thoại): người, phòng, chức danh, nhóm quyền, trạng thái.
import type { JobTitle, StaffRow } from "@ai/contracts/company";
import { Badge } from "@ai/web-kit/ui/kit/badge";
import { ICONS } from "@ai/web-kit/ui/kit/icons";
import { PersonAvatar } from "@ai/web-kit/ui/kit/person-avatar";
import { TruncText } from "@ai/web-kit/ui/kit/trunc-text";
import { useTranslation } from "react-i18next";
import { RoleSelect } from "../roles";
import { useRoles } from "../roles/use-roles";
import { TitleCell } from "../titles";
import { localName } from "../titles/titles-logic";
import { STATUS_META } from "./staff.lib";

export type CellCtx = {
  canAdmin: boolean;
  canPerm: boolean;
  selfId: string;
  titles: readonly JobTitle[];
  suggestRoles: Parameters<typeof TitleCell>[0]["roles"];
  reload: () => void;
};

export function PersonCell({ r, you }: { r: StaffRow; you: boolean }) {
  const { t } = useTranslation();
  return (
    <span className="flex min-w-0 items-center gap-2">
      <PersonAvatar name={r.display_name} id={r.user_id} size={32} interactive={false} />
      <span className="min-w-0">
        <TruncText text={r.display_name} className="block font-medium" />
        <TruncText
          text={you ? `${r.username} · ${t("company.common.you")}` : r.username}
          className="block text-sm text-dim"
        />
      </span>
    </span>
  );
}

export function StatusCell({ r }: { r: StaffRow }) {
  const { t } = useTranslation();
  const m = STATUS_META[r.status];
  const Icon =
    r.status === "active" ? ICONS.success : r.status === "locked" ? ICONS.locked : ICONS.neutral;
  return (
    <Badge status={m.badge} icon={<Icon className="size-3.5" />}>
      {t(m.key)}
    </Badge>
  );
}

export function TitleCol({ r, c }: { r: StaffRow; c: CellCtx }) {
  const find = (x: { id: string; name: string }): JobTitle =>
    c.titles.find((y) => y.id === x.id) ?? {
      ...x,
      suggested_role_id: null,
      holder_count: 0,
      version: 1,
    };
  return (
    <TitleCell
      userId={r.user_id}
      personName={r.display_name}
      primary={r.title_primary ? find(r.title_primary) : null}
      extras={r.title_extras.map(find)}
      titles={c.titles}
      roles={c.suggestRoles}
      canEdit={c.canAdmin && r.status !== "left"}
      onChanged={c.reload}
    />
  );
}

/** Nhóm quyền + một dòng mức 4 khu vực của nhóm đó. */
export function RoleCol({ r, c }: { r: StaffRow; c: CellCtx }) {
  const { t, i18n } = useTranslation();
  const roles = useRoles();
  const role = roles.data?.items.find((x) => x.id === r.role?.id);
  const lv = role?.levels;
  const lvl = (a: "contracts" | "staff" | "perm" | "task") =>
    lv ? t(`company.levels.${a}.${lv[a]}`) : "";
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <RoleSelect
        userId={r.user_id}
        personName={r.display_name}
        roleId={r.role?.id ?? null}
        roleName={r.role ? localName(role?.name ?? r.role.name, i18n.language) : null}
        canEdit={c.canPerm && r.status !== "left"}
        isSelf={r.user_id === c.selfId}
        onChanged={c.reload}
      />
      {lv && (
        <span className="text-xs text-dim">
          {t("company.staff.levelsLine", {
            contracts: lvl("contracts"),
            staff: lvl("staff"),
            perm: lvl("perm"),
            task: lvl("task"),
          })}
        </span>
      )}
    </div>
  );
}
