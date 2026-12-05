// CR-196 A14a · ô dùng chung của bảng (desktop) và thẻ (điện thoại): người, phòng, chức danh, nhóm quyền, trạng thái.
import type { JobTitle, StaffRow } from "@ai/contracts/company";
import { ICONS } from "@ai/web-kit/ui/kit/icons";
import { PersonAvatar } from "@ai/web-kit/ui/kit/person-avatar";
import { TruncText } from "@ai/web-kit/ui/kit/trunc-text";
import { useTranslation } from "react-i18next";
import { RoleSelect } from "../roles";
import { useRoles } from "../roles/use-roles";
import { TitleCell } from "../titles";
import { localName } from "../titles/titles-logic";
import { managerNotHead } from "./heads";
import { STATUS_META } from "./staff.lib";

export type CellCtx = {
  canAdmin: boolean;
  canPerm: boolean;
  selfId: string;
  titles: readonly JobTitle[];
  suggestRoles: Parameters<typeof TitleCell>[0]["roles"];
  reload: () => void;
  /** Tập trưởng phòng (một truy vấn org chung); null = chưa tải xong hoặc lỗi ⇒ không cảnh báo. */
  heads: ReadonlySet<string> | null;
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

/** CR-201 · chỉ biểu tượng màu; chữ ở tooltip (title) và nhãn truy cập. Vùng chạm 44px trên điện thoại. */
const STATUS_TONE = {
  active: "text-success",
  locked: "text-warning",
  left: "text-muted-foreground",
} as const;

export function StatusCell({ r }: { r: StaffRow }) {
  const { t } = useTranslation();
  const Icon =
    r.status === "active" ? ICONS.success : r.status === "locked" ? ICONS.locked : ICONS.neutral;
  const label = t(STATUS_META[r.status].key);
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      data-testid="staff-status"
      data-status={r.status}
      className={`inline-flex size-11 items-center justify-center md:size-8 ${STATUS_TONE[r.status]}`}
    >
      <Icon className="size-5" aria-hidden="true" />
    </span>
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

/** Nhóm quyền (CR-197 mục 4: không còn dòng mức quyền; mức xem ở màn Nhóm quyền). */
export function RoleCol({ r, c }: { r: StaffRow; c: CellCtx }) {
  const { i18n } = useTranslation();
  const roles = useRoles();
  const role = roles.data?.items.find((x) => x.id === r.role?.id);
  return (
    <RoleSelect
      userId={r.user_id}
      personName={r.display_name}
      roleId={r.role?.id ?? null}
      roleName={r.role ? localName(role?.name ?? r.role.name, i18n.language) : null}
      canEdit={c.canPerm && r.status !== "left"}
      isSelf={r.user_id === c.selfId}
      onChanged={c.reload}
    />
  );
}

/** Cấp quản lý; nếu không phải trưởng phòng thì thêm dòng cảnh báo (icon + chữ + gợi ý khi rê chuột; dữ liệu giữ nguyên). */
/** `oneLine` (bảng): tên dài cắt một dòng, rê chuột thấy đủ ⇒ dòng có cảnh báo vẫn ≤ 72px. Thẻ 390px hiện đủ tên. */
export function ManagerCol({ r, c, oneLine }: { r: StaffRow; c: CellCtx; oneLine?: boolean }) {
  const { t } = useTranslation();
  const name = r.manager?.display_name;
  const Warn = ICONS.warning;
  if (!name) return <>—</>;
  if (!managerNotHead(c.heads, r.manager?.user_id)) return <>{name}</>;
  return (
    <span className="flex min-w-0 flex-col" data-testid="manager-not-head">
      {oneLine ? <TruncText text={name} className="block max-w-24" /> : <span>{name}</span>}
      <span
        className="flex max-w-36 items-start gap-1 text-xs leading-4 text-warning"
        title={t("company.staff.manager.notHeadTip", { name })}
      >
        <Warn className="mt-px size-3.5 shrink-0" aria-hidden="true" />
        {t("company.staff.manager.notHeadShort")}
      </span>
    </span>
  );
}
