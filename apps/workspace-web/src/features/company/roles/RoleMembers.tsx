// CR-196 A16 · danh sách người trong nhóm (đang làm / khoá / đã nghỉ).
import { useTranslation } from "react-i18next";

export function RoleMembers(p: {
  members: readonly { user_id: string; display_name: string; status: string }[];
}) {
  const { t } = useTranslation();
  return (
    <section aria-label={t("company.roles.form.members")} className="flex flex-col gap-1.5">
      <h3 className="text-sm font-medium">{t("company.roles.form.members")}</h3>
      {p.members.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("company.roles.form.noMembers")}</p>
      ) : (
        <ul
          className="flex max-h-40 flex-col gap-1 overflow-y-auto text-sm"
          data-testid="role-members"
        >
          {p.members.map((m) => (
            <li key={m.user_id} className="flex items-center justify-between gap-2">
              <span className="break-words">{m.display_name}</span>
              {m.status !== "active" && (
                <span className="text-xs text-muted-foreground">
                  {t(`company.staff.chips.${m.status === "left" ? "left" : "locked"}`)}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
